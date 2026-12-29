import type { ClusterSimState, SimPod } from '../types/course';
import {
  deletePodByName,
  drainClusterNode,
  reconcileCluster,
  scaleCluster,
  setClusterImageVersion,
  toggleNodeCordon,
} from './clusterSimulator';

export interface TerminalOutputLine {
  kind: 'stdout' | 'stderr' | 'info' | 'confirm';
  text: string;
}

export interface TerminalExecResult {
  nextState: ClusterSimState;
  lines: TerminalOutputLine[];
  clear?: boolean;
}

export const TERMINAL_COMMANDS = [
  'help',
  'clear',
  'kubectl get pods',
  'kubectl get pods -o wide',
  'kubectl get pods -o yaml',
  'kubectl get pods -n kube-system',
  'kubectl get nodes',
  'kubectl get nodes -o wide',
  'kubectl get deploy',
  'kubectl get svc',
  'kubectl get events',
  'kubectl top pods',
  'kubectl top nodes',
  'kubectl describe pod ',
  'kubectl logs ',
  'kubectl scale deploy/api --replicas=4',
  'kubectl set image deploy/api app=api:v2',
  'kubectl set image deploy/api app=api:v1',
  'kubectl rollout status deploy/api',
  'kubectl rollout undo deploy/api',
  'kubectl apply -f api.yaml',
  'kubectl delete pod ',
  'kubectl cordon ',
  'kubectl uncordon ',
  'kubectl drain ',
] as const;

function pad(text: string, width: number): string {
  return text.length >= width ? text : `${text}${' '.repeat(width - text.length)}`;
}

function findPod(state: ClusterSimState, name: string): SimPod | undefined {
  return state.pods.find((p) => p.name === name || p.name.startsWith(name));
}

function findNode(state: ClusterSimState, name: string) {
  return state.nodes.find((n) => n.name === name || n.id === name || n.name.startsWith(name));
}

function parseNamespaceFlag(cmd: string): { clean: string; namespace: string } {
  let namespace = 'default';
  const clean = cmd
    .replace(/\s+(?:-n|--namespace)(?:=|\s+)(\S+)/i, (_, ns: string) => {
      namespace = ns;
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { clean, namespace };
}

function applyGrepPipe(
  lines: TerminalOutputLine[],
  grepTerm: string,
  caseInsensitive: boolean
): TerminalOutputLine[] {
  if (!grepTerm) return lines;
  const needle = caseInsensitive ? grepTerm.toLowerCase() : grepTerm;
  const matched = lines.filter((line) => {
    const hay = caseInsensitive ? line.text.toLowerCase() : line.text;
    return hay.includes(needle);
  });
  return matched;
}

function formatPodsYaml(state: ClusterSimState, namespace: string): TerminalOutputLine[] {
  const out: TerminalOutputLine[] = [
    { kind: 'info', text: 'apiVersion: v1' },
    { kind: 'info', text: 'kind: List' },
    { kind: 'stdout', text: 'items:' },
  ];
  for (const p of state.pods) {
    const nodeName = state.nodes.find((n) => n.id === p.nodeId)?.name ?? '';
    out.push(
      { kind: 'stdout', text: '  - apiVersion: v1' },
      { kind: 'stdout', text: '    kind: Pod' },
      { kind: 'stdout', text: '    metadata:' },
      { kind: 'stdout', text: `      name: ${p.name}` },
      { kind: 'stdout', text: `      namespace: ${namespace}` },
      { kind: 'stdout', text: '    spec:' },
      { kind: 'stdout', text: `      nodeName: ${nodeName || '""'}` },
      { kind: 'stdout', text: '      containers:' },
      { kind: 'stdout', text: `        - image: ghcr.io/bto/api:${p.version}` },
      { kind: 'stdout', text: '    status:' },
      {
        kind: p.phase === 'OOMKilled' || p.phase === 'CrashLoopBackOff' ? 'stderr' : 'confirm',
        text: `      phase: ${p.phase}`,
      }
    );
  }
  return out;
}

function formatNodesYaml(state: ClusterSimState): TerminalOutputLine[] {
  const out: TerminalOutputLine[] = [
    { kind: 'info', text: 'apiVersion: v1' },
    { kind: 'info', text: 'kind: List' },
    { kind: 'stdout', text: 'items:' },
  ];
  for (const n of state.nodes) {
    out.push(
      { kind: 'stdout', text: '  - apiVersion: v1' },
      { kind: 'stdout', text: '    kind: Node' },
      { kind: 'stdout', text: '    metadata:' },
      { kind: 'stdout', text: `      name: ${n.name}` },
      { kind: 'stdout', text: `      labels: { topology.kubernetes.io/zone: ${n.zone} }` },
      { kind: 'stdout', text: '    spec:' },
      { kind: 'stdout', text: `      unschedulable: ${Boolean(n.cordoned)}` },
      { kind: 'stdout', text: '    status:' },
      {
        kind: n.healthy ? 'confirm' : 'stderr',
        text: `      condition: ${n.healthy ? 'Ready=True' : 'Ready=False'}`,
      }
    );
  }
  return out;
}

export function autocompleteTerminalInput(
  input: string,
  state: ClusterSimState
): string[] {
  const raw = input.trimStart();
  const isAlias = /^k\s+/i.test(raw);
  const trimmed = isAlias ? `kubectl ${raw.slice(2).trimStart()}` : raw;
  const prefixOut = (full: string) => (isAlias ? full.replace(/^kubectl\s+/, 'k ') : full);

  if (!trimmed) {
    return [
      'kubectl get pods',
      'kubectl get nodes',
      'kubectl get events',
      'kubectl top pods',
      'help',
    ];
  }

  // Dynamic pod name completion
  const podMatch = trimmed.match(/^kubectl\s+(describe\s+(?:pod|po)|logs|delete\s+(?:pod|po))\s+(\S*)$/i);
  if (podMatch) {
    const prefix = podMatch[2].toLowerCase();
    const head = `kubectl ${podMatch[1]} `;
    return state.pods
      .filter((p) => p.name.toLowerCase().startsWith(prefix))
      .map((p) => prefixOut(`${head}${p.name}`));
  }

  // Dynamic node name completion
  const nodeMatch = trimmed.match(/^kubectl\s+(cordon|uncordon|drain)\s+(\S*)$/i);
  if (nodeMatch) {
    const prefix = nodeMatch[2].toLowerCase();
    const head = `kubectl ${nodeMatch[1]} `;
    return state.nodes
      .filter((n) => n.role !== 'control-plane' && n.name.toLowerCase().startsWith(prefix))
      .map((n) => prefixOut(`${head}${n.name}`));
  }

  return TERMINAL_COMMANDS.filter((c) => c.toLowerCase().startsWith(trimmed.toLowerCase())).map(
    prefixOut
  );
}

export function executeTerminalCommand(
  rawInput: string,
  state: ClusterSimState
): TerminalExecResult {
  const fullCmd = rawInput.trim();
  if (!fullCmd) {
    return { nextState: state, lines: [] };
  }

  // Handle basic `| grep [-i] <term>` piping
  const pipeParts = fullCmd.split('|');
  const mainCmd = pipeParts[0].trim().replace(/\s+/g, ' ');
  let grepTerm = '';
  let grepCaseInsensitive = false;

  if (pipeParts.length > 1) {
    const pipeStr = pipeParts.slice(1).join('|').trim();
    const grepMatch = pipeStr.match(/^grep\s+(?:(-i)\s+)?["']?([^"']+)["']?$/i);
    if (!grepMatch) {
      return {
        nextState: state,
        lines: [
          {
            kind: 'stderr',
            text: `Unsupported pipe expression: "| ${pipeStr}". Try "| grep <term>" or "| grep -i <term>".`,
          },
        ],
      };
    }
    grepCaseInsensitive = Boolean(grepMatch[1]);
    grepTerm = grepMatch[2].trim();
  }

  const finish = (result: TerminalExecResult): TerminalExecResult => {
    if (!grepTerm || result.clear) return result;
    return {
      ...result,
      lines: applyGrepPipe(result.lines, grepTerm, grepCaseInsensitive),
    };
  };

  if (mainCmd === 'clear') {
    return { nextState: state, lines: [], clear: true };
  }

  if (mainCmd === 'help' || mainCmd === 'kubectl --help' || mainCmd === 'k --help') {
    return finish({
      nextState: state,
      lines: [
        { kind: 'info', text: 'Built to Orchestrate — Interactive kubectl Shell (alias: k)' },
        { kind: 'stdout', text: '  kubectl get pods [-o wide|-o yaml] [-n ns]   List active Pods' },
        { kind: 'stdout', text: '  kubectl get nodes [-o wide|-o yaml]          List cluster Nodes & status' },
        { kind: 'stdout', text: '  kubectl get deploy|svc|events [-o yaml]      Inspect cluster resources' },
        { kind: 'stdout', text: '  kubectl describe pod <name>                  Inspect Pod state & last termination' },
        { kind: 'stdout', text: '  kubectl logs <name>                          Stream container stdout/stderr' },
        { kind: 'stdout', text: '  kubectl scale deploy/api --replicas=<1..6>   Scale desired Deployment replicas' },
        { kind: 'stdout', text: '  kubectl set image deploy/api app=api:v1|v2   Trigger zero-downtime rolling update' },
        { kind: 'stdout', text: '  kubectl rollout status|undo deploy/api       Track or roll back release' },
        { kind: 'stdout', text: '  kubectl apply -f <manifest.yaml>             Apply manifest & reconcile cluster' },
        { kind: 'stdout', text: '  kubectl delete pod <name>                    Delete Pod (triggers self-healing)' },
        { kind: 'stdout', text: '  kubectl cordon|uncordon|drain <node>         Manage node scheduling & eviction' },
        { kind: 'stdout', text: '  kubectl top pods|nodes                       Show live CPU & memory usage' },
        { kind: 'stdout', text: '  ... | grep [-i] <term>                       Filter output lines' },
        { kind: 'stdout', text: '  clear | Ctrl+L | Ctrl+C | Tab                Terminal controls' },
      ],
    });
  }

  // Normalize `k ` alias to `kubectl ` and extract `-n <namespace>`
  const aliased = mainCmd.startsWith('k ') ? `kubectl ${mainCmd.slice(2)}` : mainCmd;
  const { clean: normalized, namespace } = parseNamespaceFlag(aliased);

  // `kubectl get pods`
  if (/^kubectl get (?:pods|pod|po)(\s+-o\s+(?:wide|yaml))?$/i.test(normalized)) {
    const isYaml = /-o\s+yaml/i.test(normalized);
    const isWide = /-o\s+wide/i.test(normalized);

    if (namespace === 'kube-system') {
      const cp = state.nodes.find((n) => n.role === 'control-plane')?.name ?? 'control-plane';
      const sysPods = [
        { name: `coredns-5dd5756b68-9xf2k`, status: 'Running', ip: '10.244.0.2', node: cp },
        { name: `etcd-${cp}`, status: 'Running', ip: '10.0.0.10', node: cp },
        { name: `kube-apiserver-${cp}`, status: 'Running', ip: '10.0.0.10', node: cp },
        { name: `kube-controller-manager`, status: 'Running', ip: '10.0.0.10', node: cp },
        { name: `kube-scheduler-${cp}`, status: 'Running', ip: '10.0.0.10', node: cp },
      ];
      if (isYaml) {
        return finish({
          nextState: state,
          lines: sysPods.flatMap((sp) => [
            { kind: 'stdout' as const, text: `- name: ${sp.name}` },
            { kind: 'stdout' as const, text: `  namespace: kube-system` },
            { kind: 'confirm' as const, text: `  phase: ${sp.status}` },
          ]),
        });
      }
      const header = isWide
        ? `${pad('NAME', 30)}${pad('READY', 7)}${pad('STATUS', 10)}${pad('IP', 14)}NODE`
        : `${pad('NAME', 30)}${pad('READY', 7)}${pad('STATUS', 10)}RESTARTS`;
      return finish({
        nextState: state,
        lines: [
          { kind: 'info', text: header },
          ...sysPods.map((sp) => ({
            kind: 'stdout' as const,
            text: isWide
              ? `${pad(sp.name, 30)}${pad('1/1', 7)}${pad(sp.status, 10)}${pad(sp.ip, 14)}${sp.node}`
              : `${pad(sp.name, 30)}${pad('1/1', 7)}${pad(sp.status, 10)}0`,
          })),
        ],
      });
    }

    if (isYaml) {
      return finish({ nextState: state, lines: formatPodsYaml(state, namespace) });
    }

    if (state.pods.length === 0) {
      return finish({
        nextState: state,
        lines: [{ kind: 'stdout', text: `No resources found in ${namespace} namespace.` }],
      });
    }

    const header = isWide
      ? `${pad('NAME', 18)}${pad('READY', 7)}${pad('STATUS', 18)}${pad('RESTARTS', 10)}${pad('IMAGE', 9)}NODE`
      : `${pad('NAME', 18)}${pad('READY', 7)}${pad('STATUS', 18)}${pad('RESTARTS', 10)}VERSION`;
    const rows = state.pods.map((p) => {
      const node = state.nodes.find((n) => n.id === p.nodeId);
      const ready = p.ready ? '1/1' : '0/1';
      return isWide
        ? `${pad(p.name, 18)}${pad(ready, 7)}${pad(p.phase, 18)}${pad(String(p.restarts), 10)}${pad(`api:${p.version}`, 9)}${node?.name ?? '<none>'}`
        : `${pad(p.name, 18)}${pad(ready, 7)}${pad(p.phase, 18)}${pad(String(p.restarts), 10)}api:${p.version}`;
    });
    return finish({
      nextState: state,
      lines: [
        { kind: 'info', text: header },
        ...rows.map((text, idx) => ({
          kind:
            state.pods[idx].phase === 'OOMKilled' || state.pods[idx].phase === 'CrashLoopBackOff'
              ? ('stderr' as const)
              : ('stdout' as const),
          text,
        })),
      ],
    });
  }

  // `kubectl get nodes`
  if (/^kubectl get (?:nodes|node|no)(\s+-o\s+(?:wide|yaml))?$/i.test(normalized)) {
    const isYaml = /-o\s+yaml/i.test(normalized);
    const isWide = /-o\s+wide/i.test(normalized);
    if (isYaml) {
      return finish({ nextState: state, lines: formatNodesYaml(state) });
    }
    const header = isWide
      ? `${pad('NAME', 23)}${pad('STATUS', 26)}${pad('ROLE', 15)}${pad('INTERNAL-IP', 14)}ZONE`
      : `${pad('NAME', 24)}${pad('STATUS', 28)}${pad('ROLE', 16)}ZONE`;
    const rows = state.nodes.map((n, i) => {
      const status = !n.healthy
        ? 'NotReady'
        : n.cordoned
        ? 'Ready,SchedulingDisabled'
        : 'Ready';
      return isWide
        ? `${pad(n.name, 23)}${pad(status, 26)}${pad(n.role, 15)}${pad(`10.0.0.${10 + i}`, 14)}${n.zone}`
        : `${pad(n.name, 24)}${pad(status, 28)}${pad(n.role, 16)}${n.zone}`;
    });
    return finish({
      nextState: state,
      lines: [
        { kind: 'info', text: header },
        ...rows.map((text, idx) => ({
          kind: state.nodes[idx].healthy ? ('stdout' as const) : ('stderr' as const),
          text,
        })),
      ],
    });
  }

  // `kubectl get deploy`
  if (/^kubectl get (?:deploy|deployments|deployment)(\s+-o\s+yaml)?$/i.test(normalized)) {
    const readyCount = state.pods.filter((p) => p.ready && p.phase === 'Running').length;
    const upToDate = state.pods.filter((p) => p.version === state.targetVersion).length;
    if (/-o\s+yaml/i.test(normalized)) {
      return finish({
        nextState: state,
        lines: [
          { kind: 'info', text: 'apiVersion: apps/v1' },
          { kind: 'info', text: 'kind: Deployment' },
          { kind: 'stdout', text: 'metadata:' },
          { kind: 'stdout', text: '  name: api' },
          { kind: 'stdout', text: `  namespace: ${namespace}` },
          { kind: 'stdout', text: 'spec:' },
          { kind: 'stdout', text: `  replicas: ${state.desiredReplicas}` },
          { kind: 'stdout', text: '  strategy: { type: RollingUpdate, maxSurge: 1, maxUnavailable: 0 }' },
          { kind: 'stdout', text: 'status:' },
          { kind: 'confirm', text: `  readyReplicas: ${readyCount}` },
          { kind: 'stdout', text: `  updatedReplicas: ${upToDate}` },
        ],
      });
    }
    return finish({
      nextState: state,
      lines: [
        { kind: 'info', text: `${pad('NAME', 14)}${pad('READY', 10)}${pad('UP-TO-DATE', 12)}${pad('AVAILABLE', 11)}IMAGES` },
        {
          kind: readyCount >= state.desiredReplicas ? 'stdout' : 'stderr',
          text: `${pad('api', 14)}${pad(`${readyCount}/${state.desiredReplicas}`, 10)}${pad(String(upToDate), 12)}${pad(String(readyCount), 11)}ghcr.io/bto/api:${state.targetVersion}`,
        },
      ],
    });
  }

  // `kubectl get svc`
  if (/^kubectl get (?:svc|services|service)(\s+-o\s+yaml)?$/i.test(normalized)) {
    if (/-o\s+yaml/i.test(normalized)) {
      return finish({
        nextState: state,
        lines: [
          { kind: 'info', text: 'apiVersion: v1' },
          { kind: 'info', text: 'kind: Service' },
          { kind: 'stdout', text: 'metadata:' },
          { kind: 'stdout', text: '  name: api-svc' },
          { kind: 'stdout', text: `  namespace: ${namespace}` },
          { kind: 'stdout', text: 'spec:' },
          { kind: 'stdout', text: '  type: ClusterIP' },
          { kind: 'stdout', text: '  clusterIP: 10.96.42.18' },
          { kind: 'stdout', text: '  ports: [{ port: 80, targetPort: 8080 }]' },
        ],
      });
    }
    return finish({
      nextState: state,
      lines: [
        { kind: 'info', text: `${pad('NAME', 14)}${pad('TYPE', 12)}${pad('CLUSTER-IP', 15)}${pad('PORT(S)', 12)}SELECTOR` },
        { kind: 'stdout', text: `${pad('kubernetes', 14)}${pad('ClusterIP', 12)}${pad('10.96.0.1', 15)}${pad('443/TCP', 12)}<none>` },
        { kind: 'stdout', text: `${pad('api-svc', 14)}${pad('ClusterIP', 12)}${pad('10.96.42.18', 15)}${pad('80/TCP', 12)}app=api` },
      ],
    });
  }

  // `kubectl get events`
  if (/^kubectl get (?:events|event|ev)(\s+-o\s+yaml)?$/i.test(normalized)) {
    if (/-o\s+yaml/i.test(normalized)) {
      return finish({
        nextState: state,
        lines: state.events.slice(0, 6).flatMap((e) => [
          { kind: e.type === 'Warning' ? ('stderr' as const) : ('stdout' as const), text: `- reason: ${e.reason} (${e.type})` },
          { kind: 'stdout' as const, text: `  object: ${e.object}` },
          { kind: 'stdout' as const, text: `  message: "${e.message}"` },
        ]),
      });
    }
    const header = `${pad('TIME', 10)}${pad('TYPE', 9)}${pad('REASON', 21)}${pad('OBJECT', 20)}MESSAGE`;
    const rows = state.events.slice(0, 10).map((e) => ({
      kind: e.type === 'Warning' ? ('stderr' as const) : ('stdout' as const),
      text: `${pad(e.timestamp, 10)}${pad(e.type, 9)}${pad(e.reason, 21)}${pad(e.object, 20)}${e.message}`,
    }));
    return finish({
      nextState: state,
      lines: [{ kind: 'info', text: header }, ...rows],
    });
  }

  // `kubectl top pods`
  if (/^kubectl top (?:pods|pod|po)$/i.test(normalized)) {
    const header = `${pad('NAME', 20)}${pad('CPU(cores)', 12)}MEMORY(bytes)`;
    const rows = state.pods.map((p) => ({
      kind: p.phase === 'OOMKilled' ? ('stderr' as const) : ('stdout' as const),
      text: `${pad(p.name, 20)}${pad(`${p.cpuMillicores}m`, 12)}${p.memoryMi}Mi`,
    }));
    return finish({
      nextState: state,
      lines: [{ kind: 'info', text: header }, ...rows],
    });
  }

  // `kubectl top nodes`
  if (/^kubectl top (?:nodes|node|no)$/i.test(normalized)) {
    const header = `${pad('NAME', 24)}${pad('CPU(cores)', 12)}${pad('CPU%', 8)}${pad('MEMORY', 10)}MEM%`;
    const rows = state.nodes.map((n) => {
      const nodePods = state.pods.filter((p) => p.nodeId === n.id);
      const baseCpu = n.role === 'control-plane' ? 240 : 90;
      const baseMem = n.role === 'control-plane' ? 920 : 480;
      const cpu = n.healthy ? baseCpu + nodePods.reduce((s, p) => s + p.cpuMillicores, 0) : 0;
      const mem = n.healthy ? baseMem + nodePods.reduce((s, p) => s + p.memoryMi, 0) : 0;
      const cpuPct = Math.min(100, Math.round((cpu / Math.max(1, n.cpuCapacity)) * 100));
      const memPct = Math.min(100, Math.round((mem / Math.max(1, n.memCapacityMi)) * 100));
      return {
        kind: n.healthy ? ('stdout' as const) : ('stderr' as const),
        text: `${pad(n.name, 24)}${pad(`${cpu}m`, 12)}${pad(`${cpuPct}%`, 8)}${pad(`${mem}Mi`, 10)}${memPct}%`,
      };
    });
    return finish({
      nextState: state,
      lines: [{ kind: 'info', text: header }, ...rows],
    });
  }

  // `kubectl describe pod <name>`
  const describeMatch = normalized.match(/^kubectl describe (?:pod|po) (\S+)$/i);
  if (describeMatch) {
    const pod = findPod(state, describeMatch[1]);
    if (!pod) {
      return finish({
        nextState: state,
        lines: [{ kind: 'stderr', text: `Error from server (NotFound): pods "${describeMatch[1]}" not found` }],
      });
    }
    const node = state.nodes.find((n) => n.id === pod.nodeId);
    return finish({
      nextState: state,
      lines: [
        { kind: 'stdout', text: `Name:         ${pod.name}` },
        { kind: 'stdout', text: `Namespace:    ${namespace}` },
        { kind: 'stdout', text: `Node:         ${node ? `${node.name} (${node.zone})` : '<none> (Pending)'}` },
        { kind: 'stdout', text: `Status:       ${pod.phase}` },
        { kind: 'stdout', text: `Ready:        ${pod.ready ? 'True' : 'False'}` },
        { kind: 'stdout', text: `Image:        ghcr.io/bto/api:${pod.version}` },
        { kind: 'stdout', text: `Restarts:     ${pod.restarts}` },
        { kind: 'stdout', text: `Usage:        cpu=${pod.cpuMillicores}m  memory=${pod.memoryMi}Mi` },
        ...(pod.phase === 'OOMKilled'
          ? [{ kind: 'stderr' as const, text: 'Last State:   Terminated (Reason: OOMKilled, Exit Code: 137)' }]
          : []),
        ...(pod.phase === 'CrashLoopBackOff'
          ? [{ kind: 'stderr' as const, text: 'Warning:      Liveness probe HTTP /healthz failed (Back-off restarting failed container)' }]
          : []),
      ],
    });
  }

  // `kubectl logs <pod>`
  const logsMatch = normalized.match(/^kubectl logs (\S+)(?:\s+.*)?$/i);
  if (logsMatch) {
    const pod = findPod(state, logsMatch[1]);
    if (!pod) {
      return finish({
        nextState: state,
        lines: [{ kind: 'stderr', text: `Error from server (NotFound): pods "${logsMatch[1]}" not found` }],
      });
    }
    if (pod.phase === 'OOMKilled') {
      return finish({
        nextState: state,
        lines: [
          { kind: 'stdout', text: `[info] starting api:${pod.version} server on :8080` },
          { kind: 'stdout', text: `[warn] heap allocated 488Mi / 512Mi (cgroup memory.max)` },
          { kind: 'stderr', text: `[fatal] killed by Linux OOM killer (SIGKILL, exit code 137)` },
        ],
      });
    }
    if (pod.phase === 'CrashLoopBackOff') {
      return finish({
        nextState: state,
        lines: [
          { kind: 'stdout', text: `[info] starting api:${pod.version} server on :8080` },
          { kind: 'stderr', text: `[error] GET /healthz -> 503 Service Unavailable (db pool exhausted)` },
          { kind: 'stderr', text: `[fatal] exiting with status 1` },
        ],
      });
    }
    return finish({
      nextState: state,
      lines: [
        { kind: 'stdout', text: `[info] api:${pod.version} listening on :8080 (ready=${pod.ready})` },
        { kind: 'stdout', text: `[info] GET /healthz 200 OK (1.2ms)` },
        { kind: 'stdout', text: `[info] rss=${pod.memoryMi}Mi cpu=${pod.cpuMillicores}m restarts=${pod.restarts}` },
      ],
    });
  }

  // `kubectl rollout status|undo deploy/api`
  const rolloutMatch = normalized.match(/^kubectl rollout (status|undo) (?:deployment|deploy)(?:\/|\s+)(\S+)$/i);
  if (rolloutMatch) {
    const action = rolloutMatch[1].toLowerCase();
    if (action === 'status') {
      const readyCount = state.pods.filter((p) => p.ready && p.phase === 'Running').length;
      const staleCount = state.pods.filter((p) => p.version !== state.targetVersion).length;
      return finish({
        nextState: state,
        lines: [
          staleCount === 0 && readyCount >= state.desiredReplicas
            ? {
                kind: 'confirm',
                text: `deployment "api" successfully rolled out (${readyCount}/${state.desiredReplicas} ready, api:${state.targetVersion})`,
              }
            : {
                kind: 'info',
                text: `Waiting for deployment "api" rollout: ${readyCount}/${state.desiredReplicas} ready, ${staleCount} old replica(s) draining...`,
              },
        ],
      });
    }
    const prevVersion: 'v1' | 'v2' = state.targetVersion === 'v2' ? 'v1' : 'v2';
    const nextState = setClusterImageVersion(state, prevVersion);
    return finish({
      nextState,
      lines: [
        {
          kind: 'confirm',
          text: `deployment.apps/api rolled back to api:${prevVersion}`,
        },
      ],
    });
  }

  // `kubectl apply -f <file>`
  const applyMatch = normalized.match(/^kubectl apply -f (\S+)$/i);
  if (applyMatch) {
    const healed = reconcileCluster({ ...state, autoHealEnabled: true });
    return finish({
      nextState: healed,
      lines: [
        { kind: 'confirm', text: `deployment.apps/api configured (applied ${applyMatch[1]})` },
        { kind: 'stdout', text: `service/api-svc unchanged` },
      ],
    });
  }

  // `kubectl scale`
  const scaleMatch = normalized.match(/^kubectl scale (?:deployment|deploy)(?:\/|\s+)api --replicas=(\d+)$/i);
  if (scaleMatch) {
    const raw = Number(scaleMatch[1]);
    const clamped = Math.max(1, Math.min(6, raw));
    const nextState = scaleCluster(state, clamped);
    return finish({
      nextState,
      lines: [
        { kind: 'confirm', text: `deployment.apps/api scaled (desiredReplicas=${clamped})` },
        ...(raw !== clamped
          ? [{ kind: 'info' as const, text: `Note: simulator bounds replicas to 1..6.` }]
          : []),
      ],
    });
  }

  // `kubectl set image`
  const setImgMatch = normalized.match(/^kubectl set image (?:deployment|deploy)(?:\/|\s+)api \S+=api:(v1|v2)$/i);
  if (setImgMatch) {
    const version = setImgMatch[1].toLowerCase() as 'v1' | 'v2';
    const nextState = setClusterImageVersion(state, version);
    return finish({
      nextState,
      lines: [
        {
          kind: 'confirm',
          text: `deployment.apps/api image updated to api:${version} (rolling out with maxSurge=1, maxUnavailable=0)`,
        },
      ],
    });
  }

  // `kubectl delete pod`
  const deleteMatch = normalized.match(/^kubectl delete (?:pod|po) (\S+)$/i);
  if (deleteMatch) {
    const pod = findPod(state, deleteMatch[1]);
    if (!pod) {
      return finish({
        nextState: state,
        lines: [{ kind: 'stderr', text: `Error from server (NotFound): pods "${deleteMatch[1]}" not found` }],
      });
    }
    const { state: nextState, deletedName } = deletePodByName(state, pod.name);
    return finish({
      nextState,
      lines: [
        {
          kind: 'confirm',
          text: `pod "${deletedName}" deleted — ReplicaSet controller reconciling replacement.`,
        },
      ],
    });
  }

  // `kubectl cordon|uncordon`
  const cordonMatch = normalized.match(/^kubectl (cordon|uncordon) (\S+)$/i);
  if (cordonMatch) {
    const action = cordonMatch[1].toLowerCase();
    const node = findNode(state, cordonMatch[2]);
    if (!node) {
      return finish({
        nextState: state,
        lines: [{ kind: 'stderr', text: `Error from server (NotFound): nodes "${cordonMatch[2]}" not found` }],
      });
    }
    if (node.role === 'control-plane') {
      return finish({
        nextState: state,
        lines: [{ kind: 'stderr', text: `Refusing to ${action} control-plane node "${node.name}".` }],
      });
    }
    const nextState = toggleNodeCordon(state, node.id, action === 'cordon');
    return finish({
      nextState,
      lines: [
        {
          kind: 'confirm',
          text: `node/${node.name} ${action === 'cordon' ? 'cordoned (SchedulingDisabled)' : 'uncordoned (Schedulable)'}`,
        },
      ],
    });
  }

  // `kubectl drain`
  const drainMatch = normalized.match(/^kubectl drain (\S+)(?:\s+.*)?$/i);
  if (drainMatch) {
    const node = findNode(state, drainMatch[1]);
    if (!node) {
      return finish({
        nextState: state,
        lines: [{ kind: 'stderr', text: `Error from server (NotFound): nodes "${drainMatch[1]}" not found` }],
      });
    }
    if (node.role === 'control-plane') {
      return finish({
        nextState: state,
        lines: [{ kind: 'stderr', text: `Refusing to drain control-plane node "${node.name}".` }],
      });
    }
    const { state: nextState, evictedCount, nodeName } = drainClusterNode(state, node.id);
    return finish({
      nextState,
      lines: [
        { kind: 'info', text: `node/${nodeName} cordoned` },
        { kind: 'confirm', text: `evicting ${evictedCount} pod(s) from ${nodeName} -> rescheduled onto healthy workers` },
        { kind: 'confirm', text: `node/${nodeName} drained` },
      ],
    });
  }

  return finish({
    nextState: state,
    lines: [
      { kind: 'stderr', text: `Unknown command: "${mainCmd}". Type "help" for supported kubectl commands.` },
    ],
  });
}
