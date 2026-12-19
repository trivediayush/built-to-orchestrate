export type CodeLanguage = 'yaml' | 'shell';

export type CodeTokenKind =
  | 'comment'
  | 'docsep'
  | 'key'
  | 'string'
  | 'number'
  | 'bool'
  | 'command'
  | 'flag'
  | 'operator'
  | 'plain';

export interface CodeToken {
  kind: CodeTokenKind;
  text: string;
}

const KNOWN_SHELL_COMMANDS = new Set([
  'kubectl',
  'helm',
  'docker',
  'podman',
  'nerdctl',
  'crictl',
  'etcdctl',
  'kubeadm',
  'ctr',
  'runc',
  'curl',
  'dig',
  'ss',
  'ps',
  'lsof',
  'tcpdump',
  'ip',
  'iptables',
  'nft',
  'bpftool',
  'strace',
  'lsns',
  'nsenter',
  'unshare',
  'systemd-analyze',
  'journalctl',
  'openssl',
  'cosign',
  'trivy',
  'syft',
  'falco',
  'cilium',
  'istioctl',
  'kustomize',
  'argocd',
  'flux',
  'echo',
  'cat',
  'grep',
  'awk',
  'sed',
  'ls',
  'chmod',
  'chown',
  'sudo',
  'ssh',
  'export',
  'mount',
  'umount',
  'find',
  'kill',
  'ps',
  'top',
  'free',
  'df',
  'du',
  'watch',
  'helmfile',
  'k3s',
  'kind',
  'aws',
  'az',
  'gcloud',
]);

/** Detects whether a multi-line snippet is predominantly YAML or shell/CLI */
export function detectCodeLanguage(code: string): CodeLanguage {
  const lines = code
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));
  if (lines.length === 0) return 'shell';

  let yamlScore = 0;
  let shellScore = 0;

  for (const line of lines) {
    if (line === '---') {
      yamlScore += 3;
      continue;
    }
    if (line.startsWith('$ ')) {
      shellScore += 3;
      continue;
    }
    if (/^(apiVersion|kind|metadata|spec|data|stringData|rules|subjects|roleRef|containers|selector|template):/.test(line)) {
      yamlScore += 3;
      continue;
    }
    const firstWord = line.split(/\s+/)[0];
    if (KNOWN_SHELL_COMMANDS.has(firstWord)) {
      shellScore += 2;
      continue;
    }
    if (/^[a-zA-Z0-9_.-]+:\s*/.test(line) && !line.includes('://')) {
      yamlScore += 1;
    }
  }

  return yamlScore >= shellScore && yamlScore > 0 ? 'yaml' : 'shell';
}

function tokenizeYamlScalar(value: string): CodeToken[] {
  const trimmed = value.trimStart();
  const leading = value.slice(0, value.length - trimmed.length);
  const tokens: CodeToken[] = [];
  if (leading) tokens.push({ kind: 'plain', text: leading });
  if (!trimmed) return tokens;

  // Handle trailing inline comment after whitespace
  let rawVal = trimmed;
  let commentPart = '';
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(trimmed[i - 1]))) {
      rawVal = trimmed.slice(0, i);
      commentPart = trimmed.slice(i);
      break;
    }
  }

  const clean = rawVal.trimEnd();
  const trailingSpace = rawVal.slice(clean.length);

  if (clean) {
    if (
      (clean.startsWith('"') && clean.endsWith('"')) ||
      (clean.startsWith("'") && clean.endsWith("'"))
    ) {
      tokens.push({ kind: 'string', text: clean });
    } else if (/^(true|false|null|yes|no|~)$/i.test(clean)) {
      tokens.push({ kind: 'bool', text: clean });
    } else if (/^-?\d+(\.\d+)?(m|Mi|Gi|Ti|Ki|s|ms|%)?$/.test(clean)) {
      tokens.push({ kind: 'number', text: clean });
    } else if (/^[>|][-+]?$/.test(clean) || clean === '{}' || clean === '[]') {
      tokens.push({ kind: 'operator', text: clean });
    } else {
      tokens.push({ kind: 'string', text: clean });
    }
  }

  if (trailingSpace) tokens.push({ kind: 'plain', text: trailingSpace });
  if (commentPart) tokens.push({ kind: 'comment', text: commentPart });
  return tokens;
}

export function tokenizeCodeLine(line: string, language: CodeLanguage): CodeToken[] {
  if (!line) return [{ kind: 'plain', text: ' ' }];

  const trimmed = line.trim();
  if (trimmed.startsWith('#')) {
    return [{ kind: 'comment', text: line }];
  }

  if (language === 'yaml') {
    if (trimmed === '---' || trimmed === '...') {
      return [{ kind: 'docsep', text: line }];
    }

    // List item prefix (`  - key: value` or `  - value`)
    const listMatch = line.match(/^(\s*)(-\s+)(.*)$/);
    if (listMatch) {
      const [, indent, dash, rest] = listMatch;
      const tokens: CodeToken[] = [];
      if (indent) tokens.push({ kind: 'plain', text: indent });
      tokens.push({ kind: 'operator', text: dash });
      const kv = rest.match(/^([a-zA-Z0-9_.-]+)(\s*:)(.*)$/);
      if (kv && !kv[1].includes('://')) {
        tokens.push({ kind: 'key', text: kv[1] });
        tokens.push({ kind: 'operator', text: kv[2] });
        tokens.push(...tokenizeYamlScalar(kv[3]));
      } else {
        tokens.push(...tokenizeYamlScalar(rest));
      }
      return tokens;
    }

    // Standard `key: value`
    const kvMatch = line.match(/^(\s*)([a-zA-Z0-9_./*-]+|"[^"]+"|'[^']+')(\s*:)(.*)$/);
    if (kvMatch) {
      const [, indent, key, colon, rest] = kvMatch;
      const tokens: CodeToken[] = [];
      if (indent) tokens.push({ kind: 'plain', text: indent });
      tokens.push({ kind: 'key', text: key });
      tokens.push({ kind: 'operator', text: colon });
      tokens.push(...tokenizeYamlScalar(rest));
      return tokens;
    }

    return tokenizeYamlScalar(line);
  }

  // Shell / CLI tokenizer
  const tokens: CodeToken[] = [];
  const leadPrompt = line.match(/^(\s*\$\s+)/);
  let rest = line;
  if (leadPrompt) {
    tokens.push({ kind: 'operator', text: leadPrompt[1] });
    rest = line.slice(leadPrompt[1].length);
  }

  // Split around inline comments outside quotes
  let body = rest;
  let commentPart = '';
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < rest.length; i += 1) {
    const ch = rest[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(rest[i - 1]))) {
      body = rest.slice(0, i);
      commentPart = rest.slice(i);
      break;
    }
  }

  const parts = body.match(/("[^"]*"|'[^']*'|\s+|\|\||&&|[|><;]+|[^\s|><;]+)/g) ?? [];
  let expectCommand = true;

  for (const part of parts) {
    if (/^\s+$/.test(part)) {
      tokens.push({ kind: 'plain', text: part });
      continue;
    }
    if (/^(\|\||&&|[|><;]+)$/.test(part)) {
      tokens.push({ kind: 'operator', text: part });
      expectCommand = true;
      continue;
    }
    if ((part.startsWith('"') && part.endsWith('"')) || (part.startsWith("'") && part.endsWith("'"))) {
      tokens.push({ kind: 'string', text: part });
      expectCommand = false;
      continue;
    }
    if (expectCommand && (KNOWN_SHELL_COMMANDS.has(part) || /^[a-z][a-z0-9._-]*\(\)$/.test(part))) {
      tokens.push({ kind: 'command', text: part });
      expectCommand = false;
      continue;
    }
    if (expectCommand && /^[A-Z_][A-Z0-9_]*=/.test(part)) {
      const eq = part.indexOf('=');
      tokens.push({ kind: 'key', text: part.slice(0, eq) });
      tokens.push({ kind: 'operator', text: '=' });
      tokens.push({ kind: 'string', text: part.slice(eq + 1) });
      continue;
    }
    if (/^--?[a-zA-Z0-9][a-zA-Z0-9_-]*(=.*)?$/.test(part)) {
      const eq = part.indexOf('=');
      if (eq !== -1) {
        tokens.push({ kind: 'flag', text: part.slice(0, eq) });
        tokens.push({ kind: 'operator', text: '=' });
        tokens.push({ kind: 'string', text: part.slice(eq + 1) });
      } else {
        tokens.push({ kind: 'flag', text: part });
      }
      expectCommand = false;
      continue;
    }
    if (/^\d+(\.\d+)?$/.test(part)) {
      tokens.push({ kind: 'number', text: part });
      expectCommand = false;
      continue;
    }
    tokens.push({ kind: 'plain', text: part });
    expectCommand = false;
  }

  if (commentPart) {
    tokens.push({ kind: 'comment', text: commentPart });
  }

  return tokens.length > 0 ? tokens : [{ kind: 'plain', text: ' ' }];
}
