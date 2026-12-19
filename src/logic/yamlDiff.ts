import type { K8sCommandId } from './yamlCommandSimulator';

export interface DiffLine {
  kind: 'same' | 'added' | 'removed';
  text: string;
  oldLineNo: number | null;
  newLineNo: number | null;
}

export interface YamlDiffResult {
  beforeLabel: string;
  afterLabel: string;
  lines: DiffLine[];
  added: number;
  removed: number;
  unchanged: number;
  hasChanges: boolean;
}

/**
 * Pure deterministic LCS-based line diff between two YAML strings.
 */
export function computeYamlDiff(
  beforeText: string,
  afterText: string,
  beforeLabel = 'Before',
  afterLabel = 'After'
): YamlDiffResult {
  const a = beforeText.replace(/\r\n/g, '\n').split('\n');
  const b = afterText.replace(/\r\n/g, '\n').split('\n');

  const n = a.length;
  const m = b.length;

  // Build DP table for LCS length
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  let added = 0;
  let removed = 0;
  let unchanged = 0;

  while (i < n && j < m) {
    if (a[i] === b[j]) {
      lines.push({ kind: 'same', text: a[i], oldLineNo: i + 1, newLineNo: j + 1 });
      unchanged++;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ kind: 'removed', text: a[i], oldLineNo: i + 1, newLineNo: null });
      removed++;
      i++;
    } else {
      lines.push({ kind: 'added', text: b[j], oldLineNo: null, newLineNo: j + 1 });
      added++;
      j++;
    }
  }

  while (i < n) {
    lines.push({ kind: 'removed', text: a[i], oldLineNo: i + 1, newLineNo: null });
    removed++;
    i++;
  }

  while (j < m) {
    lines.push({ kind: 'added', text: b[j], oldLineNo: null, newLineNo: j + 1 });
    added++;
    j++;
  }

  return {
    beforeLabel,
    afterLabel,
    lines,
    added,
    removed,
    unchanged,
    hasChanges: added > 0 || removed > 0,
  };
}

function bumpImageVersion(yaml: string, mode: 'broken' | 'previous'): string {
  const tagRegex = /(image:\s*[^\s:]+:)([^\s"']+)/;
  if (tagRegex.test(yaml)) {
    return yaml.replace(tagRegex, (_match, prefix: string, tag: string) => {
      if (mode === 'broken') return `${prefix}${tag}-bad-canary`;
      if (tag === 'v1.2.0') return `${prefix}v1.1.0`;
      if (tag === 'latest') return `${prefix}stable`;
      return `${prefix}prev`;
    });
  }
  const helmTagRegex = /(tag:\s*)([^\s"']+)/;
  if (helmTagRegex.test(yaml)) {
    return yaml.replace(helmTagRegex, (_match, prefix: string, tag: string) =>
      mode === 'broken' ? `${prefix}${tag}-broken` : `${prefix}v3.3.0`
    );
  }
  return yaml;
}

/**
 * Generates a realistic before/after diff preview tailored to the active kubectl/helm command.
 * When the user edits the YAML directly on apply/create/replace, compares default -> edited live.
 */
export function buildCommandDiffPreview(
  commandId: K8sCommandId,
  defaultYaml: string,
  rawYaml: string
): YamlDiffResult {
  const isEdited = rawYaml.trim() !== defaultYaml.trim();

  if (commandId === 'rollback' || commandId === 'helm-rollback') {
    let brokenBefore = bumpImageVersion(rawYaml, 'broken');
    if (/(currentRevision:\s*)(\d+)/.test(brokenBefore)) {
      brokenBefore = brokenBefore.replace(/(currentRevision:\s*)(\d+)/, '$15');
    } else if (/(\breplicas:\s*)(\d+)/.test(brokenBefore)) {
      brokenBefore = brokenBefore.replace(/(\breplicas:\s*)(\d+)/, (_m, p: string, n: string) => `${p}${Math.max(1, Number(n) - 1)}`);
    }
    const labelBefore =
      commandId === 'helm-rollback' ? 'Cluster (Bad Rev)' : 'Live Faulty Revision';
    const labelAfter =
      commandId === 'helm-rollback' ? 'Restored Release Secret' : 'Target Rollback Spec';
    return computeYamlDiff(brokenBefore, rawYaml, labelBefore, labelAfter);
  }

  if (commandId === 'delete') {
    const purgedNote = `# Object permanently purged from etcd\n# status: 404 Not Found`;
    return computeYamlDiff(rawYaml, purgedNote, 'Active Cluster Object', 'After Deletion');
  }

  if (commandId === 'scale') {
    if (isEdited) {
      return computeYamlDiff(defaultYaml, rawYaml, 'Previous Desired', 'Scaled Manifest');
    }
    const scaled = rawYaml.replace(
      /^(\s*(?:replicas|replicaCount|completions):\s*)(\d+)/m,
      (_m, p: string, n: string) => `${p}${Math.max(1, Number(n) - 1)}`
    );
    return computeYamlDiff(scaled, rawYaml, 'Before /scale', 'After /scale');
  }

  if (isEdited) {
    return computeYamlDiff(defaultYaml, rawYaml, 'Template Baseline', 'Your Live Edit');
  }

  if (commandId === 'create') {
    return computeYamlDiff('# Resource does not exist yet in etcd', rawYaml, 'Cluster (Empty)', 'POST New Object');
  }

  // Default apply / replace with unedited template: show simulated live cluster drift -> applied manifest
  const prevSnapshot = bumpImageVersion(rawYaml, 'previous');
  if (prevSnapshot !== rawYaml) {
    return computeYamlDiff(prevSnapshot, rawYaml, 'Current Live Spec', 'Applied Desired Spec');
  }
  const policySnapshot = synthesizePolicyBaseline(rawYaml);
  if (policySnapshot !== rawYaml) {
    return computeYamlDiff(policySnapshot, rawYaml, 'Current Live Spec', 'Applied Desired Spec');
  }
  return computeYamlDiff(defaultYaml, rawYaml, 'Template Baseline', 'Applied Spec');
}

function synthesizePolicyBaseline(yaml: string): string {
  // Gateway API HTTPRoute canary shift: 100/0 -> 90/10
  if (/kind:\s*HTTPRoute\b/.test(yaml) && /weight:\s*90\b/.test(yaml) && /weight:\s*10\b/.test(yaml)) {
    return yaml
      .replace(/(weight:\s*)90\b/, (_m, p: string) => `${p}100`)
      .replace(/(weight:\s*)10\b/, (_m, p: string) => `${p}0`);
  }
  // PodDisruptionBudget availability tightening: minAvailable 1 -> 2 (or N-1 -> N)
  if (/kind:\s*PodDisruptionBudget\b/.test(yaml) && /minAvailable:\s*\d+/.test(yaml)) {
    return yaml.replace(/(minAvailable:\s*)(\d+)/, (_m, p: string, n: string) =>
      `${p}${Math.max(1, Number(n) - 1)}`
    );
  }
  // ResourceQuota pod limit expansion: pods "10" -> "20"
  if (/kind:\s*ResourceQuota\b/.test(yaml) && /pods:\s*"?20"?/.test(yaml)) {
    return yaml.replace(/(pods:\s*"?)20("?)/, (_m, p: string, s: string) => `${p}10${s}`);
  }
  return yaml;
}
