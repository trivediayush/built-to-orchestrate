import type { Lesson } from '../types/course';
import { buildLinearSteps } from '../logic/linearScene';

export const LESSONS_PLATFORM_V2: Lesson[] = [
  // =========================================================================
  // NEW LESSON IN MODULE 11: eBPF Internals: XDP, TC, Socket & Tracepoints
  // =========================================================================
  {
    id: 'ebpf-internals-xdp-tc',
    moduleId: 'mod-09-troubleshooting',
    orderInModule: 4,
    title: 'eBPF Internals: XDP, TC, Socket & Tracepoints',
    subtitle:
      'See how verified bytecode runs safely inside the Linux kernel to replace O(N) iptables chains, eliminate sidecar proxies, and power Cilium, Hubble & Falco.',
    durationMin: 12,
    level: 'Advanced',
    examTag: 'CKS',
    interviewTag: true,
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Why eBPF verifier checks prevent kernel crashes and infinite loops before JIT compilation',
      'How XDP drops DDoS traffic at the NIC driver layer before sk_buff allocation',
      'How TC (Traffic Control) & socket-level connect() hooks replace iptables and sidecars',
      'How Tracepoints & ring buffers feed zero-overhead telemetry to Hubble and Falco',
    ],
    checkQuestion: {
      question: 'Which eBPF hook drops volumetric DDoS packets earliest, BEFORE the Linux kernel even allocates an sk_buff structure?',
      options: ['iptables INPUT chain', 'XDP (eXpress Data Path)', 'TC egress hook', 'Envoy sidecar proxy'],
      correctIndex: 1,
      explanation: 'XDP runs directly inside the NIC driver RX ring before sk_buff memory allocation, letting nodes drop tens of millions of packets per second per core.',
    },
    steps: buildLinearSteps([
      {
        id: 'ebpf-1',
        shortLabel: 'Legacy iptables Cost',
        category: 'Problem',
        title: '10,000 Services = 50,000 sequential iptables rules on every packet',
        paragraphs: [
          'Traditional `kube-proxy` iptables mode chains rules linearly (**O(N)**). Adding a single Pod triggers a full atomic table rewrite and stalls packet forwarding under high churn.',
        ],
        codeSnippet: 'iptables-save | wc -l\n# Often > 40,000 rules on large production nodes!\n# Every Service update rewrites the entire table.',
        productionGotcha: 'On 1,000+ node clusters, kube-proxy iptables sync loops spike CPU to 100% and cause random 50-300ms tail latency during autoscaling events.',
        verifyCommand: 'sudo iptables-save -t nat | grep KUBE-SVC | wc -l',
        underTheHood: 'iptables evaluates netfilter linked lists sequentially inside kernel softirq context; rule updates take global xtables mutex locks via setsockopt(IPT_SO_SET_REPLACE).',
        metrics: [
          { label: 'Lookup Cost', value: 'O(N) Linear', tone: 'alert' },
          { label: 'Sidecar Hops', value: '4× TCP/IP traversals' },
        ],
        addNodes: [
          { id: 'nic', label: 'NIC Driver (eth0)', sublabel: 'RX ring buffer', x: 135, y: 245, shape: 'platform', accent: 'cream', highlighted: true },
          { id: 'ipt', label: 'iptables Chain', sublabel: 'O(N) linear scan', x: 405, y: 245, shape: 'hex', accent: 'alert', status: 'alert', statusLabel: 'Mutex Stall', highlighted: true },
          { id: 'pod', label: 'App Pod', sublabel: ':8080 container', x: 675, y: 245, shape: 'pod', accent: 'plum' },
        ],
        addEdges: [
          { id: 'e-n-i', from: 'nic', to: 'ipt', label: 'sk_buff alloc', kind: 'data', animated: true, sequenceOrder: 1 },
          { id: 'e-i-p', from: 'ipt', to: 'pod', label: 'slow scan', kind: 'alert', animated: true, sequenceOrder: 2 },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ebpf-2',
        shortLabel: 'Verifier + JIT',
        category: 'Internals',
        title: 'eBPF Verifier proves safety, then JIT compiles bytecode to native CPU instructions',
        paragraphs: [
          'User-space loaders (`cilium-agent`, `falco`) load eBPF bytecode via the **`bpf()` syscall**. The in-kernel **Verifier** enforces bounded loops, valid pointers, and safe stack depth before JIT compilation.',
        ],
        codeSnippet: 'bpftool prog list\nbpftool map show\n# Verifier proved: DAG terminates, zero null derefs',
        underTheHood: 'sys_bpf(BPF_PROG_LOAD) invokes kernel/bpf/verifier.c to symbolically execute every branch; passing programs compile via arch-specific JIT (x86_64/arm64) to native machine code.',
        verifyCommand: 'sudo bpftool prog list --pretty | head -n 40',
        metrics: [
          { label: 'Safety Gate', value: 'Kernel Verifier', tone: 'confirm' },
          { label: 'Execution', value: 'Native JIT Code' },
        ],
        addNodes: [
          { id: 'ver', label: 'eBPF Verifier + JIT', sublabel: 'Proves termination & bounds', x: 405, y: 120, shape: 'tower', accent: 'plum', status: 'confirm', statusLabel: 'Verified', highlighted: true },
        ],
        addEdges: [
          { id: 'e-v-m', from: 'ver', to: 'nic', label: 'BPF_PROG_LOAD', kind: 'control', animated: true, sequenceOrder: 1 },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ebpf-3',
        shortLabel: 'XDP Driver Drop',
        category: 'Mechanism',
        title: 'XDP drops malicious packets in the NIC driver before sk_buff allocation',
        paragraphs: [
          '**XDP (eXpress Data Path)** executes directly on raw DMA packet frames in the RX ring. Returning `XDP_DROP` discards DDoS floods at 20M+ packets/sec without touching TCP/IP memory.',
        ],
        codeSnippet: 'SEC("xdp")\nint xdp_ddos_filter(struct xdp_md *ctx) {\n  if (is_blocked_ip(ctx)) return XDP_DROP;\n  return XDP_PASS;\n}',
        verifyCommand: 'ip link show dev eth0 | grep -i xdp',
        underTheHood: 'XDP bypasses alloc_skb(), netfilter hooks, and GRO merging — operating purely on struct xdp_buff page pointers with zero per-packet heap allocation.',
        metrics: [
          { label: 'Drop Rate', value: '20M+ pps / core', tone: 'confirm' },
          { label: 'sk_buff Cost', value: 'Zero (Bypassed)' },
        ],
        updateNodes: {
          nic: { status: 'confirm', statusLabel: 'XDP Attached', accent: 'tangerine' },
          ipt: { dimmed: true, status: undefined, statusLabel: 'Bypassed!' },
        },
        addNodes: [
          { id: 'xdp', label: 'XDP Hook', sublabel: 'XDP_DROP / XDP_TX', x: 255, y: 350, shape: 'cube', accent: 'orchid', status: 'confirm', statusLabel: 'Line-Rate', highlighted: true },
        ],
        addEdges: [
          { id: 'e-n-x', from: 'nic', to: 'xdp', label: 'raw frame', kind: 'confirm', animated: true, sequenceOrder: 1 },
        ],
        completedObjectives: [1],
      },
      {
        id: 'ebpf-4',
        shortLabel: 'TC + Socket Steer',
        category: 'Flow',
        title: 'O(1) BPF Maps steer Service traffic & bypass Pod loopback TCP/IP',
        paragraphs: [
          'Instead of traversing 50,000 iptables rules, **TC ingress/egress** and **sock_ops** hooks query a hash map in **O(1)** time. Sidecar-free service meshes forward packets directly socket-to-socket.',
        ],
        codeSnippet: 'cilium bpf lb list\n# 10.96.0.10:53 -> [10.244.1.4:53, 10.244.2.9:53] (O(1) hash)',
        productionGotcha: 'Enabling Cilium kube-proxy replacement without verifying kernel >= 5.10 or disabling conflicting CNI iptables rules can silently blackhole ClusterIP replies.',
        verifyCommand: 'cilium status --brief && cilium bpf lb list | head -n 15',
        underTheHood: 'cgroup/connect4 intercepts connect() syscalls before SYN leaves the socket, rewriting sockaddr directly to the selected backend Pod IP in BPF_MAP_TYPE_HASH.',
        metrics: [
          { label: 'Service Lookup', value: 'O(1) Hash Map', tone: 'confirm' },
          { label: 'Latency Cut', value: '-35% P99 vs proxy' },
        ],
        addNodes: [
          { id: 'maps', label: 'eBPF Hash Maps', sublabel: 'O(1) LB + Policy', x: 525, y: 350, shape: 'storage', accent: 'plum', status: 'confirm', statusLabel: 'Shared State', highlighted: true },
        ],
        addEdges: [
          { id: 'e-x-m', from: 'xdp', to: 'maps', label: 'O(1) lookup', kind: 'control', animated: true, sequenceOrder: 2 },
          { id: 'e-m-p', from: 'maps', to: 'pod', label: 'direct steer', kind: 'confirm', animated: true, sequenceOrder: 3 },
        ],
        completedObjectives: [2],
      },
      {
        id: 'ebpf-5',
        shortLabel: 'Tracepoints & RingBuf',
        category: 'Recap',
        title: 'Kernel Tracepoints feed Hubble flow logs & Falco alerts via zero-copy RingBuf',
        paragraphs: [
          'Every syscall (`execve`, `openat`, `connect`) and packet drop emits compact events into a lock-free **`BPF_MAP_TYPE_RINGBUF`** consumed by **Hubble** and **Falco** with <1% CPU overhead.',
        ],
        codeSnippet: 'hubble observe --verdict DROPPED --last 20\n# Exact pod identity, L4/L7 verdict & DNS name in real time',
        verifyCommand: 'hubble observe --namespace prod --last 10',
        metrics: [
          { label: 'Telemetry Cost', value: '< 1% CPU', tone: 'confirm' },
          { label: 'Blind Spots', value: 'Zero (Kernel-level)' },
        ],
        addNodes: [
          { id: 'obs', label: 'Hubble / Falco', sublabel: 'RingBuf consumer', x: 675, y: 120, shape: 'cloud', accent: 'confirm', status: 'confirm', statusLabel: 'Live Flows', highlighted: true },
        ],
        addEdges: [
          { id: 'e-m-o', from: 'maps', to: 'obs', label: 'ringbuf event', kind: 'data', animated: true, sequenceOrder: 3 },
        ],
        completedObjectives: [3],
      },
    ]),
  },

  // =========================================================================
  // MODULE 15: Platform Engineering, Progressive Delivery & AI/GPU Workloads
  // =========================================================================
  {
    id: 'crds-operators-reconcile',
    moduleId: 'mod-15-platform',
    orderInModule: 1,
    title: 'CRDs, Custom Controllers & Operators',
    subtitle:
      'Learn how Kubernetes extends itself: CustomResourceDefinitions, SharedInformer caches, rate-limited Workqueues, level-triggered Reconcile loops, and safe Finalizers.',
    durationMin: 12,
    level: 'Advanced',
    examTag: 'Platform',
    interviewTag: true,
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'How a CustomResourceDefinition (CRD) adds a validated API endpoint to kube-apiserver',
      'Why controllers watch via List+Watch SharedInformer caches instead of polling etcd',
      'How level-triggered Workqueue reconciliation guarantees idempotency across crashes',
      'How Finalizers prevent dangling cloud resources when deleting a Custom Resource',
    ],
    checkQuestion: {
      question: 'Why do Kubernetes Operators use Finalizers before deleting a Custom Resource (CR)?',
      options: [
        'To encrypt the CR inside etcd backups',
        'To pause deletion until the controller cleans up external resources (DBs, DNS, LBs)',
        'To skip admission webhook validation during kubectl delete',
        'To trigger an immediate HorizontalPodAutoscaler scale-down',
      ],
      correctIndex: 1,
      explanation: 'When deletionTimestamp is set, kube-apiserver retains the CR until every finalizer string is removed—giving the Operator time to safely tear down external infrastructure.',
    },
    steps: buildLinearSteps([
      {
        id: 'op-1',
        shortLabel: 'Register CRD Schema',
        category: 'Internals',
        title: 'CRDs extend kube-apiserver with OpenAPI v3 validated custom types',
        paragraphs: [
          'Installing a **CRD** (like `PostgresCluster` or `Certificate`) dynamically mounts a brand-new REST endpoint inside `kube-apiserver` persisted cleanly in `etcd`.',
        ],
        codeSnippet: 'apiVersion: apiextensions.k8s.io/v1\nkind: CustomResourceDefinition\nmetadata:\n  name: databases.platform.io\nspec:\n  group: platform.io\n  names: { kind: Database, plural: databases }',
        verifyCommand: 'kubectl get crds && kubectl api-resources --api-group=platform.io',
        underTheHood: 'kube-apiserver’s apiextensions-apiserver serves CRD schemas, validates every write with OpenAPI v3 structural schema + CEL rules, and persists objects under /registry/<group>/<resource>.',
        metrics: [
          { label: 'API Group', value: 'platform.io/v1alpha1', tone: 'accent' },
          { label: 'Storage', value: 'etcd /registry/...' },
        ],
        addNodes: [
          { id: 'user', label: 'Developer CR', sublabel: 'kind: Database', x: 130, y: 245, shape: 'cube', accent: 'tangerine', highlighted: true },
          { id: 'api', label: 'kube-apiserver', sublabel: 'OpenAPI + CEL check', x: 385, y: 245, shape: 'tower', accent: 'plum', status: 'confirm', statusLabel: 'CRD Mounted', highlighted: true },
          { id: 'etcd', label: 'etcd', sublabel: 'persisted spec', x: 650, y: 245, shape: 'storage', accent: 'marigold' },
        ],
        addEdges: [
          { id: 'e-u-a', from: 'user', to: 'api', label: 'kubectl apply', kind: 'data', animated: true, sequenceOrder: 1 },
          { id: 'e-a-e', from: 'api', to: 'etcd', label: 'validate + save', kind: 'control', animated: true, sequenceOrder: 2 },
        ],
        completedObjectives: [0],
      },
      {
        id: 'op-2',
        shortLabel: 'Informer + Workqueue',
        category: 'Mechanism',
        title: 'SharedInformer watches events into memory and pushes keys into a Workqueue',
        paragraphs: [
          'Controllers never hammer etcd with polling. A **Reflector** runs `LIST` + `WATCH` into a local cache, emitting only `<namespace>/<name>` keys into a **rate-limited deduplicating Workqueue**.',
        ],
        codeSnippet: '// controller-runtime Reconcile signature\nfunc (r *DBReconciler) Reconcile(ctx context.Context, req ctrl.Request) (ctrl.Result, error)',
        underTheHood: 'Reflector tracks resourceVersion for zero-gap watches; DeltaFIFO deduplicates rapid burst mutations so Reconcile always reads the latest desired state from the local cache.',
        metrics: [
          { label: 'API Load', value: '1 Watch Stream', tone: 'confirm' },
          { label: 'Queue Mode', value: 'Deduplicated Keys' },
        ],
        addNodes: [
          { id: 'inf', label: 'SharedInformer Cache', sublabel: 'LIST + WATCH', x: 385, y: 115, shape: 'storage', accent: 'orchid', highlighted: true },
          { id: 'wq', label: 'Workqueue', sublabel: 'rate-limited keys', x: 650, y: 115, shape: 'hex', accent: 'plum', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-i', from: 'api', to: 'inf', label: 'watch stream', kind: 'control', animated: true, sequenceOrder: 1 },
          { id: 'e-i-w', from: 'inf', to: 'wq', label: 'enqueue key', kind: 'data', animated: true, sequenceOrder: 2 },
        ],
        completedObjectives: [1],
      },
      {
        id: 'op-3',
        shortLabel: 'Level-Triggered Loop',
        category: 'Flow',
        title: 'Idempotent Reconcile converges Actual State → Desired State',
        paragraphs: [
          'Workers pop a key, read current cluster state, compute the diff, and create missing StatefulSets, Services, or cloud DB instances. Returning an error triggers **exponential backoff requeue**.',
        ],
        codeSnippet: 'if err := r.ensureStatefulSet(ctx, db); err != nil {\n  return ctrl.Result{}, err // automatic backoff requeue\n}\nreturn ctrl.Result{}, r.Status().Update(ctx, db)',
        productionGotcha: 'Updating `.status` without using the `/status` subresource increments `metadata.generation` and can trigger an infinite hot-loop reconciling your own write!',
        verifyCommand: 'kubectl get databases -o custom-columns=NAME:.metadata.name,READY:.status.ready,GEN:.metadata.generation',
        metrics: [
          { label: 'Design', value: 'Level-Triggered', tone: 'confirm' },
          { label: 'Error Handling', value: 'Exp. Backoff Retry' },
        ],
        addNodes: [
          { id: 'rec', label: 'Reconcile() Worker', sublabel: 'ensure actual == desired', x: 650, y: 365, shape: 'pod', accent: 'confirm', status: 'confirm', statusLabel: 'Converged', highlighted: true },
        ],
        addEdges: [
          { id: 'e-w-r', from: 'wq', to: 'rec', label: 'pop key', kind: 'confirm', animated: true, sequenceOrder: 3 },
          { id: 'e-r-a', from: 'rec', to: 'api', label: 'patch /status', kind: 'control', animated: true, sequenceOrder: 4 },
        ],
        completedObjectives: [2],
      },
      {
        id: 'op-4',
        shortLabel: 'Finalizer Safety',
        category: 'Failure',
        title: 'Finalizers guard external cloud cleanup before garbage collection completes',
        paragraphs: [
          'When a user runs `kubectl delete database prod`, Kubernetes sets **`metadata.deletionTimestamp`** and blocks removal until the Operator deletes the cloud snapshot/DNS/volume and strips its finalizer string.',
        ],
        codeSnippet: 'metadata:\n  finalizers:\n    - platform.io/cleanup-cloud-db\n# Stuck Terminating? Check operator logs before removing!',
        productionGotcha: 'If an Operator Pod is deleted while CRs carry its finalizer, those objects remain stuck in `Terminating` forever until the Operator restarts or the finalizer is manually patched out.',
        verifyCommand: 'kubectl get databases -o jsonpath="{range .items[*]}{.metadata.name}: {.metadata.finalizers}{\'\\n\'}{end}"',
        metrics: [
          { label: 'Cleanup Guarantee', value: 'At-least-once', tone: 'confirm' },
          { label: 'Risk If Stuck', value: 'Terminating Deadlock', tone: 'alert' },
        ],
        updateNodes: {
          user: { label: 'kubectl delete', sublabel: 'deletionTimestamp set', accent: 'alert', status: 'alert', statusLabel: 'Finalizing' },
        },
        completedObjectives: [3],
      },
      {
        id: 'op-5',
        shortLabel: 'OwnerRefs & GC',
        category: 'Recap',
        title: 'ownerReferences let Kubernetes garbage-collect child resources automatically',
        paragraphs: [
          'Every StatefulSet, Secret, and Service created by an Operator sets **`metadata.ownerReferences`** pointing back to the parent CR. Once finalizers clear, the **Garbage Collector** cascades deletion cleanly with zero orphans.',
        ],
        codeSnippet: 'ownerReferences:\n  - apiVersion: platform.io/v1alpha1\n    kind: Database\n    name: prod\n    controller: true\n    blockOwnerDeletion: true',
        verifyCommand: 'kubectl get sts,svc -l app.kubernetes.io/managed-by=db-operator -o jsonpath="{range .items[*]}{.metadata.name} -> {.metadata.ownerReferences[0].name}{\'\\n\'}{end}"',
        underTheHood: 'kube-controller-manager’s garbage collector maintains an in-memory dependency graph; Foreground deletion waits for dependents to vanish before removing the parent’s foregroundDeletion finalizer.',
        metrics: [
          { label: 'Orphan Risk', value: 'Zero (Cascading GC)', tone: 'confirm' },
          { label: 'Controller Link', value: 'controller: true' },
        ],
        updateNodes: {
          user: { label: 'CR Deleted', sublabel: 'finalizer cleared', accent: 'confirm', status: 'confirm', statusLabel: 'Removed' },
          rec: { statusLabel: 'GC Complete', highlighted: true },
        },
        addNodes: [
          { id: 'child', label: 'Child StatefulSet', sublabel: 'ownerRef: Database/prod', x: 385, y: 365, shape: 'cube', accent: 'confirm', status: 'confirm', statusLabel: 'Cascaded GC' },
        ],
        addEdges: [
          { id: 'e-r-c', from: 'rec', to: 'child', label: 'ownerRef', kind: 'control', animated: true, sequenceOrder: 2 },
        ],
        completedObjectives: [2, 3],
      },
    ]),
  },
  {
    id: 'progressive-delivery-canary-rollbacks',
    moduleId: 'mod-15-platform',
    orderInModule: 2,
    title: 'Progressive Delivery: Canary, Blue-Green & Auto-Rollback',
    subtitle:
      'Decouple deployment from release using weighted traffic shifting (5% → 25% → 50% → 100%), automated SLO AnalysisTemplates, and sub-second rollback.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'Platform',
    interviewTag: true,
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Why standard RollingUpdates expose 100% of users blindly without error-rate checks',
      'How Blue-Green enables instant atomic cutover with zero mixed-version risk',
      'How Canary rollouts pair Gateway API/Ingress weights with Prometheus SLO gates',
      'Why database migrations must follow Expand-and-Contract for safe instant rollbacks',
    ],
    checkQuestion: {
      question: 'During a canary rollout, v2 returns 6% HTTP 500s while the SLO AnalysisTemplate requires <1%. What happens next?',
      options: [
        'Traffic stays split 50/50 until a human runs kubectl undo',
        'The rollout controller automatically shifts 100% traffic back to v1 and scales v2 down',
        'Kubernetes deletes the Namespace',
        'CoreDNS flushes all cluster DNS records',
      ],
      correctIndex: 1,
      explanation: 'Argo Rollouts / Flagger query Prometheus/Datadog on every step; breaching error-rate or P99 thresholds immediately aborts promotion and reverts weights back to 100% stable v1.',
    },
    steps: buildLinearSteps([
      {
        id: 'pd-1',
        shortLabel: 'Blue v1 Baseline',
        category: 'Problem',
        title: '100% of live traffic flows to stable v1 while v2 warms up with zero blast radius',
        paragraphs: [
          'A standard Kubernetes `Deployment` considers a rollout successful the moment `readinessProbe` returns 200—even if real checkout requests fail with 500s. **Progressive delivery** gates promotion on live user metrics.',
        ],
        codeSnippet: 'strategy:\n  canary:\n    steps:\n      - setWeight: 10\n      - pause: { duration: 2m }\n      - analysis: { templates: [{ templateName: slo-guard }] }',
        metrics: [
          { label: 'v1 Weight', value: '100%', tone: 'confirm' },
          { label: 'v2 Blast Radius', value: '0%' },
        ],
        addNodes: [
          { id: 'gw', label: 'Gateway / Router', sublabel: 'HTTPRoute weights', x: 185, y: 245, shape: 'hex', accent: 'plum', highlighted: true },
          { id: 'v1', label: 'Stable (v1)', sublabel: 'Error rate: 0.1%', x: 525, y: 145, shape: 'pod', accent: 'confirm', status: 'confirm', statusLabel: '100% Traffic', highlighted: true },
          { id: 'v2', label: 'Canary (v2)', sublabel: 'Smoke-tested warm', x: 525, y: 345, shape: 'pod', accent: 'tangerine', dimmed: true },
        ],
        addEdges: [
          { id: 'e-g-v1', from: 'gw', to: 'v1', label: '100%', kind: 'confirm', animated: true, sequenceOrder: 1 },
          { id: 'e-g-v2', from: 'gw', to: 'v2', label: '0%', kind: 'dashed', sequenceOrder: 2 },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'pd-2',
        shortLabel: '10% Canary Shift',
        category: 'Flow',
        title: 'Shift 10% of real traffic to v2 and watch live Prometheus 5xx & P99',
        paragraphs: [
          'The controller patches `HTTPRoute` weights so 90% hits `v1` and 10% tests `v2`. An **AnalysisTemplate** queries error rate and P99 latency every 30 seconds.',
        ],
        verifyCommand: 'kubectl argo rollouts get rollout api --watch',
        metrics: [
          { label: 'Split', value: '90% v1 / 10% v2', tone: 'accent' },
          { label: 'SLO Gate', value: '5xx < 1%, P99 < 250ms' },
        ],
        updateNodes: {
          v1: { statusLabel: '90% Traffic' },
          v2: { dimmed: false, status: 'confirm', statusLabel: '10% Canary' },
        },
        addNodes: [
          { id: 'prom', label: 'SLO Analysis', sublabel: 'Prometheus Query', x: 715, y: 245, shape: 'storage', accent: 'orchid', highlighted: true },
        ],
        addEdges: [
          { id: 'e-v2-p', from: 'v2', to: 'prom', label: '5xx & P99', kind: 'control', animated: true, sequenceOrder: 3 },
        ],
        updateEdges: {
          'e-g-v1': { label: '90%' },
          'e-g-v2': { label: '10%', kind: 'data', animated: true },
        },
        completedObjectives: [2],
      },
      {
        id: 'pd-3',
        shortLabel: 'SLO Breach + Rollback',
        category: 'Failure',
        title: 'Canary hits 6.2% HTTP 500s → Automated rollback shifts 100% back to v1',
        paragraphs: [
          'Because `v2` leaked DB connections under real traffic, `AnalysisRun` fails immediately. In under 2 seconds, traffic snaps back to **100% v1**—saving 90% of users from the outage.',
        ],
        productionGotcha: 'If v2 executed a destructive `DROP COLUMN` migration before traffic shifted, rolling back app pods to v1 will crash instantly! Always use **Expand-and-Contract** schema migrations.',
        metrics: [
          { label: 'v2 5xx Rate', value: '6.2% (BREACH)', tone: 'alert' },
          { label: 'Action', value: 'Auto-Rollback → v1', tone: 'confirm' },
        ],
        updateNodes: {
          v2: { accent: 'alert', status: 'alert', statusLabel: 'ABORTED (5xx)' },
          v1: { statusLabel: '100% Restored' },
          prom: { status: 'alert', statusLabel: 'SLO Failed!' },
        },
        updateEdges: {
          'e-g-v1': { label: '100% safe', kind: 'confirm' },
          'e-g-v2': { label: 'blocked 0%', kind: 'alert' },
        },
        completedObjectives: [2, 3],
      },
      {
        id: 'pd-4',
        shortLabel: 'Fixed v2 Promoted',
        category: 'Recap',
        title: 'Patched v2 passes 10% → 25% → 50% → 100% cleanly with zero downtime',
        paragraphs: [
          'With the bug fixed, every weight gate stays green (`5xx: 0.08%`, `P99: 112ms`). The controller swaps `v2` as the new stable revision and scales old `v1` pods to zero.',
        ],
        metrics: [
          { label: 'Result', value: '100% v2 Healthy', tone: 'confirm' },
          { label: 'User Impact', value: 'Zero Downtime' },
        ],
        updateNodes: {
          v1: { dimmed: true, statusLabel: 'Scaled to 0' },
          v2: { accent: 'confirm', status: 'confirm', statusLabel: '100% Stable' },
          prom: { status: 'confirm', statusLabel: 'SLO Passed' },
        },
        updateEdges: {
          'e-g-v1': { label: '0%', kind: 'dashed', animated: false },
          'e-g-v2': { label: '100% v2', kind: 'confirm', animated: true },
        },
        completedObjectives: [3],
      },
      {
        id: 'pd-5',
        shortLabel: 'Blue-Green Option',
        category: 'Recap',
        title: 'Choose Canary for gradual risk reduction, Blue-Green for atomic cutovers',
        paragraphs: [
          '**Canary** shines for high-traffic APIs where you want progressive SLO verification using minimal extra capacity. **Blue-Green** keeps two full stacks side by side for instant atomic switching when mixed versions are unacceptable.',
        ],
        codeSnippet: 'strategy:\n  blueGreen:\n    activeService: api-live\n    previewService: api-preview\n    autoPromotionEnabled: false',
        verifyCommand: 'kubectl get httproute api-route -o yaml | grep -A 6 backendRefs',
        productionGotcha: 'Blue-Green briefly doubles cluster compute and memory consumption—verify autoscaler headroom and PDB budgets before promoting large stateless fleets.',
        metrics: [
          { label: 'Canary Overhead', value: '+10–25% Extra Pods', tone: 'confirm' },
          { label: 'Blue-Green Cutover', value: 'Instant Atomic Switch', tone: 'accent' },
        ],
        updateNodes: {
          gw: { sublabel: 'Atomic or Weighted', highlighted: true },
          v1: { dimmed: false, accent: 'plum', status: 'confirm', statusLabel: 'Blue (Standby)' },
          v2: { statusLabel: 'Green (Active)' },
        },
        updateEdges: {
          'e-g-v1': { label: 'standby', kind: 'control', animated: false },
          'e-g-v2': { label: '100% active', kind: 'confirm', animated: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
  {
    id: 'zero-downtime-upgrades-drain-pdb',
    moduleId: 'mod-15-platform',
    orderInModule: 3,
    title: 'Zero-Downtime Upgrades, Node Draining & PDB Safety',
    subtitle:
      'Execute stress-free Kubernetes minor upgrades with cordon, drain, Eviction API PodDisruptionBudgets, and preStop grace-period draining.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA',
    interviewTag: true,
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'The difference between cordon (block new scheduling) and drain (evict existing pods)',
      'How the Eviction API enforces PodDisruptionBudgets during voluntary node drains',
      'Why minAvailable: 1 on a 1-replica Deployment permanently deadlocks upgrades',
      'How preStop sleep + terminationGracePeriodSeconds prevents dropped 502 requests',
    ],
    checkQuestion: {
      question: 'Which command marks a worker node unschedulable WITHOUT evicting any currently running Pods?',
      options: ['kubectl delete node worker-1', 'kubectl drain worker-1', 'kubectl cordon worker-1', 'kubectl taint node worker-1 NoExecute'],
      correctIndex: 2,
      explanation: 'cordon sets spec.unschedulable=true so the scheduler avoids placing new Pods on the node while existing Pods continue running untouched.',
    },
    steps: buildLinearSteps([
      {
        id: 'dr-1',
        shortLabel: '1. Cordon Node',
        category: 'Mechanism',
        title: 'kubectl cordon prevents new Pods from landing on the node being upgraded',
        paragraphs: [
          'Running `kubectl cordon worker-01` adds the `node.kubernetes.io/unschedulable:NoSchedule` taint. Active workloads stay undisturbed while new pods route strictly to `worker-02`.',
        ],
        codeSnippet: 'kubectl cordon worker-01\n# STATUS: Ready,SchedulingDisabled',
        verifyCommand: 'kubectl get nodes -o wide',
        metrics: [
          { label: 'worker-01', value: 'SchedulingDisabled', tone: 'accent' },
          { label: 'Active Pods', value: 'Still Running' },
        ],
        addNodes: [
          { id: 'w1', label: 'worker-01', sublabel: 'v1.30 → upgrade', x: 240, y: 245, shape: 'platform', accent: 'tangerine', status: 'alert', statusLabel: 'Cordoned', highlighted: true },
          { id: 'w2', label: 'worker-02', sublabel: 'healthy target', x: 580, y: 245, shape: 'platform', accent: 'confirm', status: 'confirm', statusLabel: 'Schedulable', highlighted: true },
        ],
        addEdges: [
          { id: 'e-w-new', from: 'w1', to: 'w2', label: 'new pods → w2', kind: 'control', animated: true, sequenceOrder: 1 },
        ],
        completedObjectives: [0],
      },
      {
        id: 'dr-2',
        shortLabel: '2. Eviction API & PDB',
        category: 'Internals',
        title: 'kubectl drain calls the Eviction API — respecting PodDisruptionBudgets',
        paragraphs: [
          'Unlike raw `kubectl delete pod`, `drain` calls `pods/eviction`. Kubernetes checks the matching **`PodDisruptionBudget`** before stopping each Pod to guarantee minimum healthy capacity.',
        ],
        codeSnippet: 'kubectl drain worker-01 --ignore-daemonsets --delete-emptydir-data\n# Evicting pod api-7b4d (allowedDisruptions: 1)',
        productionGotcha: 'Setting `minAvailable: 1` on a single-replica Deployment or `maxUnavailable: 0` leaves `allowedDisruptions: 0` — causing automated cloud node upgrades to stall indefinitely!',
        verifyCommand: 'kubectl get pdb -A',
        metrics: [
          { label: 'API Used', value: 'pods/eviction', tone: 'accent' },
          { label: 'PDB Safety', value: 'allowedDisruptions >= 1', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'pdb', label: 'PDB Guard', sublabel: 'minAvailable: 1 of 3', x: 410, y: 120, shape: 'tower', accent: 'plum', status: 'confirm', statusLabel: '1 Allowed', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-w1', from: 'pdb', to: 'w1', label: 'approve eviction', kind: 'confirm', animated: true, sequenceOrder: 2 },
          { id: 'e-w1-w2', from: 'w1', to: 'w2', label: 'reschedule pod', kind: 'data', animated: true, sequenceOrder: 3 },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'dr-3',
        shortLabel: '3. preStop Drain',
        category: 'Flow',
        title: 'preStop sleep lets kube-proxy remove the Pod IP before SIGTERM closes sockets',
        paragraphs: [
          'EndpointSlice removal and `SIGTERM` happen **in parallel**! Adding a brief `preStop: sleep 5` gives load balancers time to stop sending new requests before the app stops accepting connections.',
        ],
        codeSnippet: 'lifecycle:\n  preStop:\n    exec:\n      command: ["/bin/sh", "-c", "sleep 5"]\nterminationGracePeriodSeconds: 30',
        metrics: [
          { label: 'In-Flight 502s', value: '0 (Clean Drain)', tone: 'confirm' },
          { label: 'Grace Period', value: '30s before SIGKILL' },
        ],
        updateNodes: {
          w1: { status: 'confirm', statusLabel: '0 Pods Left' },
          w2: { statusLabel: 'Serving 100%' },
        },
        completedObjectives: [3],
      },
      {
        id: 'dr-4',
        shortLabel: '4. Upgrade Packages',
        category: 'Mechanism',
        title: 'Upgrade kubeadm, kubelet & containerd on the empty worker node',
        paragraphs: [
          'Always upgrade **control plane nodes first**, one minor version at a time (e.g., `v1.30 → v1.31`), then upgrade drained workers sequentially. Never skip a minor version or kubelet version skew guarantees break.',
        ],
        codeSnippet: 'apt-mark unhold kubeadm kubelet kubectl\napt-get update && apt-get install -y kubeadm=1.31.* kubelet=1.31.*\nkubeadm upgrade node\nsystemctl daemon-reload && systemctl restart kubelet',
        verifyCommand: 'kubeadm version && kubelet --version',
        underTheHood: 'Kubernetes Version Skew Policy allows kubelet to trail kube-apiserver by up to 3 minor versions, but kubelet must NEVER be newer than kube-apiserver.',
        metrics: [
          { label: 'Upgrade Order', value: 'Control Plane → Workers', tone: 'accent' },
          { label: 'Max Step', value: '1 Minor Version' },
        ],
        updateNodes: {
          w1: { sublabel: 'v1.31 upgraded', accent: 'plum', status: 'confirm', statusLabel: 'Upgraded', highlighted: true },
        },
        completedObjectives: [0, 1],
      },
      {
        id: 'dr-5',
        shortLabel: '5. Uncordon & Verify',
        category: 'Recap',
        title: 'Uncordon the upgraded node and confirm Ready + balanced traffic',
        paragraphs: [
          'Run `kubectl uncordon worker-01` to clear `SchedulingDisabled`. Wait until the node reports `Ready` on the new version before moving to the next worker in the rolling upgrade loop.',
        ],
        codeSnippet: 'kubectl uncordon worker-01\nkubectl get nodes\n# worker-01   Ready   v1.31.2\n# worker-02   Ready   v1.30.8',
        verifyCommand: 'kubectl get nodes -o custom-columns=NAME:.metadata.name,STATUS:.status.conditions[-1].type,VERSION:.status.nodeInfo.kubeletVersion',
        metrics: [
          { label: 'worker-01', value: 'Ready (v1.31)', tone: 'confirm' },
          { label: 'Cluster Health', value: 'Zero Downtime', tone: 'confirm' },
        ],
        updateNodes: {
          w1: { accent: 'confirm', status: 'confirm', statusLabel: 'Ready · v1.31' },
          w2: { statusLabel: 'Next Target' },
        },
        updateEdges: {
          'e-w-new': { label: 'balanced', kind: 'confirm', animated: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
  {
    id: 'gpu-scheduling-dra-ai-workloads',
    moduleId: 'mod-15-platform',
    orderInModule: 4,
    title: 'GPU Scheduling, DRA & AI Inference Workloads',
    subtitle:
      'Run LLMs and ML training reliably on Kubernetes: device plugins, taints, MIG partitioning, time-slicing, Dynamic Resource Allocation (DRA), and queue-depth scaling.',
    durationMin: 12,
    level: 'Advanced',
    examTag: 'Platform',
    interviewTag: true,
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'How kubelet GPU device plugins advertise nvidia.com/gpu as extended resources',
      'Why GPU nodes use taints so CPU-only microservices never consume expensive GPU hosts',
      'Trade-offs between whole-GPU allocation, MIG hardware slicing, and time-slicing',
      'How Dynamic Resource Allocation (DRA) and queue-depth autoscaling power AI inference',
    ],
    checkQuestion: {
      question: 'Which GPU sharing strategy enforces strict hardware memory and compute fault isolation on a single A100/H100 GPU?',
      options: ['HostPath bind mounting', 'MIG (Multi-Instance GPU)', 'Simple CPU limits', 'CronJob batching'],
      correctIndex: 1,
      explanation: 'NVIDIA MIG partitions one GPU into independent hardware instances with dedicated VRAM and SMs, preventing a noisy neighbor inference Pod from crashing others.',
    },
    steps: buildLinearSteps([
      {
        id: 'gpu-1',
        shortLabel: 'Device Plugin + Taint',
        category: 'Internals',
        title: 'Device Plugins register GPUs as integer extended resources on tainted nodes',
        paragraphs: [
          'The NVIDIA **device plugin DaemonSet** advertises `nvidia.com/gpu: 8` to kubelet. Nodes are tainted `nvidia.com/gpu=present:NoSchedule` so ordinary web pods never starve GPU memory.',
        ],
        codeSnippet: 'resources:\n  limits:\n    nvidia.com/gpu: 1 # integer only, no overcommit!\ntolerations:\n  - key: nvidia.com/gpu\n    operator: Exists\n    effect: NoSchedule',
        verifyCommand: 'kubectl get nodes -o custom-columns=NAME:.metadata.name,GPUS:.status.allocatable.nvidia\\.com/gpu',
        metrics: [
          { label: 'Resource Type', value: 'Integer Only (No Overcommit)', tone: 'accent' },
          { label: 'Protection', value: 'Dedicated Taint' },
        ],
        addNodes: [
          { id: 'cpu', label: 'Web Pod (CPU)', sublabel: 'no GPU toleration', x: 145, y: 150, shape: 'pod', accent: 'cream', dimmed: true },
          { id: 'llm', label: 'LLM Inference Pod', sublabel: 'nvidia.com/gpu: 1', x: 145, y: 315, shape: 'pod', accent: 'orchid', highlighted: true },
          { id: 'node', label: 'H100 GPU Node', sublabel: 'tainted gpu=present', x: 520, y: 245, shape: 'platform', accent: 'plum', status: 'confirm', statusLabel: '8 GPUs Free', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-n', from: 'cpu', to: 'node', label: 'blocked by taint', kind: 'alert', sequenceOrder: 1 },
          { id: 'e-l-n', from: 'llm', to: 'node', label: 'toleration match', kind: 'confirm', animated: true, sequenceOrder: 2 },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'gpu-2',
        shortLabel: 'MIG vs Time-Slicing',
        category: 'Mechanism',
        title: 'Partition expensive GPUs via MIG hardware slices or time-slicing',
        paragraphs: [
          '**Time-slicing** shares one GPU across multiple pods sequentially (no VRAM isolation). **MIG (Multi-Instance GPU)** physically splits H100/A100 VRAM & compute units for safe multi-tenant inference.',
        ],
        productionGotcha: 'Time-slicing has zero memory isolation: one inference pod spiking VRAM triggers a CUDA OOM that takes down every other tenant sharing that GPU!',
        metrics: [
          { label: 'MIG Isolation', value: 'Dedicated VRAM + SMs', tone: 'confirm' },
          { label: 'Time-Slicing', value: 'Shared VRAM (Dev/CI)', tone: 'accent' },
        ],
        addNodes: [
          { id: 'mig', label: 'MIG Slice 1g.10gb', sublabel: 'Hardware isolated', x: 700, y: 165, shape: 'cube', accent: 'confirm', status: 'confirm', statusLabel: 'Tenant A' },
          { id: 'mig2', label: 'MIG Slice 1g.10gb', sublabel: 'Hardware isolated', x: 700, y: 325, shape: 'cube', accent: 'confirm', status: 'confirm', statusLabel: 'Tenant B' },
        ],
        addEdges: [
          { id: 'e-n-m1', from: 'node', to: 'mig', label: 'dedicated', kind: 'confirm', animated: true, sequenceOrder: 2 },
          { id: 'e-n-m2', from: 'node', to: 'mig2', label: 'dedicated', kind: 'confirm', animated: true, sequenceOrder: 3 },
        ],
        completedObjectives: [2],
      },
      {
        id: 'gpu-3',
        shortLabel: 'Dynamic Allocation (DRA)',
        category: 'Internals',
        title: 'DRA replaces rigid device plugins with structured ResourceClaim requests',
        paragraphs: [
          '**Dynamic Resource Allocation (`resource.k8s.io/v1beta1`)** lets workloads request rich hardware attributes (NVLink topology, VRAM >= 80GB, driver version) instead of opaque integer counters.',
        ],
        codeSnippet: 'apiVersion: resource.k8s.io/v1beta1\nkind: ResourceClaimTemplate\nspec:\n  spec:\n    devices:\n      requests:\n        - name: gpu\n          deviceClassName: gpu.nvidia.com\n          selectors: [{ cel: { expression: "device.attributes[\'gpu\'].memory >= 80000" } }]',
        verifyCommand: 'kubectl get resourceclaims,deviceclasses -A',
        underTheHood: 'kube-scheduler evaluates CEL expressions against ResourceSlice objects published by vendor DRA drivers, binding exact physical PCIe/NVLink devices before Pod start.',
        metrics: [
          { label: 'Modern API', value: 'DRA (resource.k8s.io)', tone: 'confirm' },
          { label: 'Filtering', value: 'CEL Topology Selectors' },
        ],
        updateNodes: {
          llm: { sublabel: 'ResourceClaim: H100' },
          node: { statusLabel: 'DRA ResourceSlice' },
        },
        completedObjectives: [3],
      },
      {
        id: 'gpu-4',
        shortLabel: 'Queue-Depth Scaling',
        category: 'Flow',
        title: 'Scale inference replicas on pending request queue depth, not CPU%',
        paragraphs: [
          'LLM servers pin GPU VRAM at 95% and leave CPU nearly idle—so standard CPU-based HPAs never scale! **KEDA** watches vLLM/Triton `num_requests_waiting` or TTFT latency to add GPU replicas before queues explode.',
        ],
        codeSnippet: 'triggers:\n  - type: prometheus\n    metadata:\n      query: sum(vllm:num_requests_waiting{app="llama-api"})\n      threshold: "8"',
        verifyCommand: 'kubectl get scaledobject -A',
        productionGotcha: 'Cold-starting a 70B LLM container takes 60–180 seconds to load weights from object storage; cache weights on local NVMe or mount read-only volume snapshots!',
        metrics: [
          { label: 'Signal', value: 'num_requests_waiting', tone: 'confirm' },
          { label: 'Anti-Pattern', value: 'CPU% HPA (Blind)', tone: 'alert' },
        ],
        addNodes: [
          { id: 'keda', label: 'KEDA Autoscaler', sublabel: 'Queue + TTFT metric', x: 345, y: 115, shape: 'hex', accent: 'tangerine', status: 'confirm', statusLabel: 'Scaling +1', highlighted: true },
        ],
        addEdges: [
          { id: 'e-k-l', from: 'keda', to: 'llm', label: 'scale replicas', kind: 'control', animated: true, sequenceOrder: 1 },
        ],
        completedObjectives: [3],
      },
      {
        id: 'gpu-5',
        shortLabel: 'Production Checklist',
        category: 'Recap',
        title: 'Production AI clusters isolate nodes, verify VRAM & guard cold starts',
        paragraphs: [
          'Combine dedicated GPU taints, MIG isolation for multi-tenant serving, DRA topology claims for NVLink training jobs, and queue-depth autoscaling paired with local NVMe weight caching.',
        ],
        verifyCommand: 'kubectl describe node -l accelerator=nvidia-h100 | grep -A 8 Allocated',
        metrics: [
          { label: 'Isolation', value: 'Taints + MIG Slices', tone: 'confirm' },
          { label: 'Cold Start', value: 'Local NVMe Cache', tone: 'confirm' },
        ],
        updateNodes: {
          cpu: { dimmed: true },
          llm: { status: 'confirm', statusLabel: 'Optimal TTFT' },
          keda: { statusLabel: 'SLO Guarded' },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
];
