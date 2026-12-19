import type { ClusterSimState } from '../types/course';
import { getClusterSummary } from './clusterSimulator';

export interface ChallengeCheckResult {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ChallengeValidationResult {
  passed: boolean;
  passedCount: number;
  totalCount: number;
  checks: ChallengeCheckResult[];
}

function parseMemoryToMi(raw: string): number | null {
  const m = raw.trim().replace(/^["']|["']$/g, '').match(/^(\d+(?:\.\d+)?)\s*(Ki|Mi|Gi|Ti|K|M|G)?$/i);
  if (!m) return null;
  const val = Number(m[1]);
  const unit = (m[2] ?? 'Mi').toLowerCase();
  if (unit === 'ki' || unit === 'k') return val / 1024;
  if (unit === 'mi' || unit === 'm') return val;
  if (unit === 'gi' || unit === 'g') return val * 1024;
  if (unit === 'ti') return val * 1024 * 1024;
  return val;
}

function extractBlockAfter(text: string, headerRegex: RegExp): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const idx = lines.findIndex((l) => headerRegex.test(l));
  if (idx === -1) return '';
  const baseIndent = lines[idx].search(/\S/);
  const out: string[] = [];
  for (let i = idx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '---') break;
    if (line.trim() === '' || line.trim().startsWith('#')) {
      out.push(line);
      continue;
    }
    const indent = line.search(/\S/);
    if (indent <= baseIndent) break;
    out.push(line);
  }
  return out.join('\n');
}

function finalize(checks: ChallengeCheckResult[]): ChallengeValidationResult {
  const passedCount = checks.filter((c) => c.passed).length;
  return {
    passed: passedCount === checks.length,
    passedCount,
    totalCount: checks.length,
    checks,
  };
}

export function validateReadinessProbeChallenge(yaml: string): ChallengeValidationResult {
  const probeBlock = extractBlockAfter(yaml, /^\s*readinessProbe:\s*$/);
  const cPortMatch = yaml.match(/containerPort:\s*(\d+)/);
  const containerPort = cPortMatch ? Number(cPortMatch[1]) : 8080;

  const probePortMatch = probeBlock.match(/port:\s*(\d+)/);
  const probePort = probePortMatch ? Number(probePortMatch[1]) : null;
  const pathMatch = probeBlock.match(/path:\s*["']?([^\s"']+)["']?/);
  const probePath = pathMatch ? pathMatch[1] : '';

  return finalize([
    {
      id: 'has-probe',
      label: 'readinessProbe block present',
      passed: probeBlock.trim().length > 0,
      detail: probeBlock.trim() ? 'Found readinessProbe config' : 'Add spec.template.spec.containers[].readinessProbe',
    },
    {
      id: 'port-match',
      label: `Probe port matches containerPort (${containerPort})`,
      passed: probePort === containerPort,
      detail:
        probePort === containerPort
          ? `Port ${probePort} matches containerPort`
          : `Currently port ${probePort ?? 'missing'} (expected ${containerPort})`,
    },
    {
      id: 'path-valid',
      label: 'Health endpoint path is /healthz or /readyz',
      passed: probePath === '/healthz' || probePath === '/readyz',
      detail:
        probePath === '/healthz' || probePath === '/readyz'
          ? `Endpoint ${probePath} responds 200 OK`
          : `Path "${probePath || 'missing'}" returns 404 (use /healthz or /readyz)`,
    },
  ]);
}

export function validateServiceSelectorChallenge(yaml: string): ChallengeValidationResult {
  const docs = yaml.split(/^\s*---\s*$/m);
  const depDoc = docs.find((d) => /kind:\s*Deployment/i.test(d)) ?? '';
  const svcDoc = docs.find((d) => /kind:\s*Service/i.test(d)) ?? '';

  const templateBlock = extractBlockAfter(depDoc, /^\s*template:\s*$/);
  const depLabelMatch = templateBlock.match(/app:\s*["']?([^\s"']+)["']?/);
  const depApp = depLabelMatch?.[1] ?? '';
  const cPortMatch = depDoc.match(/containerPort:\s*(\d+)/);
  const containerPort = cPortMatch ? Number(cPortMatch[1]) : 8080;

  const svcSelectorBlock = extractBlockAfter(svcDoc, /^\s*selector:\s*$/);
  const svcAppMatch = svcSelectorBlock.match(/app:\s*["']?([^\s"']+)["']?/);
  const svcApp = svcAppMatch?.[1] ?? '';
  const targetPortMatch = svcDoc.match(/targetPort:\s*(\d+)/);
  const targetPort = targetPortMatch ? Number(targetPortMatch[1]) : null;

  return finalize([
    {
      id: 'selector-match',
      label: 'Service selector matches Pod template label',
      passed: Boolean(depApp && svcApp && depApp === svcApp),
      detail:
        depApp && svcApp && depApp === svcApp
          ? `Matched app: ${svcApp} → Endpoints populated`
          : `Service selects app:${svcApp || 'none'} but Pods have app:${depApp || 'none'}`,
    },
    {
      id: 'target-port-match',
      label: `Service targetPort matches containerPort (${containerPort})`,
      passed: targetPort === containerPort,
      detail:
        targetPort === containerPort
          ? `Traffic forwarded to Pod :${targetPort}`
          : `targetPort is ${targetPort ?? 'missing'} (expected ${containerPort})`,
    },
  ]);
}

export function validatePssRestrictedChallenge(yaml: string): ChallengeValidationResult {
  const runAsNonRootOk = /runAsNonRoot:\s*true\b/.test(yaml);
  const noPrivEscOk = /allowPrivilegeEscalation:\s*false\b/.test(yaml);
  const seccompOk = /seccompProfile:[\s\S]*?type:\s*["']?RuntimeDefault["']?/.test(yaml);
  const dropAllOk = /drop:\s*\[\s*["']?ALL["']?\s*\]|drop:\s*\n\s*-\s*["']?ALL["']?/.test(yaml);

  return finalize([
    {
      id: 'non-root',
      label: 'runAsNonRoot: true',
      passed: runAsNonRootOk,
      detail: runAsNonRootOk ? 'Container blocked from running as UID 0' : 'Set securityContext.runAsNonRoot: true',
    },
    {
      id: 'no-priv-esc',
      label: 'allowPrivilegeEscalation: false',
      passed: noPrivEscOk,
      detail: noPrivEscOk ? 'No child setuid privilege escalation' : 'Set allowPrivilegeEscalation: false',
    },
    {
      id: 'seccomp',
      label: 'seccompProfile.type: RuntimeDefault',
      passed: seccompOk,
      detail: seccompOk ? 'Default kernel syscall filter active' : 'Add seccompProfile: { type: RuntimeDefault }',
    },
    {
      id: 'drop-all',
      label: 'capabilities.drop: ["ALL"]',
      passed: dropAllOk,
      detail: dropAllOk ? 'All Linux capabilities dropped' : 'Drop ALL Linux capabilities under securityContext.capabilities',
    },
  ]);
}

export function validateOomLimitsChallenge(yaml: string): ChallengeValidationResult {
  const reqBlock = extractBlockAfter(yaml, /^\s*requests:\s*$/);
  const limBlock = extractBlockAfter(yaml, /^\s*limits:\s*$/);

  const reqMemMatch = reqBlock.match(/memory:\s*["']?([^\s"']+)["']?/);
  const limMemMatch = limBlock.match(/memory:\s*["']?([^\s"']+)["']?/);

  const reqMi = reqMemMatch ? parseMemoryToMi(reqMemMatch[1]) : null;
  const limMi = limMemMatch ? parseMemoryToMi(limMemMatch[1]) : null;

  return finalize([
    {
      id: 'limit-safe',
      label: 'limits.memory is at least 256Mi',
      passed: limMi !== null && limMi >= 256,
      detail:
        limMi !== null && limMi >= 256
          ? `Memory limit ${Math.round(limMi)}Mi gives safe headroom`
          : `Current limit is ${limMi !== null ? `${Math.round(limMi)}Mi` : 'missing'} (needs >= 256Mi)`,
    },
    {
      id: 'req-set',
      label: 'requests.memory is at least 128Mi',
      passed: reqMi !== null && reqMi >= 128,
      detail:
        reqMi !== null && reqMi >= 128
          ? `Scheduler reserves ${Math.round(reqMi)}Mi per Pod`
          : `Current request is ${reqMi !== null ? `${Math.round(reqMi)}Mi` : 'missing'} (set >= 128Mi)`,
    },
    {
      id: 'req-lte-lim',
      label: 'requests.memory <= limits.memory',
      passed: reqMi !== null && limMi !== null && reqMi <= limMi,
      detail:
        reqMi !== null && limMi !== null && reqMi <= limMi
          ? 'Valid Kubernetes QoS bounds'
          : 'Memory request cannot exceed memory limit',
    },
  ]);
}

export function validateTrafficSpikeClusterChallenge(state: ClusterSimState): ChallengeValidationResult {
  const summary = getClusterSummary(state);
  const allTargetReady =
    state.pods.length >= 4 &&
    state.pods.every((p) => p.version === 'v2' && p.phase === 'Running' && p.ready);

  return finalize([
    {
      id: 'scaled-up',
      label: 'Scale desiredReplicas to at least 4',
      passed: state.desiredReplicas >= 4,
      detail: `desiredReplicas = ${state.desiredReplicas} (need >= 4)`,
    },
    {
      id: 'zero-alerts',
      label: 'Zero unhealthy / CrashLoopBackOff pods',
      passed: summary.alertCount === 0,
      detail: summary.alertCount === 0 ? 'All pods healthy' : `${summary.alertCount} pod(s) failing`,
    },
    {
      id: 'v2-rolled-out',
      label: 'Complete zero-downtime rollout to api:v2 (4+ Ready)',
      passed: state.targetVersion === 'v2' && allTargetReady,
      detail:
        state.targetVersion === 'v2' && allTargetReady
          ? `${summary.readyCount}/${state.desiredReplicas} api:v2 pods Ready`
          : `Target api:${state.targetVersion} · ${summary.readyCount} Ready`,
    },
  ]);
}

export function validateYamlChallenge(challengeId: string, yaml: string): ChallengeValidationResult {
  switch (challengeId) {
    case 'readiness-probe':
      return validateReadinessProbeChallenge(yaml);
    case 'service-selector':
      return validateServiceSelectorChallenge(yaml);
    case 'pss-restricted':
      return validatePssRestrictedChallenge(yaml);
    case 'oom-limits':
      return validateOomLimitsChallenge(yaml);
    default:
      return finalize([]);
  }
}
