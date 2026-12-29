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

function parseCpuToMillicores(raw: string): number | null {
  const clean = raw.trim().replace(/^["']|["']$/g, '');
  const m = clean.match(/^(\d+(?:\.\d+)?)(m)?$/i);
  if (!m) return null;
  const val = Number(m[1]);
  return m[2] ? val : val * 1000;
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
    passed: passedCount === checks.length && checks.length > 0,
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
  const depApp = templateBlock.match(/app:\s*["']?([^\s"']+)["']?/)?.[1] ?? '';
  const containerPort = Number(depDoc.match(/containerPort:\s*(\d+)/)?.[1] ?? 8080);
  const svcSelectorBlock = extractBlockAfter(svcDoc, /^\s*selector:\s*$/);
  const svcApp = svcSelectorBlock.match(/app:\s*["']?([^\s"']+)["']?/)?.[1] ?? '';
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
    { id: 'non-root', label: 'runAsNonRoot: true', passed: runAsNonRootOk, detail: runAsNonRootOk ? 'UID 0 blocked' : 'Set runAsNonRoot: true' },
    { id: 'no-priv-esc', label: 'allowPrivilegeEscalation: false', passed: noPrivEscOk, detail: noPrivEscOk ? 'setuid blocked' : 'Set allowPrivilegeEscalation: false' },
    { id: 'seccomp', label: 'seccompProfile.type: RuntimeDefault', passed: seccompOk, detail: seccompOk ? 'Syscall filter active' : 'Add seccompProfile RuntimeDefault' },
    { id: 'drop-all', label: 'capabilities.drop: ["ALL"]', passed: dropAllOk, detail: dropAllOk ? 'All caps dropped' : 'Drop ALL capabilities' },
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
    { id: 'limit-safe', label: 'limits.memory is at least 256Mi', passed: limMi !== null && limMi >= 256, detail: limMi !== null && limMi >= 256 ? `${Math.round(limMi)}Mi limit set` : 'Increase limits.memory >= 256Mi' },
    { id: 'req-set', label: 'requests.memory is at least 128Mi', passed: reqMi !== null && reqMi >= 128, detail: reqMi !== null && reqMi >= 128 ? `${Math.round(reqMi)}Mi request set` : 'Set requests.memory >= 128Mi' },
    { id: 'req-lte-lim', label: 'requests.memory <= limits.memory', passed: reqMi !== null && limMi !== null && reqMi <= limMi, detail: reqMi !== null && limMi !== null && reqMi <= limMi ? 'Valid bounds' : 'Request cannot exceed limit' },
  ]);
}

function validateOomVsCpuThrottle(yaml: string): ChallengeValidationResult {
  const reqBlock = extractBlockAfter(yaml, /^\s*requests:\s*$/);
  const limBlock = extractBlockAfter(yaml, /^\s*limits:\s*$/);
  const limMi = limBlock.match(/memory:\s*["']?([^\s"']+)["']?/)?.[1];
  const reqCpu = reqBlock.match(/cpu:\s*["']?([^\s"']+)["']?/)?.[1];
  const limCpu = limBlock.match(/cpu:\s*["']?([^\s"']+)["']?/)?.[1];
  const limMiNum = limMi ? parseMemoryToMi(limMi) : null;
  const reqCpuNum = reqCpu ? parseCpuToMillicores(reqCpu) : null;
  const limCpuNum = limCpu ? parseCpuToMillicores(limCpu) : null;

  return finalize([
    { id: 'mem-headroom', label: 'limits.memory >= 512Mi', passed: limMiNum !== null && limMiNum >= 512, detail: limMiNum !== null ? `Memory limit: ${Math.round(limMiNum)}Mi` : 'Missing limits.memory' },
    { id: 'cpu-req', label: 'requests.cpu >= 250m', passed: reqCpuNum !== null && reqCpuNum >= 250, detail: reqCpuNum !== null ? `CPU request: ${Math.round(reqCpuNum)}m` : 'Set requests.cpu >= 250m' },
    { id: 'no-throttle', label: 'limits.cpu removed or >= 1000m (stop CFS throttling)', passed: limCpuNum === null || limCpuNum >= 1000, detail: limCpuNum === null ? 'No CPU CFS cap (burst-friendly)' : limCpuNum >= 1000 ? `CPU limit: ${Math.round(limCpuNum)}m` : `CPU limit ${Math.round(limCpuNum)}m still throttles GC` },
  ]);
}

function validatePdbBlockingDrain(yaml: string): ChallengeValidationResult {
  const docs = yaml.split(/^\s*---\s*$/m);
  const depDoc = docs.find((d) => /kind:\s*Deployment/i.test(d)) ?? '';
  const pdbDoc = docs.find((d) => /kind:\s*PodDisruptionBudget/i.test(d)) ?? '';
  const replicas = Number(depDoc.match(/replicas:\s*(\d+)/)?.[1] ?? 0);
  const hasMaxUnavailable = /maxUnavailable:\s*[1-9]\d*/.test(pdbDoc) || /maxUnavailable:\s*["']?\d+%["']?/.test(pdbDoc);
  const minAvail = Number(pdbDoc.match(/minAvailable:\s*(\d+)/)?.[1] ?? -1);
  const drainAllowed = hasMaxUnavailable || (minAvail >= 0 && replicas > minAvail);

  return finalize([
    { id: 'ha-replicas', label: 'Deployment has replicas >= 2', passed: replicas >= 2, detail: `replicas = ${replicas} (need >= 2 for HA drain)` },
    { id: 'pdb-allows', label: 'PDB allows at least 1 voluntary eviction', passed: drainAllowed, detail: drainAllowed ? 'Node drain can proceed safely' : `replicas=${replicas} with minAvailable=${minAvail} blocks drain` },
  ]);
}

function validateNetpolDnsBreak(yaml: string): ChallengeValidationResult {
  const hasEgress = /policyTypes:[\s\S]*?-\s*Egress/.test(yaml);
  const hasUdp53 = /protocol:\s*UDP[\s\S]{0,80}port:\s*53|port:\s*53[\s\S]{0,80}protocol:\s*UDP/i.test(yaml);
  const hasTcp53 = /protocol:\s*TCP[\s\S]{0,80}port:\s*53|port:\s*53[\s\S]{0,80}protocol:\s*TCP/i.test(yaml);
  const targetsDns = /kube-dns|coredns/i.test(yaml);

  return finalize([
    { id: 'egress-mode', label: 'Egress NetworkPolicy stays active', passed: hasEgress, detail: hasEgress ? 'Default-deny posture preserved' : 'Keep policyTypes: [Egress]' },
    { id: 'udp-53', label: 'Permit UDP port 53', passed: hasUdp53, detail: hasUdp53 ? 'Standard DNS queries allowed' : 'Add protocol: UDP, port: 53' },
    { id: 'tcp-53', label: 'Permit TCP port 53', passed: hasTcp53, detail: hasTcp53 ? 'Large DNS/zone transfers allowed' : 'Add protocol: TCP, port: 53' },
    { id: 'scoped-dns', label: 'Scoped to kube-dns', passed: targetsDns, detail: targetsDns ? 'Egress limited to CoreDNS pods' : 'Add podSelector matching k8s-app: kube-dns' },
  ]);
}

function validateTaintTopologyPending(yaml: string): ChallengeValidationResult {
  const hasTolerations = /tolerations:/.test(yaml);
  const matchesKey = /key:\s*["']?workload["']?/.test(yaml);
  const matchesVal = /value:\s*["']?critical["']?/.test(yaml);
  const matchesEffect = /effect:\s*["']?NoSchedule["']?/.test(yaml);
  const softSpread = /whenUnsatisfiable:\s*ScheduleAnyway/.test(yaml);

  return finalize([
    { id: 'toleration-key', label: 'Toleration matches workload=critical:NoSchedule', passed: hasTolerations && matchesKey && matchesVal && matchesEffect, detail: hasTolerations && matchesKey && matchesVal && matchesEffect ? 'Pods can schedule onto critical nodes' : 'Add toleration for key workload, value critical, effect NoSchedule' },
    { id: 'spread-ok', label: 'Topology spread uses ScheduleAnyway', passed: softSpread, detail: softSpread ? 'Scheduler balances zones without deadlocking' : 'Change whenUnsatisfiable to ScheduleAnyway' },
  ]);
}

function validateImagePullSecret(yaml: string): ChallengeValidationResult {
  const hasPullSecret = /imagePullSecrets:[\s\S]*?name:\s*["']?ghcr-creds["']?/.test(yaml);
  const notLatest = /image:\s*\S+:(?!latest\b)[A-Za-z0-9._-]+/.test(yaml);

  return finalize([
    { id: 'pull-secret', label: 'imagePullSecrets references ghcr-creds', passed: hasPullSecret, detail: hasPullSecret ? 'Registry credentials attached' : 'Add imagePullSecrets: [{ name: ghcr-creds }]' },
    { id: 'pinned-tag', label: 'Image uses an explicit pinned tag (not :latest)', passed: notLatest, detail: notLatest ? 'Immutable version tag detected' : 'Replace :latest with a pinned tag like :v2.1.0' },
  ]);
}

function validateRbacLeastPrivilege(yaml: string): ChallengeValidationResult {
  const noWildcardRes = !/resources:\s*\[[^\]]*"\*"[^\]]*\]/.test(yaml) && !/resources:\s*\n\s*-\s*["']?\*["']?/.test(yaml);
  const noWildcardVerb = !/verbs:\s*\[[^\]]*"\*"[^\]]*\]/.test(yaml) && !/verbs:\s*\n\s*-\s*["']?\*["']?/.test(yaml);
  const noExec = !/pods\/exec/.test(yaml);
  const noSecrets = !/["']?secrets["']?/.test(yaml);
  const hasGetList = /\bget\b/.test(yaml) && /\blist\b/.test(yaml);

  return finalize([
    { id: 'no-wildcard', label: 'No wildcard "*" in resources or verbs', passed: noWildcardRes && noWildcardVerb, detail: noWildcardRes && noWildcardVerb ? 'Wildcards removed' : 'Remove "*" from resources and verbs' },
    { id: 'no-exec', label: 'Remove pods/exec subresource', passed: noExec, detail: noExec ? 'Interactive shell exec blocked' : 'Remove "pods/exec"' },
    { id: 'no-secrets', label: 'Remove secrets read access', passed: noSecrets, detail: noSecrets ? 'Secrets isolated' : 'Remove "secrets"' },
    { id: 'read-only', label: 'Keep read-only verbs (get, list)', passed: hasGetList, detail: hasGetList ? 'Minimal CI read access preserved' : 'Include "get" and "list"' },
  ]);
}

function validatePssReadonlyFs(yaml: string): ChallengeValidationResult {
  const roFs = /readOnlyRootFilesystem:\s*true\b/.test(yaml);
  const hasEmptyDir = /emptyDir:\s*\{\s*\}/.test(yaml);
  const mountsTmp = /mountPath:\s*["']?\/tmp["']?/.test(yaml);
  const nonRoot = /runAsNonRoot:\s*true\b/.test(yaml);

  return finalize([
    { id: 'ro-fs', label: 'readOnlyRootFilesystem: true', passed: roFs, detail: roFs ? 'Container root filesystem immutable' : 'Set readOnlyRootFilesystem: true' },
    { id: 'tmp-mount', label: 'Writable emptyDir mounted at /tmp', passed: hasEmptyDir && mountsTmp, detail: hasEmptyDir && mountsTmp ? 'Scratch writes isolated to /tmp' : 'Add emptyDir volume mounted at /tmp' },
    { id: 'non-root', label: 'runAsNonRoot: true preserved', passed: nonRoot, detail: nonRoot ? 'Running non-root' : 'Keep runAsNonRoot: true' },
  ]);
}

function validateHpaMissingRequests(yaml: string): ChallengeValidationResult {
  const reqBlock = extractBlockAfter(yaml, /^\s*requests:\s*$/);
  const reqCpu = reqBlock.match(/cpu:\s*["']?([^\s"']+)["']?/)?.[1];
  const cpuM = reqCpu ? parseCpuToMillicores(reqCpu) : null;
  const maxReplicas = Number(yaml.match(/maxReplicas:\s*(\d+)/)?.[1] ?? 0);

  return finalize([
    { id: 'cpu-request', label: 'resources.requests.cpu defined (>= 100m)', passed: cpuM !== null && cpuM >= 100, detail: cpuM !== null ? `requests.cpu = ${Math.round(cpuM)}m` : 'Add resources.requests.cpu so HPA can calculate %' },
    { id: 'max-replicas', label: 'HPA maxReplicas >= 6', passed: maxReplicas >= 6, detail: `maxReplicas = ${maxReplicas} (set >= 6 for spike headroom)` },
  ]);
}

function validateIngress502Mismatch(yaml: string): ChallengeValidationResult {
  const docs = yaml.split(/^\s*---\s*$/m);
  const svcDoc = docs.find((d) => /kind:\s*Service/i.test(d)) ?? '';
  const ingDoc = docs.find((d) => /kind:\s*Ingress/i.test(d)) ?? '';
  const svcName = svcDoc.match(/name:\s*["']?([^\s"']+)["']?/)?.[1] ?? '';
  const svcPort = Number(svcDoc.match(/port:\s*(\d+)/)?.[1] ?? 80);
  const ingSvcName = ingDoc.match(/backend:[\s\S]*?name:\s*["']?([^\s"']+)["']?/)?.[1] ?? '';
  const ingPort = Number(ingDoc.match(/port:\s*\n\s*number:\s*(\d+)/)?.[1] ?? 0);
  const pathPrefix = /pathType:\s*Prefix/.test(ingDoc);

  return finalize([
    { id: 'path-prefix', label: 'pathType set to Prefix', passed: pathPrefix, detail: pathPrefix ? 'Subpaths match /v1/users/*' : 'Change pathType from Exact to Prefix' },
    { id: 'svc-name', label: `Backend service matches "${svcName || 'users-svc'}"`, passed: Boolean(svcName && ingSvcName === svcName), detail: ingSvcName === svcName ? `Routed to ${ingSvcName}` : `Points to "${ingSvcName}" instead of "${svcName}"` },
    { id: 'svc-port', label: `Backend port matches Service port (${svcPort})`, passed: ingPort === svcPort, detail: ingPort === svcPort ? `Port ${ingPort} matches` : `Points to port ${ingPort} instead of ${svcPort}` },
  ]);
}

function validateStatefulSetHeadless(yaml: string): ChallengeValidationResult {
  const docs = yaml.split(/^\s*---\s*$/m);
  const svcDoc = docs.find((d) => /kind:\s*Service/i.test(d)) ?? '';
  const stsDoc = docs.find((d) => /kind:\s*StatefulSet/i.test(d)) ?? '';
  const svcName = svcDoc.match(/name:\s*["']?([^\s"']+)["']?/)?.[1] ?? '';
  const isHeadless = /clusterIP:\s*None\b/i.test(svcDoc);
  const stsSvcName = stsDoc.match(/serviceName:\s*["']?([^\s"']+)["']?/)?.[1] ?? '';

  return finalize([
    { id: 'headless', label: 'Service sets clusterIP: None', passed: isHeadless, detail: isHeadless ? 'Direct per-pod DNS A records enabled' : 'Add clusterIP: None to the Service spec' },
    { id: 'match-name', label: `StatefulSet serviceName matches "${svcName || 'postgres-hs'}"`, passed: Boolean(svcName && stsSvcName === svcName), detail: stsSvcName === svcName ? 'Stable DNS postgres-0.postgres-hs active' : `serviceName is "${stsSvcName}" (expected "${svcName}")` },
  ]);
}

export function validateTrafficSpikeClusterChallenge(state: ClusterSimState): ChallengeValidationResult {
  const summary = getClusterSummary(state);
  const allTargetReady =
    state.pods.length >= 4 &&
    state.pods.every((p) => p.version === 'v2' && p.phase === 'Running' && p.ready);

  return finalize([
    { id: 'scaled-up', label: 'Scale desiredReplicas to at least 4', passed: state.desiredReplicas >= 4, detail: `desiredReplicas = ${state.desiredReplicas} (need >= 4)` },
    { id: 'zero-alerts', label: 'Zero unhealthy / CrashLoopBackOff pods', passed: summary.alertCount === 0, detail: summary.alertCount === 0 ? 'All pods healthy' : `${summary.alertCount} pod(s) failing` },
    { id: 'v2-rolled-out', label: 'Complete zero-downtime rollout to api:v2 (4+ Ready)', passed: state.targetVersion === 'v2' && allTargetReady, detail: state.targetVersion === 'v2' && allTargetReady ? `${summary.readyCount}/${state.desiredReplicas} api:v2 pods Ready` : `Target api:${state.targetVersion} · ${summary.readyCount} Ready` },
  ]);
}

export function validateYamlChallenge(challengeId: string, yaml: string): ChallengeValidationResult {
  switch (challengeId) {
    case 'readiness-probe': return validateReadinessProbeChallenge(yaml);
    case 'service-selector': return validateServiceSelectorChallenge(yaml);
    case 'pss-restricted': return validatePssRestrictedChallenge(yaml);
    case 'oom-limits': return validateOomLimitsChallenge(yaml);
    case 'oom-vs-cpu-throttle': return validateOomVsCpuThrottle(yaml);
    case 'pdb-blocking-drain': return validatePdbBlockingDrain(yaml);
    case 'netpol-dns-break': return validateNetpolDnsBreak(yaml);
    case 'taint-topology-pending': return validateTaintTopologyPending(yaml);
    case 'imagepull-secret': return validateImagePullSecret(yaml);
    case 'rbac-least-privilege': return validateRbacLeastPrivilege(yaml);
    case 'pss-readonly-fs': return validatePssReadonlyFs(yaml);
    case 'hpa-missing-requests': return validateHpaMissingRequests(yaml);
    case 'ingress-502-mismatch': return validateIngress502Mismatch(yaml);
    case 'statefulset-headless-dns': return validateStatefulSetHeadless(yaml);
    default: return finalize([]);
  }
}
