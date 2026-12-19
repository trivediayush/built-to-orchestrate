import type { Lesson } from '../types/course';
import { buildLinearSteps } from '../logic/linearScene';

export const LESSONS_MOD_09_10: Lesson[] = [
  /* =========================================================================
     MODULE 09: TROUBLESHOOTING & SERVICE MESH (3 Lessons)
     ========================================================================= */
  {
    id: 'pod-probes-crashloop',
    moduleId: 'mod-09-troubleshooting',
    orderInModule: 1,
    title: 'Probes (Startup/Readiness/Liveness), CrashLoop & kubectl debug',
    subtitle: 'Distinguish Readiness vs Liveness vs Startup probes, diagnose CrashLoopBackOff/ImagePullBackOff rapidly, and attach ephemeral debug containers to Distroless Pods.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA + CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'Exact differences between StartupProbe (slow boot shield), ReadinessProbe (traffic gate), and LivenessProbe (restart trigger)',
      'Why a slow app WITHOUT a StartupProbe gets caught in an infinite Liveness kill loop',
      'Systematic triage of Pending, ImagePullBackOff, OOMKilled (137), and CrashLoopBackOff (exponential 10s→5m)',
      'How kubectl debug attaches an ephemeral toolbox container into a Distroless Pod that has no shell!',
    ],
    steps: buildLinearSteps([
      {
        id: 'pp-1',
        shortLabel: 'Startup Probe',
        category: 'Mechanism',
        title: 'Probe 1 (StartupProbe): Shields slow-booting JVM/ML apps from Liveness kills!',
        paragraphs: [
          'If a legacy Java/AI container takes 45 seconds to warm up, an impatient 15-second **LivenessProbe** will kill and restart it forever! A **`startupProbe`** disables Liveness & Readiness checks until the app finishes booting ONCE (`failureThreshold: 30 × 5s = 150s` budget)!',
        ],
        codeSnippet: 'startupProbe:\n  httpGet: { path: /healthz, port: 8080 }\n  failureThreshold: 30\n  periodSeconds: 5',
        keyIdea: 'StartupProbe = "Did it finish booting?" · ReadinessProbe = "Send traffic?" (removes from Service, NEVER restarts!) · LivenessProbe = "Is it deadlocked?" (kills & restarts container!).',
        metrics: [
          { label: 'StartupProbe', value: 'Boot Shield (150s)', tone: 'accent' },
          { label: 'Liveness/Ready', value: 'Paused Until Boot OK' },
          { label: 'Pod State', value: 'Warming Up' },
        ],
        addNodes: [
          { id: 'kub', label: 'kubelet Prober', sublabel: 'HTTP / TCP / gRPC / Exec', x: 135, y: 225, shape: 'hex', accent: 'plum', highlighted: true },
          { id: 'pod', label: 'Pod: billing-api', sublabel: 'Distroless · :8080', x: 430, y: 225, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Startup Passed', highlighted: true },
        ],
        addEdges: [
          { id: 'e-k-p', from: 'kub', to: 'pod', label: 'GET /healthz (200)', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'pp-2',
        shortLabel: 'Readiness Gate',
        category: 'Mechanism',
        title: 'Probe 2 (ReadinessProbe): Fails → pulls Pod from Service WITHOUT restarting!',
        paragraphs: [
          'Suppose `billing-api` temporarily loses its downstream Redis connection and returns HTTP `503` on `/readyz`. **ReadinessProbe** pulls the Pod out of `Service: billing` so users see zero errors — while leaving the container running to recover gracefully!',
        ],
        whatChanged: ['Service: billing added; ReadinessProbe cleanly gates EndpointSlice membership'],
        addNodes: [
          { id: 'svc', label: 'Service: billing', sublabel: 'EndpointSlice Gate', x: 705, y: 120, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'Readiness Gated', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-svc', from: 'pod', to: 'svc', label: '/readyz 200 → Ready', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Readiness Fail', value: 'Pulls from Service', tone: 'accent' },
          { label: 'Restarts Pod?', value: 'NO! (Never restarts)' },
          { label: 'Rule', value: 'Check DB/Deps Here' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'pp-3',
        shortLabel: 'Liveness Kill',
        category: 'Failure',
        title: 'Probe 3 (LivenessProbe): Deadlock detected → kubelet restarts container!',
        paragraphs: [
          'Now an internal mutex deadlocks `billing-api` completely. `/livez` times out 3 times in a row. **LivenessProbe** sends `SIGTERM` first — but a fully deadlocked process cannot handle it, so kubelet escalates to **`SIGKILL` (Exit 137)** after `terminationGracePeriodSeconds` and restarts the container (`RESTARTS: 1`)!',
          'Pro Warning: NEVER check an external database inside `livenessProbe` — if the DB blips for 10 seconds, Kubernetes will restart-storm your entire app fleet!',
        ],
        whatChanged: ['Liveness failure triggered container restart & CrashLoopBackOff backoff timer'],
        removeEdgeIds: ['e-p-svc'],
        updateNodes: {
          pod: { accent: 'alert', status: 'alert', statusLabel: 'CrashLoopBackOff!', sublabel: 'Backoff: 10s→20s→40s→5m', highlighted: true },
        },
        updateEdges: {
          'e-k-p': { label: 'Liveness FAIL → Restart!', kind: 'alert', animated: true },
        },
        metrics: [
          { label: 'Status', value: 'CrashLoopBackOff', tone: 'alert' },
          { label: 'Backoff Cap', value: '10s → 20s → ... 5 min' },
          { label: 'First Cmd', value: 'kubectl logs --previous', tone: 'accent' },
        ],
        completedObjectives: [0, 2],
      },
      {
        id: 'pp-4',
        shortLabel: 'Triage Playbook',
        category: 'Flow',
        title: 'The 30-Second CKA Pod Failure Triage Tree',
        paragraphs: [
          'Memorize the exact command per failure state: **`Pending`** → `kubectl describe pod` (Events: taints/CPU/PVC). **`ImagePullBackOff`** → typo in tag or missing `imagePullSecrets`. **`CrashLoopBackOff`** → `kubectl logs <pod> --previous` + check `lastState.terminated.exitCode` (`137`=OOM, `1`=app crash, `127`=bad command)!',
        ],
        codeSnippet: 'kubectl describe pod billing-api\nkubectl logs billing-api --previous\nkubectl get pod billing-api -o jsonpath="{.status.containerStatuses[*].lastState}"',
        metrics: [
          { label: 'Exit 137', value: 'OOMKilled (SIGKILL)', tone: 'alert' },
          { label: 'Exit 1 / 2', value: 'App Error / Bad Config' },
          { label: 'Exit 127', value: 'Binary Not Found' },
        ],
        updateNodes: {
          kub: { highlighted: true },
        },
        completedObjectives: [2],
      },
      {
        id: 'pp-5',
        shortLabel: 'kubectl debug',
        category: 'Mechanism',
        title: 'No shell in Distroless? Attach an Ephemeral Container with kubectl debug!',
        paragraphs: [
          'Because `billing-api` is a hardened Distroless image (no `sh`, `curl`, or `ss`), `kubectl exec -it billing-api -- sh` fails! Run **`kubectl debug -it billing-api --image=nicolaka/netshoot --target=api`** to inject a temporary toolbox sharing the exact live PID & NET namespaces!',
        ],
        codeSnippet: 'kubectl debug -it billing-api --image=busybox:1.36 --target=api\n# Shares PID + NET NS live without restarting the Pod!',
        whatChanged: ['Ephemeral debug container attached into billing-api Pause namespace'],
        addNodes: [
          { id: 'dbg', label: 'Ephemeral Debug', sublabel: 'kubectl debug --target=api', x: 705, y: 335, shape: 'cube', accent: 'orchid', status: 'confirm', statusLabel: 'Attached Live!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-dbg-p', from: 'dbg', to: 'pod', label: 'shared PID/NET NS', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Distroless Exec', value: 'Fails (No /bin/sh)' },
          { label: 'kubectl debug', value: 'Ephemeral Toolbox!', tone: 'confirm' },
          { label: 'Node Debug', value: 'kubectl debug node/w1' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'pp-6',
        shortLabel: 'Recovered',
        category: 'Recap',
        title: 'Root cause fixed → Pod passes all 3 probes and rejoins Service: billing',
        paragraphs: [
          'With `kubectl logs --previous`, `kubectl describe pod`, and `kubectl debug`, you can diagnose any failing Pod on CKA/CKS in under two minutes.',
        ],
        updateNodes: {
          pod: { accent: 'marigold', sublabel: 'Distroless · Healthy :8080', status: 'confirm', statusLabel: '1/1 Ready', highlighted: true },
        },
        updateEdges: {
          'e-k-p': { label: 'All 3 Probes OK', kind: 'confirm' },
        },
        addEdges: [
          { id: 'e-p-svc-ok', from: 'pod', to: 'svc', label: 'Serving Traffic', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Probes', value: 'Startup + Ready + Live', tone: 'confirm' },
          { label: 'Triage', value: 'describe + --previous', tone: 'confirm' },
          { label: 'Distroless', value: 'kubectl debug Ready', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'node-controlplane-troubleshooting',
    moduleId: 'mod-09-troubleshooting',
    orderInModule: 2,
    title: 'Node NotReady & Broken Control Plane Static Pod Triage',
    subtitle: 'Master the highest-weight CKA troubleshooting scenarios: fix a NotReady worker kubelet/containerd and revive a crashed kube-apiserver when kubectl itself is dead!',
    durationMin: 12,
    level: 'Advanced',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s'],
    objectives: [
      'The 4-step worker NotReady checklist: systemctl status kubelet → journalctl -u kubelet → containerd status → disk/cert checks',
      'Why a broken kube-apiserver causes "The connection to the server :6443 was refused" (kubectl stops working completely!)',
      'How to bypass a dead API Server using crictl ps -a and crictl logs directly on the control-plane host',
      'How kubelet auto-reloads static Pod manifests in /etc/kubernetes/manifests/ the second you fix a typo',
    ],
    steps: buildLinearSteps([
      {
        id: 'nt-1',
        shortLabel: 'Node NotReady',
        category: 'Failure',
        title: 'Scenario 1: worker-02 flips to NotReady — Pods stop scheduling & evict after 5m!',
        paragraphs: [
          '`kubectl get nodes` reports `worker-02   NotReady`. Never guess! SSH straight into `worker-02` and inspect systemd + journald logs for `kubelet` and `containerd`!',
        ],
        codeSnippet: 'ssh worker-02\nsystemctl status kubelet containerd\njournalctl -u kubelet -xe --no-pager | tail -n 30',
        keyIdea: 'When a Node is NotReady, inspect systemd (kubelet + containerd) & /var/lib/kubelet/config.yaml; when the Control Plane is down, bypass kubectl with crictl & /etc/kubernetes/manifests/.',
        metrics: [
          { label: 'worker-02', value: 'NotReady!', tone: 'alert' },
          { label: 'Check #1', value: 'systemctl status kubelet', tone: 'accent' },
          { label: 'Check #2', value: 'journalctl -u kubelet' },
        ],
        addNodes: [
          { id: 'w2', label: 'worker-02', sublabel: 'STATUS: NotReady!', x: 185, y: 225, shape: 'platform', accent: 'alert', status: 'alert', statusLabel: 'NotReady', highlighted: true },
          { id: 'sysd', label: 'systemd: kubelet', sublabel: 'Active: failed / stopped!', x: 430, y: 115, shape: 'hex', accent: 'alert', status: 'alert', statusLabel: 'kubelet Dead!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-s-w2', from: 'sysd', to: 'w2', label: 'no heartbeat!', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'nt-2',
        shortLabel: 'Revive Kubelet',
        category: 'Flow',
        title: 'Fix kubelet config/cert path → systemctl enable --now kubelet → Ready in 10s!',
        paragraphs: [
          '`journalctl -u kubelet` reveals either kubelet was stopped, `containerd` crashed, or `/etc/kubernetes/kubelet.conf` had a typo in the CA/server path! Fix it, run `systemctl daemon-reload && systemctl restart kubelet`, and `worker-02` turns **`Ready`**!',
        ],
        codeSnippet: 'systemctl daemon-reload && systemctl enable --now kubelet\nkubectl get nodes   # worker-02 → Ready!',
        whatChanged: ['kubelet & containerd restored via systemd — worker-02 heartbeat resumed Ready'],
        updateNodes: {
          w2: { accent: 'marigold', sublabel: 'STATUS: Ready!', status: 'confirm', statusLabel: 'Ready', highlighted: true },
          sysd: { accent: 'plum', sublabel: 'Active: running', status: 'confirm', statusLabel: 'Running', highlighted: true },
        },
        updateEdges: {
          'e-s-w2': { label: 'heartbeat OK', kind: 'confirm' },
        },
        metrics: [
          { label: 'worker-02', value: 'Ready!', tone: 'confirm' },
          { label: 'kubelet', value: 'Active (running)', tone: 'confirm' },
          { label: 'Also Check', value: 'df -h (DiskPressure)' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'nt-3',
        shortLabel: 'API :6443 Refused!',
        category: 'Failure',
        title: 'Scenario 2: "connection to server :6443 was refused" — kubectl is completely dead!',
        paragraphs: [
          'Now a bad edit breaks `kube-apiserver` on `controlplane`! Because `kubectl` itself depends on port `6443`, every `kubectl` command fails immediately. Do NOT panic — remember `kube-apiserver` runs as a **Static Pod** managed locally by `kubelet`!',
        ],
        codeSnippet: 'kubectl get pods\n# The connection to the server 10.0.0.10:6443 was refused!',
        whatChanged: ['Control Plane Static Pod kube-apiserver crashed — port 6443 offline'],
        addNodes: [
          { id: 'cp', label: 'kube-apiserver (Static)', sublabel: 'Exited! Port 6443 Refused', x: 675, y: 115, shape: 'cube', accent: 'alert', status: 'alert', statusLabel: 'Crashed Static Pod', highlighted: true },
        ],
        metrics: [
          { label: 'kubectl', value: 'Refused :6443!', tone: 'alert' },
          { label: 'Where Logs?', value: 'crictl + /var/log/pods', tone: 'accent' },
          { label: 'Manifest Dir', value: '/etc/kubernetes/manifests' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'nt-4',
        shortLabel: 'Bypass w/ crictl',
        category: 'Mechanism',
        title: 'Bypass kubectl: Use crictl ps -a & crictl logs directly against containerd!',
        paragraphs: [
          'SSH to `controlplane` and query `containerd` directly with **`crictl`**! Find the exited `kube-apiserver` container ID and read its exact crash log (or check `/var/log/pods/kube-system_kube-apiserver*`) — revealing a typo like `--etcd-servers=https://127.0.0.1:2378` (wrong port)!',
        ],
        codeSnippet: 'crictl ps -a | grep kube-apiserver\ncrictl logs <container-id>\n# Error: dial tcp 127.0.0.1:2378: connection refused (should be 2379!)',
        whatChanged: ['crictl bypassed dead API Server and exposed exact kube-apiserver crash log'],
        addNodes: [
          { id: 'cri', label: 'crictl + Static Dir', sublabel: '/etc/kubernetes/manifests/', x: 675, y: 335, shape: 'storage', accent: 'saffron', status: 'confirm', statusLabel: 'Found Flag Typo!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-cri-cp', from: 'cri', to: 'cp', label: 'crictl logs → fix YAML', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Bypass Tool', value: 'crictl ps -a / logs', tone: 'confirm' },
          { label: 'Root Cause', value: 'Wrong etcd port / flag', tone: 'accent' },
          { label: 'Backup Path', value: '/var/log/pods/' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'nt-5',
        shortLabel: 'Fix Static YAML',
        category: 'Flow',
        title: 'Fix /etc/kubernetes/manifests/kube-apiserver.yaml → kubelet auto-restarts it!',
        paragraphs: [
          'Correct `--etcd-servers=https://127.0.0.1:2379` in `/etc/kubernetes/manifests/kube-apiserver.yaml` and save. Within 10–20 seconds, `kubelet` detects the file change and launches a healthy `kube-apiserver` automatically!',
          'Pro Tip: Check `kube-scheduler.yaml` and `kube-controller-manager.yaml` in the exact same directory if Pods stay stuck `Pending` or Deployments fail to scale!',
        ],
        updateNodes: {
          cp: { accent: 'tangerine', sublabel: ':6443 Live & Healthy!', status: 'confirm', statusLabel: 'API Restored!', highlighted: true },
        },
        updateEdges: {
          'e-cri-cp': { label: 'auto-reloaded OK', kind: 'confirm' },
        },
        addEdges: [
          { id: 'e-cp-w2', from: 'cp', to: 'w2', label: 'cluster healthy', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'kube-apiserver', value: 'Running :6443', tone: 'confirm' },
          { label: 'kubectl', value: 'Fully Restored!', tone: 'confirm' },
          { label: 'Reload Needed?', value: 'Auto via kubelet' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'nt-6',
        shortLabel: 'Cluster Rescued',
        category: 'Recap',
        title: 'Control Plane & Worker Triage Playbook Mastered',
        paragraphs: [
          'Remember the 3 places that solve 95% of CKA cluster-broken tasks: (1) `journalctl -u kubelet`, (2) `crictl ps -a / logs`, and (3) `/etc/kubernetes/manifests/*.yaml`!',
        ],
        updateNodes: {
          w2: { highlighted: true },
          cp: { highlighted: true },
          cri: { highlighted: true },
        },
        metrics: [
          { label: 'Worker Fix', value: 'systemd + journalctl', tone: 'confirm' },
          { label: 'Control Plane', value: 'crictl + manifests/', tone: 'confirm' },
          { label: 'CKA Weight', value: '30% Exam Score!', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'cilium-ebpf-service-mesh',
    moduleId: 'mod-09-troubleshooting',
    orderInModule: 3,
    title: 'Service Mesh Internals: Sidecar mTLS vs Sidecarless Ambient / Cilium',
    subtitle: 'Understand automatic zero-trust SPIFFE mTLS, L7 retries/canaries, and how modern Sidecarless meshes eliminate per-Pod Envoy RAM overhead.',
    durationMin: 10,
    level: 'Advanced',
    examTag: 'CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'Why plain Kubernetes Services send cleartext HTTP between Pods unless you layer mTLS',
      'How classic Istio/Linkerd Sidecar meshes intercept traffic via iptables into per-Pod Envoy proxies',
      'How SPIFFE X.509 workload identities authenticate Service A ↔ Service B automatically with rotating certs',
      'How Sidecarless Ambient Mesh (ztunnel) & Cilium eBPF deliver zero-trust mTLS without paying per-Pod sidecar RAM tax',
    ],
    steps: buildLinearSteps([
      {
        id: 'sm-1',
        shortLabel: 'Cleartext Gap',
        category: 'Problem',
        title: 'Without a Mesh: Pod-to-Pod traffic across worker nodes travels in cleartext!',
        paragraphs: [
          'Even if external Ingress uses HTTPS, internal east-west calls (`checkout → payments`) over CNI travel unencrypted unless every developer manually builds TLS cert rotation into every microservice!',
        ],
        keyIdea: 'A Service Mesh offloads automatic mutual TLS (mTLS), identity-based L7 authorization, distributed tracing, and retries out of app code into transparent infrastructure.',
        metrics: [
          { label: 'East-West Traffic', value: 'Cleartext HTTP!', tone: 'alert' },
          { label: 'Identity', value: 'IP Only (Spoofable)' },
          { label: 'Cert Rotation', value: 'Manual' },
        ],
        addNodes: [
          { id: 'svcA', label: 'Pod: checkout', sublabel: 'Sends plain HTTP :80', x: 145, y: 225, shape: 'pod', accent: 'marigold', highlighted: true },
          { id: 'svcB', label: 'Pod: payments', sublabel: 'Receives plain HTTP', x: 675, y: 225, shape: 'pod', accent: 'tangerine', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-b', from: 'svcA', to: 'svcB', label: 'cleartext HTTP!', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'sm-2',
        shortLabel: 'Sidecar Proxies',
        category: 'Mechanism',
        title: 'Classic Mesh (Istio/Linkerd): Mutating Webhook injects Envoy sidecar into every Pod',
        paragraphs: [
          'Labeling a namespace `istio-injection=enabled` injects an **Envoy Proxy** sidecar into both Pods. An init container installs `iptables` redirects so `checkout` talks plain localhost to Envoy, and Envoy upgrades the wire to encrypted **mTLS**!',
        ],
        whatChanged: ['Per-Pod Envoy proxies inserted transparently encrypting east-west traffic via mTLS'],
        removeEdgeIds: ['e-a-b'],
        addNodes: [
          { id: 'pA', label: 'Envoy Proxy A', sublabel: 'Intercepts outbound', x: 320, y: 225, shape: 'cube', accent: 'plum', status: 'confirm', statusLabel: 'mTLS Up', highlighted: true },
          { id: 'pB', label: 'Envoy Proxy B', sublabel: 'Terminates mTLS', x: 505, y: 225, shape: 'cube', accent: 'plum', status: 'confirm', statusLabel: 'mTLS Verified', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-pa', from: 'svcA', to: 'pA', label: 'localhost', kind: 'data' },
          { id: 'e-pa-pb', from: 'pA', to: 'pB', label: 'TLS 1.3 mTLS', kind: 'confirm', animated: true },
          { id: 'e-pb-b', from: 'pB', to: 'svcB', label: 'localhost', kind: 'data' },
        ],
        metrics: [
          { label: 'Encryption', value: 'Strict mTLS (TLS 1.3)', tone: 'confirm' },
          { label: 'App Code Change', value: 'Zero Lines!', tone: 'confirm' },
          { label: 'Tradeoff', value: '~50MB RAM / Pod Sidecar' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'sm-3',
        shortLabel: 'SPIFFE Identity',
        category: 'Internals',
        title: 'Control Plane (istiod) mints short-lived SPIFFE X.509 certs per ServiceAccount!',
        paragraphs: [
          'Both Envoy proxies receive auto-rotating **SPIFFE** certificates (`spiffe://cluster.local/ns/prod/sa/checkout`) from `istiod`. Now L7 AuthorizationPolicies can enforce: "ONLY `checkout` may send `POST /charge` to `payments` — deny `DELETE`!"',
        ],
        codeSnippet: 'kind: AuthorizationPolicy\nspec:\n  rules:\n    - from: [{ source: { principals: ["cluster.local/ns/prod/sa/checkout"] } }]\n      to:   [{ operation: { methods: ["POST"], paths: ["/charge"] } }]',
        whatChanged: ['Mesh Control Plane (istiod) added minting short-lived SPIFFE certs & L7 policies'],
        addNodes: [
          { id: 'ctrl', label: 'Mesh CA (istiod)', sublabel: 'SPIFFE Certs + L7 Policy', x: 412, y: 80, shape: 'hex', accent: 'saffron', status: 'confirm', statusLabel: 'Auto-Rotating', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-pa', from: 'ctrl', to: 'pA', label: 'SPIFFE cert', kind: 'control', animated: true },
          { id: 'e-c-pb', from: 'ctrl', to: 'pB', label: 'L7 policy', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Identity', value: 'Cryptographic SPIFFE', tone: 'confirm' },
          { label: 'Cert Lifetime', value: '24h Auto-Rotate' },
          { label: 'L7 Policy', value: 'POST /charge Only', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'sm-4',
        shortLabel: 'Sidecarless Shift',
        category: 'Mechanism',
        title: 'Modern Era: Istio Ambient (ztunnel) & Cilium WireGuard drop per-Pod sidecars!',
        paragraphs: [
          'Running 1,000 Envoy sidecars costs 50+ GB of RAM and complicates Job shutdowns! **Istio Ambient Mesh** (node-level Rust **`ztunnel`**) and **Cilium eBPF** (kernel WireGuard/IPsec + SPIRE) deliver zero-trust mTLS at the **node layer** with zero sidecars!',
        ],
        whatChanged: ['Sidecarless Node-Layer L4 mTLS (Ambient ztunnel / Cilium eBPF) added eliminating per-Pod sidecar tax'],
        addNodes: [
          { id: 'amb', label: 'Ambient ztunnel / Cilium', sublabel: '1 Shared Node Agent · Zero Sidecar!', x: 412, y: 365, shape: 'platform', accent: 'orchid', status: 'confirm', statusLabel: '90% Less RAM', highlighted: true },
        ],
        addEdges: [
          { id: 'e-amb-pa', from: 'amb', to: 'pA', label: 'optional L7 Waypoint', kind: 'dashed' },
          { id: 'e-amb-pb', from: 'amb', to: 'pB', label: 'L4 mTLS at node', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Sidecarless', value: 'Istio Ambient / Cilium', tone: 'confirm' },
          { label: 'RAM Savings', value: '~85–90% Lower', tone: 'confirm' },
          { label: 'L7 Features', value: 'On-Demand Waypoint' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'sm-5',
        shortLabel: 'Observability',
        category: 'Flow',
        title: 'Golden Signals (Latency, Errors, Saturation) & Tracing come automatically!',
        paragraphs: [
          'Because every packet crosses the mesh datapath (or Cilium Hubble eBPF), you get live service-dependency maps, p99 latency histograms, and OpenTelemetry traces across polyglot Go/Python/Java services automatically.',
        ],
        updateNodes: {
          amb: { highlighted: true },
          ctrl: { highlighted: true },
        },
        metrics: [
          { label: 'Metrics', value: 'Auto RED / Golden Signals', tone: 'confirm' },
          { label: 'Retries/Timeouts', value: 'Declarative YAML' },
          { label: 'Hubble / Kiali', value: 'Live Flow Graph' },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'sm-6',
        shortLabel: 'Mesh Mastered',
        category: 'Recap',
        title: 'Zero-Trust East-West Encryption Without Touching Application Code',
        paragraphs: [
          'Start with **NetworkPolicies** (L3/L4) first; layer **Cilium eBPF** or **Istio Ambient** when you need strict SPIFFE mTLS compliance, L7 HTTP authz, or cross-cluster multi-region failover!',
        ],
        updateNodes: {
          svcA: { highlighted: true },
          svcB: { highlighted: true },
          amb: { highlighted: true },
        },
        metrics: [
          { label: 'Security', value: 'Strict mTLS + SPIFFE', tone: 'confirm' },
          { label: 'Architecture', value: 'Sidecar or Ambient', tone: 'confirm' },
          { label: 'CKS Ready', value: 'Verified', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  /* =========================================================================
     MODULE 10: K3S, KIND, EKS, AKS & GITOPS (3 Lessons)
     ========================================================================= */
  {
    id: 'k3s-vs-kind',
    moduleId: 'mod-10-distros-cloud',
    orderInModule: 1,
    title: 'Lightweight & Local Distros: K3s vs kind vs Minikube',
    subtitle: 'Compare how K3s compresses Kubernetes into a single 70 MB edge binary with SQLite/Kine vs how kind nests multi-node K8s inside Docker containers.',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'Core',
    scope: 'orchestrator',
    defaultPlatform: 'k3s',
    supportedPlatforms: ['k3s', 'kind', 'k8s'],
    objectives: [
      'How K3s compiles apiserver, scheduler, controller-manager, and kubelet into ONE binary with Kine → SQLite',
      'How kind runs full upstream kubeadm multi-node clusters inside Docker containers for CI and CKA practice',
      'Why K3s thrives on Raspberry Pi, bare-metal edge, and small VPSes while kind shines in GitHub Actions CI',
      'How kind load docker-image tests local images in 2 seconds without pushing to any remote registry',
    ],
    steps: buildLinearSteps([
      {
        id: 'kk-1',
        shortLabel: 'Full K8s Weight',
        category: 'Problem',
        title: 'Upstream kubeadm needs 2+ GiB RAM per control-plane node + 3-node etcd',
        paragraphs: [
          'Standard production Kubernetes runs 5+ separate binaries (`apiserver`, `scheduler`, `controller-manager`, `etcd`, `kubelet`, `kube-proxy`). Great for large data centers — too heavy for a 1 GB Raspberry Pi edge kiosk or a 30-second GitHub Actions CI test!',
        ],
        keyIdea: 'K3s is CNCF-certified production Kubernetes shrunk into a single binary for edge/homelab; kind is full upstream Kubernetes running inside local Docker containers for fast dev/CI.',
        metrics: [
          { label: 'K3s Binary', value: '< 70 MB · ~512 MB RAM', tone: 'confirm' },
          { label: 'kind Boot', value: 'Multi-Node in ~25s', tone: 'confirm' },
          { label: 'CNCF Certified', value: 'Both 100% Conformant', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'host', label: 'Linux Host / Laptop', sublabel: 'Shared Kernel + Docker', x: 410, y: 365, shape: 'kernel', accent: 'cream', highlighted: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'kk-2',
        shortLabel: 'K3s Single Binary',
        category: 'Mechanism',
        title: 'K3s Server: 1 single Go binary + Kine translating etcd gRPC → SQLite!',
        paragraphs: [
          '**K3s** strips legacy cloud providers and compiles the entire control plane + kubelet + embedded containerd + Flannel + Traefik into ONE single `<70 MB` binary! Its secret weapon **Kine** lets `kube-apiserver` write to lightweight **SQLite** (or Postgres/MySQL, or embedded etcd for HA)!',
        ],
        codeSnippet: 'curl -sfL https://get.k3s.io | sh -   # Production-ready K8s in 20 seconds!',
        whatChanged: ['K3s Single Binary + Kine SQLite architecture added on left side of host'],
        addNodes: [
          { id: 'k3s', label: 'K3s Single Binary', sublabel: 'API + Sched + Ctrl + containerd', x: 205, y: 140, shape: 'hex', accent: 'marigold', status: 'confirm', statusLabel: '~512 MB RAM', highlighted: true },
          { id: 'kine', label: 'Kine → SQLite / PG', sublabel: 'Zero etcd overhead (or HA etcd)', x: 205, y: 265, shape: 'storage', accent: 'saffron', status: 'confirm', statusLabel: 'Lightweight DB', highlighted: true },
        ],
        addEdges: [
          { id: 'e-k3-ki', from: 'k3s', to: 'kine', label: 'etcd gRPC → SQL', kind: 'confirm', animated: true },
          { id: 'e-ki-h', from: 'kine', to: 'host', kind: 'data' },
        ],
        metrics: [
          { label: 'K3s Footprint', value: '~512 MB RAM', tone: 'confirm' },
          { label: 'Datastore', value: 'SQLite / PG / etcd', tone: 'accent' },
          { label: 'Best For', value: 'Edge, IoT, Single VPS' },
        ],
        completedObjectives: [0, 2],
      },
      {
        id: 'kk-3',
        shortLabel: 'kind In Docker',
        category: 'Mechanism',
        title: 'kind (Kubernetes IN Docker): Each K8s Node IS a Docker Container!',
        paragraphs: [
          'Built by the Kubernetes SIG-Testing team to test Kubernetes itself! **kind** runs full upstream `kubeadm` + `systemd` + nested `containerd` inside regular **Docker containers** — letting you spin up a 1 control-plane + 2 worker HA cluster on your laptop in 25 seconds!',
        ],
        codeSnippet: 'kind create cluster --name cka-lab --config 3-node.yaml\nkind load docker-image myapp:dev --name cka-lab',
        whatChanged: ['kind Control Plane + Worker Docker node containers added on right side of host'],
        addNodes: [
          { id: 'kindcp', label: 'kind: control-plane', sublabel: 'Docker Container (kubeadm)', x: 615, y: 120, shape: 'cube', accent: 'plum', status: 'confirm', statusLabel: 'Nested containerd', highlighted: true },
          { id: 'kindw1', label: 'kind: worker-1', sublabel: 'Docker Container (kubelet)', x: 615, y: 255, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Multi-Node CI', highlighted: true },
        ],
        addEdges: [
          { id: 'e-kcp-kw', from: 'kindcp', to: 'kindw1', label: 'Docker bridge net', kind: 'confirm', animated: true },
          { id: 'e-kw-h', from: 'kindw1', to: 'host', label: 'runs on Docker', kind: 'data' },
        ],
        metrics: [
          { label: 'kind Engine', value: 'Upstream kubeadm', tone: 'confirm' },
          { label: 'Multi-Node?', value: 'Yes (On 1 Laptop!)', tone: 'confirm' },
          { label: 'Local Image', value: 'kind load docker-image' },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'kk-4',
        shortLabel: 'Fast Dev Loop',
        category: 'Flow',
        title: 'kind load docker-image skips remote registries completely during dev & CI!',
        paragraphs: [
          'Instead of pushing every code tweak to Docker Hub, run `kind load docker-image myapp:dev` — kind streams the tarball straight into each node container’s nested `containerd` store so Pods start in 1 second (`imagePullPolicy: IfNotPresent`)!',
        ],
        updateNodes: {
          kindw1: { sublabel: 'Side-loaded myapp:dev (0 push!)', highlighted: true },
        },
        metrics: [
          { label: 'Registry Push', value: 'Skipped (0 sec)', tone: 'confirm' },
          { label: 'CI Speed', value: '30s Ephemeral Cluster', tone: 'confirm' },
          { label: 'CKA Practice', value: 'Matches kubeadm 100%' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'kk-5',
        shortLabel: 'Minikube & k3d',
        category: 'Internals',
        title: 'Where Minikube and k3d fit in the local ecosystem',
        paragraphs: [
          '**Minikube** offers rich one-click addons (`minikube addons enable ingress`) across Docker/VM drivers, while **k3d** runs **K3s inside Docker** — combining K3s’s tiny footprint with kind’s multi-node Docker speed!',
        ],
        metrics: [
          { label: 'K3s', value: 'Production Edge / ARM', tone: 'confirm' },
          { label: 'kind', value: 'CI & Upstream K8s Dev', tone: 'confirm' },
          { label: 'k3d / Minikube', value: 'Fast Local Sandbox' },
        ],
        updateNodes: {
          k3s: { highlighted: true },
          kindcp: { highlighted: true },
        },
        completedObjectives: [2],
      },
      {
        id: 'kk-6',
        shortLabel: 'Same K8s API',
        category: 'Recap',
        title: '100% identical kubectl manifests across K3s, kind, EKS, and AKS!',
        paragraphs: [
          'Because K3s and kind pass the exact same CNCF Conformance suite, every Deployment, NetworkPolicy, and Gateway YAML you test locally deploys unchanged to production cloud clusters!',
        ],
        updateNodes: {
          k3s: { highlighted: true },
          kindw1: { highlighted: true },
        },
        metrics: [
          { label: 'API Parity', value: '100% CNCF Certified', tone: 'confirm' },
          { label: 'Edge Choice', value: 'K3s', tone: 'confirm' },
          { label: 'CI/Testing', value: 'kind', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'eks-vs-aks-cloud',
    moduleId: 'mod-10-distros-cloud',
    orderInModule: 2,
    title: 'Managed Cloud Internals: AWS EKS vs Azure AKS',
    subtitle: 'See what AWS & Azure hide inside the managed Control Plane vs what you own on Worker Nodes — networking (VPC CNI vs Azure Cilium), IAM Pod Identity, and Load Balancers.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'Core',
    scope: 'orchestrator',
    defaultPlatform: 'eks',
    supportedPlatforms: ['eks', 'aks', 'k8s'],
    objectives: [
      'The Cloud Shared Responsibility boundary: Provider manages Multi-AZ API Server + etcd; You manage Worker security, RBAC & upgrades',
      'Networking comparison: AWS VPC CNI (real EC2 ENI VPC IPs) vs Azure CNI Overlay Powered by Cilium eBPF',
      'Passwordless Cloud IAM for Pods: EKS Pod Identity / IRSA vs AKS Workload Identity (Microsoft Entra ID OIDC)',
      'Cloud Controller Manager integrations: AWS ALB/NLB + EBS CSI vs Azure App Gateway / LB + Azure Disk CSI',
    ],
    steps: buildLinearSteps([
      {
        id: 'ea-1',
        shortLabel: 'Managed CP',
        category: 'Internals',
        title: 'Provider owns the Multi-AZ Control Plane & etcd — zero etcd backup headaches!',
        paragraphs: [
          'In **AWS EKS** and **Azure AKS**, you NEVER SSH into control-plane servers or manually restore etcd! The cloud runs HA `kube-apiserver` + encrypted 3-AZ `etcd` inside a provider-managed VPC/VNet and hands you a resilient `:443` endpoint.',
          'Toggle **EKS** and **AKS** above to inspect exact cloud services!',
        ],
        keyIdea: 'Managed Kubernetes eliminates control-plane & etcd ops, NOT security responsibility — you still own RBAC, NetworkPolicies, PSA, image scanning, and Pod IAM!',
        metrics: [
          { label: 'Control Plane', value: '3-AZ Cloud Managed', tone: 'confirm' },
          { label: 'etcd Ops', value: 'Automated by Cloud', tone: 'confirm' },
          { label: 'Your Focus', value: 'Workloads + IAM + Net' },
        ],
        addNodes: [
          { id: 'cp', label: 'Managed Control Plane', sublabel: '3-AZ API Server + Encrypted etcd', x: 410, y: 95, shape: 'cloud', accent: 'plum', status: 'confirm', statusLabel: 'Cloud Owned (SLA)', highlighted: true },
        ],
        completedObjectives: [0],
        runtimeOverrides: {
          eks: {
            nodePatches: { cp: { label: 'AWS EKS Control Plane', sublabel: '3-AZ Managed · $0.10/hr + Auto Mode' } },
            runtimeNote: 'AWS EKS runs single-tenant HA API servers + etcd across 3 AWS AZs with 99.95% SLA and optional EKS Auto Mode.',
          },
          aks: {
            nodePatches: { cp: { label: 'Azure AKS Control Plane', sublabel: 'Free Tier or 99.95% SLA Standard' } },
            runtimeNote: 'Azure AKS offers a free dev control plane tier and an SLA-backed Standard tier with native Entra ID integration.',
          },
        },
      },
      {
        id: 'ea-2',
        shortLabel: 'VPC vs VNet CNI',
        category: 'Mechanism',
        title: 'Worker Networking: AWS VPC CNI (Native ENI IPs) vs Azure CNI + Cilium eBPF',
        paragraphs: [
          'On **AWS EKS**, **VPC CNI** attaches secondary Elastic Network Interfaces (ENIs) so every Pod gets a real VPC subnet IP (fast, zero overlay, watch IP exhaustion → enable Prefix Delegation!). On **Azure AKS**, **Azure CNI Overlay + Cilium eBPF** prevents VNet IP exhaustion while delivering line-rate eBPF policy!',
        ],
        whatChanged: ['Cloud Worker Node Pools wired into managed Control Plane with native cloud CNI'],
        addNodes: [
          { id: 'eks', label: 'EKS Nodes (VPC CNI)', sublabel: 'EC2 + Native ENI IPs / Fargate', x: 200, y: 270, shape: 'platform', accent: 'marigold', status: 'confirm', statusLabel: 'Native VPC IP', highlighted: true },
          { id: 'aks', label: 'AKS Nodes (Cilium CNI)', sublabel: 'VMSS + Azure CNI Overlay eBPF', x: 620, y: 270, shape: 'platform', accent: 'tangerine', status: 'confirm', statusLabel: 'eBPF Powered', highlighted: true },
        ],
        addEdges: [
          { id: 'e-cp-eks', from: 'cp', to: 'eks', label: 'EKS API :443', kind: 'control', animated: true },
          { id: 'e-cp-aks', from: 'cp', to: 'aks', label: 'Konnectivity tunnel', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'EKS CNI', value: 'AWS VPC CNI (Real IPs)', tone: 'accent' },
          { label: 'AKS CNI', value: 'Azure CNI + Cilium eBPF', tone: 'accent' },
          { label: 'Scaling', value: 'Karpenter on Both!', tone: 'confirm' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'ea-3',
        shortLabel: 'Pod IAM (Zero Keys)',
        category: 'Mechanism',
        title: 'Passwordless Cloud IAM: EKS Pod Identity / IRSA vs AKS Workload Identity!',
        paragraphs: [
          'NEVER store static AWS Access Keys or Azure Client Secrets inside Kubernetes Secrets! Both clouds exchange short-lived Kubernetes **Projected ServiceAccount JWTs** directly for temporary cloud IAM roles (**EKS Pod Identity / IRSA** → S3/DynamoDB; **AKS Workload Identity** → Key Vault/CosmosDB)!',
        ],
        codeSnippet: '# Zero static cloud keys! Annotate ServiceAccount:\n# EKS IRSA:  eks.amazonaws.com/role-arn: arn:aws:iam::123:role/s3-reader\n# AKS Entra: azure.workload.identity/client-id: <entra-app-id>',
        whatChanged: ['Passwordless Pod IAM bridge connected to S3 / Azure Key Vault via OIDC JWT exchange'],
        addNodes: [
          { id: 'iam', label: 'Pod IAM / OIDC', sublabel: 'EKS Pod Identity · AKS Entra', x: 410, y: 375, shape: 'hex', accent: 'saffron', status: 'confirm', statusLabel: 'Zero Static Keys!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-eks-iam', from: 'eks', to: 'iam', label: 'SA JWT → STS Role', kind: 'confirm', animated: true },
          { id: 'e-aks-iam', from: 'aks', to: 'iam', label: 'SA JWT → Entra Token', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'AWS EKS', value: 'Pod Identity / IRSA', tone: 'confirm' },
          { label: 'Azure AKS', value: 'Entra Workload Identity', tone: 'confirm' },
          { label: 'Static Keys', value: '0 Secrets Stored!', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'ea-4',
        shortLabel: 'LB & CSI Addons',
        category: 'Flow',
        title: 'Cloud Controllers wire Ingress/Services to ALB/NLB & Disks to EBS/Azure Disk',
        paragraphs: [
          'The **AWS Load Balancer Controller** watches Ingress/Gateway and routes straight to Pod IPs (`target-type: ip`) on AWS ALB/NLB, while **EBS CSI** provisions `gp3` volumes. On **AKS**, **Application Gateway for Containers** & **Azure Disk/Files CSI** wire natively into Azure ARM!',
        ],
        updateNodes: {
          eks: { sublabel: 'ALB/NLB + EBS gp3 CSI', highlighted: true },
          aks: { sublabel: 'AppGW + Azure Disk/File CSI', highlighted: true },
        },
        metrics: [
          { label: 'EKS Edge', value: 'AWS ALB / NLB (IP mode)' },
          { label: 'AKS Edge', value: 'AppGW for Containers / LB' },
          { label: 'Storage', value: 'EBS gp3 vs Azure Disk' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ea-5',
        shortLabel: 'Shared Security',
        category: 'Internals',
        title: 'Cloud Security Checklist: Private API Endpoints + KMS etcd + Karpenter',
        paragraphs: [
          'For production compliance on both EKS and AKS: enable **Private Cluster API Endpoint**, envelope-encrypt Secrets with **AWS KMS / Azure Key Vault**, enforce **PSA Restricted**, and let **Karpenter** continuously right-size and patch worker nodes!',
        ],
        updateNodes: {
          cp: { highlighted: true },
          iam: { highlighted: true },
        },
        metrics: [
          { label: 'API Access', value: 'Private Endpoint', tone: 'confirm' },
          { label: 'Secret KMS', value: 'CMK Envelope Enc', tone: 'confirm' },
          { label: 'Node Patching', value: 'Auto-Drift Replace' },
        ],
        completedObjectives: [0, 2],
      },
      {
        id: 'ea-6',
        shortLabel: 'Cloud Portable',
        category: 'Recap',
        title: 'Same Kubernetes primitives — tailored seamlessly to AWS & Azure',
        paragraphs: [
          'Switch to the **Compare Runtimes** tab anytime to inspect an exact 8-platform matrix across Docker, Podman, containerd, K8s, K3s, kind, EKS, and AKS!',
        ],
        updateNodes: {
          cp: { highlighted: true },
          eks: { highlighted: true },
          aks: { highlighted: true },
        },
        metrics: [
          { label: 'AWS EKS', value: 'VPC CNI + Pod Identity', tone: 'confirm' },
          { label: 'Azure AKS', value: 'Cilium + Entra Identity', tone: 'confirm' },
          { label: 'Portability', value: 'Standard K8s API', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'gitops-helm-operators',
    moduleId: 'mod-10-distros-cloud',
    orderInModule: 3,
    title: 'Helm, Kustomize, CRDs, Operators & GitOps (ArgoCD)',
    subtitle: 'Package apps cleanly with Helm vs Kustomize, extend the Kubernetes API with CRDs & Operators, and eliminate manual kubectl apply via pull-based GitOps.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'When to use Helm (templated third-party Charts + versioned releases) vs Kustomize (template-free base/overlay patching built into kubectl -k)',
      'How CustomResourceDefinitions (CRDs) extend kube-apiserver with brand-new domain APIs (Certificate, PostgresCluster)',
      'How an Operator pairs a CRD with a custom Reconciliation Controller encoding human SRE runbooks',
      'Why pull-based GitOps (ArgoCD / Flux) beats push-based CI scripts by auto-healing manual configuration drift',
    ],
    steps: buildLinearSteps([
      {
        id: 'go-1',
        shortLabel: 'Helm vs Kustomize',
        category: 'Mechanism',
        title: 'Packaging YAML: Helm Charts (Go Templates + Releases) vs Kustomize (Overlays)',
        paragraphs: [
          'Managing 30 raw YAML files across `dev`, `staging`, and `prod` causes copy-paste drift! **Helm** packages reusable charts (`values.yaml` + `helm upgrade --install --atomic` + rollback history). **Kustomize** (`kubectl apply -k overlays/prod`) patches clean base YAML with zero template syntax!',
        ],
        codeSnippet: '# Helm (CKA essential):\nhelm upgrade --install redis bitnami/redis -n prod -f prod-values.yaml\n# Kustomize (built into kubectl):\nkubectl apply -k ./overlays/prod',
        keyIdea: 'Use Helm to install and version third-party apps (Prometheus, Cert-Manager, NGINX); use Kustomize for clean dev/stage/prod overlays of your own services — or combine both!',
        metrics: [
          { label: 'Helm', value: 'Charts + Release History', tone: 'accent' },
          { label: 'Kustomize', value: 'Base + Patch Overlays', tone: 'confirm' },
          { label: 'Built-In CLI', value: 'kubectl apply -k' },
        ],
        addNodes: [
          { id: 'git', label: 'Git Repository', sublabel: 'Single Source of Truth', x: 120, y: 225, shape: 'storage', accent: 'marigold', status: 'confirm', statusLabel: 'Declarative Git', highlighted: true },
          { id: 'pkg', label: 'Helm / Kustomize', sublabel: 'Renders Env Manifests', x: 325, y: 120, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'Dry & Versioned', highlighted: true },
        ],
        addEdges: [
          { id: 'e-g-p', from: 'git', to: 'pkg', label: 'charts + overlays', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'go-2',
        shortLabel: 'Pull GitOps (ArgoCD)',
        category: 'Flow',
        title: 'Pull-Based GitOps: ArgoCD / Flux runs INSIDE the cluster pulling from Git!',
        paragraphs: [
          'In legacy push CI, GitHub Actions holds `cluster-admin` credentials to run `kubectl apply` — a massive security risk! With **GitOps (ArgoCD / Flux)**, the agent sits *inside* the cluster, watches Git continuously, and pulls approved commits automatically!',
        ],
        whatChanged: ['ArgoCD / Flux GitOps agent added pulling rendered manifests from Git into cluster'],
        addNodes: [
          { id: 'argo', label: 'ArgoCD / Flux Agent', sublabel: 'Pull-Based Git Reconciler', x: 325, y: 335, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Synced w/ Git', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-ar', from: 'pkg', to: 'argo', label: 'render YAML', kind: 'confirm', animated: true },
          { id: 'e-g-ar', from: 'git', to: 'argo', label: 'watch commits', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'CI Admin Keys?', value: 'None Needed!', tone: 'confirm' },
          { label: 'Audit Trail', value: '100% Git Commits', tone: 'confirm' },
          { label: 'Rollback', value: 'git revert' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'go-3',
        shortLabel: 'Self-Heal Drift',
        category: 'Failure',
        title: 'Someone runs manual "kubectl edit" in prod → ArgoCD detects drift & self-heals!',
        paragraphs: [
          'If an engineer manually edits a replica count or opens a debug port at 3 AM, ArgoCD instantly flags **`OutOfSync`** and (with `selfHeal: true`) reverts the live cluster straight back to Git — eliminating snowflake clusters forever!',
        ],
        whatChanged: ['ArgoCD detected manual cluster drift and automatically reconciled back to Git'],
        addNodes: [
          { id: 'api', label: 'Kubernetes API', sublabel: 'Native + Custom CRDs', x: 535, y: 225, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'Drift Reverted', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ar-api', from: 'argo', to: 'api', label: 'selfHeal sync', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Manual Drift', value: 'Auto-Reverted!', tone: 'confirm' },
          { label: 'Sync Policy', value: 'automated + prune + selfHeal' },
          { label: 'Snowflakes', value: '0%', tone: 'confirm' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'go-4',
        shortLabel: 'CRDs + Operators',
        category: 'Mechanism',
        title: 'Extend K8s with CRDs & Operators (e.g., kind: PostgresCluster or Certificate)',
        paragraphs: [
          'Need Kubernetes to manage PostgreSQL failovers or Let’s Encrypt TLS renewals? Register a **CustomResourceDefinition (CRD)** adding `kind: PostgresCluster` to `kube-apiserver`, and deploy an **Operator** controller that runs the exact same Watch → Diff → Reconcile loop to automate backups, primary failover, and upgrades!',
        ],
        codeSnippet: 'apiVersion: postgresql.cnpg.io/v1\nkind: Cluster\nmetadata: { name: prod-pg }\nspec:\n  instances: 3\n  storage: { size: 50Gi }',
        whatChanged: ['CRD + Custom Operator added turning high-level intent into automated stateful SRE ops'],
        addNodes: [
          { id: 'op', label: 'CRD + Operator', sublabel: 'Automates Failover & Certs', x: 715, y: 225, shape: 'pod', accent: 'orchid', status: 'confirm', statusLabel: 'Reconciling CRD', highlighted: true },
        ],
        addEdges: [
          { id: 'e-api-op', from: 'api', to: 'op', label: 'Watch CRD', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Formula', value: 'Operator = CRD + Controller', tone: 'accent' },
          { label: 'Examples', value: 'Cert-Manager, CloudNativePG' },
          { label: 'Inspect CRDs', value: 'kubectl get crds', tone: 'confirm' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'go-5',
        shortLabel: 'Helm CKA Tips',
        category: 'Internals',
        title: 'Essential Helm CLI Commands to Remember for CKA',
        paragraphs: [
          'On the CKA exam, know `helm repo add / update`, `helm search repo`, `helm install / upgrade`, `helm list -A`, `helm history <rel>`, `helm rollback <rel> 1`, and `helm template` (to render YAML dry-run without touching the cluster)!',
        ],
        codeSnippet: 'helm list -A\nhelm upgrade my-app ./chart --set replicaCount=3\nhelm rollback my-app 1',
        updateNodes: {
          pkg: { highlighted: true },
        },
        metrics: [
          { label: 'List All', value: 'helm list -A' },
          { label: 'Dry Render', value: 'helm template', tone: 'accent' },
          { label: 'Undo Release', value: 'helm rollback <rel> 1', tone: 'confirm' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'go-6',
        shortLabel: 'Full Stack Mastered',
        category: 'Recap',
        title: 'From Linux clone() to GitOps Operators — You Completed All 40 Lessons!',
        paragraphs: [
          'You have traced the entire container & orchestration stack end to end: Linux namespaces & cgroups → OCI & BuildKit → Control Plane & etcd → Scheduling, Workloads, Networking, Storage → CKS Security → Troubleshooting → Cloud & GitOps!',
          'Head to **Cluster Lab** to stress-test live rollouts or **Cheatsheets & Quiz** to test your CKA & CKS exam readiness!',
        ],
        updateNodes: {
          git: { highlighted: true },
          argo: { highlighted: true },
          op: { highlighted: true },
        },
        metrics: [
          { label: 'Curriculum', value: '40 / 40 Complete', tone: 'confirm' },
          { label: 'Tracks Covered', value: 'Core + CKA + CKS', tone: 'confirm' },
          { label: 'Next Step', value: 'Cluster Lab & Quiz', tone: 'accent' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
];
