export interface DiagnosticBranch {
  id: string;
  check: string;
  command: string;
  ifFound: string;
  fix: string;
}

export interface DiagnosticSymptom {
  id: string;
  symptom: string;
  severity: 'critical' | 'high' | 'medium';
  summary: string;
  firstCommand: string;
  branches: DiagnosticBranch[];
}

export const DIAGNOSTIC_RUNBOOKS: DiagnosticSymptom[] = [
  {
    id: 'pod-pending',
    symptom: 'Pod Pending',
    severity: 'high',
    summary: 'Scheduler could not bind the Pod to any healthy worker node.',
    firstCommand: 'kubectl describe pod <pod> | sed -n "/Events:/,\\$p"',
    branches: [
      {
        id: 'pending-resources',
        check: 'Insufficient cpu / memory',
        command: 'kubectl describe nodes | grep -A 6 "Allocated resources"',
        ifFound: 'Requested CPU/RAM exceeds free allocatable capacity on all nodes.',
        fix: 'Lower oversized requests, add worker nodes, or check ResourceQuota limits.',
      },
      {
        id: 'pending-taints',
        check: 'Untolerated taint',
        command: 'kubectl get nodes -o custom-columns=NAME:.metadata.name,TAINTS:.spec.taints',
        ifFound: 'Nodes carry NoSchedule / NoExecute taints missing from pod.spec.tolerations.',
        fix: 'Add matching tolerations or verify node pool labels & nodeSelector.',
      },
      {
        id: 'pending-pvc',
        check: 'PersistentVolumeClaim unbound',
        command: 'kubectl get pvc -A && kubectl describe pvc <name>',
        ifFound: 'WaitForFirstConsumer or missing StorageClass blocks binding.',
        fix: 'Ensure StorageClass exists, CSI provisioner is healthy, and volume zone matches node zone.',
      },
    ],
  },
  {
    id: 'crashloop',
    symptom: 'CrashLoopBackOff',
    severity: 'critical',
    summary: 'Container starts, exits non-zero, and kubelet backs off exponentially (10s → 20s → 40s → 5m).',
    firstCommand: 'kubectl logs <pod> --previous --tail=60',
    branches: [
      {
        id: 'clb-config',
        check: 'Missing env / ConfigMap / Secret',
        command: 'kubectl describe pod <pod> | grep -E "Exit Code|Reason|Message"',
        ifFound: 'Exit code 1 or 2 with missing config file, bad connection string, or permission denied.',
        fix: 'Validate ConfigMap/Secret keys and verify mounted paths match container args.',
      },
      {
        id: 'clb-probe',
        check: 'LivenessProbe killing slow startup',
        command: 'kubectl get events --field-selector reason=Unhealthy',
        ifFound: 'Liveness probe kills container before JVM/Go/Node warm-up finishes.',
        fix: 'Add a startupProbe with failureThreshold × periodSeconds covering worst-case boot time.',
      },
      {
        id: 'clb-oom',
        check: 'Exit Code 137 (SIGKILL)',
        command: 'kubectl get pod <pod> -o jsonpath="{.status.containerStatuses[*].lastState}"',
        ifFound: 'Container hit cgroup memory.max (OOMKilled) or missed terminationGracePeriodSeconds.',
        fix: 'Right-size limits.memory, profile heap growth, or handle SIGTERM gracefully.',
      },
    ],
  },
  {
    id: 'oomkilled',
    symptom: 'OOMKilled (Exit 137)',
    severity: 'critical',
    summary: 'Linux kernel cgroup OOM killer terminated the container process with SIGKILL (128+9=137).',
    firstCommand: 'dmesg -T | grep -iE "killed process|oom-kill" | tail -n 10',
    branches: [
      {
        id: 'oom-runtime',
        check: 'App heap unaware of cgroup limit',
        command: 'kubectl exec <pod> -- cat /sys/fs/cgroup/memory.max',
        ifFound: 'Runtime allocates for full host RAM instead of container cgroup limit.',
        fix: 'Set GOMEMLIMIT / NODE_OPTIONS=--max-old-space-size / JVM -XX:MaxRAMPercentage=75.',
      },
      {
        id: 'oom-spike',
        check: 'Burst traffic memory spike',
        command: 'kubectl top pod <pod> --containers',
        ifFound: 'RSS climbs near limits.memory during batch jobs or GC.',
        fix: 'Increase memory limit with 25-40% headroom and set request close to steady-state RSS.',
      },
    ],
  },
  {
    id: 'service-503',
    symptom: 'Service 503 / No Endpoints',
    severity: 'critical',
    summary: 'ClusterIP or Ingress has zero healthy backend EndpointSlices.',
    firstCommand: 'kubectl get endpointslice -l kubernetes.io/service-name=<svc>',
    branches: [
      {
        id: 'svc-selector',
        check: 'Selector label mismatch',
        command: 'kubectl get svc <svc> -o jsonpath="{.spec.selector}" && echo',
        ifFound: 'Zero Pods match the Service selector labels.',
        fix: 'Align Service spec.selector with Deployment spec.template.metadata.labels.',
      },
      {
        id: 'svc-readiness',
        check: 'Pods Running but 0/1 Ready',
        command: 'kubectl get pods -l app=<app> -o wide',
        ifFound: 'ReadinessProbe failing keeps healthy-looking Pods out of EndpointSlice.',
        fix: 'Verify readinessProbe port and path match containerPort and health handler.',
      },
      {
        id: 'svc-port',
        check: 'targetPort mismatch',
        command: 'kubectl exec <pod> -- ss -tlnp',
        ifFound: 'App listens on :8080 (or localhost only) while Service forwards to :3000.',
        fix: 'Bind server to 0.0.0.0 and align Service targetPort with containerPort.',
      },
    ],
  },
  {
    id: 'dns-timeout',
    symptom: 'DNS Timeout / SERVFAIL',
    severity: 'high',
    summary: 'Pods fail resolving internal service names or external HTTPS APIs.',
    firstCommand: 'kubectl exec <pod> -- cat /etc/resolv.conf',
    branches: [
      {
        id: 'dns-netpol',
        check: 'NetworkPolicy blocks UDP/TCP 53',
        command: 'kubectl get netpol -A',
        ifFound: 'Default-deny Egress policy drops DNS packets silently.',
        fix: 'Add explicit egress allow rule for UDP & TCP 53 to k8s-app: kube-dns in kube-system.',
      },
      {
        id: 'dns-coredns',
        check: 'CoreDNS Pods overloaded or CrashLooping',
        command: 'kubectl -n kube-system get pods -l k8s-app=kube-dns',
        ifFound: 'High ndots:5 amplification or saturated CoreDNS replicas.',
        fix: 'Scale CoreDNS, deploy NodeLocal DNSCache, or use trailing dot for external FQDNs.',
      },
    ],
  },
  {
    id: 'high-p99',
    symptom: 'High P99 Latency',
    severity: 'medium',
    summary: 'Average latency looks healthy while tail requests stall or time out.',
    firstCommand: 'kubectl exec <pod> -- cat /sys/fs/cgroup/cpu.stat',
    branches: [
      {
        id: 'p99-cfs',
        check: 'CFS CPU throttling (nr_throttled climbing)',
        command: 'kubectl exec <pod> -- awk "/nr_throttled|throttled_usec/" /sys/fs/cgroup/cpu.stat',
        ifFound: 'Container hits limits.cpu every 100ms CFS quota period.',
        fix: 'Raise or remove limits.cpu while keeping requests.cpu accurate for scheduling.',
      },
      {
        id: 'p99-conntrack',
        check: 'Node conntrack / ephemeral port exhaustion',
        command: 'sysctl net.netfilter.nf_conntrack_count net.netfilter.nf_conntrack_max',
        ifFound: 'conntrack table nears max; kernel drops new TCP SYNs.',
        fix: 'Enable HTTP keep-alive connection pooling, tune nf_conntrack_max, or adopt eBPF.',
      },
    ],
  },
];

export type QosClass = 'Guaranteed' | 'Burstable' | 'BestEffort';

export interface QosInput {
  reqCpu: string;
  reqMem: string;
  limCpu: string;
  limMem: string;
}

export interface QosResult {
  qosClass: QosClass;
  evictionPriority: string;
  summary: string;
  oomScoreAdj: string;
}

function parseNum(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function calculateK8sQos(input: QosInput): QosResult {
  const rCpu = parseNum(input.reqCpu);
  const rMem = parseNum(input.reqMem);
  const lCpu = parseNum(input.limCpu);
  const lMem = parseNum(input.limMem);

  if (!rCpu && !rMem && !lCpu && !lMem) {
    return {
      qosClass: 'BestEffort',
      evictionPriority: 'Evicted FIRST under node memory pressure',
      summary: 'No CPU or memory requests/limits set. Zero guaranteed scheduling reservation.',
      oomScoreAdj: '1000',
    };
  }

  if (rCpu && rMem && lCpu && lMem && rCpu === lCpu && rMem === lMem) {
    return {
      qosClass: 'Guaranteed',
      evictionPriority: 'Evicted LAST (highest protection)',
      summary: 'Every container specifies equal CPU and memory requests and limits.',
      oomScoreAdj: '-997',
    };
  }

  return {
    qosClass: 'Burstable',
    evictionPriority: 'Evicted AFTER BestEffort, BEFORE Guaranteed',
    summary: 'At least one request or limit is set, and requests do not strictly equal limits.',
    oomScoreAdj: '2 to 999 (scales inversely with memory request)',
  };
}

export interface PodCidrResult {
  cidr: number;
  totalIps: number;
  usablePodIps: number;
  recommendedMaxPods: number;
  nodesInSlash16: number;
}

export function calculatePodCidrCapacity(cidr: number): PodCidrResult {
  const clamped = Math.max(20, Math.min(28, Math.round(cidr)));
  const totalIps = Math.pow(2, 32 - clamped);
  // Reserve network + gateway + broadcast addresses
  const usablePodIps = Math.max(0, totalIps - 2);
  // Kubernetes recommends keeping ~2x headroom for surge/terminating pods
  const recommendedMaxPods = Math.floor(usablePodIps / 2);
  const nodesInSlash16 = Math.floor(65536 / totalIps);

  return {
    cidr: clamped,
    totalIps,
    usablePodIps,
    recommendedMaxPods,
    nodesInSlash16,
  };
}
