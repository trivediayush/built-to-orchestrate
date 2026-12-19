import type { Lesson } from '../types/course';
import { buildLinearSteps } from '../logic/linearScene';

export const LESSONS_MOD_03_04: Lesson[] = [
  /* =========================================================================
     MODULE 03: CONTROL PLANE & ETCD — CKA + CKS (4 Lessons)
     ========================================================================= */
  {
    id: 'kubectl-apply-anatomy',
    moduleId: 'mod-03-control-plane',
    orderInModule: 1,
    title: 'Anatomy of kubectl apply',
    subtitle: 'Follow a single manifest step-by-step through AuthN, RBAC AuthZ, Mutating/Validating Admission, etcd, and Watchers.',
    durationMin: 11,
    level: 'Beginner',
    examTag: 'CKA + CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'Why kubectl is a stateless HTTPS REST client speaking JSON/Protobuf',
      'How AuthN (Cert/OIDC/IAM) and AuthZ (RBAC) gate every API call',
      'Why Mutating Admission always runs before Validating Admission',
      'How etcd Raft commit triggers real-time Watch fan-out to controllers',
    ],
    steps: buildLinearSteps([
      {
        id: 'ka-1',
        shortLabel: 'REST Request',
        category: 'Flow',
        title: 'kubectl serializes your YAML into a signed HTTPS PATCH/POST',
        paragraphs: [
          '`kubectl` has zero special privileges — it simply reads `~/.kube/config`, converts your YAML manifest into JSON, and sends an HTTPS request to `kube-apiserver` on port `6443`.',
          'Switch between **K8s**, **K3s**, **kind**, **EKS**, and **AKS** above to see how each control plane handles this pipeline!',
        ],
        codeSnippet: 'kubectl apply -f deploy.yaml --v=6\n# PATCH https://10.0.0.10:6443/apis/apps/v1/namespaces/prod/deployments/api',
        keyIdea: 'Every action in Kubernetes — from kubectl, controllers, scheduler, and kubelet — is an HTTPS REST call through kube-apiserver.',
        metrics: [
          { label: 'Endpoint', value: ':6443 HTTPS', tone: 'accent' },
          { label: 'Client Auth', value: 'X.509 / OIDC / IAM' },
          { label: 'Stage', value: '1 / 5 Request' },
        ],
        addNodes: [
          { id: 'cli', label: 'kubectl CLI', sublabel: 'HTTPS PATCH /deployments', x: 115, y: 225, shape: 'hex', accent: 'marigold', highlighted: true },
          { id: 'api', label: 'kube-apiserver', sublabel: 'Single front door :6443', x: 355, y: 225, shape: 'platform', accent: 'plum', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-a', from: 'cli', to: 'api', label: 'TLS 1.3 JSON', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
        runtimeOverrides: {
          eks: {
            nodePatches: { cli: { sublabel: 'aws eks get-token (STS)' } },
            runtimeNote: 'On AWS EKS, kubectl uses aws-iam-authenticator / AWS STS presigned tokens validated against aws-auth / EKS Access Entries.',
          },
          aks: {
            nodePatches: { cli: { sublabel: 'Entra ID OIDC Token' } },
            runtimeNote: 'On Azure AKS, kubelogin exchanges Microsoft Entra ID OIDC tokens validated directly by the managed API Server.',
          },
        },
      },
      {
        id: 'ka-2',
        shortLabel: 'AuthN + AuthZ',
        category: 'Mechanism',
        title: 'Stage 1–2: Authentication verifies WHO you are; RBAC verifies WHAT you may do',
        paragraphs: [
          'First, **Authentication (AuthN)** validates your client cert or JWT (`401 Unauthorized` if invalid). Next, **Authorization (AuthZ)** checks `Node` and `RBAC` Roles/RoleBindings (`403 Forbidden` if denied).',
        ],
        whatChanged: ['AuthN + RBAC AuthZ gate verified caller identity and update verb'],
        metrics: [
          { label: 'AuthN', value: 'Verified (200)', tone: 'confirm' },
          { label: 'AuthZ (RBAC)', value: 'Allowed: patch', tone: 'confirm' },
          { label: 'Reject Codes', value: '401 / 403' },
        ],
        addNodes: [
          { id: 'auth', label: 'AuthN → RBAC AuthZ', sublabel: 'Cert/JWT + Role check', x: 355, y: 82, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'Permitted', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-auth', from: 'api', to: 'auth', label: 'verify identity', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'ka-3',
        shortLabel: 'Mutating Admit',
        category: 'Mechanism',
        title: 'Stage 3: Mutating Admission injects defaults (ServiceAccount, LimitRange, Sidecars)',
        paragraphs: [
          'Before validation, **Mutating Admission** plugins and webhooks can modify the incoming object on the fly — injecting default `ServiceAccount`, `LimitRange` defaults, or Istio Envoy sidecars.',
        ],
        whatChanged: ['Mutating Admission enriched the Deployment spec before schema validation'],
        metrics: [
          { label: 'Phase', value: 'Mutating Admission', tone: 'accent' },
          { label: 'Order', value: 'Runs BEFORE Validating' },
          { label: 'Hooks', value: 'Built-in + Webhooks' },
        ],
        addNodes: [
          { id: 'admit', label: 'Admission Pipeline', sublabel: 'Mutate → Validate (PSA/OPA)', x: 355, y: 365, shape: 'cube', accent: 'orchid', status: 'confirm', statusLabel: 'Mutated + Valid', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-adm', from: 'api', to: 'admit', label: 'mutate → validate', kind: 'control', animated: true },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'ka-4',
        shortLabel: 'Validating Admit',
        category: 'Mechanism',
        title: 'Stage 4: Validating Admission (Pod Security, CEL, OPA) approves or rejects',
        paragraphs: [
          'After mutations finish, **Validating Admission** runs in parallel (Pod Security Admission, `ValidatingAdmissionPolicy` CEL rules, `ImagePolicyWebhook`). If even ONE validator rejects, the entire call fails without touching etcd!',
        ],
        whatChanged: ['Validating Admission verified schema, PSA Restricted, and custom policies'],
        metrics: [
          { label: 'Schema Check', value: 'OpenAPI Valid', tone: 'confirm' },
          { label: 'Policy Gate', value: 'PSA + CEL Pass', tone: 'confirm' },
          { label: 'Atomicity', value: 'All-or-Nothing' },
        ],
        updateNodes: {
          admit: { status: 'confirm', statusLabel: 'All Validators OK', highlighted: true },
        },
        completedObjectives: [2],
      },
      {
        id: 'ka-5',
        shortLabel: 'etcd Commit',
        category: 'Flow',
        title: 'Stage 5: API Server persists desired state into etcd and returns 200 OK',
        paragraphs: [
          'Only `kube-apiserver` talks to **etcd**. Once etcd commits the key `/registry/deployments/prod/api` across a Raft majority quorum, `kubectl apply` returns `deployment.apps/api configured` — notice zero containers exist yet!',
        ],
        whatChanged: ['etcd persisted desired state via Raft quorum and incremented resourceVersion'],
        metrics: [
          { label: 'Store', value: 'etcd Raft Quorum', tone: 'confirm' },
          { label: 'kubectl Return', value: '200 OK (Async!)', tone: 'confirm' },
          { label: 'Pods Created Yet?', value: 'Not Yet (Watchers Next)' },
        ],
        addNodes: [
          { id: 'etcd', label: 'etcd (Raft Store)', sublabel: '/registry/deployments/prod/api', x: 560, y: 225, shape: 'storage', accent: 'saffron', status: 'confirm', statusLabel: 'Committed', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-e', from: 'api', to: 'etcd', label: 'write key (mTLS)', kind: 'confirm', animated: true },
        ],
        completedObjectives: [3],
        runtimeOverrides: {
          k3s: {
            nodePatches: { etcd: { label: 'Kine → SQLite', sublabel: 'Lightweight K3s datastore' } },
            runtimeNote: 'Single-node K3s translates the etcd v3 gRPC write into a local SQLite transaction via Kine.',
          },
        },
      },
      {
        id: 'ka-6',
        shortLabel: 'Watch Fan-Out',
        category: 'Recap',
        title: 'Controllers, Scheduler & Kubelet wake up immediately via Watch streams',
        paragraphs: [
          'The instant etcd commits, `kube-apiserver` pushes a Watch event to `kube-controller-manager` (creating ReplicaSet → Pods), `kube-scheduler` (binding Pods to nodes), and `kubelet` (starting containers) — pure event-driven choreography!',
        ],
        addNodes: [
          { id: 'watch', label: 'Watchers (Ctrl/Sched)', sublabel: 'Event-driven reconcile', x: 720, y: 225, shape: 'hex', accent: 'marigold', status: 'confirm', statusLabel: 'Notified <5ms', highlighted: true },
        ],
        addEdges: [
          { id: 'e-e-w', from: 'etcd', to: 'watch', label: 'Watch fan-out', kind: 'data', animated: true },
        ],
        metrics: [
          { label: 'Architecture', value: 'Hub-and-Spoke Watch', tone: 'confirm' },
          { label: 'Polling?', value: 'No (HTTP/2 Watch)', tone: 'confirm' },
          { label: 'Pipeline', value: 'Mastered', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'etcd-raft-backup-restore',
    moduleId: 'mod-03-control-plane',
    orderInModule: 2,
    title: 'etcd Raft Quorum, Snapshots & Disaster Recovery',
    subtitle: 'Understand odd-numbered Raft quorums (3/5 nodes), split-brain protection, and the exact CKA etcdctl backup & restore workflow.',
    durationMin: 12,
    level: 'Intermediate',
    examTag: 'CKA + CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind'],
    objectives: [
      'Why HA etcd clusters always run an odd number of members (3 or 5) using formula floor(N/2) + 1',
      'What happens when 1 of 3 etcd nodes fails (cluster stays writable) vs 2 of 3 (quorum loss blocks writes and default linearizable reads; only stale serializable local reads succeed)',
      'Exact CKA etcdctl snapshot save command with --endpoints, --cacert, --cert, and --key',
      'How etcdutl snapshot restore creates a fresh data-dir and updates /etc/kubernetes/manifests/etcd.yaml',
    ],
    steps: buildLinearSteps([
      {
        id: 'et-1',
        shortLabel: '3-Node Quorum',
        category: 'Internals',
        title: '3-member HA etcd cluster elects a Raft Leader (quorum = 2)',
        paragraphs: [
          'Every Kubernetes object lives in **etcd**, a strongly consistent key-value store powered by the **Raft consensus algorithm**. In a 3-node cluster, Quorum is `floor(3/2) + 1 = 2` nodes.',
          'All writes flow through `etcd-1 (Leader)`, which replicates logs to followers `etcd-2` and `etcd-3` before acknowledging.',
        ],
        keyIdea: 'Always run 3 or 5 etcd members (never 2 or 4!): a 4-node cluster has quorum 3 — tolerating the exact same 1 failure as a 3-node cluster with more latency.',
        metrics: [
          { label: 'Members', value: '3 Nodes (Odd)', tone: 'confirm' },
          { label: 'Quorum Needed', value: '2 / 3 (Fault Tol: 1)', tone: 'accent' },
          { label: 'Leader', value: 'etcd-1' },
        ],
        addNodes: [
          { id: 'e1', label: 'etcd-1 (Leader)', sublabel: 'Peer :2380 · Client :2379', x: 410, y: 110, shape: 'storage', accent: 'marigold', status: 'confirm', statusLabel: 'Raft Leader', highlighted: true },
          { id: 'e2', label: 'etcd-2 (Follower)', sublabel: 'Synced term 4', x: 205, y: 315, shape: 'storage', accent: 'plum', status: 'confirm', statusLabel: 'Synced' },
          { id: 'e3', label: 'etcd-3 (Follower)', sublabel: 'Synced term 4', x: 615, y: 315, shape: 'storage', accent: 'plum', status: 'confirm', statusLabel: 'Synced' },
        ],
        addEdges: [
          { id: 'e-1-2', from: 'e1', to: 'e2', kind: 'confirm', animated: true },
          { id: 'e-1-3', from: 'e1', to: 'e3', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'et-2',
        shortLabel: '1 Node Fails',
        category: 'Failure',
        title: 'etcd-3 crashes: 2 of 3 nodes survive → Quorum preserved, cluster stays healthy!',
        paragraphs: [
          'When `etcd-3` loses power, `etcd-1` and `etcd-2` still form a `2 / 3` majority quorum. The cluster continues accepting writes seamlessly with zero downtime!',
        ],
        whatChanged: ['etcd-3 went offline; remaining 2 nodes maintained Raft quorum'],
        metrics: [
          { label: 'Alive Nodes', value: '2 / 3 (Quorum OK)', tone: 'confirm' },
          { label: 'Writes', value: 'Accepted', tone: 'confirm' },
          { label: 'etcd-3', value: 'Offline', tone: 'alert' },
        ],
        updateNodes: {
          e3: { accent: 'alert', status: 'alert', statusLabel: 'Offline', dimmed: true, highlighted: true },
        },
        updateEdges: {
          'e-1-3': { label: 'timeout', kind: 'dashed', animated: false },
        },
        completedObjectives: [0, 1],
      },
      {
        id: 'et-3',
        shortLabel: 'Snapshot Save',
        category: 'Mechanism',
        title: 'CKA Task: Take a consistent backup with ETCDCTL_API=3 snapshot save',
        paragraphs: [
          'Before any cluster upgrade or maintenance, snapshot etcd! Always inspect `/etc/kubernetes/manifests/etcd.yaml` to grab the exact paths for `--cacert`, `--cert`, and `--key`.',
        ],
        codeSnippet: 'ETCDCTL_API=3 etcdctl snapshot save /opt/etcd-backup.db \\\n  --endpoints=https://127.0.0.1:2379 \\\n  --cacert=/etc/kubernetes/pki/etcd/ca.crt \\\n  --cert=/etc/kubernetes/pki/etcd/server.crt \\\n  --key=/etc/kubernetes/pki/etcd/server.key',
        whatChanged: ['Consistent snapshot /opt/etcd-backup.db saved and verified via snapshot status'],
        metrics: [
          { label: 'API Var', value: 'ETCDCTL_API=3', tone: 'accent' },
          { label: 'Snapshot', value: '/opt/etcd-backup.db', tone: 'confirm' },
          { label: 'Verify Cmd', value: 'etcdutl snapshot status' },
        ],
        addNodes: [
          { id: 'snap', label: 'etcd-backup.db', sublabel: 'Verified B-tree Snapshot', x: 650, y: 110, shape: 'cube', accent: 'saffron', status: 'confirm', statusLabel: 'Saved & Valid', highlighted: true },
        ],
        addEdges: [
          { id: 'e-1-snap', from: 'e1', to: 'snap', label: 'snapshot save', kind: 'control', animated: true },
        ],
        completedObjectives: [2],
      },
      {
        id: 'et-4',
        shortLabel: 'Disaster Strikes',
        category: 'Failure',
        title: 'Accidental deletion / corruption wipes Deployments & Secrets!',
        paragraphs: [
          'Suppose a bad script deletes critical production namespaces or corrupts the live `/var/lib/etcd` data directory. Time to perform an in-place **etcd restore**!',
        ],
        whatChanged: ['Live /var/lib/etcd data marked corrupted; disaster recovery initiated'],
        metrics: [
          { label: 'Live State', value: 'Data Lost / Corrupt', tone: 'alert' },
          { label: 'Recovery Source', value: 'etcd-backup.db', tone: 'confirm' },
          { label: 'Target Dir', value: '/var/lib/etcd-restored' },
        ],
        updateNodes: {
          e1: { status: 'alert', statusLabel: 'State Corrupted', highlighted: true },
          snap: { highlighted: true },
        },
        completedObjectives: [2, 3],
      },
      {
        id: 'et-5',
        shortLabel: 'Restore New Dir',
        category: 'Flow',
        title: 'Restore snapshot into a NEW --data-dir (never overwrite live /var/lib/etcd)',
        paragraphs: [
          'Run `etcdutl snapshot restore` (the standard offline restore CLI in etcd 3.5+/3.6+, replacing deprecated `etcdctl snapshot restore`) writing into a clean new directory `/var/lib/etcd-restored`. Notice restore does NOT need TLS flags — it reads the local `.db` file directly!',
        ],
        codeSnippet: 'etcdutl snapshot restore /opt/etcd-backup.db \\\n  --data-dir=/var/lib/etcd-restored',
        whatChanged: ['Snapshot restored cleanly into fresh /var/lib/etcd-restored directory'],
        metrics: [
          { label: 'New Data Dir', value: '/var/lib/etcd-restored', tone: 'confirm' },
          { label: 'TLS Needed?', value: 'No (Local File)' },
          { label: 'Next Step', value: 'Update etcd.yaml' },
        ],
        addNodes: [
          { id: 'restored', label: '/var/lib/etcd-restored', sublabel: 'Clean Restored Data Dir', x: 410, y: 315, shape: 'storage', accent: 'tangerine', status: 'confirm', statusLabel: 'Restored', highlighted: true },
        ],
        addEdges: [
          { id: 'e-sn-res', from: 'snap', to: 'restored', kind: 'confirm', animated: true },
        ],
        completedObjectives: [3],
      },
      {
        id: 'et-6',
        shortLabel: 'Repoint Manifest',
        category: 'Recap',
        title: 'Point /etc/kubernetes/manifests/etcd.yaml hostPath to /var/lib/etcd-restored',
        paragraphs: [
          'Edit `/etc/kubernetes/manifests/etcd.yaml` and update the `etcd-data` volume `hostPath.path` to `/var/lib/etcd-restored`. Kubelet automatically restarts etcd, and within 15 seconds every Deployment and Secret is back!',
        ],
        codeSnippet: '# In /etc/kubernetes/manifests/etcd.yaml:\nvolumes:\n  - name: etcd-data\n    hostPath: { path: /var/lib/etcd-restored, type: DirectoryOrCreate }',
        updateNodes: {
          e1: { status: 'confirm', statusLabel: 'Cluster Restored!', highlighted: true },
          e3: { accent: 'plum', status: 'confirm', statusLabel: 'Rejoined', dimmed: false },
          restored: { highlighted: true },
        },
        updateEdges: {
          'e-1-3': { label: '', kind: 'confirm', animated: true },
        },
        addEdges: [
          { id: 'e-res-e1', from: 'restored', to: 'e1', label: 'mount hostPath', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'etcd Static Pod', value: 'Auto-Restarted', tone: 'confirm' },
          { label: 'Workloads', value: '100% Recovered', tone: 'confirm' },
          { label: 'CKA Mastery', value: 'Backup + Restore', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'reconciliation-loop',
    moduleId: 'mod-03-control-plane',
    orderInModule: 3,
    title: 'Controllers & The Self-Healing Reconciliation Loop',
    subtitle: 'See how Kubernetes controllers continuously compare Desired vs Actual state using Informers, Workqueues, and level-triggered loops.',
    durationMin: 10,
    level: 'Beginner',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'Why Kubernetes uses level-triggered reconciliation (Desired vs Actual) rather than fragile imperative scripts',
      'How Informer shared caches avoid hammering kube-apiserver with constant List polls',
      'How a Pod crash immediately creates a state diff and triggers automatic replacement',
      'How OwnerReferences cascade deletion cleanly from Deployment → ReplicaSet → Pods',
    ],
    steps: buildLinearSteps([
      {
        id: 'rec-1',
        shortLabel: 'Desired == Actual',
        category: 'Internals',
        title: 'Steady state: Desired (2 replicas) matches Actual (2 Running Pods)',
        paragraphs: [
          'Every Kubernetes controller (`ReplicaSet`, `Deployment`, `Node`, `EndpointSlice`) runs one universal control loop: **Observe → Diff → Act**.',
          'Right now, `spec.replicas: 2` matches `Pod A` and `Pod B` — so the controller does zero work.',
        ],
        keyIdea: 'Level-triggered controllers only care about the CURRENT difference between Desired and Actual state — so even if a controller restarts mid-crash, it self-heals on boot.',
        metrics: [
          { label: 'Desired', value: '2 Replicas', tone: 'accent' },
          { label: 'Actual', value: '2 Running', tone: 'confirm' },
          { label: 'Diff', value: '0 (Converged)', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'etcd', label: 'Desired State (etcd)', sublabel: 'replicas: 2', x: 135, y: 225, shape: 'storage', accent: 'saffron' },
          { id: 'ctrl', label: 'Controller Loop', sublabel: 'Informer Cache + Queue', x: 395, y: 225, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Diff = 0', highlighted: true },
          { id: 'poda', label: 'Pod A', sublabel: 'Running · Owner: RS', x: 670, y: 130, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Running' },
          { id: 'podb', label: 'Pod B', sublabel: 'Running · Owner: RS', x: 670, y: 320, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Running' },
        ],
        addEdges: [
          { id: 'e-e-c', from: 'etcd', to: 'ctrl', label: 'Informer Watch', kind: 'control', animated: true },
          { id: 'e-c-a', from: 'ctrl', to: 'poda', kind: 'confirm' },
          { id: 'e-c-b', from: 'ctrl', to: 'podb', kind: 'confirm' },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'rec-2',
        shortLabel: 'Pod B Crashes',
        category: 'Failure',
        title: 'Pod B is deleted or its worker crashes → Actual drops to 1!',
        paragraphs: [
          'Someone accidentally runs `kubectl delete pod pod-b` (or its VM dies). Instantly, the Informer cache updates: **Actual (1) ≠ Desired (2)**!',
        ],
        whatChanged: ['Pod B failed/deleted, creating a -1 replica drift'],
        metrics: [
          { label: 'Desired', value: '2 Replicas' },
          { label: 'Actual', value: '1 Running!', tone: 'alert' },
          { label: 'Diff', value: 'Missing 1 Pod!', tone: 'alert' },
        ],
        updateNodes: {
          podb: { accent: 'alert', status: 'alert', statusLabel: 'Deleted / Dead', dimmed: true, highlighted: true },
          ctrl: { status: 'alert', statusLabel: 'Diff = -1!', highlighted: true },
        },
        updateEdges: {
          'e-c-b': { label: 'event: DELETED', kind: 'alert', animated: true },
        },
        completedObjectives: [2],
      },
      {
        id: 'rec-3',
        shortLabel: 'Workqueue Enqueue',
        category: 'Mechanism',
        title: 'Informer enqueues the ReplicaSet key into a rate-limited Workqueue',
        paragraphs: [
          'Controllers never call the API Server inside event handlers directly. The Informer drops the key `prod/web-rs` into a deduplicating **Workqueue**, and a worker goroutine computes `2 - 1 = +1 Pod needed`.',
        ],
        whatChanged: ['Controller worker dequeued prod/web-rs and computed +1 Pod action'],
        metrics: [
          { label: 'Cache', value: 'Local In-Memory', tone: 'confirm' },
          { label: 'Queue Item', value: 'prod/web-rs', tone: 'accent' },
          { label: 'Action', value: 'POST /pods (+1)' },
        ],
        updateNodes: {
          ctrl: { sublabel: 'Reconciling: +1 Pod', highlighted: true },
        },
        completedObjectives: [1, 2],
      },
      {
        id: 'rec-4',
        shortLabel: 'Auto-Heal Spawn',
        category: 'Flow',
        title: 'Controller spawns replacement Pod C with matching OwnerReference',
        paragraphs: [
          'The ReplicaSet controller posts a brand-new `Pod C` to the API Server with `metadata.ownerReferences` pointing back to the ReplicaSet. Watch `Pod B` clear out as `Pod C` boots cleanly in its place!',
        ],
        whatChanged: ['Dead Pod B cleaned up; replacement Pod C created automatically'],
        removeNodeIds: ['podb'],
        addNodes: [
          { id: 'podc', label: 'Pod C (Healed)', sublabel: 'Running · Owner: RS', x: 670, y: 320, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Self-Healed!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-c', from: 'ctrl', to: 'podc', label: 'create Pod C', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          ctrl: { status: 'confirm', statusLabel: 'Diff = 0' },
        },
        metrics: [
          { label: 'Desired / Actual', value: '2 / 2 Restored', tone: 'confirm' },
          { label: 'Human Paged?', value: 'No (Self-Healed!)', tone: 'confirm' },
          { label: 'Diff', value: '0' },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'rec-5',
        shortLabel: 'OwnerReferences',
        category: 'Internals',
        title: 'Garbage Collector follows OwnerReferences for clean cascade deletion',
        paragraphs: [
          'When you run `kubectl delete deployment web`, the Garbage Collector walks the `ownerReferences` chain (`Deployment → ReplicaSet → Pods`) and deletes all child objects cleanly (use `--cascade=orphan` to leave Pods alive!).',
        ],
        codeSnippet: 'kubectl delete deploy web --cascade=orphan   # Keeps Pods running!',
        metrics: [
          { label: 'Chain', value: 'Deploy → RS → Pod', tone: 'accent' },
          { label: 'Default', value: 'Background Cascade' },
          { label: 'Orphan Flag', value: '--cascade=orphan' },
        ],
        updateNodes: {
          poda: { highlighted: true },
          podc: { highlighted: true },
        },
        completedObjectives: [3],
      },
      {
        id: 'rec-6',
        shortLabel: 'Universal Pattern',
        category: 'Recap',
        title: 'Every built-in controller AND custom Operator uses this exact loop',
        paragraphs: [
          'Whether it is ReplicaSet scaling Pods, HPA adjusting replicas, Cert-Manager renewing TLS certs, or ArgoCD syncing Git — everything in Kubernetes is just an Informer + Workqueue reconciling Desired vs Actual.',
        ],
        metrics: [
          { label: 'Pattern', value: 'Observe → Diff → Act', tone: 'confirm' },
          { label: 'Resilience', value: 'Level-Triggered', tone: 'confirm' },
          { label: 'Cluster', value: 'Self-Healing', tone: 'confirm' },
        ],
        updateNodes: {
          etcd: { highlighted: true },
          ctrl: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'cluster-bootstrap-kubeadm-upgrades',
    moduleId: 'mod-03-control-plane',
    orderInModule: 4,
    title: 'kubeadm Cluster Bootstrap & Zero-Downtime Upgrades',
    subtitle: 'Walk through the exact CKA upgrade sequence: drain control plane → upgrade kubeadm → apply → upgrade kubelet/kubectl → upgrade workers.',
    durationMin: 12,
    level: 'Advanced',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'kind'],
    objectives: [
      'The strict Kubernetes version skew policy (upgrade 1 minor version at a time, control plane first)',
      'Exact control plane upgrade sequence: kubeadm → kubeadm upgrade apply → kubelet & kubectl',
      'Exact worker node sequence: kubectl drain → upgrade kubeadm → kubeadm upgrade node → kubelet → uncordon',
      'Why you ALWAYS snapshot etcd and cordon/drain before upgrading any node',
    ],
    steps: buildLinearSteps([
      {
        id: 'up-1',
        shortLabel: 'Cluster v1.30',
        category: 'Flow',
        title: 'Cluster running v1.30.4 — target upgrade to v1.31.1 (1 minor version max!)',
        paragraphs: [
          'Kubernetes version skew rules forbid skipping minor versions (`1.30 → 1.32` is illegal; always go `1.30 → 1.31 → 1.32`) and require upgrading the **Control Plane BEFORE Worker Nodes**.',
          'First step before touching any package: verify you have a fresh `etcdctl snapshot save`!',
        ],
        codeSnippet: 'kubectl get nodes\n# controlplane   Ready   v1.30.4\n# worker-01      Ready   v1.30.4',
        keyIdea: 'Upgrade order is non-negotiable on CKA: (1) Control Plane kubeadm → (2) kubeadm upgrade apply → (3) CP kubelet/kubectl → (4) Drain & upgrade each Worker → (5) Uncordon.',
        metrics: [
          { label: 'Control Plane', value: 'v1.30.4', tone: 'accent' },
          { label: 'Worker-01', value: 'v1.30.4' },
          { label: 'Target', value: 'v1.31.1 (+1 Minor)' },
        ],
        addNodes: [
          { id: 'cp', label: 'controlplane', sublabel: 'v1.30.4 · API + etcd', x: 215, y: 225, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'v1.30.4', highlighted: true },
          { id: 'w1', label: 'worker-01', sublabel: 'v1.30.4 · 3 Live Pods', x: 595, y: 225, shape: 'platform', accent: 'marigold', status: 'confirm', statusLabel: 'v1.30.4' },
        ],
        addEdges: [
          { id: 'e-cp-w1', from: 'cp', to: 'w1', label: 'v1.30 healthy', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0, 3],
      },
      {
        id: 'up-2',
        shortLabel: 'Upgrade CP kubeadm',
        category: 'Mechanism',
        title: 'Step 1 (Control Plane): Upgrade kubeadm binary & run kubeadm upgrade plan',
        paragraphs: [
          'On `controlplane`, switch the apt/yum repo to `v1.31`, unhold and install `kubeadm=1.31.1-*`, and run `kubeadm upgrade plan` to preview component changes before applying.',
        ],
        codeSnippet: 'apt-mark unhold kubeadm && apt-get install -y kubeadm=1.31.1-1.1 && apt-mark hold kubeadm\nkubeadm upgrade plan',
        whatChanged: ['Control plane kubeadm binary upgraded to v1.31.1 and plan verified'],
        metrics: [
          { label: 'CP kubeadm', value: 'v1.31.1 Ready', tone: 'confirm' },
          { label: 'API Server', value: 'Still v1.30.4' },
          { label: 'Check', value: 'upgrade plan OK', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'kadm', label: 'kubeadm v1.31.1', sublabel: 'Upgrade Orchestrator', x: 215, y: 82, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'Plan Verified', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ka-cp', from: 'kadm', to: 'cp', label: 'upgrade apply', kind: 'control', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'up-3',
        shortLabel: 'Apply CP v1.31',
        category: 'Flow',
        title: 'Step 2 (Control Plane): kubeadm upgrade apply v1.31.1 + upgrade CP kubelet',
        paragraphs: [
          'Run `kubeadm upgrade apply v1.31.1` — kubeadm rewrites static Pod manifests (`apiserver`, `controller-manager`, `scheduler`, `etcd`) and waits for health checks. Then drain CP, upgrade `kubelet` & `kubectl` to `1.31.1`, restart kubelet, and uncordon!',
        ],
        codeSnippet: 'kubeadm upgrade apply v1.31.1\napt-get install -y kubelet=1.31.1-1.1 kubectl=1.31.1-1.1\nsystemctl daemon-reload && systemctl restart kubelet',
        whatChanged: ['Control plane static Pods and kubelet upgraded cleanly to v1.31.1'],
        metrics: [
          { label: 'Control Plane', value: 'v1.31.1 Upgraded!', tone: 'confirm' },
          { label: 'Worker-01', value: 'v1.30.4 (Skew OK)' },
          { label: 'Downtime', value: '0 Workloads Lost', tone: 'confirm' },
        ],
        updateNodes: {
          cp: { sublabel: 'v1.31.1 · API + etcd', status: 'confirm', statusLabel: 'v1.31.1 Ready', highlighted: true },
        },
        completedObjectives: [0, 1],
      },
      {
        id: 'up-4',
        shortLabel: 'Drain Worker',
        category: 'Mechanism',
        title: 'Step 3 (Worker): Cordon & drain worker-01 to evict Pods gracefully',
        paragraphs: [
          'From `controlplane`, run `kubectl drain worker-01 --ignore-daemonsets --delete-emptydir-data`. Kubernetes marks `worker-01` unschedulable and gracefully evicts its Deployment Pods onto other healthy workers!',
        ],
        codeSnippet: 'kubectl drain worker-01 --ignore-daemonsets --delete-emptydir-data',
        whatChanged: ['worker-01 cordoned and drained; live Pods migrated safely'],
        metrics: [
          { label: 'worker-01', value: 'SchedulingDisabled', tone: 'accent' },
          { label: 'Evicted Pods', value: 'Safe on Other Nodes', tone: 'confirm' },
          { label: 'DaemonSets', value: 'Ignored Safely' },
        ],
        updateNodes: {
          w1: { sublabel: 'Drained · Ready for Upgrade', status: 'alert', statusLabel: 'Cordoned / Drained', highlighted: true },
        },
        addNodes: [
          { id: 'w2', label: 'worker-02 (Sibling)', sublabel: 'Absorbed evicted Pods', x: 595, y: 365, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'Serving Traffic', highlighted: true },
        ],
        addEdges: [
          { id: 'e-w1-w2', from: 'w1', to: 'w2', label: 'evict Pods', kind: 'data', animated: true },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'up-5',
        shortLabel: 'Upgrade Worker',
        category: 'Flow',
        title: 'Step 4 (SSH worker-01): Upgrade kubeadm → kubeadm upgrade node → kubelet',
        paragraphs: [
          'SSH into `worker-01`, upgrade `kubeadm` to `1.31.1`, run **`kubeadm upgrade node`** (NOT `apply`!), upgrade `kubelet` & `kubectl` to `1.31.1`, and run `systemctl daemon-reload && systemctl restart kubelet`.',
        ],
        codeSnippet: 'apt-get install -y kubeadm=1.31.1-1.1 && kubeadm upgrade node\napt-get install -y kubelet=1.31.1-1.1 kubectl=1.31.1-1.1\nsystemctl daemon-reload && systemctl restart kubelet',
        whatChanged: ['worker-01 kubelet upgraded to v1.31.1 via kubeadm upgrade node'],
        metrics: [
          { label: 'Worker Cmd', value: 'kubeadm upgrade node', tone: 'accent' },
          { label: 'worker-01', value: 'v1.31.1 Installed', tone: 'confirm' },
          { label: 'Next Step', value: 'kubectl uncordon' },
        ],
        updateNodes: {
          w1: { sublabel: 'v1.31.1 · Kubelet Restarted', status: 'confirm', statusLabel: 'v1.31.1 Ready', highlighted: true },
        },
        completedObjectives: [2],
      },
      {
        id: 'up-6',
        shortLabel: 'Uncordon Done',
        category: 'Recap',
        title: 'Step 5: kubectl uncordon worker-01 → Full cluster upgraded to v1.31.1!',
        paragraphs: [
          'Run `kubectl uncordon worker-01` so new Pods can schedule back onto it, then verify `kubectl get nodes` reports every node `Ready` at `v1.31.1`!',
        ],
        codeSnippet: 'kubectl uncordon worker-01 && kubectl get nodes',
        updateNodes: {
          cp: { highlighted: true },
          w1: { sublabel: 'v1.31.1 · Schedulable', statusLabel: 'Ready (v1.31.1)', highlighted: true },
        },
        updateEdges: {
          'e-cp-w1': { label: 'v1.31.1 synced', kind: 'confirm' },
        },
        metrics: [
          { label: 'Control Plane', value: 'v1.31.1 Ready', tone: 'confirm' },
          { label: 'Workers', value: 'v1.31.1 Uncordoned', tone: 'confirm' },
          { label: 'Downtime', value: '0 ms', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  /* =========================================================================
     MODULE 04: SCHEDULING, AFFINITY & QUOTAS — CKA (4 Lessons)
     ========================================================================= */
  {
    id: 'scheduler-placement',
    moduleId: 'mod-04-scheduling',
    orderInModule: 1,
    title: 'kube-scheduler Internals: Filtering, Scoring & Binding',
    subtitle: 'Watch kube-scheduler evaluate a Pending Pod through Filter predicates, Score weights, and atomic Binding.',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'k3s', 'kind', 'eks', 'aks'],
    objectives: [
      'How kube-scheduler watches for Pods with an empty spec.nodeName',
      'Phase 1 (Filtering): eliminating nodes that fail CPU/RAM requests, ports, or taints',
      'Phase 2 (Scoring): ranking feasible nodes by LeastAllocated, ImageLocality, and Balance',
      'Phase 3 (Binding): patching spec.nodeName atomically (and how static Pods / manual nodeName bypass the scheduler)',
    ],
    steps: buildLinearSteps([
      {
        id: 'sch-1',
        shortLabel: 'Pending Pod',
        category: 'Flow',
        title: 'A new Pod enters etcd with spec.nodeName="" (Pending)',
        paragraphs: [
          'Our new `ml-api` Pod requests `2 vCPU` and `4 GiB RAM`. Because `spec.nodeName` is blank, `kube-scheduler` picks it up into its active scheduling queue.',
        ],
        keyIdea: 'kube-scheduler NEVER launches containers — its sole job is choosing the best node and writing spec.nodeName back to the API Server.',
        metrics: [
          { label: 'Pod Request', value: '2 vCPU · 4 GiB', tone: 'accent' },
          { label: 'Pod Phase', value: 'Pending' },
          { label: 'Candidate Nodes', value: '3 Workers' },
        ],
        addNodes: [
          { id: 'pod', label: 'Pending: ml-api', sublabel: 'Req: 2 CPU · 4 GiB', x: 115, y: 225, shape: 'pod', accent: 'tangerine', highlighted: true },
          { id: 'sched', label: 'kube-scheduler', sublabel: 'Filter → Score → Bind', x: 350, y: 225, shape: 'hex', accent: 'plum', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-s', from: 'pod', to: 'sched', label: 'nodeName=""', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'sch-2',
        shortLabel: 'Filter Phase',
        category: 'Mechanism',
        title: 'Phase 1 (Filtering): Eliminate worker-1 (insufficient RAM)',
        paragraphs: [
          'The scheduler evaluates every node against **Filter** plugins (`NodeResourcesFit`, `TaintToleration`, `NodeAffinity`). `worker-1` only has 2 GiB free — instantly eliminated! `worker-2` and `worker-3` pass.',
        ],
        whatChanged: ['3 candidate worker nodes evaluated; worker-1 filtered out for insufficient RAM'],
        metrics: [
          { label: 'worker-1', value: 'Filtered (2 GiB < 4)', tone: 'alert' },
          { label: 'Feasible', value: 'worker-2 & worker-3', tone: 'confirm' },
          { label: 'Phase', value: '1: Filtering' },
        ],
        addNodes: [
          { id: 'n1', label: 'worker-1', sublabel: 'Free: 2 GiB (Too small)', x: 650, y: 95, shape: 'platform', accent: 'alert', status: 'alert', statusLabel: 'Filtered Out', dimmed: true },
          { id: 'n2', label: 'worker-2', sublabel: 'Free: 6 GiB · 40% used', x: 650, y: 225, shape: 'platform', accent: 'marigold', status: 'confirm', statusLabel: 'Feasible' },
          { id: 'n3', label: 'worker-3', sublabel: 'Free: 12 GiB · 15% used', x: 650, y: 360, shape: 'platform', accent: 'marigold', status: 'confirm', statusLabel: 'Feasible' },
        ],
        addEdges: [
          { id: 'e-s-n1', from: 'sched', to: 'n1', label: 'X < 4GiB', kind: 'dashed' },
          { id: 'e-s-n2', from: 'sched', to: 'n2', label: 'pass filter', kind: 'data', animated: true },
          { id: 'e-s-n3', from: 'sched', to: 'n3', label: 'pass filter', kind: 'data', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'sch-3',
        shortLabel: 'Score Phase',
        category: 'Mechanism',
        title: 'Phase 2 (Scoring): Rank feasible nodes 0–100 across weighted plugins',
        paragraphs: [
          'Next, **Scoring** plugins rank `worker-2` and `worker-3`: `LeastAllocated` rewards free headroom (`worker-3` scores 92 vs `worker-2` 68), `ImageLocality` rewards cached images, and `BalancedAllocation` balances CPU/RAM ratio.',
        ],
        whatChanged: ['worker-3 won highest composite score (92/100) over worker-2 (68/100)'],
        metrics: [
          { label: 'worker-2 Score', value: '68 / 100' },
          { label: 'worker-3 Score', value: '92 / 100 (Winner!)', tone: 'confirm' },
          { label: 'Phase', value: '2: Scoring' },
        ],
        updateNodes: {
          n2: { statusLabel: 'Score: 68' },
          n3: { statusLabel: 'Score: 92 (Best)', highlighted: true },
        },
        completedObjectives: [1, 2],
      },
      {
        id: 'sch-4',
        shortLabel: 'Atomic Binding',
        category: 'Flow',
        title: 'Phase 3 (Binding): Scheduler posts Binding object setting nodeName: worker-3',
        paragraphs: [
          '`kube-scheduler` posts a `Binding` subresource to `kube-apiserver`, atomically writing `spec.nodeName: worker-3` into etcd and emitting a `Normal Scheduled` event.',
          'Instantly, `worker-3` kubelet wakes up and starts pulling the container!',
        ],
        codeSnippet: 'Normal  Scheduled  pod/ml-api  Successfully assigned prod/ml-api to worker-3',
        whatChanged: ['spec.nodeName patched to worker-3; worker-3 kubelet took over'],
        metrics: [
          { label: 'Bound Node', value: 'worker-3', tone: 'confirm' },
          { label: 'Event', value: 'Normal Scheduled', tone: 'confirm' },
          { label: 'Decision Time', value: '< 4 ms', tone: 'confirm' },
        ],
        updateNodes: {
          pod: { status: 'confirm', statusLabel: 'Bound → w3', highlighted: true },
          n3: { statusLabel: 'Running ml-api!', highlighted: true },
        },
        updateEdges: {
          'e-s-n3': { label: 'BIND winner!', kind: 'confirm', animated: true },
        },
        completedObjectives: [2, 3],
      },
      {
        id: 'sch-5',
        shortLabel: 'Manual & Static',
        category: 'Internals',
        title: 'CKA Tip: Setting spec.nodeName manually (or Static Pods) bypasses kube-scheduler!',
        paragraphs: [
          'If `kube-scheduler` is down during a CKA exam question, you can still schedule a Pod by explicitly writing `spec.nodeName: worker-2` in the Pod YAML — kubelet picks it up directly! Same for Static Pods in `/etc/kubernetes/manifests/`.',
        ],
        codeSnippet: 'spec:\n  nodeName: worker-2   # Bypasses kube-scheduler completely!',
        metrics: [
          { label: 'Manual Bind', value: 'spec.nodeName', tone: 'accent' },
          { label: 'Static Pods', value: 'Kubelet Local YAML' },
          { label: 'Custom Sched', value: 'spec.schedulerName' },
        ],
        updateNodes: {
          sched: { highlighted: true },
        },
        completedObjectives: [3],
      },
      {
        id: 'sch-6',
        shortLabel: 'Pipeline Done',
        category: 'Recap',
        title: 'Fast, pluggable scheduling framework scales to 5,000+ nodes',
        paragraphs: [
          'By separating hard **Filters** from soft **Scores** and caching cluster state in memory, `kube-scheduler` binds hundreds of Pods per second deterministically.',
        ],
        metrics: [
          { label: 'Filter', value: 'Hard Constraints', tone: 'confirm' },
          { label: 'Score', value: 'Optimal Balance', tone: 'confirm' },
          { label: 'Bind', value: 'Atomic nodeName', tone: 'confirm' },
        ],
        updateNodes: {
          pod: { highlighted: true },
          n3: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'taints-tolerations-affinity',
    moduleId: 'mod-04-scheduling',
    orderInModule: 2,
    title: 'Taints, Tolerations, NodeSelector & Affinity',
    subtitle: 'Understand the #1 CKA scheduling trap: Taints REPEL Pods, while NodeAffinity ATTRACTS Pods — combine both for dedicated GPU pools!',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'How Taint effects differ: NoSchedule vs PreferNoSchedule vs NoExecute (which evicts running Pods!)',
      'Why a Toleration alone NEVER forces a Pod onto a tainted node (the classic CKA trap)',
      'How nodeSelector vs nodeAffinity (required vs preferred) attract Pods to labeled hardware',
      'How podAffinity / podAntiAffinity co-locate caches or separate HA replicas across nodes',
    ],
    steps: buildLinearSteps([
      {
        id: 'tta-1',
        shortLabel: 'Taint GPU Node',
        category: 'Mechanism',
        title: 'Taint gpu-node-1 with gpu=true:NoSchedule to repel general Pods',
        paragraphs: [
          'Expensive A100 GPU nodes should NOT be wasted by ordinary web Pods! Apply a **Taint** on `gpu-node-1`. Immediately, general `web-pod` is repelled onto `cpu-node-1`.',
        ],
        codeSnippet: 'kubectl taint nodes gpu-node-1 gpu=true:NoSchedule',
        keyIdea: 'Taints REPEL Pods from a node; NodeAffinity ATTRACTS Pods to a node. To dedicate a GPU node exclusively to ML Pods, you need BOTH!',
        metrics: [
          { label: 'Taint', value: 'gpu=true:NoSchedule', tone: 'accent' },
          { label: 'web-pod', value: 'Repelled → cpu-node', tone: 'confirm' },
          { label: 'GPU Waste', value: 'Blocked', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'web', label: 'Pod: web-app', sublabel: 'No GPU toleration', x: 135, y: 125, shape: 'pod', accent: 'marigold' },
          { id: 'cpu', label: 'cpu-node-1', sublabel: 'General purpose pool', x: 430, y: 125, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'Hosts web-app' },
          { id: 'gpu', label: 'gpu-node-1', sublabel: 'Taint: gpu=true:NoSchedule', x: 430, y: 335, shape: 'platform', accent: 'plum', status: 'confirm', statusLabel: 'Tainted (Protected)', highlighted: true },
        ],
        addEdges: [
          { id: 'e-w-cpu', from: 'web', to: 'cpu', label: 'scheduled here', kind: 'confirm', animated: true },
          { id: 'e-w-gpu', from: 'web', to: 'gpu', label: 'repelled by taint!', kind: 'dashed' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'tta-2',
        shortLabel: 'Toleration Trap',
        category: 'Problem',
        title: 'CKA Trap: ml-pod has a Toleration ONLY → it can STILL land on cpu-node-1!',
        paragraphs: [
          'We add `tolerations: [{ key: gpu, value: "true", effect: NoSchedule }]` to `ml-pod`. That gives `ml-pod` *permission* to land on `gpu-node-1`, NOT an obligation — the scheduler might still put it on `cpu-node-1`!',
        ],
        whatChanged: ['ml-pod added with Toleration only — still eligible for both CPU and GPU nodes'],
        metrics: [
          { label: 'Toleration Only', value: 'Allows GPU, May Pick CPU!', tone: 'alert' },
          { label: 'Missing Piece', value: 'nodeAffinity', tone: 'accent' },
          { label: 'Guarantee', value: 'Not Guaranteed Yet' },
        ],
        addNodes: [
          { id: 'ml', label: 'Pod: ml-train', sublabel: 'Tolerates gpu=true', x: 135, y: 335, shape: 'pod', accent: 'tangerine', status: 'alert', statusLabel: 'Needs Affinity!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ml-cpu', from: 'ml', to: 'cpu', label: 'could land here!', kind: 'alert', animated: true },
          { id: 'e-ml-gpu', from: 'ml', to: 'gpu', label: 'allowed', kind: 'control', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'tta-3',
        shortLabel: 'Add NodeAffinity',
        category: 'Mechanism',
        title: 'Label gpu-node-1 + add requiredDuringScheduling nodeAffinity → locked to GPU!',
        paragraphs: [
          'Now label `gpu-node-1` with `accelerator=nvidia` and add `requiredDuringSchedulingIgnoredDuringExecution` **nodeAffinity** to `ml-train`. Now `ml-train` is attracted ONLY to `gpu-node-1`, AND `web-app` is repelled from it!',
        ],
        codeSnippet: 'affinity:\n  nodeAffinity:\n    requiredDuringSchedulingIgnoredDuringExecution:\n      nodeSelectorTerms:\n        - matchExpressions:\n            - { key: accelerator, operator: In, values: ["nvidia"] }',
        whatChanged: ['Required NodeAffinity locked ml-train strictly onto gpu-node-1'],
        removeEdgeIds: ['e-ml-cpu'],
        updateNodes: {
          ml: { status: 'confirm', statusLabel: 'Bound to GPU!', sublabel: 'Toleration + NodeAffinity', highlighted: true },
          gpu: { statusLabel: 'Dedicated ML Pool', highlighted: true },
        },
        updateEdges: {
          'e-ml-gpu': { label: 'Attracted + Allowed!', kind: 'confirm', animated: true },
        },
        metrics: [
          { label: 'Taint + Affinity', value: '100% Dedicated Pool', tone: 'confirm' },
          { label: 'ml-train', value: 'Locked to gpu-node-1', tone: 'confirm' },
          { label: 'web-app', value: 'Locked to cpu-node-1', tone: 'confirm' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'tta-4',
        shortLabel: 'NoExecute Evict',
        category: 'Failure',
        title: 'NoSchedule vs NoExecute: NoExecute immediately EVICTS running Pods!',
        paragraphs: [
          'Adding a `NoSchedule` taint leaves already-running Pods alone. Adding a **`NoExecute`** taint immediately **evicts** any running Pod without a matching toleration (this is how Kubernetes automatically evicts Pods after 300s when a node goes `NotReady`!).',
        ],
        codeSnippet: 'kubectl taint nodes cpu-node-1 maintenance=true:NoExecute  # Evicts non-tolerating Pods!',
        metrics: [
          { label: 'NoSchedule', value: 'Blocks New Pods Only' },
          { label: 'PreferNoSchedule', value: 'Soft Avoidance' },
          { label: 'NoExecute', value: 'Evicts Running Pods!', tone: 'alert' },
        ],
        updateNodes: {
          cpu: { sublabel: 'NoExecute evicts existing!', highlighted: true },
        },
        completedObjectives: [0],
      },
      {
        id: 'tta-5',
        shortLabel: 'PodAntiAffinity',
        category: 'Mechanism',
        title: 'PodAntiAffinity ensures HA replicas NEVER share the same physical node',
        paragraphs: [
          'Want two `redis` replicas guaranteed on separate nodes? Attach **`podAntiAffinity`** with `topologyKey: kubernetes.io/hostname` — forcing `redis-2` onto a different node than `redis-1`!',
        ],
        whatChanged: ['Sibling worker node added demonstrating PodAntiAffinity separation'],
        addNodes: [
          { id: 'ha', label: 'cpu-node-2 (HA)', sublabel: 'podAntiAffinity spreads replicas', x: 705, y: 225, shape: 'platform', accent: 'orchid', status: 'confirm', statusLabel: 'HA Spread', highlighted: true },
        ],
        addEdges: [
          { id: 'e-cpu-ha', from: 'cpu', to: 'ha', label: 'anti-affinity', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'podAffinity', value: 'Co-locate (Cache+App)' },
          { label: 'podAntiAffinity', value: 'Separate HA Replicas', tone: 'confirm' },
          { label: 'topologyKey', value: 'hostname / zone' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'tta-6',
        shortLabel: 'Cheat Matrix',
        category: 'Recap',
        title: 'Master Rule: Repel with Taints, Attract with Affinity',
        paragraphs: [
          'Remove any taint cleanly by appending a trailing minus sign: `kubectl taint nodes gpu-node-1 gpu=true:NoSchedule-`.',
        ],
        codeSnippet: 'kubectl taint nodes gpu-node-1 gpu=true:NoSchedule-   # Trailing "-" removes taint',
        metrics: [
          { label: 'Dedicated Nodes', value: 'Taint + NodeAffinity', tone: 'confirm' },
          { label: 'Remove Taint', value: 'Append trailing "-"', tone: 'accent' },
          { label: 'CKA Ready', value: 'Verified', tone: 'confirm' },
        ],
        updateNodes: {
          ml: { highlighted: true },
          gpu: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'topology-spread-priority',
    moduleId: 'mod-04-scheduling',
    orderInModule: 3,
    title: 'Topology Spread, PriorityClasses & PodDisruptionBudgets',
    subtitle: 'Distribute Pods evenly across Availability Zones, preempt low-priority batch jobs, and guard voluntary drains with PDBs.',
    durationMin: 10,
    level: 'Advanced',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'eks',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'How topologySpreadConstraints enforce maxSkew: 1 across Availability Zones',
      'How PriorityClass triggers Preemption to evict lower-priority Pods when cluster capacity is full',
      'How PodDisruptionBudget (minAvailable / maxUnavailable) protects live apps during kubectl drain and node upgrades',
      'Why PDBs protect against voluntary disruptions (drains) but cannot prevent involuntary hardware crashes',
    ],
    steps: buildLinearSteps([
      {
        id: 'tsp-1',
        shortLabel: 'AZ Imbalance',
        category: 'Problem',
        title: 'Without spread constraints, 3 replicas can pile into one Availability Zone!',
        paragraphs: [
          'If AZ-A has slightly more free RAM, the scheduler may pack all 3 checkout Pods into AZ-A. One single AZ outage takes down 100% of your service!',
        ],
        keyIdea: 'Combine TopologySpreadConstraints (multi-AZ balance), PriorityClasses (critical preemption), and PodDisruptionBudgets (drain safety) for true production HA.',
        metrics: [
          { label: 'AZ-A / B / C', value: '3 / 0 / 0 (Risk!)', tone: 'alert' },
          { label: 'AZ Outage', value: '100% Downtime', tone: 'alert' },
          { label: 'MaxSkew', value: 'Not Set' },
        ],
        addNodes: [
          { id: 'aza', label: 'Zone: us-east-1a', sublabel: '3 Pods packed here!', x: 185, y: 230, shape: 'platform', accent: 'alert', status: 'alert', statusLabel: 'Skew = 3!', highlighted: true },
          { id: 'azb', label: 'Zone: us-east-1b', sublabel: '0 Pods', x: 430, y: 230, shape: 'platform', accent: 'cream' },
          { id: 'azc', label: 'Zone: us-east-1c', sublabel: '0 Pods', x: 675, y: 230, shape: 'platform', accent: 'cream' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'tsp-2',
        shortLabel: 'maxSkew: 1',
        category: 'Mechanism',
        title: 'TopologySpreadConstraint (maxSkew: 1) balances Pods 1 / 1 / 1 across AZs',
        paragraphs: [
          'Setting `maxSkew: 1` on `topologyKey: topology.kubernetes.io/zone` guarantees the difference between the busiest zone and emptiest zone never exceeds 1 Pod — spreading 3 replicas cleanly `1 / 1 / 1`!',
        ],
        codeSnippet: 'topologySpreadConstraints:\n  - maxSkew: 1\n    topologyKey: topology.kubernetes.io/zone\n    whenUnsatisfiable: DoNotSchedule',
        whatChanged: ['Pods balanced evenly 1-1-1 across us-east-1a, 1b, and 1c'],
        metrics: [
          { label: 'AZ-A / B / C', value: '1 / 1 / 1 Balanced', tone: 'confirm' },
          { label: 'MaxSkew', value: '1 (Strict)', tone: 'confirm' },
          { label: 'Single AZ Loss', value: '66% Capacity Alive', tone: 'confirm' },
        ],
        updateNodes: {
          aza: { accent: 'marigold', sublabel: '1 Pod Ready', status: 'confirm', statusLabel: '1 Pod' },
          azb: { accent: 'marigold', sublabel: '1 Pod Ready', status: 'confirm', statusLabel: '1 Pod', highlighted: true },
          azc: { accent: 'marigold', sublabel: '1 Pod Ready', status: 'confirm', statusLabel: '1 Pod', highlighted: true },
        },
        addEdges: [
          { id: 'e-ab', from: 'aza', to: 'azb', label: 'skew <= 1', kind: 'confirm' },
          { id: 'e-bc', from: 'azb', to: 'azc', label: 'skew <= 1', kind: 'confirm' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'tsp-3',
        shortLabel: 'Priority Preempt',
        category: 'Mechanism',
        title: 'PriorityClass (100000) preempts low-priority batch job when nodes are full',
        paragraphs: [
          'When AZ-C fills up with a low-priority analytics batch job (`value: 100`), a mission-critical `payments` Pod (`priorityClassName: prod-critical`, `value: 100000`) triggers **Preemption** — gracefully evicting the batch job so payments runs immediately!',
        ],
        codeSnippet: 'kind: PriorityClass\nmetadata: { name: prod-critical }\nvalue: 100000\npreemptionPolicy: PreemptLowerPriority',
        whatChanged: ['High-priority payments Pod preempted low-priority batch job on AZ-C'],
        addNodes: [
          { id: 'prio', label: 'Priority: 100000', sublabel: 'Preempts low-priority batch', x: 675, y: 90, shape: 'hex', accent: 'tangerine', status: 'confirm', statusLabel: 'Preempted Batch', highlighted: true },
        ],
        addEdges: [
          { id: 'e-pr-c', from: 'prio', to: 'azc', label: 'preempt → bind', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Payments Prio', value: '100000 (Wins)', tone: 'confirm' },
          { label: 'Batch Prio', value: '100 (Evicted)', tone: 'accent' },
          { label: 'Built-in Top', value: 'system-cluster-critical' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'tsp-4',
        shortLabel: 'Attach PDB',
        category: 'Mechanism',
        title: 'PodDisruptionBudget (minAvailable: 2) guards against aggressive drains',
        paragraphs: [
          'During node upgrades or Cluster Autoscaler consolidation, what stops two nodes from draining at once and dropping your 3-replica service to 1 Pod? A **PodDisruptionBudget (PDB)** with `minAvailable: 2` (or `maxUnavailable: 1`)!',
        ],
        codeSnippet: 'kind: PodDisruptionBudget\nspec:\n  minAvailable: 2\n  selector: { matchLabels: { app: checkout } }',
        whatChanged: ['PDB (minAvailable: 2) attached across the 3 AZ replicas'],
        addNodes: [
          { id: 'pdb', label: 'PDB: minAvailable 2', sublabel: 'Allows max 1 eviction at a time', x: 185, y: 90, shape: 'cube', accent: 'plum', status: 'confirm', statusLabel: 'Guarding Drains', highlighted: true },
        ],
        addEdges: [
          { id: 'e-pdb-a', from: 'pdb', to: 'aza', label: 'guards Eviction API', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'PDB Policy', value: 'minAvailable: 2', tone: 'confirm' },
          { label: 'Allowed Disrupt', value: '1 Pod Max' },
          { label: 'Drain Safety', value: 'Enforced by API', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'tsp-5',
        shortLabel: 'Voluntary vs Not',
        category: 'Internals',
        title: 'Know the boundary: PDB blocks voluntary kubectl drain, NOT hardware crashes',
        paragraphs: [
          'PDBs intercept the Kubernetes **Eviction API** (`kubectl drain`, cloud node upgrades). They cannot stop an involuntary kernel panic or power loss — and beware setting `minAvailable: 100%` (which blocks upgrades forever!).',
        ],
        metrics: [
          { label: 'kubectl drain', value: 'Pauses Safely at 2', tone: 'confirm' },
          { label: 'Hardware Crash', value: 'Involuntary (Use AZs)' },
          { label: 'Anti-Pattern', value: 'minAvailable: 100%!', tone: 'alert' },
        ],
        updateNodes: {
          pdb: { highlighted: true },
        },
        completedObjectives: [2, 3],
      },
      {
        id: 'tsp-6',
        shortLabel: 'HA Blueprint',
        category: 'Recap',
        title: 'Production High-Availability Trifecta Complete',
        paragraphs: [
          'Every Tier-1 microservice should ship with: `replicas >= 3`, `topologySpreadConstraints (maxSkew: 1)`, `priorityClassName`, and a `PodDisruptionBudget` (`maxUnavailable: 1`).',
        ],
        updateNodes: {
          aza: { highlighted: true },
          azb: { highlighted: true },
          azc: { highlighted: true },
        },
        metrics: [
          { label: 'AZ Spread', value: '1 / 1 / 1', tone: 'confirm' },
          { label: 'Preemption', value: 'PriorityClass Ready', tone: 'confirm' },
          { label: 'Drain Guard', value: 'PDB Active', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'resource-quotas-limitranges',
    moduleId: 'mod-04-scheduling',
    orderInModule: 4,
    title: 'Multi-Tenancy: Namespaces, ResourceQuotas & LimitRanges',
    subtitle: 'Prevent one team namespace from exhausting an entire shared cluster using ResourceQuotas and per-container LimitRanges.',
    durationMin: 9,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'How ResourceQuota caps aggregate CPU, Memory, PVC, and Pod counts per namespace',
      'Why applying a CPU/Memory ResourceQuota causes Pods WITHOUT requests/limits to be REJECTED',
      'How LimitRange Mutating Admission automatically injects default requests/limits per container',
      'How to audit namespace consumption live with kubectl describe quota',
    ],
    steps: buildLinearSteps([
      {
        id: 'rq-1',
        shortLabel: 'Shared Cluster',
        category: 'Problem',
        title: 'Team Dev namespace has zero guardrails — a runaway loop eats 100% RAM!',
        paragraphs: [
          'Namespaces isolate object names and RBAC, NOT physical compute! Without quotas, a single typo (`replicas: 500`) in namespace `dev` can starve production Pods across the shared cluster.',
        ],
        keyIdea: 'ResourceQuota limits the TOTAL sum across a whole namespace; LimitRange sets default, min, and max bounds for each INDIVIDUAL container.',
        metrics: [
          { label: 'Namespace', value: 'team-dev' },
          { label: 'Quota Cap', value: 'Unlimited!', tone: 'alert' },
          { label: 'Blast Radius', value: 'Whole Cluster', tone: 'alert' },
        ],
        addNodes: [
          { id: 'ns', label: 'Namespace: team-dev', sublabel: 'Shared Cluster Tenant', x: 410, y: 225, shape: 'platform', accent: 'marigold', highlighted: true },
          { id: 'pod1', label: 'dev-pod-1', sublabel: 'No limits specified!', x: 145, y: 225, shape: 'pod', accent: 'tangerine', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p1-ns', from: 'pod1', to: 'ns', label: 'unbounded!', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'rq-2',
        shortLabel: 'Apply Quota',
        category: 'Mechanism',
        title: 'Create ResourceQuota: max 4 CPU, 8 GiB RAM, and 10 Pods total',
        paragraphs: [
          'We create a `ResourceQuota` inside `team-dev` capping total `requests.cpu: 4`, `limits.memory: 8Gi`, and `pods: 10`.',
          'SURPRISE CKA TRAP: Once a CPU/RAM ResourceQuota exists in a namespace, ANY Pod submitted without explicit `requests` & `limits` is **immediately REJECTED** by Admission (`403 Forbidden: must specify limits.memory`)!',
        ],
        codeSnippet: 'kind: ResourceQuota\nspec:\n  hard: { requests.cpu: "4", limits.memory: "8Gi", pods: "10" }',
        whatChanged: ['ResourceQuota enforced on team-dev', 'dev-pod-1 rejected for missing explicit resource limits'],
        metrics: [
          { label: 'Quota Cap', value: '4 CPU · 8 GiB · 10 Pods', tone: 'accent' },
          { label: 'dev-pod-1', value: '403 Rejected!', tone: 'alert' },
          { label: 'Reason', value: 'Missing limits/requests' },
        ],
        addNodes: [
          { id: 'rq', label: 'ResourceQuota', sublabel: 'Max 4 CPU · 8Gi · 10 Pods', x: 410, y: 82, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Enforcing', highlighted: true },
        ],
        addEdges: [
          { id: 'e-rq-ns', from: 'rq', to: 'ns', label: 'caps aggregate sum', kind: 'control', animated: true },
        ],
        updateNodes: {
          pod1: { status: 'alert', statusLabel: '403 Missing Limits' },
        },
        updateEdges: {
          'e-p1-ns': { label: 'REJECTED (no limits)', kind: 'dashed', animated: false },
        },
        completedObjectives: [0, 1],
      },
      {
        id: 'rq-3',
        shortLabel: 'Add LimitRange',
        category: 'Mechanism',
        title: 'Add a LimitRange to auto-inject default requests/limits via Mutating Admission!',
        paragraphs: [
          'Developers hate typing resource blocks on every test Pod. Deploying a **LimitRange** (`defaultRequest: 200m / 256Mi`, `default: 500m / 512Mi`, `max: 2 CPU`) lets Mutating Admission automatically stamp defaults onto `dev-pod-1` BEFORE ResourceQuota validates it!',
        ],
        codeSnippet: 'kind: LimitRange\nspec:\n  limits:\n    - type: Container\n      defaultRequest: { cpu: 200m, memory: 256Mi }\n      default:        { cpu: 500m, memory: 512Mi }',
        whatChanged: ['LimitRange added auto-injecting default CPU/RAM onto dev-pod-1', 'dev-pod-1 now passes ResourceQuota cleanly!'],
        addNodes: [
          { id: 'lr', label: 'LimitRange', sublabel: 'Auto-default 200m/512Mi', x: 410, y: 365, shape: 'cube', accent: 'orchid', status: 'confirm', statusLabel: 'Auto-Injecting', highlighted: true },
        ],
        addEdges: [
          { id: 'e-lr-ns', from: 'lr', to: 'ns', label: 'injects defaults', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          pod1: { status: 'confirm', statusLabel: 'Admitted (Defaulted)', sublabel: 'Auto: 200m / 512Mi', highlighted: true },
        },
        updateEdges: {
          'e-p1-ns': { label: 'admitted (0.5/8Gi)', kind: 'confirm', animated: true },
        },
        metrics: [
          { label: 'LimitRange', value: 'Injects Defaults', tone: 'confirm' },
          { label: 'dev-pod-1', value: 'Admitted!', tone: 'confirm' },
          { label: 'Used Quota', value: '0.5 / 8 GiB' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'rq-4',
        shortLabel: 'Giant Pod Blocked',
        category: 'Failure',
        title: 'A 16 GiB monster Pod is blocked immediately before touching any node',
        paragraphs: [
          'If someone submits `giant-pod` requesting `16 GiB RAM`, BOTH `LimitRange` (exceeds per-container max) and `ResourceQuota` (`exceeded quota: 16Gi > 8Gi`) reject it at the API Server gate — protecting production!',
        ],
        addNodes: [
          { id: 'giant', label: 'giant-pod (16 GiB)', sublabel: 'Exceeds namespace cap!', x: 695, y: 225, shape: 'pod', accent: 'alert', status: 'alert', statusLabel: 'Quota Exceeded', highlighted: true },
        ],
        addEdges: [
          { id: 'e-g-ns', from: 'giant', to: 'ns', label: '403 exceeded quota', kind: 'alert', animated: true },
        ],
        metrics: [
          { label: 'giant-pod', value: '403 Quota Exceeded', tone: 'alert' },
          { label: 'Prod Impact', value: '0% (Protected)', tone: 'confirm' },
          { label: 'Gate', value: 'API Admission' },
        ],
        completedObjectives: [0, 2],
      },
      {
        id: 'rq-5',
        shortLabel: 'Audit Usage',
        category: 'Flow',
        title: 'Inspect live namespace consumption anytime via kubectl describe quota',
        paragraphs: [
          'Use `kubectl -n team-dev describe quota` to view exact `Used` vs `Hard` ceilings for CPU, Memory, Pods, Services, and PVCs.',
        ],
        codeSnippet: 'kubectl -n team-dev describe quota\n# Resource       Used   Hard\n# limits.memory  512Mi  8Gi\n# pods           1      10',
        removeNodeIds: ['giant'],
        updateNodes: {
          rq: { highlighted: true },
          ns: { status: 'confirm', statusLabel: '512Mi / 8Gi Used' },
        },
        metrics: [
          { label: 'Used RAM', value: '512Mi / 8Gi', tone: 'confirm' },
          { label: 'Used Pods', value: '1 / 10', tone: 'confirm' },
          { label: 'Inspect Cmd', value: 'describe quota' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'rq-6',
        shortLabel: 'Tenant Safe',
        category: 'Recap',
        title: 'Pair ResourceQuota + LimitRange in every multi-tenant namespace',
        paragraphs: [
          'Remember: **LimitRange** acts per-container (Mutate + Validate), while **ResourceQuota** acts across the whole namespace (Validate aggregate sum). Together they make shared clusters safe.',
        ],
        updateNodes: {
          rq: { highlighted: true },
          lr: { highlighted: true },
          ns: { highlighted: true },
        },
        metrics: [
          { label: 'Per-Container', value: 'LimitRange', tone: 'confirm' },
          { label: 'Per-Namespace', value: 'ResourceQuota', tone: 'confirm' },
          { label: 'Multi-Tenancy', value: 'Protected', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
];
