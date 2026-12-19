import type { Lesson } from '../types/course';
import { buildLinearSteps } from '../logic/linearScene';

export const LESSONS_MOD_05_06: Lesson[] = [
  /* =========================================================================
     MODULE 05: WORKLOADS & SCALING — CKA (5 Lessons)
     ========================================================================= */
  {
    id: 'worker-node-internals',
    moduleId: 'mod-05-workloads',
    orderInModule: 1,
    title: 'Worker Node Internals: kubelet, CRI & the Pause Sandbox',
    subtitle: 'Watch kubelet receive a bound Pod, create the hidden Pause infra container, run InitContainers, and join Sidecars into one shared IP.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'How kubelet watches kube-apiserver exclusively for Pods bound to its own nodeName',
      'Why every Kubernetes Pod launches a hidden Pause (sandbox) container FIRST to hold its shared NET/IPC namespaces',
      'How InitContainers execute strictly sequentially before main application containers start',
      'How main containers and native Sidecars share localhost and EmptyDir volumes inside the same Pod',
    ],
    steps: buildLinearSteps([
      {
        id: 'wn-1',
        shortLabel: 'Kubelet Watch',
        category: 'Flow',
        title: 'kubelet receives a bound Pod spec for worker-01 over its Watch stream',
        paragraphs: [
          'The moment `kube-scheduler` writes `spec.nodeName: worker-01`, the node agent **kubelet** receives the Pod spec and starts its Pod Lifecycle Event Generator (**PLEG**) loop.',
          'Switch between **K8s**, **K3s**, **kind**, **EKS**, and **AKS** above to compare worker node runtimes.',
        ],
        codeSnippet: 'crictl --runtime-endpoint unix:///run/containerd/containerd.sock pods',
        keyIdea: 'A Pod is NOT a single container — it is a shared Linux namespace envelope anchored by a tiny Pause container holding the Pod IP.',
        metrics: [
          { label: 'Node Agent', value: 'kubelet', tone: 'accent' },
          { label: 'CRI Runtime', value: 'containerd', tone: 'confirm' },
          { label: 'Pod Phase', value: 'ContainerCreating' },
        ],
        addNodes: [
          { id: 'kubelet', label: 'kubelet', sublabel: 'Watches nodeName=worker-01', x: 135, y: 225, shape: 'hex', accent: 'plum', highlighted: true },
          { id: 'cri', label: 'containerd (CRI)', sublabel: 'gRPC /run/containerd.sock', x: 350, y: 225, shape: 'cube', accent: 'tangerine', highlighted: true },
        ],
        addEdges: [
          { id: 'e-k-cri', from: 'kubelet', to: 'cri', label: 'RunPodSandbox()', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
        runtimeOverrides: {
          k3s: {
            nodePatches: { cri: { label: 'Embedded containerd', sublabel: 'Bundled inside K3s agent' } },
            runtimeNote: 'K3s bundles containerd directly inside the single k3s binary at /run/k3s/containerd/containerd.sock.',
          },
          kind: {
            nodePatches: { kubelet: { sublabel: 'Inside Docker node container' } },
            runtimeNote: 'In kind, kubelet and containerd run inside a Docker container simulating a full Linux worker node.',
          },
        },
      },
      {
        id: 'wn-2',
        shortLabel: 'Pause Sandbox',
        category: 'Internals',
        title: 'Step 1: CRI spawns the hidden Pause container & CNI assigns 10.244.1.18',
        paragraphs: [
          'Before starting ANY of your containers, `containerd` launches the tiny ~700 KB **`registry.k8s.io/pause`** container and invokes the CNI plugin to create `eth0` (`10.244.1.18`).',
          'Because `pause` owns the Pod network namespace, if your app crashes and restarts, the Pod **keeps its exact IP address**!',
        ],
        whatChanged: ['Hidden Pause sandbox created holding shared NET/IPC namespaces and Pod IP 10.244.1.18'],
        metrics: [
          { label: 'Sandbox', value: 'pause:3.9 (~700 KB)', tone: 'confirm' },
          { label: 'Pod IP', value: '10.244.1.18 (CNI)', tone: 'accent' },
          { label: 'Survives Crash?', value: 'Yes (IP Persists!)', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'pause', label: 'Pause Sandbox', sublabel: 'Holds NET NS · 10.244.1.18', x: 565, y: 225, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'IP Allocated', highlighted: true },
        ],
        addEdges: [
          { id: 'e-cri-p', from: 'cri', to: 'pause', label: 'CNI ADD eth0', kind: 'confirm', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'wn-3',
        shortLabel: 'InitContainer',
        category: 'Flow',
        title: 'Step 2: InitContainers run sequentially to completion (DB migration / config)',
        paragraphs: [
          'If your Pod defines `initContainers`, kubelet executes them **one by one** inside the Pause namespace. Main containers will NEVER start until every InitContainer exits with code `0`!',
        ],
        codeSnippet: 'initContainers:\n  - name: wait-for-db\n    image: busybox:1.36\n    command: ["sh", "-c", "until nc -z postgres 5432; do sleep 2; done"]',
        whatChanged: ['InitContainer ran inside the Pause sandbox and exited 0 cleanly'],
        metrics: [
          { label: 'Init Stage', value: 'wait-for-db → Exit 0', tone: 'confirm' },
          { label: 'Execution', value: 'Strict Sequential' },
          { label: 'App Started?', value: 'Waiting for Exit 0' },
        ],
        addNodes: [
          { id: 'init', label: 'Init: wait-for-db', sublabel: 'Completed · Exit 0', x: 565, y: 84, shape: 'cube', accent: 'cream', status: 'confirm', statusLabel: 'Exit 0', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-init', from: 'pause', to: 'init', label: 'shares NET NS', kind: 'control', animated: true },
        ],
        completedObjectives: [2],
      },
      {
        id: 'wn-4',
        shortLabel: 'Main App Joins',
        category: 'Mechanism',
        title: 'Step 3: Main app container joins Pause NET/IPC namespaces & mounts volumes',
        paragraphs: [
          'Once Init finishes, kubelet invokes `CreateContainer` + `StartContainer` for your main **api-app** container. It joins `pause`’s network namespace (`--net=container:pause`) and binds `10.244.1.18:8080`.',
        ],
        whatChanged: ['Main api-app container joined Pause sandbox and began serving :8080'],
        metrics: [
          { label: 'Main Container', value: 'api-app (:8080)', tone: 'confirm' },
          { label: 'Pod Phase', value: 'Running', tone: 'confirm' },
          { label: 'Namespace', value: 'Joined Pause NET' },
        ],
        updateNodes: {
          init: { dimmed: true, statusLabel: 'Finished' },
        },
        addNodes: [
          { id: 'app', label: 'App: api-server', sublabel: 'localhost:8080 · Shared IP', x: 720, y: 145, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Running', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-app', from: 'pause', to: 'app', label: 'join NET+IPC', kind: 'confirm', animated: true },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'wn-5',
        shortLabel: 'Sidecar Proxy',
        category: 'Mechanism',
        title: 'Step 4: Sidecar container shares localhost & EmptyDir with api-server!',
        paragraphs: [
          'A **Sidecar** (`fluentbit` log shipper or Envoy proxy) joins the exact same Pause namespace — so it communicates with `api-server` over `127.0.0.1` with sub-millisecond latency and reads shared `/var/log` via an `emptyDir` volume!',
          'In Kubernetes 1.29+, native Sidecars use `initContainers` with `restartPolicy: Always` so they start BEFORE the app and shut down AFTER the app!',
        ],
        codeSnippet: 'initContainers:\n  - name: log-shipper\n    restartPolicy: Always   # Native K8s Sidecar!',
        whatChanged: ['Sidecar joined same Pause sandbox communicating over 127.0.0.1'],
        metrics: [
          { label: 'Communication', value: '127.0.0.1 (localhost)', tone: 'confirm' },
          { label: 'Shared Disk', value: 'emptyDir /var/log' },
          { label: 'Native Sidecar', value: 'restartPolicy: Always', tone: 'accent' },
        ],
        addNodes: [
          { id: 'sidecar', label: 'Sidecar: logger', sublabel: '127.0.0.1 + emptyDir', x: 720, y: 315, shape: 'pod', accent: 'orchid', status: 'confirm', statusLabel: 'Co-located', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-side', from: 'pause', to: 'sidecar', label: 'join NET+Vol', kind: 'confirm', animated: true },
          { id: 'e-app-side', from: 'app', to: 'sidecar', label: 'localhost / log', kind: 'data', animated: true },
        ],
        completedObjectives: [3],
      },
      {
        id: 'wn-6',
        shortLabel: 'Status Sync',
        category: 'Recap',
        title: 'kubelet reports Pod Ready (2/2) back to kube-apiserver',
        paragraphs: [
          'Once Readiness probes pass on both containers, `kubelet` updates `Pod.status.conditions[Ready=True]`, triggering EndpointSlice controllers to route live cluster traffic to `10.244.1.18`!',
        ],
        updateNodes: {
          kubelet: { status: 'confirm', statusLabel: 'Reported Ready', highlighted: true },
          pause: { highlighted: true },
          app: { highlighted: true },
          sidecar: { highlighted: true },
        },
        metrics: [
          { label: 'Pod Status', value: 'Running · 2/2 Ready', tone: 'confirm' },
          { label: 'Shared IP', value: '10.244.1.18', tone: 'confirm' },
          { label: 'Traffic', value: 'Active via Service', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'pod-scaling-replicasets',
    moduleId: 'mod-05-workloads',
    orderInModule: 2,
    title: 'Linear Pod Scaling & ReplicaSet Reconciliation',
    subtitle: 'Watch strictly linear scaling in place: Pod 1 handles traffic → Pod 2 spawns beside it and wires into the Service → Pod 3 joins → scale-down drains cleanly.',
    durationMin: 11,
    level: 'Beginner',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'How a single Pod becomes saturated under rising load behind a ClusterIP Service',
      'How ReplicaSet watches spec.replicas and spawns Pod 2 right beside Pod 1 without disturbing active connections',
      'How EndpointSlice dynamically wires each Ready Pod into kube-proxy load balancing',
      'How scale-down removes a Pod from Service endpoints BEFORE sending SIGTERM for zero-drop draining',
    ],
    steps: buildLinearSteps([
      {
        id: 'ps-1',
        shortLabel: '1 Pod Baseline',
        category: 'Problem',
        title: 'Start with 1 Pod handling 100% of Service traffic (load climbing to 85%)',
        paragraphs: [
          'Our `web` Deployment starts at `replicas: 1`. Every request from **Client** hits **Service: web** (`10.96.40.10`) and forwards to **Pod 1** (`10.244.1.11`).',
          'Watch carefully as you press **Next Step**: Pod 1 will stay anchored in place while new Pods spawn beside it and connect cleanly into the Service!',
        ],
        codeSnippet: 'kubectl get deploy,rs,pods -l app=web\n# READY: 1/1 · Pod 1 CPU: 85% (Saturated!)',
        keyIdea: 'Horizontal scaling adds identical stateless Pods behind the SAME stable Service VIP — clients never know or care how many Pods sit behind it.',
        metrics: [
          { label: 'Replicas', value: '1 / 1 (85% CPU)', tone: 'alert' },
          { label: 'Traffic Split', value: '100% → Pod 1' },
          { label: 'Service VIP', value: '10.96.40.10' },
        ],
        addNodes: [
          { id: 'client', label: 'Client Traffic', sublabel: '300 req/s', x: 95, y: 240, shape: 'hex', accent: 'cream' },
          { id: 'svc', label: 'Service: web', sublabel: 'ClusterIP 10.96.40.10', x: 300, y: 240, shape: 'platform', accent: 'plum', status: 'confirm', statusLabel: '1 Endpoint' },
          { id: 'rs', label: 'ReplicaSet: web', sublabel: 'spec.replicas: 1', x: 300, y: 78, shape: 'cube', accent: 'tangerine' },
          { id: 'pod1', label: 'Pod 1 (web-a1)', sublabel: '10.244.1.11 · 85% CPU', x: 565, y: 100, shape: 'pod', accent: 'marigold', loadPercent: 85, status: 'alert', statusLabel: 'Hot 85%', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-svc', from: 'client', to: 'svc', label: '300 req/s', kind: 'data', animated: true },
          { id: 'e-rs-p1', from: 'rs', to: 'pod1', kind: 'dashed' },
          { id: 'e-svc-p1', from: 'svc', to: 'pod1', label: '100% load', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ps-2',
        shortLabel: 'Scale to 2',
        category: 'Flow',
        title: 'kubectl scale --replicas=2 → Pod 2 spawns right beside Pod 1!',
        paragraphs: [
          'We run `kubectl scale deployment/web --replicas=2`. **ReplicaSet** immediately sees `Actual (1) < Desired (2)` and schedules **Pod 2** (`10.244.2.12`) beside Pod 1.',
          'Notice **Pod 1 stays untouched** serving live requests while Pod 2 boots and runs its Readiness probe!',
        ],
        codeSnippet: 'kubectl scale deployment/web --replicas=2',
        whatChanged: ['ReplicaSet desired count updated to 2', 'Pod 2 spawned beside Pod 1 in ContainerCreating / Probe check'],
        metrics: [
          { label: 'Desired / Ready', value: '2 / 1 (Booting Pod 2)', tone: 'accent' },
          { label: 'Pod 1', value: 'Uninterrupted', tone: 'confirm' },
          { label: 'Pod 2', value: 'Readiness Probe...', tone: 'accent' },
        ],
        updateNodes: {
          rs: { sublabel: 'spec.replicas: 2 (+1)', highlighted: true },
        },
        addNodes: [
          { id: 'pod2', label: 'Pod 2 (web-b2)', sublabel: '10.244.2.12 · Starting', x: 705, y: 240, shape: 'pod', accent: 'tangerine', loadPercent: 10, highlighted: true },
        ],
        addEdges: [
          { id: 'e-rs-p2', from: 'rs', to: 'pod2', label: 'spawn Pod 2', kind: 'control', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'ps-3',
        shortLabel: 'Pod 2 Connects',
        category: 'Mechanism',
        title: 'Pod 2 passes Readiness → Service wires Pod 2 in & load halves to 42%!',
        paragraphs: [
          'The instant **Pod 2** passes its Readiness probe, the EndpointSlice controller adds `10.244.2.12` to `Service: web`. `kube-proxy` updates node rules so **Client Traffic** splits `50% / 50%` across Pod 1 and Pod 2!',
          'Pod 1 immediately cools down from `85%` to `42%` CPU!',
        ],
        whatChanged: ['Pod 2 wired into Service: web EndpointSlice', 'Traffic split 50/50 — Pod 1 CPU dropped from 85% to 42%'],
        metrics: [
          { label: 'Ready Pods', value: '2 / 2 Connected', tone: 'confirm' },
          { label: 'Traffic Split', value: '50% / 50%', tone: 'confirm' },
          { label: 'Pod 1 / Pod 2', value: '42% / 43% CPU', tone: 'confirm' },
        ],
        updateNodes: {
          svc: { statusLabel: '2 Endpoints', highlighted: true },
          pod1: { sublabel: '10.244.1.11 · 42% CPU', loadPercent: 42, status: 'confirm', statusLabel: 'Cool 42%' },
          pod2: { sublabel: '10.244.2.12 · 43% CPU', loadPercent: 43, status: 'confirm', statusLabel: 'Ready 43%', highlighted: true },
        },
        updateEdges: {
          'e-svc-p1': { label: '50% load', kind: 'confirm' },
          'e-rs-p2': { label: undefined, kind: 'dashed', animated: false },
        },
        addEdges: [
          { id: 'e-svc-p2', from: 'svc', to: 'pod2', label: '50% load', kind: 'confirm', animated: true },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'ps-4',
        shortLabel: 'Pod 3 Joins',
        category: 'Flow',
        title: 'Scale to 3 → Pod 3 joins the Service pool, dropping load to 28% each!',
        paragraphs: [
          'Traffic spikes to `450 req/s`, so we scale to `replicas: 3`. **Pod 3** (`10.244.3.13`) boots, passes Readiness, and connects into `Service: web` right alongside Pod 1 and Pod 2 — splitting traffic cleanly `33% / 33% / 33%`!',
        ],
        codeSnippet: 'kubectl scale deployment/web --replicas=3\nkubectl get endpointslices -l kubernetes.io/service-name=web',
        whatChanged: ['Pod 3 spawned and wired into Service: web', 'All 3 Pods balanced at 33% traffic (~28% CPU each)'],
        metrics: [
          { label: 'Ready Pods', value: '3 / 3 Balanced', tone: 'confirm' },
          { label: 'Traffic Split', value: '33% × 3 Pods', tone: 'confirm' },
          { label: 'Avg CPU', value: '28% Per Pod', tone: 'confirm' },
        ],
        updateNodes: {
          rs: { sublabel: 'spec.replicas: 3' },
          svc: { statusLabel: '3 Endpoints' },
          pod1: { sublabel: '10.244.1.11 · 28% CPU', loadPercent: 28, statusLabel: '28% CPU' },
          pod2: { sublabel: '10.244.2.12 · 28% CPU', loadPercent: 28, statusLabel: '28% CPU' },
        },
        addNodes: [
          { id: 'pod3', label: 'Pod 3 (web-c3)', sublabel: '10.244.3.13 · 28% CPU', x: 565, y: 375, shape: 'pod', accent: 'saffron', loadPercent: 28, status: 'confirm', statusLabel: 'Ready 28%', highlighted: true },
        ],
        addEdges: [
          { id: 'e-rs-p3', from: 'rs', to: 'pod3', kind: 'dashed' },
          { id: 'e-svc-p3', from: 'svc', to: 'pod3', label: '33% load', kind: 'confirm', animated: true },
        ],
        updateEdges: {
          'e-svc-p1': { label: '33% load' },
          'e-svc-p2': { label: '33% load' },
        },
        completedObjectives: [2],
      },
      {
        id: 'ps-5',
        shortLabel: 'Graceful Drain',
        category: 'Mechanism',
        title: 'Scale back to 2: Service disconnects Pod 3 FIRST, then sends SIGTERM',
        paragraphs: [
          'When load subsides and we scale back to `2`, Kubernetes NEVER kills Pod 3 mid-request! First, EndpointSlice **removes Pod 3** from `Service: web` so zero new requests enter it; in parallel, `kubelet` runs `preStop` and sends `SIGTERM` to finish in-flight requests.',
        ],
        codeSnippet: 'kubectl scale deployment/web --replicas=2  # Endpoint removed → preStop → SIGTERM',
        whatChanged: ['Pod 3 removed from Service: web EndpointSlice before termination', 'Traffic rebalanced smoothly back to Pod 1 & Pod 2'],
        removeEdgeIds: ['e-svc-p3'],
        updateNodes: {
          rs: { sublabel: 'spec.replicas: 2 (-1)' },
          svc: { statusLabel: '2 Endpoints' },
          pod3: { accent: 'cream', dimmed: true, loadPercent: 0, status: 'alert', statusLabel: 'Draining SIGTERM', highlighted: true },
          pod1: { loadPercent: 42, sublabel: '10.244.1.11 · 42% CPU', statusLabel: '42% CPU' },
          pod2: { loadPercent: 42, sublabel: '10.244.2.12 · 42% CPU', statusLabel: '42% CPU' },
        },
        updateEdges: {
          'e-svc-p1': { label: '50% load' },
          'e-svc-p2': { label: '50% load' },
        },
        metrics: [
          { label: 'Pod 3 State', value: 'Terminating (Drained)', tone: 'accent' },
          { label: 'Dropped Req', value: '0 Requests!', tone: 'confirm' },
          { label: 'Active Pool', value: 'Pod 1 + Pod 2' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ps-6',
        shortLabel: 'Clean Steady 2',
        category: 'Recap',
        title: 'Pod 3 exits cleanly → 2 healthy Pods remain with zero dropped requests',
        paragraphs: [
          'Pod 3 finishes its in-flight requests and disappears smoothly from the cluster. Try clicking **Auto-Play** above to watch the entire 1 → 2 → 3 → 2 linear lifecycle animate continuously!',
        ],
        removeNodeIds: ['pod3'],
        updateNodes: {
          svc: { highlighted: true },
          pod1: { highlighted: true },
          pod2: { highlighted: true },
        },
        metrics: [
          { label: 'Final State', value: '2 / 2 Ready', tone: 'confirm' },
          { label: 'Zero Downtime', value: 'Guaranteed', tone: 'confirm' },
          { label: 'Scaling', value: 'Mastered', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'rolling-updates',
    moduleId: 'mod-05-workloads',
    orderInModule: 3,
    title: 'Zero-Downtime Rolling Updates & Instant Rollbacks',
    subtitle: 'See how a Deployment orchestrates Old ReplicaSet (v1) and New ReplicaSet (v2) side-by-side with maxSurge, maxUnavailable, and instant undo.',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'Why a Deployment never edits existing Pods in place — it creates a NEW ReplicaSet for every PodTemplate change',
      'How maxSurge and maxUnavailable control rollout speed vs minimum live capacity',
      'How Readiness probes automatically halt a broken v2 rollout before taking down v1',
      'How kubectl rollout undo switches traffic back to the preserved v1 ReplicaSet in seconds',
    ],
    steps: buildLinearSteps([
      {
        id: 'ru-1',
        shortLabel: 'v1 Production',
        category: 'Flow',
        title: 'Deployment manages RS-v1 running 2 healthy v1 Pods behind Service: api',
        paragraphs: [
          'Our `api` Deployment currently points to **RS-v1** (Revision 1), serving 100% of live traffic across two `v1` Pods (`v1-a` and `v1-b`).',
        ],
        codeSnippet: 'kubectl rollout history deployment/api  # REVISION 1: image=api:v1',
        keyIdea: 'Deployments manage ReplicaSets (NOT Pods directly). Keeping old ReplicaSets at 0 replicas is what makes instant rollbacks possible!',
        metrics: [
          { label: 'Active Version', value: 'v1 (2/2 Ready)', tone: 'confirm' },
          { label: 'Strategy', value: 'RollingUpdate' },
          { label: 'Surge / Unavail', value: '25% / 25%' },
        ],
        addNodes: [
          { id: 'svc', label: 'Service: api', sublabel: 'Zero-downtime VIP', x: 120, y: 230, shape: 'platform', accent: 'plum', status: 'confirm', statusLabel: '2 Ready' },
          { id: 'rs1', label: 'RS-v1 (Rev 1)', sublabel: 'replicas: 2', x: 350, y: 120, shape: 'cube', accent: 'marigold', highlighted: true },
          { id: 'v1a', label: 'Pod v1-a', sublabel: 'api:v1 · Ready', x: 625, y: 95, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'v1 Ready' },
          { id: 'v1b', label: 'Pod v1-b', sublabel: 'api:v1 · Ready', x: 625, y: 230, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'v1 Ready' },
        ],
        addEdges: [
          { id: 'e-rs1-a', from: 'rs1', to: 'v1a', kind: 'dashed' },
          { id: 'e-rs1-b', from: 'rs1', to: 'v1b', kind: 'dashed' },
          { id: 'e-svc-1a', from: 'svc', to: 'v1a', label: 'v1', kind: 'confirm', animated: true },
          { id: 'e-svc-1b', from: 'svc', to: 'v1b', label: 'v1', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ru-2',
        shortLabel: 'Surge RS-v2',
        category: 'Mechanism',
        title: 'kubectl set image api=api:v2 → Deployment spawns RS-v2 & surges Pod v2-a!',
        paragraphs: [
          'Changing `image: api:v2` computes a new PodTemplate hash. Deployment leaves RS-v1 alone at 2 replicas and creates **RS-v2** (`replicas: 1`, allowed by `maxSurge: 1`), booting **Pod v2-a** alongside v1!',
        ],
        codeSnippet: 'kubectl set image deployment/api api=myapp/api:v2',
        whatChanged: ['RS-v2 (Revision 2) created and surged first v2 Pod beside existing v1 Pods'],
        metrics: [
          { label: 'RS-v1 / RS-v2', value: '2 v1 · 1 v2 (Surge)', tone: 'accent' },
          { label: 'Live Capacity', value: '100% v1 Preserved', tone: 'confirm' },
          { label: 'v2-a Probe', value: 'Testing /readyz' },
        ],
        addNodes: [
          { id: 'rs2', label: 'RS-v2 (Rev 2)', sublabel: 'replicas: 1 (Surge)', x: 350, y: 345, shape: 'cube', accent: 'tangerine', highlighted: true },
          { id: 'v2a', label: 'Pod v2-a', sublabel: 'api:v2 · Ready!', x: 625, y: 365, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'v2 Ready', highlighted: true },
        ],
        addEdges: [
          { id: 'e-rs2-2a', from: 'rs2', to: 'v2a', label: 'surge +1', kind: 'control', animated: true },
          { id: 'e-svc-2a', from: 'svc', to: 'v2a', label: 'v2 live!', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'ru-3',
        shortLabel: 'Drain v1-b',
        category: 'Flow',
        title: 'Only AFTER v2-a passes Readiness does Deployment terminate v1-b!',
        paragraphs: [
          'Because `v2-a` passed Readiness, total available Pods reached 3. Now Deployment safely scales `RS-v1` down `2 → 1` (removing `v1-b`) and scales `RS-v2` up `1 → 2` (`v2-b`)!',
        ],
        whatChanged: ['v1-b drained cleanly after v2-a became Ready', 'v2-b spawned to complete rollout'],
        removeNodeIds: ['v1b'],
        updateNodes: {
          rs1: { sublabel: 'replicas: 1 (-1)' },
          rs2: { sublabel: 'replicas: 2 (+1)' },
        },
        addNodes: [
          { id: 'v2b', label: 'Pod v2-b', sublabel: 'api:v2 · Ready!', x: 625, y: 230, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'v2 Ready', highlighted: true },
        ],
        addEdges: [
          { id: 'e-rs2-2b', from: 'rs2', to: 'v2b', kind: 'dashed' },
          { id: 'e-svc-2b', from: 'svc', to: 'v2b', label: 'v2 live!', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'RS-v1 / RS-v2', value: '1 v1 · 2 v2', tone: 'accent' },
          { label: 'Service Pool', value: '3 Ready (Zero Drop)', tone: 'confirm' },
          { label: 'Next Step', value: 'Retire v1-a' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'ru-4',
        shortLabel: 'v2 Complete',
        category: 'Flow',
        title: 'Rollout complete: RS-v2 serves 100%, RS-v1 stays archived at replicas: 0',
        paragraphs: [
          '`v1-a` drains cleanly. Notice **RS-v1 is NOT deleted** — Kubernetes keeps the last `revisionHistoryLimit: 10` old ReplicaSets at `replicas: 0` specifically for instant rollbacks!',
        ],
        removeNodeIds: ['v1a'],
        updateNodes: {
          rs1: { sublabel: 'replicas: 0 (Saved Rev 1)', dimmed: true },
          rs2: { sublabel: 'replicas: 2 (Active)', status: 'confirm', statusLabel: '100% Live', highlighted: true },
        },
        metrics: [
          { label: 'Active Version', value: 'v2 (2/2 Ready)', tone: 'confirm' },
          { label: 'RS-v1 Kept?', value: 'Yes (replicas: 0)', tone: 'accent' },
          { label: 'Downtime', value: '0 ms', tone: 'confirm' },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'ru-5',
        shortLabel: 'Bad v3 Halted',
        category: 'Failure',
        title: 'Safety Net: If a broken v3 fails Readiness, the rollout FREEZES automatically!',
        paragraphs: [
          'Suppose `api:v3` has a crash bug. Because `v3` never passes its Readiness probe, Deployment refuses to scale down healthy `v2` Pods — leaving 100% of users on healthy `v2`!',
        ],
        codeSnippet: 'kubectl rollout status deployment/api\n# Waiting for deployment "api" rollout to finish: 1 out of 2 new replicas...',
        addNodes: [
          { id: 'v3bad', label: 'Pod v3 (Bug!)', sublabel: 'Readiness 500 — Halted', x: 625, y: 95, shape: 'pod', accent: 'alert', status: 'alert', statusLabel: 'Not Ready (Blocked)', highlighted: true },
        ],
        metrics: [
          { label: 'v3 Status', value: 'Blocked at Probe!', tone: 'alert' },
          { label: 'v2 Production', value: '100% Protected!', tone: 'confirm' },
          { label: 'Remedy', value: 'rollout undo' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'ru-6',
        shortLabel: 'Instant Undo',
        category: 'Recap',
        title: 'kubectl rollout undo deployment/api reverts cleanly in seconds',
        paragraphs: [
          'Run `kubectl rollout undo deployment/api` (or `--to-revision=1`) to discard the bad rollout and restore your previous verified ReplicaSet immediately!',
        ],
        codeSnippet: 'kubectl rollout undo deployment/api --to-revision=1',
        removeNodeIds: ['v3bad'],
        updateNodes: {
          rs2: { highlighted: true },
          v2a: { highlighted: true },
          v2b: { highlighted: true },
        },
        metrics: [
          { label: 'Rollback Cmd', value: 'rollout undo', tone: 'confirm' },
          { label: 'History Kept', value: 'revisionHistoryLimit: 10' },
          { label: 'Zero-Downtime', value: 'Mastered', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'statefulsets-daemonsets-jobs',
    moduleId: 'mod-05-workloads',
    orderInModule: 4,
    title: 'StatefulSets, DaemonSets, Jobs & CronJobs',
    subtitle: 'Pick the exact right controller for databases (stable DNS + PVC), node agents (1 per node), and finite batch/scheduled jobs.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Why databases require StatefulSets with sticky ordinal names (pg-0, pg-1), Headless DNS, and dedicated PVCs',
      'How DaemonSets automatically place exactly one agent Pod onto every matching node (including newly joined nodes)',
      'How Jobs control parallel batch runs using completions, parallelism, and backoffLimit',
      'How CronJobs manage scheduled runs and concurrencyPolicy (Allow / Forbid / Replace)',
    ],
    steps: buildLinearSteps([
      {
        id: 'sdj-1',
        shortLabel: 'StatefulSet db-0',
        category: 'Mechanism',
        title: 'StatefulSet creates ordered Pod db-0 with its own sticky PVC & Headless DNS',
        paragraphs: [
          'Deployments give Pods random suffixes (`web-7f8a`) sharing one PVC — fatal for replicated databases! **StatefulSet** + a **Headless Service** (`clusterIP: None`) boots **`db-0`** first with permanent DNS `db-0.db-hl.prod.svc` and dedicated `data-db-0` PVC!',
        ],
        codeSnippet: 'serviceName: db-hl   # clusterIP: None (Headless)\nvolumeClaimTemplates:\n  - metadata: { name: data }  # Generates data-db-0, data-db-1...',
        keyIdea: 'Match the workload to its controller: Stateless = Deployment · Databases = StatefulSet · Node Agents = DaemonSet · Finite/Scheduled = Job/CronJob.',
        metrics: [
          { label: 'Pod Identity', value: 'db-0 (Sticky)', tone: 'confirm' },
          { label: 'DNS Record', value: 'db-0.db-hl.svc', tone: 'accent' },
          { label: 'Storage', value: 'PVC data-db-0' },
        ],
        addNodes: [
          { id: 'hl', label: 'Headless Service', sublabel: 'clusterIP: None (Direct DNS)', x: 130, y: 155, shape: 'platform', accent: 'plum' },
          { id: 'db0', label: 'Stateful: db-0', sublabel: 'Primary · PVC data-db-0', x: 380, y: 155, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Ordinal 0', highlighted: true },
        ],
        addEdges: [
          { id: 'e-hl-0', from: 'hl', to: 'db0', label: 'db-0.db-hl', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'sdj-2',
        shortLabel: 'Ordered db-1',
        category: 'Flow',
        title: 'Only AFTER db-0 is Ready does StatefulSet boot db-1 with PVC data-db-1',
        paragraphs: [
          'StatefulSets enforce strict **OrderedReady** scaling (`0 → 1 → 2` up, `2 → 1 → 0` down). If `db-1` crashes and reschedules onto another node, Kubernetes re-attaches its exact **`data-db-1`** volume — zero split-brain data loss!',
        ],
        whatChanged: ['db-1 spawned in strict order after db-0 Ready with its own sticky PVC data-db-1'],
        metrics: [
          { label: 'Order', value: 'db-0 Ready → db-1', tone: 'confirm' },
          { label: 'PVC Binding', value: '1-to-1 Sticky PVC', tone: 'confirm' },
          { label: 'Scale Down', value: 'Deletes db-1 First' },
        ],
        addNodes: [
          { id: 'db1', label: 'Stateful: db-1', sublabel: 'Replica · PVC data-db-1', x: 650, y: 155, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Ordinal 1', highlighted: true },
        ],
        addEdges: [
          { id: 'e-0-1', from: 'db0', to: 'db1', label: 'WAL replicate', kind: 'data', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'sdj-3',
        shortLabel: 'DaemonSet Agents',
        category: 'Mechanism',
        title: 'DaemonSet guarantees 1 agent Pod (FluentBit / NodeExporter / CNI) per node',
        paragraphs: [
          'Need a log collector, Prometheus node-exporter, or Falco sensor on **every** worker node? A **DaemonSet** automatically places one Pod per node — and whenever Autoscaler adds a new node, DaemonSet immediately schedules an agent there!',
        ],
        whatChanged: ['DaemonSet agents deployed 1-per-node beneath StatefulSet workloads'],
        metrics: [
          { label: 'Controller', value: 'DaemonSet', tone: 'accent' },
          { label: 'Placement', value: '1 Pod Per Node', tone: 'confirm' },
          { label: 'Use Cases', value: 'CNI, Logs, Metrics' },
        ],
        addNodes: [
          { id: 'ds', label: 'DaemonSet: node-agent', sublabel: 'Auto-placed on EVERY node', x: 130, y: 335, shape: 'hex', accent: 'orchid', status: 'confirm', statusLabel: '1 / Node', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ds-0', from: 'ds', to: 'db0', label: 'scrapes node-1', kind: 'control', animated: true },
          { id: 'e-ds-1', from: 'ds', to: 'db1', label: 'scrapes node-2', kind: 'control', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'sdj-4',
        shortLabel: 'Batch Job',
        category: 'Mechanism',
        title: 'Job runs finite work to Exit 0 (completions: 4, parallelism: 2)',
        paragraphs: [
          'Deployments restart containers forever! For finite tasks (DB schema migration, video transcoding), use a **Job** with `restartPolicy: OnFailure` (or `Never`), `completions: 4`, `parallelism: 2`, and `backoffLimit: 3`.',
        ],
        codeSnippet: 'kind: Job\nspec:\n  completions: 4\n  parallelism: 2\n  backoffLimit: 3\n  ttlSecondsAfterFinished: 300',
        whatChanged: ['Batch Job added executing finite tasks to clean Completed (Exit 0) state'],
        addNodes: [
          { id: 'job', label: 'Job: db-migrate', sublabel: '4 completions · 2 parallel', x: 380, y: 335, shape: 'cube', accent: 'saffron', status: 'confirm', statusLabel: 'Completed (4/4)', highlighted: true },
        ],
        addEdges: [
          { id: 'e-job-db', from: 'job', to: 'db0', label: 'run schema SQL', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Completions', value: '4 / 4 Exit 0', tone: 'confirm' },
          { label: 'Parallelism', value: '2 Workers' },
          { label: 'Auto Cleanup', value: 'ttlSecondsAfterFinished' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'sdj-5',
        shortLabel: 'CronJob Schedule',
        category: 'Flow',
        title: 'CronJob triggers Jobs on a cron schedule with concurrencyPolicy: Forbid',
        paragraphs: [
          'Wrap any Job template in a **CronJob** (`schedule: "0 2 * * *"` for 2 AM daily backups). Set `concurrencyPolicy: Forbid` so a slow backup never overlaps with the next run, and `successfulJobsHistoryLimit: 3` to keep history tidy!',
        ],
        codeSnippet: 'kind: CronJob\nspec:\n  schedule: "0 2 * * *"\n  concurrencyPolicy: Forbid   # Allow | Forbid | Replace',
        whatChanged: ['CronJob scheduler attached triggering daily backup Jobs cleanly'],
        addNodes: [
          { id: 'cron', label: 'CronJob: 0 2 * * *', sublabel: 'concurrencyPolicy: Forbid', x: 650, y: 335, shape: 'storage', accent: 'plum', status: 'confirm', statusLabel: 'Scheduled', highlighted: true },
        ],
        addEdges: [
          { id: 'e-cr-job', from: 'cron', to: 'job', label: 'spawns Job', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Schedule', value: '0 2 * * * (2 AM)', tone: 'accent' },
          { label: 'Overlap Policy', value: 'Forbid (Safe)', tone: 'confirm' },
          { label: 'Manual Trigger', value: 'create job --from=cj/...' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'sdj-6',
        shortLabel: 'Controller Map',
        category: 'Recap',
        title: 'Complete Kubernetes Workload Controller Decision Guide',
        paragraphs: [
          'CKA speed tip: trigger any CronJob immediately for testing with `kubectl create job test-now --from=cronjob/nightly-backup`!',
        ],
        updateNodes: {
          db0: { highlighted: true },
          ds: { highlighted: true },
          cron: { highlighted: true },
        },
        metrics: [
          { label: 'DBs / Queues', value: 'StatefulSet', tone: 'confirm' },
          { label: 'Every Node', value: 'DaemonSet', tone: 'confirm' },
          { label: 'Batch / Cron', value: 'Job / CronJob', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'hpa-cluster-autoscaling',
    moduleId: 'mod-05-workloads',
    orderInModule: 5,
    title: 'HPA, VPA, Cluster Autoscaler & Karpenter',
    subtitle: 'Connect Metrics Server → HPA Pod scaling → Pending Pods → Cloud Node provisioning (Cluster Autoscaler / Karpenter) end to end.',
    durationMin: 11,
    level: 'Advanced',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'eks',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Why HPA requires BOTH Metrics Server AND explicit resources.requests on Pods to calculate utilization %',
      'The exact HPA formula: desiredReplicas = ceil(currentReplicas * currentMetric / targetMetric)',
      'How Cluster Autoscaler / Karpenter watches Pending Unschedulable Pods and provisions fresh cloud VMs',
      'When to pair HPA (horizontal pods) vs VPA (vertical sizing) vs KEDA (event/queue scaling to zero)',
    ],
    steps: buildLinearSteps([
      {
        id: 'hpa-1',
        shortLabel: 'Metrics Scrape',
        category: 'Internals',
        title: 'Metrics Server scrapes kubelet cAdvisor every 15s (requires CPU requests!)',
        paragraphs: [
          'Without `resources.requests.cpu`, **HPA** displays `<unknown>/70%` and cannot scale! Here, our 2 `api` Pods each request `500m` CPU, and **Metrics Server** reports live usage spiking to `700m` (`140%` of request)!',
        ],
        codeSnippet: 'kubectl top pods\n# api-1   700m (140% of 500m request!)   210Mi',
        keyIdea: 'HPA scales PODS based on utilization vs requests; Cluster Autoscaler / Karpenter scales NODES whenever Pods go Pending for lack of room.',
        metrics: [
          { label: 'CPU Request', value: '500m / Pod' },
          { label: 'Live Usage', value: '700m (140%!)', tone: 'alert' },
          { label: 'HPA Target', value: '70% Avg CPU', tone: 'accent' },
        ],
        addNodes: [
          { id: 'ms', label: 'Metrics Server', sublabel: 'Scrapes kubelet cAdvisor', x: 130, y: 140, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: '140% CPU Read', highlighted: true },
          { id: 'pods', label: 'Deployment: api', sublabel: '2 Pods · 140% of Request', x: 410, y: 260, shape: 'pod', accent: 'marigold', loadPercent: 95, status: 'alert', statusLabel: 'Hot 140%', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ms-p', from: 'ms', to: 'pods', label: 'scrape cAdvisor', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'hpa-2',
        shortLabel: 'HPA Formula',
        category: 'Mechanism',
        title: 'HPA computes ceil(2 × 140% / 70%) = 4 Replicas and patches Deployment!',
        paragraphs: [
          'Every 15 seconds, the **HPA Controller** evaluates `ceil(2 × 140 / 70) = 4`. It immediately patches `Deployment/api` `spec.replicas: 2 → 4` (clamped between `minReplicas: 2` and `maxReplicas: 10`).',
        ],
        codeSnippet: 'kubectl autoscale deployment api --cpu-percent=70 --min=2 --max=10\n# desired = ceil(2 * (140 / 70)) = 4 Pods',
        whatChanged: ['HPA evaluated 140% / 70% and scaled Deployment from 2 → 4 Pods'],
        metrics: [
          { label: 'Formula', value: 'ceil(2 × 140/70) = 4', tone: 'accent' },
          { label: 'New Desired', value: '4 Replicas', tone: 'confirm' },
          { label: 'Sync Loop', value: 'Every 15 sec' },
        ],
        addNodes: [
          { id: 'hpa', label: 'HPA Controller', sublabel: 'Target 70% → Scale to 4', x: 410, y: 95, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'Replicas: 2→4', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ms-hpa', from: 'ms', to: 'hpa', label: '140% metric', kind: 'data', animated: true },
          { id: 'e-hpa-p', from: 'hpa', to: 'pods', label: 'scale → 4', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'hpa-3',
        shortLabel: 'Pending Pods',
        category: 'Problem',
        title: 'Node 1 is full — Pod 3 & Pod 4 stick in Pending (Insufficient cpu)!',
        paragraphs: [
          'HPA scaled Pods to 4, but existing worker Node 1 has zero free CPU left! `kube-scheduler` marks Pod 3 and Pod 4 **`Pending: Insufficient cpu`** — the exact signal that wakes up Node Autoscaling!',
        ],
        whatChanged: ['2 new Pods hit Pending (Insufficient cpu) on full existing node'],
        metrics: [
          { label: 'Running / Pending', value: '2 Run · 2 Pending', tone: 'alert' },
          { label: 'Reason', value: 'Insufficient cpu', tone: 'alert' },
          { label: 'Next Layer', value: 'Node Autoscaler' },
        ],
        addNodes: [
          { id: 'pend', label: 'Pending Pods (×2)', sublabel: 'Insufficient cpu on Node 1', x: 410, y: 390, shape: 'pod', accent: 'alert', status: 'alert', statusLabel: 'Unschedulable', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-pend', from: 'pods', to: 'pend', label: 'no room!', kind: 'alert', animated: true },
        ],
        completedObjectives: [2],
      },
      {
        id: 'hpa-4',
        shortLabel: 'Karpenter / CA',
        category: 'Flow',
        title: 'Cluster Autoscaler / Karpenter detects Pending Pods & boots a right-sized VM!',
        paragraphs: [
          '**Cluster Autoscaler** (scales ASG/VMSS node groups) or **Karpenter** (provisions exact right-sized EC2/Azure VMs directly in ~35s!) sees the Pending Pods and calls the Cloud API to launch `worker-new`!',
        ],
        whatChanged: ['Cloud Node Autoscaler / Karpenter provisioned fresh worker-new VM'],
        metrics: [
          { label: 'Provisioner', value: 'Karpenter / CA', tone: 'confirm' },
          { label: 'Launch Speed', value: '~35s (Karpenter)', tone: 'confirm' },
          { label: 'New Capacity', value: '+4 vCPU Node', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'ca', label: 'Karpenter / Autoscaler', sublabel: 'Provisions Cloud Node', x: 685, y: 140, shape: 'cloud', accent: 'orchid', status: 'confirm', statusLabel: 'VM Provisioned', highlighted: true },
          { id: 'node2', label: 'worker-new (Ready)', sublabel: 'Absorbs Pending Pods', x: 685, y: 315, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'Joined Cluster', highlighted: true },
        ],
        addEdges: [
          { id: 'e-pend-ca', from: 'pend', to: 'ca', label: 'watch Pending', kind: 'control', animated: true },
          { id: 'e-ca-n2', from: 'ca', to: 'node2', label: 'RunInstances()', kind: 'confirm', animated: true },
        ],
        completedObjectives: [2],
        runtimeOverrides: {
          aks: {
            nodePatches: { ca: { label: 'AKS Node Autoprovision', sublabel: 'Karpenter on Azure VMSS' } },
            runtimeNote: 'Azure AKS offers both VMSS Cluster Autoscaler and managed Karpenter (Node Autoprovisioning) directly.',
          },
          eks: {
            nodePatches: { ca: { label: 'EKS Karpenter / Auto', sublabel: 'Right-sized Spot + On-Demand' } },
            runtimeNote: 'AWS EKS Auto Mode / Karpenter skips ASGs and provisions optimal EC2 Spot/On-Demand instances in seconds.',
          },
        },
      },
      {
        id: 'hpa-5',
        shortLabel: 'Stabilized',
        category: 'Mechanism',
        title: 'Pending Pods bind to worker-new → CPU drops cleanly to 70%!',
        paragraphs: [
          'Both Pending Pods bind immediately onto `worker-new` and join the Service. Average CPU falls right back to `70%`! When traffic drops later, HPA respects a **5-minute scale-down stabilization window** to prevent thrashing.',
        ],
        whatChanged: ['Pending Pods scheduled on worker-new; fleet cooled cleanly to 70%'],
        removeNodeIds: ['pend'],
        updateNodes: {
          pods: { sublabel: '4 / 4 Running · 70% CPU', loadPercent: 70, status: 'confirm', statusLabel: '4 Ready (70%)', highlighted: true },
          node2: { sublabel: 'Running Pods 3 & 4', highlighted: true },
        },
        addEdges: [
          { id: 'e-p-n2', from: 'pods', to: 'node2', label: '2 Pods bound', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Running Pods', value: '4 / 4 Ready', tone: 'confirm' },
          { label: 'Avg CPU', value: '70% (On Target)', tone: 'confirm' },
          { label: 'Scale-Down Wait', value: '300s Stabilize' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'hpa-6',
        shortLabel: 'HPA vs VPA vs KEDA',
        category: 'Recap',
        title: 'Choose wisely: HPA (replicas) · VPA (CPU/RAM size) · KEDA (queues → 0)',
        paragraphs: [
          'Never attach HPA and VPA both targeting CPU on the same Deployment (they fight each other!). Use **HPA** for stateless HTTP, **VPA** for right-sizing databases/singletons, and **KEDA** to scale SQS/Kafka workers all the way down to `0`!',
        ],
        metrics: [
          { label: 'HPA', value: 'Horizontal Replicas', tone: 'confirm' },
          { label: 'VPA', value: 'Vertical CPU/RAM' },
          { label: 'KEDA', value: 'Queue Scale-to-0', tone: 'accent' },
        ],
        updateNodes: {
          hpa: { highlighted: true },
          ca: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  /* =========================================================================
     MODULE 06: NETWORKING, DNS & GATEWAY — CKA + CKS (5 Lessons)
     ========================================================================= */
  {
    id: 'cni-pod-networking',
    moduleId: 'mod-06-networking',
    orderInModule: 1,
    title: 'CNI Internals: veth Pairs, VXLAN, BGP & Cilium eBPF',
    subtitle: 'Trace a packet from Pod A on Node 1 to Pod B on Node 2 across veth pairs, CNI overlays, VPC ENIs, and eBPF kernel bypass.',
    durationMin: 12,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'The three fundamental Kubernetes flat-network rules (every Pod gets a unique IP with zero Pod-to-Pod NAT)',
      'How CNI plugins wire each Pod network namespace to the host using a virtual Ethernet (veth) cable pair',
      'How cross-node packets travel via VXLAN overlays (Flannel), native BGP (Calico), or Cloud VPC ENIs (EKS/AKS)',
      'How Cilium eBPF bypasses slow iptables chains directly inside the Linux kernel socket/TC layer',
    ],
    steps: buildLinearSteps([
      {
        id: 'cni-1',
        shortLabel: 'Pod A + veth',
        category: 'Internals',
        title: 'CNI creates a veth cable connecting Pod A (10.244.1.5) to Node 1',
        paragraphs: [
          'Kubernetes itself does NOT implement networking — it delegates to a **CNI plugin** (Calico, Cilium, Flannel, AWS VPC CNI). On Pod creation, CNI allocates IP `10.244.1.5` and plugs one end of a Linux **`veth` pair** (`eth0`) into Pod A and the other (`vethA`) onto Node 1.',
        ],
        codeSnippet: 'ip link show type veth   # Virtual patch cable from Pod NET NS → Host NET NS',
        keyIdea: 'Kubernetes enforces one flat IP rule: every Pod can reach every other Pod across ANY node using its real IP — without NAT!',
        metrics: [
          { label: 'Pod A IP', value: '10.244.1.5', tone: 'accent' },
          { label: 'Link Type', value: 'Linux veth Pair' },
          { label: 'NAT Used?', value: 'No (Flat Network)', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'poda', label: 'Pod A (Node 1)', sublabel: 'eth0: 10.244.1.5', x: 120, y: 145, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: '10.244.1.5', highlighted: true },
          { id: 'n1', label: 'Node 1 Bridge / CNI', sublabel: 'CIDR 10.244.1.0/24', x: 265, y: 315, shape: 'platform', accent: 'plum', highlighted: true },
        ],
        addEdges: [
          { id: 'e-pa-n1', from: 'poda', to: 'n1', label: 'veth pair', kind: 'data', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'cni-2',
        shortLabel: 'Node 2 Target',
        category: 'Flow',
        title: 'Pod A sends a TCP packet to Pod B (10.244.2.9) living on Node 2',
        paragraphs: [
          'Pod A’s routing table sees `10.244.2.9` is outside its local subnet, so it forwards the packet over `veth` to **Node 1**. Node 1 checks its CNI route table: `10.244.2.0/24` lives on **Node 2** (`192.168.1.20`)!',
        ],
        whatChanged: ['Target Node 2 (10.244.2.0/24) and Pod B (10.244.2.9) added'],
        metrics: [
          { label: 'Source', value: '10.244.1.5 (Node 1)' },
          { label: 'Destination', value: '10.244.2.9 (Node 2)', tone: 'accent' },
          { label: 'Cross-Node?', value: 'Yes (Needs CNI Fabric)' },
        ],
        addNodes: [
          { id: 'n2', label: 'Node 2 Bridge / CNI', sublabel: 'CIDR 10.244.2.0/24', x: 560, y: 315, shape: 'platform', accent: 'plum' },
          { id: 'podb', label: 'Pod B (Node 2)', sublabel: 'eth0: 10.244.2.9', x: 705, y: 145, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: '10.244.2.9', highlighted: true },
        ],
        addEdges: [
          { id: 'e-n2-pb', from: 'n2', to: 'podb', label: 'veth pair', kind: 'data', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'cni-3',
        shortLabel: 'VXLAN / BGP / ENI',
        category: 'Mechanism',
        title: 'CNI transports the packet across the node fabric (VXLAN vs BGP vs VPC ENI)',
        paragraphs: [
          'How does the packet cross from Node 1 to Node 2? **Flannel** wraps it in a UDP **VXLAN** tunnel (`:8472`). **Calico BGP** routes raw IP packets with zero encapsulation overhead. **AWS VPC CNI** & **Azure CNI** assign real routable cloud VPC IPs straight to Pods!',
          'Toggle **K3s**, **EKS**, and **AKS** above to compare!',
        ],
        whatChanged: ['CNI cross-node dataplane tunnel/routing link established between Node 1 and Node 2'],
        metrics: [
          { label: 'Dataplane', value: 'VXLAN / BGP / eBPF', tone: 'accent' },
          { label: 'Pod-to-Pod NAT', value: 'Zero NAT!', tone: 'confirm' },
          { label: 'Delivery', value: '10.244.1.5 → .2.9', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'fabric', label: 'CNI Cross-Node Fabric', sublabel: 'VXLAN :8472 / Calico BGP / VPC', x: 412, y: 145, shape: 'hex', accent: 'saffron', status: 'confirm', statusLabel: 'Flat Routed', highlighted: true },
        ],
        addEdges: [
          { id: 'e-n1-fab', from: 'n1', to: 'fabric', label: 'encap / route', kind: 'confirm', animated: true },
          { id: 'e-fab-n2', from: 'fabric', to: 'n2', label: 'decap → Node 2', kind: 'confirm', animated: true },
        ],
        completedObjectives: [2],
        runtimeOverrides: {
          k3s: {
            nodePatches: { fabric: { label: 'Flannel VXLAN (:8472)', sublabel: 'Default K3s overlay CNI' } },
            runtimeNote: 'K3s ships with embedded Flannel VXLAN out of the box (replaceable with Cilium or Calico via --flannel-backend=none).',
          },
          eks: {
            nodePatches: { fabric: { label: 'AWS VPC CNI (Native ENI)', sublabel: 'Real VPC IPs · Zero Overlay!' } },
            runtimeNote: 'AWS VPC CNI attaches EC2 ENIs so Pods receive native VPC subnet IPs with line-rate routing and zero VXLAN overhead.',
          },
          aks: {
            nodePatches: { fabric: { label: 'Azure CNI Overlay / Cilium', sublabel: 'VNet Routed + eBPF Powered' } },
            runtimeNote: 'Modern Azure AKS runs Azure CNI Powered by Cilium eBPF for high-scale IP conservation and L7 network policies.',
          },
        },
      },
      {
        id: 'cni-4',
        shortLabel: 'Cilium eBPF',
        category: 'Internals',
        title: 'Cilium eBPF accelerates routing & policy right inside the Linux kernel!',
        paragraphs: [
          'Traditional CNIs program thousands of linear `iptables` rules (O(N) lookup). **Cilium** compiles **eBPF** bytecode attached directly to Linux socket/TC hooks — performing O(1) hash-map routing and replacing `kube-proxy` altogether!',
        ],
        whatChanged: ['Cilium eBPF kernel fast-path highlighted with O(1) hash map lookups'],
        updateNodes: {
          fabric: { label: 'Cilium eBPF Datapath', sublabel: 'O(1) Kernel Hash Map · No iptables', accent: 'orchid', statusLabel: 'eBPF Fast-Path', highlighted: true },
        },
        metrics: [
          { label: 'iptables Cost', value: 'O(N) Linear Scan' },
          { label: 'Cilium eBPF', value: 'O(1) Kernel Map!', tone: 'confirm' },
          { label: 'Observability', value: 'Hubble L3/L4/L7' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'cni-5',
        shortLabel: 'CNI Config Path',
        category: 'Internals',
        title: 'CKA Tip: Where kubelet finds CNI config & binaries on every node',
        paragraphs: [
          'If Pods stay stuck in `ContainerCreating` with `networkPlugin cni failed`, inspect `/etc/cni/net.d/` (JSON config) and `/opt/cni/bin/` (plugin binaries) on the worker node!',
        ],
        codeSnippet: 'ls /etc/cni/net.d/   # 10-calico.conflist / 05-cilium.conflist\nls /opt/cni/bin/     # bridge, loopback, host-local, calico, cilium-cni',
        metrics: [
          { label: 'CNI Configs', value: '/etc/cni/net.d/', tone: 'accent' },
          { label: 'CNI Binaries', value: '/opt/cni/bin/' },
          { label: 'NotReady Cause', value: 'Missing CNI Plugin!' },
        ],
        updateNodes: {
          n1: { highlighted: true },
          n2: { highlighted: true },
        },
        completedObjectives: [1, 2],
      },
      {
        id: 'cni-6',
        shortLabel: 'Flat Fabric Ready',
        category: 'Recap',
        title: 'Every Pod now shares one flat, routable cluster address space',
        paragraphs: [
          'Because Pod IPs are ephemeral (changing whenever a Pod restarts), next we layer **Services** and **CoreDNS** on top of this flat CNI fabric!',
        ],
        updateNodes: {
          poda: { highlighted: true },
          podb: { highlighted: true },
          fabric: { highlighted: true },
        },
        metrics: [
          { label: 'Pod A → Pod B', value: 'Direct Real IPs', tone: 'confirm' },
          { label: 'CNI Options', value: 'Calico / Cilium / VPC', tone: 'confirm' },
          { label: 'Next Layer', value: 'Services & kube-proxy' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'services-kubeproxy-coredns',
    moduleId: 'mod-06-networking',
    orderInModule: 2,
    title: 'Services, EndpointSlices & kube-proxy DNAT',
    subtitle: 'See why a ClusterIP is a virtual IP that never binds a network card — and how kube-proxy intercepts packets via iptables, IPVS, or eBPF.',
    durationMin: 11,
    level: 'Beginner',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'Why Service ClusterIPs are purely virtual (cannot be pinged via ICMP) and implemented via kernel DNAT',
      'How label selectors connect Services → EndpointSlices → Ready Pod IPs automatically',
      'The differences between ClusterIP, NodePort (30000–32767), LoadBalancer, and ExternalName Services',
      'How externalTrafficPolicy: Local preserves client source IP and avoids extra cross-node hops',
    ],
    steps: buildLinearSteps([
      {
        id: 'sk-1',
        shortLabel: 'Virtual ClusterIP',
        category: 'Internals',
        title: 'Service "api" allocates a stable Virtual IP (10.96.20.15) with NO NIC',
        paragraphs: [
          'A `ClusterIP` (`10.96.20.15`) is NOT a running proxy server or a Linux network interface! You cannot `ping` it. Instead, `kube-proxy` (or Cilium eBPF) watches `EndpointSlices` and installs kernel packet-rewriting rules on **every node**.',
        ],
        codeSnippet: 'kubectl get svc,endpointslices -l app=api\n# CLUSTER-IP: 10.96.20.15 · ENDPOINTS: 10.244.1.8:8080, 10.244.2.14:8080',
        keyIdea: 'A Kubernetes Service is a distributed kernel DNAT rule-set synced to every node by kube-proxy from EndpointSlices.',
        metrics: [
          { label: 'Service VIP', value: '10.96.20.15 (Virtual)', tone: 'accent' },
          { label: 'Matching Pods', value: 'selector: app=api' },
          { label: 'Backing API', value: 'EndpointSlice' },
        ],
        addNodes: [
          { id: 'client', label: 'Client Pod', sublabel: 'curl http://api:80', x: 110, y: 225, shape: 'pod', accent: 'cream', highlighted: true },
          { id: 'kp', label: 'kube-proxy (Node)', sublabel: 'DNAT 10.96.20.15 → Pod IP', x: 385, y: 225, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'iptables/IPVS/eBPF', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-kp', from: 'client', to: 'kp', label: 'dst 10.96.20.15:80', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'sk-2',
        shortLabel: 'EndpointSlice Sync',
        category: 'Mechanism',
        title: 'EndpointSlice controller populates ONLY Ready Pods matching app=api',
        paragraphs: [
          'The `EndpointSlice` controller watches Pods matching `selector: { app: api }`. Only Pods passing their **Readiness Probe** enter the slice (`10.244.1.8:8080` and `10.244.2.14:8080`).',
        ],
        whatChanged: ['2 Ready backend Pods wired into EndpointSlice and kernel DNAT pool'],
        metrics: [
          { label: 'Backend Pool', value: '2 Ready Pods', tone: 'confirm' },
          { label: 'Port Map', value: 'port:80 → targetPort:8080' },
          { label: 'Distribution', value: '50% / 50% DNAT', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'p1', label: 'Pod api-1', sublabel: '10.244.1.8:8080', x: 690, y: 120, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Ready Endpoint', highlighted: true },
          { id: 'p2', label: 'Pod api-2', sublabel: '10.244.2.14:8080', x: 690, y: 330, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Ready Endpoint', highlighted: true },
        ],
        addEdges: [
          { id: 'e-kp-p1', from: 'kp', to: 'p1', label: 'DNAT 50%', kind: 'confirm', animated: true },
          { id: 'e-kp-p2', from: 'kp', to: 'p2', label: 'DNAT 50%', kind: 'confirm', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'sk-3',
        shortLabel: 'Unready Removed',
        category: 'Failure',
        title: 'Pod api-2 fails Readiness → EndpointSlice pulls it instantly!',
        paragraphs: [
          'If `api-2` hangs or fails `/readyz`, its IP vanishes from the `EndpointSlice` within milliseconds, and `kube-proxy` stops DNAT-ing new connections to `api-2` — routing 100% cleanly to `api-1`!',
        ],
        whatChanged: ['api-2 removed from EndpointSlice on Readiness failure; 100% traffic routed to api-1'],
        removeEdgeIds: ['e-kp-p2'],
        updateNodes: {
          p2: { accent: 'alert', status: 'alert', statusLabel: 'NotReady (Pulled)', dimmed: true, highlighted: true },
          p1: { highlighted: true },
        },
        updateEdges: {
          'e-kp-p1': { label: 'DNAT 100% Safe', kind: 'confirm' },
        },
        metrics: [
          { label: 'api-2', value: 'Removed from Slice', tone: 'alert' },
          { label: 'api-1', value: '100% Traffic', tone: 'confirm' },
          { label: 'User Errors', value: '0% Impact', tone: 'confirm' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'sk-4',
        shortLabel: 'NodePort & LB',
        category: 'Mechanism',
        title: 'Service Types build on each other: ClusterIP → NodePort → LoadBalancer',
        paragraphs: [
          '**ClusterIP** = internal VIP only. **NodePort** opens a static port (`30000–32767`) on EVERY worker node and routes into the ClusterIP. **LoadBalancer** asks AWS/Azure/GCP to provision a cloud NLB pointing at those NodePorts (or directly at Pod IPs)!',
        ],
        whatChanged: ['Cloud LoadBalancer + NodePort :30080 entry layered in front of ClusterIP'],
        addNodes: [
          { id: 'lb', label: 'Cloud LB → :30080', sublabel: 'NLB / Azure LB → NodePort', x: 385, y: 82, shape: 'cloud', accent: 'saffron', status: 'confirm', statusLabel: 'External Entry', highlighted: true },
        ],
        addEdges: [
          { id: 'e-lb-kp', from: 'lb', to: 'kp', label: 'NodePort :30080', kind: 'control', animated: true },
        ],
        updateNodes: {
          p2: { accent: 'tangerine', status: 'confirm', statusLabel: 'Recovered', dimmed: false },
        },
        metrics: [
          { label: 'ClusterIP', value: 'Internal Only' },
          { label: 'NodePort', value: 'Every Node :30000-32767' },
          { label: 'LoadBalancer', value: 'Cloud NLB + NodePort', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'sk-5',
        shortLabel: 'Traffic Policy',
        category: 'Internals',
        title: 'externalTrafficPolicy: Local preserves Client IP & avoids double-hop SNAT',
        paragraphs: [
          'Default `externalTrafficPolicy: Cluster` SNATs external traffic across nodes (hiding real client IPs from your logs!). Setting **`externalTrafficPolicy: Local`** keeps traffic on the receiving node’s local Pods and preserves the real client IP!',
        ],
        codeSnippet: 'spec:\n  type: LoadBalancer\n  externalTrafficPolicy: Local   # Preserves real client source IP!',
        addEdges: [
          { id: 'e-kp-p2-rec', from: 'kp', to: 'p2', label: 'DNAT 50%', kind: 'confirm', animated: true },
        ],
        updateEdges: {
          'e-kp-p1': { label: 'DNAT 50%' },
        },
        metrics: [
          { label: 'Policy: Cluster', value: 'SNAT (Hides Client IP)' },
          { label: 'Policy: Local', value: 'Preserves Client IP!', tone: 'confirm' },
          { label: 'Extra Hop', value: 'Eliminated', tone: 'confirm' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'sk-6',
        shortLabel: 'Debug Checklist',
        category: 'Recap',
        title: 'CKA Troubleshooting Tip: Empty Endpoints = Label Selector or TargetPort Mismatch!',
        paragraphs: [
          'If a Service returns `Connection Refused` or times out, run `kubectl get endpointslices -l kubernetes.io/service-name=api` first — 90% of CKA Service bugs are a typo in `spec.selector` or `targetPort`!',
        ],
        updateNodes: {
          kp: { highlighted: true },
          p1: { highlighted: true },
          p2: { highlighted: true },
        },
        metrics: [
          { label: 'Check #1', value: 'kubectl get endpoints', tone: 'confirm' },
          { label: 'Check #2', value: 'selector == Pod labels', tone: 'confirm' },
          { label: 'Check #3', value: 'targetPort == containerPort' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'ingress-gateway-api',
    moduleId: 'mod-06-networking',
    orderInModule: 3,
    title: 'Ingress vs Kubernetes Gateway API (CKA 2025+)',
    subtitle: 'Route HTTPS traffic by host/path, terminate TLS, and migrate from legacy Ingress annotations to role-oriented Gateway API HTTPRoutes.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Why one Ingress/Gateway replaces dozens of costly cloud LoadBalancers with L7 HTTP/HTTPS routing',
      'How Ingress rules map Host + Path (/api, /shop) and TLS Secrets into backend Services',
      'The new CKA Gateway API architecture: GatewayClass → Gateway → HTTPRoute separation of concerns',
      'How HTTPRoute natively supports canary traffic splitting (90% v1 / 10% v2) and header matching without brittle annotations',
    ],
    steps: buildLinearSteps([
      {
        id: 'ig-1',
        shortLabel: 'L7 Entry Point',
        category: 'Problem',
        title: 'Creating a LoadBalancer per microservice wastes money & splits TLS certs',
        paragraphs: [
          'Services operate at L4 (TCP/UDP). Exposing 20 microservices as `type: LoadBalancer` bills you for 20 cloud load balancers! Instead, place ONE **Ingress Controller** (or **Gateway**) at the edge to route L7 HTTPS traffic by Host and URL Path.',
        ],
        keyIdea: 'Ingress is the classic L7 router (one resource); Gateway API splits ownership cleanly into Infrastructure (GatewayClass/Gateway) and Developers (HTTPRoute).',
        metrics: [
          { label: 'Layer', value: 'L7 HTTP / HTTPS / gRPC', tone: 'accent' },
          { label: 'Cloud LBs', value: '1 Shared Edge LB', tone: 'confirm' },
          { label: 'TLS Term', value: 'K8s Secret (tls.crt)' },
        ],
        addNodes: [
          { id: 'ext', label: 'HTTPS Client', sublabel: 'https://shop.io/api', x: 105, y: 225, shape: 'cloud', accent: 'cream', highlighted: true },
          { id: 'gw', label: 'Ingress / Gateway', sublabel: 'TLS Terminated · L7 Proxy', x: 360, y: 225, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'TLS 1.3', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ex-gw', from: 'ext', to: 'gw', label: 'HTTPS :443', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ig-2',
        shortLabel: 'Path Routing',
        category: 'Mechanism',
        title: 'Ingress routes /api → svc-api and /shop → svc-shop from one IP',
        paragraphs: [
          'An `Ingress` manifest declares `ingressClassName: nginx`, TLS `secretName: shop-tls`, and `pathType: Prefix` rules forwarding `/api` to `svc-api:80` and `/shop` to `svc-shop:80`!',
        ],
        codeSnippet: 'spec:\n  ingressClassName: nginx\n  tls: [{ hosts: [shop.io], secretName: shop-tls }]\n  rules:\n    - host: shop.io\n      http:\n        paths:\n          - path: /api   # → svc-api:80\n          - path: /shop  # → svc-shop:80',
        whatChanged: ['L7 host/path routes wired to svc-api and svc-shop behind one edge TLS proxy'],
        metrics: [
          { label: '/api', value: '→ svc-api:80', tone: 'confirm' },
          { label: '/shop', value: '→ svc-shop:80', tone: 'confirm' },
          { label: 'TLS Secret', value: 'shop-tls (Auto)' },
        ],
        addNodes: [
          { id: 'sapi', label: 'Service: svc-api', sublabel: 'Prefix: /api', x: 685, y: 120, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Matched /api', highlighted: true },
          { id: 'sshop', label: 'Service: svc-shop', sublabel: 'Prefix: /shop', x: 685, y: 335, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Matched /shop', highlighted: true },
        ],
        addEdges: [
          { id: 'e-gw-api', from: 'gw', to: 'sapi', label: 'path: /api', kind: 'confirm', animated: true },
          { id: 'e-gw-shop', from: 'gw', to: 'sshop', label: 'path: /shop', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'ig-3',
        shortLabel: 'Gateway API Roles',
        category: 'Mechanism',
        title: 'CKA 2025+ Gateway API: GatewayClass → Gateway → HTTPRoute',
        paragraphs: [
          'Legacy Ingress required hundreds of controller-specific annotations (`nginx.ingress.kubernetes.io/...`). The modern **Gateway API** defines portable, role-separated CRDs:',
          'Platform Ops owns **`GatewayClass`** (Envoy/Cilium/NGINX) + **`Gateway`** (ports & TLS listeners); App Teams own **`HTTPRoute`** attaching via `parentRefs`!',
        ],
        codeSnippet: 'kind: HTTPRoute\nspec:\n  parentRefs: [{ name: prod-gateway }]\n  hostnames: ["shop.io"]',
        whatChanged: ['GatewayClass (Ops) and HTTPRoute (Dev) layered cleanly onto the architecture'],
        addNodes: [
          { id: 'gwc', label: 'GatewayClass', sublabel: 'Infra: envoy / cilium', x: 360, y: 80, shape: 'cube', accent: 'saffron', status: 'confirm', statusLabel: 'Cluster Ops', highlighted: true },
          { id: 'hr', label: 'HTTPRoute', sublabel: 'Dev-owned L7 rules', x: 360, y: 370, shape: 'platform', accent: 'orchid', status: 'confirm', statusLabel: 'App Team', highlighted: true },
        ],
        addEdges: [
          { id: 'e-gwc-gw', from: 'gwc', to: 'gw', label: 'provisions', kind: 'control' },
          { id: 'e-hr-gw', from: 'hr', to: 'gw', label: 'parentRefs', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Ops Owns', value: 'GatewayClass + Gateway', tone: 'accent' },
          { label: 'Dev Owns', value: 'HTTPRoute / GRPCRoute', tone: 'confirm' },
          { label: 'Annotations?', value: 'Native Portable API!', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'ig-4',
        shortLabel: 'Canary 90 / 10',
        category: 'Flow',
        title: 'HTTPRoute native weighted canary: split 90% → api-v1 and 10% → api-v2!',
        paragraphs: [
          'With `HTTPRoute`, weighted traffic splitting, header rewrites, and cross-namespace `ReferenceGrant` are native first-class fields — zero proprietary annotations required!',
        ],
        codeSnippet: 'backendRefs:\n  - { name: svc-api-v1, port: 80, weight: 90 }\n  - { name: svc-api-v2, port: 80, weight: 10 }',
        whatChanged: ['HTTPRoute weighted split activated: 90% stable / 10% canary'],
        updateEdges: {
          'e-gw-api': { label: '90% v1 / 10% v2', kind: 'confirm' },
        },
        updateNodes: {
          sapi: { sublabel: '90% v1 · 10% v2 Canary', statusLabel: 'Canary Active', highlighted: true },
        },
        metrics: [
          { label: 'api-v1 Weight', value: '90% Stable', tone: 'confirm' },
          { label: 'api-v2 Weight', value: '10% Canary', tone: 'accent' },
          { label: 'Cross-NS Guard', value: 'ReferenceGrant' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ig-5',
        shortLabel: 'ReferenceGrant',
        category: 'Internals',
        title: 'Security: Cross-namespace routing requires explicit ReferenceGrant',
        paragraphs: [
          'To prevent one namespace from hijacking another team’s backend Service, Gateway API denies cross-namespace `backendRefs` by default until the target namespace creates an explicit **`ReferenceGrant`**!',
        ],
        metrics: [
          { label: 'Cross-NS Default', value: 'Denied (Secure)', tone: 'confirm' },
          { label: 'Opt-In CRD', value: 'ReferenceGrant', tone: 'accent' },
          { label: 'CKA Exam Focus', value: 'Ingress → Gateway Migration' },
        ],
        updateNodes: {
          hr: { highlighted: true },
        },
        completedObjectives: [2, 3],
      },
      {
        id: 'ig-6',
        shortLabel: 'Edge Mastered',
        category: 'Recap',
        title: 'Know both Ingress and Gateway API fluently for CKA',
        paragraphs: [
          'Always verify `kubectl get ingressclass` or `kubectl get gatewayclass` first so your `ingressClassName` / `gatewayClassName` matches the controller actually installed in the cluster!',
        ],
        updateNodes: {
          gw: { highlighted: true },
          sapi: { highlighted: true },
          sshop: { highlighted: true },
        },
        metrics: [
          { label: 'Ingress', value: 'Legacy L7 Standard' },
          { label: 'Gateway API', value: 'Modern CKA Standard', tone: 'confirm' },
          { label: 'TLS + Canary', value: 'First-Class Native', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'dns-service-discovery',
    moduleId: 'mod-06-networking',
    orderInModule: 4,
    title: 'CoreDNS Internals, Search Paths & ndots:5',
    subtitle: 'Trace exactly how a Pod resolves "db", "db.prod", and "api.stripe.com" through /etc/resolv.conf, CoreDNS Corefile, and external upstreams.',
    durationMin: 9,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'The full Kubernetes Service FQDN format: <svc>.<namespace>.svc.cluster.local',
      'How kubelet injects /etc/resolv.conf with CoreDNS IP, search domains, and ndots:5',
      'Why short names work inside the same namespace while cross-namespace calls need <svc>.<ns>',
      'Why external domains trigger 3 wasted search-domain NXDOMAIN lookups (up to 6 A/AAAA packets) under ndots:5 (and how trailing dots or NodeLocal DNSCache fix latency)',
    ],
    steps: buildLinearSteps([
      {
        id: 'dns-1',
        shortLabel: 'Pod resolv.conf',
        category: 'Internals',
        title: 'kubelet mounts /etc/resolv.conf pointing every Pod at CoreDNS (10.96.0.10)',
        paragraphs: [
          'When `kubelet` starts a Pod in namespace `payments`, it automatically injects `/etc/resolv.conf` containing `nameserver 10.96.0.10` (`kube-dns` Service), 3 search suffixes, and `options ndots:5`.',
        ],
        codeSnippet: 'cat /etc/resolv.conf\nnameserver 10.96.0.10\nsearch payments.svc.cluster.local svc.cluster.local cluster.local\noptions ndots:5',
        keyIdea: 'Because search domains include <namespace>.svc.cluster.local, calling "http://ledger" inside namespace "payments" resolves to ledger.payments.svc.cluster.local automatically.',
        metrics: [
          { label: 'Nameserver', value: '10.96.0.10 (CoreDNS)', tone: 'accent' },
          { label: 'Pod Namespace', value: 'payments' },
          { label: 'ndots Option', value: 'ndots:5 (Default)' },
        ],
        addNodes: [
          { id: 'pod', label: 'Pod (ns: payments)', sublabel: '/etc/resolv.conf → 10.96.0.10', x: 135, y: 225, shape: 'pod', accent: 'marigold', highlighted: true },
          { id: 'cdns', label: 'CoreDNS (kube-dns)', sublabel: '10.96.0.10:53 · Corefile', x: 430, y: 225, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Watching API', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-dns', from: 'pod', to: 'cdns', label: 'UDP :53 lookup', kind: 'control', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'dns-2',
        shortLabel: 'Same-NS Lookup',
        category: 'Flow',
        title: 'Short name "ledger" resolves in 1 hop to ledger.payments.svc.cluster.local',
        paragraphs: [
          'When your app calls `http://ledger`, `ledger` has 0 dots (`< 5`), so the stub resolver tries the first search domain: **`ledger.payments.svc.cluster.local`**. CoreDNS answers immediately with `10.96.55.12`!',
        ],
        whatChanged: ['Same-namespace Service ledger resolved via CoreDNS in 1 query'],
        addNodes: [
          { id: 's1', label: 'svc: ledger.payments', sublabel: 'A: 10.96.55.12', x: 705, y: 115, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'Resolved 1 Hop', highlighted: true },
        ],
        addEdges: [
          { id: 'e-dns-s1', from: 'cdns', to: 's1', label: 'A 10.96.55.12', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Query', value: 'ledger → .payments.svc...', tone: 'confirm' },
          { label: 'Answer', value: '10.96.55.12 (0.4ms)', tone: 'confirm' },
          { label: 'DNS Hops', value: '1 Query' },
        ],
        completedObjectives: [0, 2],
      },
      {
        id: 'dns-3',
        shortLabel: 'Cross-NS Lookup',
        category: 'Flow',
        title: 'Cross-namespace calls use "<svc>.<namespace>" (e.g., auth.security)',
        paragraphs: [
          'To reach `auth` living in namespace `security`, call **`auth.security`** (or full FQDN `auth.security.svc.cluster.local`). The resolver appends `svc.cluster.local` and CoreDNS returns `10.96.88.4`!',
        ],
        whatChanged: ['Cross-namespace Service auth.security resolved cleanly via svc.cluster.local'],
        addNodes: [
          { id: 's2', label: 'svc: auth.security', sublabel: 'A: 10.96.88.4', x: 705, y: 235, shape: 'platform', accent: 'tangerine', status: 'confirm', statusLabel: 'Cross-NS OK', highlighted: true },
        ],
        addEdges: [
          { id: 'e-dns-s2', from: 'cdns', to: 's2', label: 'auth.security.svc', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Cross-NS Name', value: 'auth.security', tone: 'accent' },
          { label: 'Full FQDN', value: 'auth.security.svc.cluster.local' },
          { label: 'Answer', value: '10.96.88.4', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'dns-4',
        shortLabel: 'ndots:5 Trap',
        category: 'Problem',
        title: 'The ndots:5 Latency Trap: "api.stripe.com" triggers 3 NXDOMAIN lookups first!',
        paragraphs: [
          'Because `api.stripe.com` has only 2 dots (`< 5`), Linux tries `api.stripe.com.payments.svc.cluster.local` (NXDOMAIN), `.svc.cluster.local` (NXDOMAIN), `.cluster.local` (NXDOMAIN) — 3 search-domain misses (up to 6 packets when counting both A and AAAA) — BEFORE finally querying the upstream internet DNS!',
          'Fix: append a **trailing dot** (`api.stripe.com.`), lower `dnsConfig.options: ndots:2`, or deploy **NodeLocal DNSCache**!',
        ],
        codeSnippet: 'dnsConfig:\n  options:\n    - { name: ndots, value: "2" }   # Cuts external DNS queries by 75%!',
        whatChanged: ['External upstream DNS added highlighting ndots:5 query amplification & fix'],
        addNodes: [
          { id: 'up', label: 'Upstream DNS (8.8.8.8)', sublabel: 'Corefile forward . /etc/resolv.conf', x: 705, y: 360, shape: 'cloud', accent: 'orchid', status: 'alert', statusLabel: '3 Misses (6 A/AAAA)', highlighted: true },
        ],
        addEdges: [
          { id: 'e-dns-up', from: 'cdns', to: 'up', label: 'forward . upstream', kind: 'alert', animated: true },
        ],
        metrics: [
          { label: 'Default ndots:5', value: '3 Misses (6–8 Pkts)', tone: 'alert' },
          { label: 'Trailing Dot', value: 'api.stripe.com. (1 Hop!)', tone: 'confirm' },
          { label: 'Scale Fix', value: 'NodeLocal DNSCache' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'dns-5',
        shortLabel: 'Corefile Config',
        category: 'Internals',
        title: 'CoreDNS is configured live via ConfigMap coredns in kube-system',
        paragraphs: [
          'Need custom split-horizon corporate DNS or rewrite rules? Edit `kubectl -n kube-system edit cm coredns` — CoreDNS reloads the `Corefile` automatically without restarting!',
        ],
        codeSnippet: 'kubectl -n kube-system get cm coredns -o yaml\n# kubernetes cluster.local in-addr.arpa { pods insecure; fallthrough }\n# forward . /etc/resolv.conf',
        updateNodes: {
          cdns: { highlighted: true },
          up: { status: 'confirm', statusLabel: 'ndots:2 Optimized' },
        },
        updateEdges: {
          'e-dns-up': { label: '1-hop cached', kind: 'confirm' },
        },
        metrics: [
          { label: 'ConfigMap', value: 'kube-system/coredns', tone: 'accent' },
          { label: 'Pod DNS Format', value: '10-244-1-5.ns.pod...' },
          { label: 'Debug Tool', value: 'dig / nslookup pod' },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'dns-6',
        shortLabel: 'DNS Mastered',
        category: 'Recap',
        title: 'Remember CKA DNS test command: run busybox/dnsutils nslookup!',
        paragraphs: [
          'Verify Service & Pod DNS instantly during troubleshooting with `kubectl run tmp --rm -it --image=busybox:1.36 -- nslookup ledger.payments.svc.cluster.local`!',
        ],
        updateNodes: {
          pod: { highlighted: true },
          cdns: { highlighted: true },
        },
        metrics: [
          { label: 'Service FQDN', value: '<svc>.<ns>.svc.cluster.local', tone: 'confirm' },
          { label: 'Optimization', value: 'ndots:2 / NodeLocal', tone: 'confirm' },
          { label: 'CKA Verified', value: 'Ready', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'network-policies',
    moduleId: 'mod-06-networking',
    orderInModule: 5,
    title: 'Zero-Trust NetworkPolicies (Ingress, Egress & DNS Gotcha)',
    subtitle: 'Lock down an open cluster to Default-Deny, selectively allow Web → API → DB, and avoid the #1 CKA/CKS trap of blocking CoreDNS UDP 53!',
    durationMin: 12,
    level: 'Advanced',
    examTag: 'CKA + CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Why Kubernetes allows ALL Pod-to-Pod traffic across ALL namespaces by default until a NetworkPolicy selects a Pod',
      'How to write a namespace-wide Default-Deny Ingress + Egress baseline policy',
      'The critical YAML array dash distinction: OR logic (two items) vs AND logic (podSelector + namespaceSelector in ONE item)',
      'Why any Egress NetworkPolicy MUST explicitly allow UDP/TCP port 53 to kube-system CoreDNS',
    ],
    steps: buildLinearSteps([
      {
        id: 'np-1',
        shortLabel: 'Open By Default',
        category: 'Problem',
        title: 'Default Kubernetes: EVERY Pod can talk directly to your Postgres DB!',
        paragraphs: [
          'Out of the box, Kubernetes is completely flat and open! Even an untrusted `rogue-pod` in namespace `dev` can connect straight to `db-postgres:5432` in namespace `prod`!',
          'Note: Flannel alone does NOT enforce NetworkPolicies — you need a policy-capable CNI like **Calico** or **Cilium**.',
        ],
        keyIdea: 'NetworkPolicies are additive allow-lists: the instant ANY policy selects a Pod for Ingress or Egress, everything not explicitly listed is DROPPED.',
        metrics: [
          { label: 'Default Posture', value: 'Allow ALL (Open!)', tone: 'alert' },
          { label: 'Rogue → DB', value: 'Unblocked!', tone: 'alert' },
          { label: 'Enforced By', value: 'Calico / Cilium CNI' },
        ],
        addNodes: [
          { id: 'rogue', label: 'Pod: rogue (ns: dev)', sublabel: 'Untrusted workload', x: 130, y: 110, shape: 'pod', accent: 'alert', status: 'alert', statusLabel: 'Can Reach DB!', highlighted: true },
          { id: 'api', label: 'Pod: api (ns: prod)', sublabel: 'label: role=api', x: 130, y: 325, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Legitimate' },
          { id: 'db', label: 'Pod: db (ns: prod)', sublabel: 'label: role=db · :5432', x: 640, y: 225, shape: 'storage', accent: 'plum', status: 'alert', statusLabel: 'Exposed!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-r-db', from: 'rogue', to: 'db', label: 'UNBLOCKED :5432!', kind: 'alert', animated: true },
          { id: 'e-a-db', from: 'api', to: 'db', label: 'TCP :5432', kind: 'data', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'np-2',
        shortLabel: 'Default Deny',
        category: 'Mechanism',
        title: 'Step 1: Apply Default-Deny Ingress + Egress in namespace prod',
        paragraphs: [
          'Create a `NetworkPolicy` with `podSelector: {}` (matches ALL Pods in `prod`) and `policyTypes: [Ingress, Egress]` with no `ingress`/`egress` rules. Instantly, ALL traffic into/out of `prod` Pods is DROPPED!',
        ],
        codeSnippet: 'kind: NetworkPolicy\nmetadata: { name: default-deny-all, namespace: prod }\nspec:\n  podSelector: {}\n  policyTypes: ["Ingress", "Egress"]',
        whatChanged: ['Default-Deny firewall inserted around prod — rogue-pod blocked immediately!'],
        removeEdgeIds: ['e-r-db', 'e-a-db'],
        addNodes: [
          { id: 'fw', label: 'CNI Policy Gate', sublabel: 'Default-Deny Active', x: 390, y: 225, shape: 'hex', accent: 'tangerine', status: 'confirm', statusLabel: 'Zero-Trust', highlighted: true },
        ],
        addEdges: [
          { id: 'e-r-fw', from: 'rogue', to: 'fw', label: 'DROPPED!', kind: 'dashed' },
        ],
        updateNodes: {
          rogue: { status: 'confirm', statusLabel: 'Blocked!' },
          db: { status: 'confirm', statusLabel: 'Isolated' },
        },
        metrics: [
          { label: 'rogue → db', value: 'DROPPED', tone: 'confirm' },
          { label: 'api → db', value: 'Paused (Needs Allow)' },
          { label: 'Posture', value: 'Default-Deny', tone: 'confirm' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'np-3',
        shortLabel: 'Allow API → DB',
        category: 'Mechanism',
        title: 'Step 2: Allow ONLY role=api in ns:prod → role=db on TCP 5432',
        paragraphs: [
          'Add an Ingress policy on `role: db` allowing `TCP 5432` strictly from `podSelector: { role: api }` AND `namespaceSelector: { env: prod }`.',
          '**CRITICAL CKA/CKS YAML TRAP**: Put `namespaceSelector` and `podSelector` under the **SAME `-` dash** for **AND** logic! Putting a second `-` dash turns it into **OR** (accidentally opening the whole namespace)!',
        ],
        codeSnippet: 'from:\n  - namespaceSelector: { matchLabels: { env: prod } }\n    podSelector:       { matchLabels: { role: api } }  # NO dash = AND!',
        whatChanged: ['Selective Ingress policy opened TCP :5432 exclusively for api → db'],
        addEdges: [
          { id: 'e-a-fw', from: 'api', to: 'fw', label: 'role=api + ns=prod', kind: 'confirm', animated: true },
          { id: 'e-fw-db', from: 'fw', to: 'db', label: 'ALLOW :5432', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          db: { statusLabel: 'API Only :5432', highlighted: true },
        },
        metrics: [
          { label: 'Same Dash', value: 'AND (Both Required!)', tone: 'confirm' },
          { label: 'Two Dashes', value: 'OR (Dangerous Trap!)', tone: 'alert' },
          { label: 'rogue → db', value: 'Still DROPPED', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'np-4',
        shortLabel: 'DNS Port 53 Trap!',
        category: 'Failure',
        title: '#1 CKS Gotcha: Default-Deny Egress breaks DNS unless you allow UDP/TCP 53!',
        paragraphs: [
          'Watch what happens when `api` tries to resolve `db.prod.svc`! Because `default-deny-all` blocks ALL Egress, DNS packets to **CoreDNS (`:53`)** are silently dropped and your app fails with `NXDOMAIN / Timeout`!',
        ],
        whatChanged: ['CoreDNS added showing Egress block breaking name resolution until UDP/TCP 53 is allowed'],
        addNodes: [
          { id: 'dns', label: 'CoreDNS (kube-system)', sublabel: 'UDP + TCP Port 53', x: 390, y: 80, shape: 'cube', accent: 'alert', status: 'alert', statusLabel: 'Egress Blocked!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-dns', from: 'api', to: 'dns', label: 'UDP 53 DROPPED!', kind: 'alert', animated: true },
        ],
        metrics: [
          { label: 'DNS Status', value: 'Blocked by Egress!', tone: 'alert' },
          { label: 'Fix Required', value: 'Allow UDP/TCP 53', tone: 'accent' },
          { label: 'Target NS', value: 'kube-system' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'np-5',
        shortLabel: 'Allow Egress DNS',
        category: 'Mechanism',
        title: 'Step 3: Explicitly allow Egress UDP + TCP port 53 to CoreDNS!',
        paragraphs: [
          'Add an Egress rule permitting `UDP 53` and `TCP 53` to `namespaceSelector: { kubernetes.io/metadata.name: kube-system }` + `k8s-app: kube-dns`. Instantly, name resolution and `api → db:5432` flow smoothly while `rogue` remains locked out!',
        ],
        codeSnippet: 'egress:\n  - to:\n      - namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: kube-system } }\n        podSelector: { matchLabels: { k8s-app: kube-dns } }\n    ports: [{ protocol: UDP, port: 53 }, { protocol: TCP, port: 53 }]',
        whatChanged: ['Egress UDP/TCP 53 explicitly permitted to kube-system CoreDNS'],
        updateNodes: {
          dns: { accent: 'saffron', status: 'confirm', statusLabel: 'UDP/TCP 53 Open', highlighted: true },
        },
        updateEdges: {
          'e-a-dns': { label: 'ALLOW :53', kind: 'confirm', animated: true },
        },
        metrics: [
          { label: 'DNS Lookups', value: 'Restored (53 Open)', tone: 'confirm' },
          { label: 'api → db', value: 'Allowed :5432', tone: 'confirm' },
          { label: 'rogue → db', value: 'Blocked Zero-Trust', tone: 'confirm' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'np-6',
        shortLabel: 'Zero-Trust Done',
        category: 'Recap',
        title: 'Zero-Trust Micro-Segmentation Verified for CKA & CKS',
        paragraphs: [
          'Remember all three rules: (1) Always verify your CNI supports NetworkPolicy, (2) Watch the `-` dash for AND vs OR selectors, and (3) Always allow UDP/TCP 53 when restricting Egress!',
        ],
        updateNodes: {
          fw: { highlighted: true },
          api: { highlighted: true },
          db: { highlighted: true },
        },
        metrics: [
          { label: 'Baseline', value: 'Default-Deny', tone: 'confirm' },
          { label: 'App Flow', value: 'Least-Privilege', tone: 'confirm' },
          { label: 'DNS Egress', value: 'UDP/TCP 53 Safe', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
];
