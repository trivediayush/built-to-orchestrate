import type { Lesson } from '../types/course';
import { buildLinearSteps } from '../logic/linearScene';

export const LESSONS_MOD_07_08: Lesson[] = [
  /* =========================================================================
     MODULE 07: STORAGE, CSI & SECRETS (3 Lessons)
     ========================================================================= */
  {
    id: 'volumes-pv-pvc-csi',
    moduleId: 'mod-07-storage',
    orderInModule: 1,
    title: 'Volumes, PV/PVC Lifecycle & CSI Dynamic Provisioning',
    subtitle: 'Follow a PersistentVolumeClaim linearly from StorageClass → CSI Controller disk creation → Node Attach/Mount → Pod Survival across restarts.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Why container storage is ephemeral and how emptyDir, hostPath, and PersistentVolumes differ',
      'How StorageClass + CSI Provisioner dynamically allocates cloud disks (EBS gp3 / Azure Disk) on demand',
      'Why WaitForFirstConsumer volumeBindingMode prevents cross-AZ scheduling deadlocks',
      'AccessModes explained: ReadWriteOnce (RWO), ReadOnlyMany (ROX), and ReadWriteMany (RWX)',
    ],
    steps: buildLinearSteps([
      {
        id: 'st-1',
        shortLabel: 'Submit PVC',
        category: 'Flow',
        title: 'Developer creates a PersistentVolumeClaim asking for 20Gi RWO SSD',
        paragraphs: [
          'Developers never hardcode AWS EBS IDs or NFS IPs in Pod specs! Instead, they create a portable **PVC** requesting `20Gi`, `accessModes: [ReadWriteOnce]`, and `storageClassName: gp3-ssd`.',
          'Notice `volumeBindingMode: WaitForFirstConsumer` keeps the PVC `Pending` until a Pod actually gets scheduled into a specific Availability Zone!',
        ],
        codeSnippet: 'kind: PersistentVolumeClaim\nspec:\n  storageClassName: gp3-ssd\n  accessModes: ["ReadWriteOnce"]\n  resources: { requests: { storage: 20Gi } }',
        keyIdea: 'PVC is the request ("I need 20Gi SSD"); StorageClass is the recipe; CSI Driver is the plugin that calls AWS/Azure/Ceph to create and mount the actual disk.',
        metrics: [
          { label: 'PVC Status', value: 'Pending (Wait Consumer)', tone: 'accent' },
          { label: 'AccessMode', value: 'ReadWriteOnce (RWO)' },
          { label: 'Binding Mode', value: 'WaitForFirstConsumer', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'pvc', label: 'PVC: pg-data', sublabel: '20Gi · RWO · gp3-ssd', x: 130, y: 225, shape: 'cube', accent: 'marigold', highlighted: true },
          { id: 'sc', label: 'StorageClass: gp3', sublabel: 'WaitForFirstConsumer', x: 375, y: 95, shape: 'hex', accent: 'plum', highlighted: true },
        ],
        addEdges: [
          { id: 'e-pvc-sc', from: 'pvc', to: 'sc', label: 'requests gp3', kind: 'control', animated: true },
        ],
        completedObjectives: [0, 2],
      },
      {
        id: 'st-2',
        shortLabel: 'CSI Provision',
        category: 'Mechanism',
        title: 'Pod schedules to AZ-1a → CSI Controller dynamically provisions a 20Gi Disk!',
        paragraphs: [
          'Once `kube-scheduler` binds `postgres-0` onto `worker-az1a`, the **CSI External Provisioner** calls the Cloud Storage API to create a real 20Gi volume inside **AZ-1a**, automatically generating and binding a **PersistentVolume (PV)**!',
        ],
        whatChanged: ['CSI Controller created real 20Gi cloud volume in AZ-1a and bound PV ↔ PVC'],
        metrics: [
          { label: 'PV / PVC', value: 'Bound (1-to-1)', tone: 'confirm' },
          { label: 'Disk Zone', value: 'us-east-1a (Matched!)', tone: 'confirm' },
          { label: 'CSI Driver', value: 'ebs.csi.aws.com' },
        ],
        addNodes: [
          { id: 'csi', label: 'CSI Driver', sublabel: 'CreateVolume + Attach', x: 375, y: 245, shape: 'platform', accent: 'tangerine', status: 'confirm', statusLabel: 'Provisioned', highlighted: true },
          { id: 'pv', label: 'PV + Cloud Disk', sublabel: '20Gi SSD · AZ-1a · Bound', x: 375, y: 380, shape: 'storage', accent: 'saffron', status: 'confirm', statusLabel: 'Bound', highlighted: true },
        ],
        addEdges: [
          { id: 'e-sc-csi', from: 'sc', to: 'csi', label: 'trigger CSI', kind: 'control', animated: true },
          { id: 'e-csi-pv', from: 'csi', to: 'pv', label: 'CreateVolume 20Gi', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          pvc: { status: 'confirm', statusLabel: 'Bound' },
        },
        completedObjectives: [1, 2],
        runtimeOverrides: {
          aks: {
            nodePatches: { csi: { label: 'Azure Disk CSI', sublabel: 'disk.csi.azure.com' } },
            runtimeNote: 'Azure AKS uses disk.csi.azure.com for RWO Managed Disks and file.csi.azure.com for RWX Azure Files.',
          },
          k3s: {
            nodePatches: { csi: { label: 'local-path / Longhorn', sublabel: 'Edge block storage' } },
            runtimeNote: 'K3s bundles local-path-provisioner out of the box and pairs with Longhorn CSI for replicated edge block storage.',
          },
        },
      },
      {
        id: 'st-3',
        shortLabel: 'Attach & Mount',
        category: 'Flow',
        title: 'CSI Node Plugin attaches /dev/nvme1n1, formats ext4 & mounts into Pod!',
        paragraphs: [
          'Next, the **AttachDetach Controller** attaches the block device to `worker-az1a`, and the **CSI Node Plugin** DaemonSet formats `ext4` and bind-mounts it straight into `/var/lib/postgresql/data` inside `postgres-0`!',
        ],
        whatChanged: ['postgres-0 mounted live 20Gi SSD volume at /var/lib/postgresql/data'],
        addNodes: [
          { id: 'pod', label: 'Pod: postgres-0', sublabel: 'mount: /var/lib/pg/data', x: 685, y: 225, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Writing SSD', highlighted: true },
        ],
        addEdges: [
          { id: 'e-pv-pod', from: 'pv', to: 'pod', label: 'NodePublishVolume', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Mount Path', value: '/var/lib/pg/data', tone: 'confirm' },
          { label: 'Filesystem', value: 'ext4 / xfs' },
          { label: 'OverlayFS?', value: 'Bypassed (Fast I/O)', tone: 'confirm' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'st-4',
        shortLabel: 'Pod Crash Survives',
        category: 'Failure',
        title: 'postgres-0 crashes & reschedules → CSI re-attaches the EXACT same data!',
        paragraphs: [
          'Even if `postgres-0` gets OOMKilled or `worker-az1a` fails, the underlying `PV + Cloud Disk` lives independently of the Pod lifecycle! When the replacement Pod boots, CSI mounts the exact same 20Gi volume with zero data loss!',
        ],
        updateNodes: {
          pod: { label: 'Pod: postgres-0 (New)', sublabel: 'Re-attached same 20Gi PV!', status: 'confirm', statusLabel: 'Data Intact!', highlighted: true },
          pv: { highlighted: true },
        },
        metrics: [
          { label: 'Pod Restarted', value: 'Yes (New Container)' },
          { label: 'Data Loss', value: '0 Bytes!', tone: 'confirm' },
          { label: 'Re-Attach', value: 'Automatic via CSI', tone: 'confirm' },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'st-5',
        shortLabel: 'RWO vs RWX',
        category: 'Internals',
        title: 'AccessModes: Block disks are RWO; Shared file systems (EFS/NFS/Azure Files) are RWX',
        paragraphs: [
          'Standard block storage (EBS, Azure Disk) only supports **`ReadWriteOnce` (RWO)** — mounted read-write by a single node at a time. To mount one shared folder simultaneously across 10 Pods on 10 nodes, choose an **`ReadWriteMany` (RWX)** CSI driver (EFS, Azure Files, CephFS)!',
        ],
        metrics: [
          { label: 'RWO', value: '1 Node R/W (EBS/Disk)', tone: 'accent' },
          { label: 'RWX', value: 'Many Nodes R/W (NFS/EFS)', tone: 'confirm' },
          { label: 'RWOP', value: 'Single Pod Exclusive' },
        ],
        updateNodes: {
          csi: { highlighted: true },
        },
        completedObjectives: [3],
      },
      {
        id: 'st-6',
        shortLabel: 'CSI Complete',
        category: 'Recap',
        title: 'WaitForFirstConsumer + CSI gives portable, cloud-agnostic persistence',
        paragraphs: [
          'Always verify `kubectl get sc,pv,pvc` when debugging stuck storage — a `Pending` PVC almost always means a StorageClass name mismatch, missing CSI driver, or no node matching the PV’s Availability Zone!',
        ],
        updateNodes: {
          pvc: { highlighted: true },
          pv: { highlighted: true },
          pod: { highlighted: true },
        },
        metrics: [
          { label: 'Dynamic', value: 'StorageClass + CSI', tone: 'confirm' },
          { label: 'AZ Safe', value: 'WaitForFirstConsumer', tone: 'confirm' },
          { label: 'CKA Ready', value: 'Verified', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'configmaps-secrets-projected',
    moduleId: 'mod-07-storage',
    orderInModule: 2,
    title: 'ConfigMaps, Secrets & etcd Encryption at Rest',
    subtitle: 'Decouple configuration from images, understand why Base64 Secrets are NOT encrypted by default, and configure CKS EncryptionConfiguration.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA + CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'How ConfigMaps and Secrets inject configuration via Environment Variables vs Volume Mounts',
      'Why volume-mounted ConfigMaps/Secrets hot-reload automatically while Env Vars stay frozen until Pod restart',
      'Why Kubernetes Secrets are stored in plaintext Base64 inside etcd by default (critical CKS vulnerability)',
      'How to configure EncryptionConfiguration (aescbc / KMS v2) on kube-apiserver and re-encrypt existing Secrets',
    ],
    steps: buildLinearSteps([
      {
        id: 'cs-1',
        shortLabel: 'Plaintext Risk',
        category: 'Problem',
        title: 'CKS Reality Check: Kubernetes Secrets are just Base64 plaintext in etcd!',
        paragraphs: [
          'Many engineers assume `kind: Secret` encrypts passwords automatically. **False!** By default, `etcd` stores every Secret in plain Base64 — anyone who steals an `etcd` backup snapshot can run `base64 -d` and dump every DB password and TLS key!',
        ],
        codeSnippet: 'ETCDCTL_API=3 etcdctl get /registry/secrets/prod/db-creds | hexdump -C\n# Shows plaintext "super-secret-password" right on disk!',
        keyIdea: 'Base64 is encoding, NOT encryption! For CKS compliance, enable kube-apiserver --encryption-provider-config with aescbc or Cloud KMS v2.',
        metrics: [
          { label: 'Default etcd', value: 'Plaintext Base64!', tone: 'alert' },
          { label: 'Backup Risk', value: 'Readable Offline!', tone: 'alert' },
          { label: 'Fix', value: 'EncryptionConfiguration' },
        ],
        addNodes: [
          { id: 'etcd', label: 'etcd Disk Store', sublabel: 'Plaintext Secrets on disk!', x: 140, y: 225, shape: 'storage', accent: 'alert', status: 'alert', statusLabel: 'Unencrypted!', highlighted: true },
          { id: 'api', label: 'kube-apiserver', sublabel: 'Identity provider (no enc)', x: 410, y: 225, shape: 'hex', accent: 'plum' },
          { id: 'pod', label: 'Pod: checkout', sublabel: 'Consumes Config + Secret', x: 690, y: 225, shape: 'pod', accent: 'marigold' },
        ],
        addEdges: [
          { id: 'e-e-a', from: 'etcd', to: 'api', label: 'raw base64', kind: 'alert', animated: true },
          { id: 'e-a-p', from: 'api', to: 'pod', label: 'inject config', kind: 'data', animated: true },
        ],
        completedObjectives: [2],
      },
      {
        id: 'cs-2',
        shortLabel: 'EncryptionConfig',
        category: 'Mechanism',
        title: 'CKS Task: Enable --encryption-provider-config (aescbc first, identity last!)',
        paragraphs: [
          'Create `/etc/kubernetes/enc/enc.yaml` listing **`aescbc`** (with a 32-byte base64 key) FIRST and `identity` LAST (so existing unencrypted Secrets can still be read during migration!). Mount it into `/etc/kubernetes/manifests/kube-apiserver.yaml`.',
        ],
        codeSnippet: 'kind: EncryptionConfiguration\nresources:\n  - resources: ["secrets"]\n    providers:\n      - aescbc: { keys: [{ name: key1, secret: "<32-byte-b64>" }] }\n      - identity: {}   # Fallback for reading old Secrets!',
        whatChanged: ['EncryptionConfiguration mounted on kube-apiserver encrypting all NEW writes with AES-CBC'],
        addNodes: [
          { id: 'enc', label: 'EncryptionConfig', sublabel: '1. aescbc  2. identity', x: 410, y: 82, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'AES-CBC Active', highlighted: true },
        ],
        addEdges: [
          { id: 'e-enc-api', from: 'enc', to: 'api', label: 'encrypt on write', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          api: { sublabel: '--encryption-provider-config', status: 'confirm', statusLabel: 'Encrypting New', highlighted: true },
        },
        metrics: [
          { label: 'Provider Order', value: 'aescbc → identity', tone: 'confirm' },
          { label: 'New Secrets', value: 'Encrypted k8s:enc:aescbc', tone: 'confirm' },
          { label: 'Old Secrets?', value: 'Still Plaintext Until Rewritten!' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'cs-3',
        shortLabel: 'Re-Encrypt All',
        category: 'Flow',
        title: 'CKS Must-Do: Rewrite ALL existing Secrets so etcd encrypts old records too!',
        paragraphs: [
          'Enabling EncryptionConfiguration only encrypts *future* writes! To encrypt Secrets already sitting in etcd, run `kubectl get secrets --all-namespaces -o json | kubectl replace -f -`. Now every Secret in etcd starts with `k8s:enc:aescbc:v1:key1`!',
        ],
        codeSnippet: 'kubectl get secrets -A -o json | kubectl replace -f -',
        whatChanged: ['All existing Secrets rewritten & encrypted at rest inside etcd'],
        updateNodes: {
          etcd: { accent: 'saffron', sublabel: 'k8s:enc:aescbc:v1:key1', status: 'confirm', statusLabel: 'Encrypted at Rest!', highlighted: true },
        },
        updateEdges: {
          'e-e-a': { label: 'AES-CBC ciphertext', kind: 'confirm' },
        },
        metrics: [
          { label: 'etcd Prefix', value: 'k8s:enc:aescbc:v1', tone: 'confirm' },
          { label: 'Snapshot Leak', value: 'Unreadable Ciphertext', tone: 'confirm' },
          { label: 'Cloud Prod', value: 'AWS/Azure KMS v2' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'cs-4',
        shortLabel: 'Volume vs Env',
        category: 'Mechanism',
        title: 'Mount Secrets/ConfigMaps as tmpfs Volumes for hot-reload & RAM-only safety',
        paragraphs: [
          'Injecting Secrets as **Env Vars** freezes values until Pod restart AND risks leaking them in crash dumps/logs! Mounting Secrets as a **Volume** (`readOnly: true`) puts them in an in-memory **tmpfs** directory that auto-refreshes when updated (unless `subPath` is used)!',
        ],
        codeSnippet: 'volumes:\n  - name: db-secret\n    secret: { secretName: db-creds, defaultMode: 0400 }',
        whatChanged: ['In-memory tmpfs Projected Volume mounted read-only (0400) inside checkout Pod'],
        addNodes: [
          { id: 'tmpfs', label: 'tmpfs Volume (0400)', sublabel: 'RAM-only · Auto-reloads', x: 690, y: 365, shape: 'platform', accent: 'orchid', status: 'confirm', statusLabel: 'No Disk Write', highlighted: true },
        ],
        addEdges: [
          { id: 'e-t-p', from: 'tmpfs', to: 'pod', label: 'mount /etc/secrets', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Env Vars', value: 'Static (Needs Restart)' },
          { label: 'Volume Mount', value: 'Auto-Syncs + tmpfs RAM', tone: 'confirm' },
          { label: 'subPath Trap', value: 'Disables Auto-Sync!', tone: 'alert' },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'cs-5',
        shortLabel: 'Immutable & CSI',
        category: 'Internals',
        title: 'Pro Tip: Set immutable: true for scale & use External Secrets / Vault in prod',
        paragraphs: [
          'Setting `immutable: true` on large ConfigMaps/Secrets stops kubelet from opening Watch streams (slashing API Server load). In cloud prod, pair with **Secrets Store CSI Driver** or **External Secrets Operator** synced from AWS Secrets Manager / Azure Key Vault!',
        ],
        metrics: [
          { label: 'immutable: true', value: 'Zero Watch Load', tone: 'confirm' },
          { label: 'External Vault', value: 'Secrets Store CSI', tone: 'accent' },
          { label: 'Projected Vol', value: 'Combines CM + Secret + SA' },
        ],
        updateNodes: {
          pod: { highlighted: true },
        },
        completedObjectives: [0, 1],
      },
      {
        id: 'cs-6',
        shortLabel: 'Secrets Secured',
        category: 'Recap',
        title: 'End-to-End Secret Security: Encrypted in etcd → tmpfs 0400 in Pod',
        paragraphs: [
          'Remember the CKS 3-step encryption recipe: (1) write `EncryptionConfiguration`, (2) add `--encryption-provider-config` + volumeMount to `kube-apiserver.yaml`, (3) rewrite existing secrets via `kubectl replace -f -`!',
        ],
        updateNodes: {
          etcd: { highlighted: true },
          enc: { highlighted: true },
          tmpfs: { highlighted: true },
        },
        metrics: [
          { label: 'At Rest', value: 'AES-CBC / KMS v2', tone: 'confirm' },
          { label: 'In Transit', value: 'TLS 1.3', tone: 'confirm' },
          { label: 'In Pod', value: 'tmpfs 0400 RO', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'volume-snapshots-reclaim',
    moduleId: 'mod-07-storage',
    orderInModule: 3,
    title: 'Volume Reclaim Policies, Online Expansion & CSI Snapshots',
    subtitle: 'Prevent accidental database deletion with Retain, grow full volumes online without downtime, and clone point-in-time CSI VolumeSnapshots.',
    durationMin: 9,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'Reclaim Policy behavior when a PVC is deleted: Delete (destroys cloud disk!) vs Retain (keeps data safe in Released state)',
      'How to cleanly rescue a Released PV by clearing its claimRef',
      'How allowVolumeExpansion: true resizes PVCs + Linux ext4/xfs filesystems online with zero downtime',
      'How CSI VolumeSnapshots create instant copy-on-write backups and restore into cloned PVCs',
    ],
    steps: buildLinearSteps([
      {
        id: 'vs-1',
        shortLabel: 'Retain vs Delete',
        category: 'Problem',
        title: 'Default dynamic StorageClass uses reclaimPolicy: Delete — deleting PVC wipes the disk!',
        paragraphs: [
          'If a StorageClass has `reclaimPolicy: Delete`, running `kubectl delete pvc pg-data` immediately destroys the underlying AWS EBS / Azure Disk forever! For production databases, ALWAYS set **`reclaimPolicy: Retain`**!',
        ],
        codeSnippet: 'kind: StorageClass\nreclaimPolicy: Retain          # Survives PVC deletion!\nallowVolumeExpansion: true     # Permits online disk growth!',
        keyIdea: 'Set reclaimPolicy: Retain + allowVolumeExpansion: true on every stateful production StorageClass.',
        metrics: [
          { label: 'reclaim: Delete', value: 'Wipes Cloud Disk!', tone: 'alert' },
          { label: 'reclaim: Retain', value: 'Preserves Data Safe', tone: 'confirm' },
          { label: 'Expansion', value: 'allowVolumeExpansion' },
        ],
        addNodes: [
          { id: 'pvc', label: 'PVC: pg-data (20Gi)', sublabel: 'Bound · 92% Full!', x: 145, y: 225, shape: 'cube', accent: 'marigold', status: 'alert', statusLabel: '92% Full!', highlighted: true },
          { id: 'pv', label: 'PV: vol-09af (Retain)', sublabel: 'Cloud Block Disk · 20Gi', x: 430, y: 225, shape: 'storage', accent: 'plum', status: 'confirm', statusLabel: 'Retain Policy', highlighted: true },
        ],
        addEdges: [
          { id: 'e-pvc-pv', from: 'pvc', to: 'pv', label: 'Bound 20Gi', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'vs-2',
        shortLabel: 'Online Expand',
        category: 'Mechanism',
        title: 'Disk hits 92% full → Patch PVC storage: 20Gi → 50Gi online with ZERO downtime!',
        paragraphs: [
          'With `allowVolumeExpansion: true`, edit the PVC from `20Gi` to `50Gi`. First, the CSI Controller expands the cloud block disk; then kubelet automatically runs `resize2fs`/`xfs_growfs` while Postgres keeps serving queries!',
        ],
        codeSnippet: 'kubectl patch pvc pg-data -p \'{"spec":{"resources":{"requests":{"storage":"50Gi"}}}}\'',
        whatChanged: ['PVC & Cloud PV expanded online from 20Gi → 50Gi with live ext4 resize'],
        updateNodes: {
          pvc: { label: 'PVC: pg-data (50Gi)', sublabel: 'Resized Online · 36% Full', status: 'confirm', statusLabel: '50Gi Expanded!', highlighted: true },
          pv: { sublabel: 'Cloud Disk · 50Gi (Online)', statusLabel: 'Grown to 50Gi', highlighted: true },
        },
        updateEdges: {
          'e-pvc-pv': { label: 'Expanded 50Gi', kind: 'confirm' },
        },
        metrics: [
          { label: 'Old → New Size', value: '20Gi → 50Gi', tone: 'confirm' },
          { label: 'Downtime', value: '0 ms (Online FS Grow)', tone: 'confirm' },
          { label: 'Shrink Allowed?', value: 'No (Grow Only)' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'vs-3',
        shortLabel: 'CSI Snapshot',
        category: 'Flow',
        title: 'Take an instant point-in-time CSI VolumeSnapshot before a schema migration',
        paragraphs: [
          'Apply a `VolumeSnapshot` referencing `persistentVolumeClaimName: pg-data`. The CSI Snapshotter triggers an incremental cloud snapshot without freezing the cluster!',
        ],
        codeSnippet: 'kind: VolumeSnapshot\nspec:\n  volumeSnapshotClassName: csi-snapclass\n  source: { persistentVolumeClaimName: pg-data }',
        whatChanged: ['Point-in-time CSI VolumeSnapshot captured from live 50Gi PV'],
        addNodes: [
          { id: 'snap', label: 'VolumeSnapshot', sublabel: 'Point-in-time CoW Backup', x: 430, y: 80, shape: 'hex', accent: 'saffron', status: 'confirm', statusLabel: 'ReadyToUse', highlighted: true },
        ],
        addEdges: [
          { id: 'e-pv-sn', from: 'pv', to: 'snap', label: 'CSI snapshot', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Snapshot State', value: 'ReadyToUse: true', tone: 'confirm' },
          { label: 'Backup Type', value: 'Incremental CoW' },
          { label: 'CRD Group', value: 'snapshot.storage.k8s.io' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'vs-4',
        shortLabel: 'Clone to Staging',
        category: 'Flow',
        title: 'Hydrate a brand-new PVC directly from the VolumeSnapshot via dataSource!',
        paragraphs: [
          'Need to test a migration on real prod data or recover from corruption? Create a new PVC with `spec.dataSource: { kind: VolumeSnapshot, name: pg-snap }` — CSI hydrates an independent clone immediately!',
        ],
        codeSnippet: 'spec:\n  dataSource:\n    apiGroup: snapshot.storage.k8s.io\n    kind: VolumeSnapshot\n    name: pg-snap',
        whatChanged: ['New staging PVC cloned directly from VolumeSnapshot dataSource'],
        addNodes: [
          { id: 'clone', label: 'PVC: pg-restore', sublabel: 'Hydrated from Snapshot!', x: 700, y: 225, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Cloned 50Gi', highlighted: true },
        ],
        addEdges: [
          { id: 'e-sn-cl', from: 'snap', to: 'clone', label: 'dataSource restore', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Restore Method', value: 'PVC spec.dataSource', tone: 'confirm' },
          { label: 'Source Impact', value: 'Zero (Isolated Clone)', tone: 'confirm' },
          { label: 'Recovery Speed', value: 'Seconds' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'vs-5',
        shortLabel: 'Released PV Rescue',
        category: 'Internals',
        title: 'CKA Tip: How to re-bind a "Released" Retained PV after accidental PVC delete',
        paragraphs: [
          'When a Retain PVC is deleted, its PV enters status **`Released`** (preserving data, blocking other PVCs from grabbing it). To rescue and re-bind it, run `kubectl patch pv <name> --type json -p \'[{"op":"remove","path":"/spec/claimRef"}]\'` — it becomes `Available` again!',
        ],
        codeSnippet: 'kubectl patch pv vol-09af --type json -p \'[{"op":"remove","path":"/spec/claimRef"}]\'',
        updateNodes: {
          pv: { highlighted: true },
        },
        metrics: [
          { label: 'Released State', value: 'Data Preserved', tone: 'confirm' },
          { label: 'Re-Bind Fix', value: 'Clear spec.claimRef', tone: 'accent' },
          { label: 'New State', value: 'Available → Bound' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'vs-6',
        shortLabel: 'Storage Resilient',
        category: 'Recap',
        title: 'Stateful Resilience: Retain + Online Expand + CSI Snapshots',
        paragraphs: [
          'Combining `Retain`, `allowVolumeExpansion: true`, and scheduled `VolumeSnapshots` eliminates the three biggest production storage emergencies.',
        ],
        updateNodes: {
          pvc: { highlighted: true },
          snap: { highlighted: true },
          clone: { highlighted: true },
        },
        metrics: [
          { label: 'Delete Safety', value: 'Retain Policy', tone: 'confirm' },
          { label: 'Capacity', value: 'Online Resize', tone: 'confirm' },
          { label: 'Disaster Recovery', value: 'CSI Snapshots', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  /* =========================================================================
     MODULE 08: CLUSTER SECURITY — CKS DEEP DIVE (5 Lessons)
     ========================================================================= */
  {
    id: 'rbac-serviceaccounts',
    moduleId: 'mod-08-security-cks',
    orderInModule: 1,
    title: 'RBAC, Least-Privilege ServiceAccounts & Projected Tokens',
    subtitle: 'Eliminate cluster-admin sprawl, disable default token automounting, and enforce surgical Role + RoleBinding access verified with auth can-i.',
    durationMin: 12,
    level: 'Intermediate',
    examTag: 'CKA + CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Exact matrix of Role vs ClusterRole and RoleBinding vs ClusterRoleBinding (including ClusterRole + RoleBinding reuse!)',
      'Why Pods should disable automountServiceAccountToken: false whenever they do not talk to the Kubernetes API',
      'How Bound Projected ServiceAccount Tokens replace legacy forever-lived Secret tokens with time-bound JWTs',
      'How to audit and prove least-privilege RBAC rapidly using kubectl auth can-i --as=...',
    ],
    steps: buildLinearSteps([
      {
        id: 'rb-1',
        shortLabel: 'Token Exposure',
        category: 'Problem',
        title: 'Risk: Default ServiceAccount automounts a Kubernetes API JWT into every Pod!',
        paragraphs: [
          'Unless disabled, Kubernetes mounts `/var/run/secrets/kubernetes.io/serviceaccount/token` into EVERY Pod. If a compromised web app runs with an over-privileged `cluster-admin` binding, an attacker owns the entire cluster in 1 `curl` command!',
        ],
        keyIdea: 'Principle of Least Privilege: (1) Disable automountServiceAccountToken on apps that do not need the K8s API; (2) Grant ONLY exact apiGroups, resources, verbs, and resourceNames needed.',
        metrics: [
          { label: 'Default Mount', value: 'Auto-Mounted JWT!', tone: 'alert' },
          { label: 'Anti-Pattern', value: 'verbs: ["*"] / admin', tone: 'alert' },
          { label: 'Fix', value: 'Dedicated SA + Role' },
        ],
        addNodes: [
          { id: 'pod', label: 'Pod: metrics-app', sublabel: 'Uses dedicated SA', x: 125, y: 225, shape: 'pod', accent: 'marigold', highlighted: true },
          { id: 'sa', label: 'ServiceAccount', sublabel: 'metrics-sa (ns: prod)', x: 345, y: 225, shape: 'cube', accent: 'tangerine', highlighted: true },
          { id: 'api', label: 'kube-apiserver', sublabel: 'RBAC Evaluator', x: 695, y: 225, shape: 'hex', accent: 'plum' },
        ],
        addEdges: [
          { id: 'e-p-sa', from: 'pod', to: 'sa', label: 'projected JWT (1h)', kind: 'control', animated: true },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'rb-2',
        shortLabel: 'Projected JWT',
        category: 'Internals',
        title: 'Modern K8s uses time-bound Projected Tokens (1h TTL) bound to Pod lifecycle',
        paragraphs: [
          'Legacy K8s created non-expiring Secret tokens that stayed valid forever even after a Pod died! Modern Kubernetes uses `TokenRequest API` **Projected Volumes** — rotating audience-scoped JWTs every hour and revoking them instantly when the Pod terminates.',
          'For Pods that never call Kubernetes APIs, set **`automountServiceAccountToken: false`** on the ServiceAccount!',
        ],
        codeSnippet: 'kind: ServiceAccount\nmetadata: { name: web-sa, namespace: prod }\nautomountServiceAccountToken: false   # CKS Best Practice!',
        updateNodes: {
          sa: { status: 'confirm', statusLabel: '1h Bound JWT', highlighted: true },
        },
        metrics: [
          { label: 'Token Type', value: 'Bound Projected JWT', tone: 'confirm' },
          { label: 'Expiry TTL', value: '1 Hour Auto-Rotate', tone: 'confirm' },
          { label: 'No API Needed?', value: 'automount: false' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'rb-3',
        shortLabel: 'Least-Priv Role',
        category: 'Mechanism',
        title: 'Create a surgical Role granting ONLY get/list on pods in namespace prod',
        paragraphs: [
          'Instead of wildcards (`*`), create a namespaced **`Role`** granting strictly `resources: ["pods"]` and `verbs: ["get", "list"]` — zero access to `secrets`, `exec` (`pods/exec`), or other namespaces!',
        ],
        codeSnippet: 'kubectl -n prod create role pod-reader --verb=get,list --resource=pods',
        whatChanged: ['Surgical Role (get,list on pods only) created in namespace prod'],
        addNodes: [
          { id: 'role', label: 'Role: pod-reader', sublabel: 'pods: [get, list] ONLY', x: 525, y: 105, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'Minimal Verbs', highlighted: true },
        ],
        addEdges: [
          { id: 'e-r-api', from: 'role', to: 'api', label: 'defines rules', kind: 'control' },
        ],
        metrics: [
          { label: 'Scope', value: 'Namespace: prod', tone: 'confirm' },
          { label: 'Allowed', value: 'get, list pods', tone: 'confirm' },
          { label: 'Secrets / Exec', value: 'Denied (403)', tone: 'confirm' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'rb-4',
        shortLabel: 'RoleBinding Link',
        category: 'Mechanism',
        title: 'RoleBinding links metrics-sa → pod-reader (Subject → Role)',
        paragraphs: [
          'A **Role** does nothing until bound! Creating a **`RoleBinding`** glues subject `ServiceAccount: prod/metrics-sa` to `Role: pod-reader`.',
          '**CKA/CKS Power Pattern**: Binding a **ClusterRole** with a namespaced **RoleBinding** lets you reuse ONE template Role across 50 teams while locking each team strictly inside their own namespace!',
        ],
        codeSnippet: 'kubectl -n prod create rolebinding read-pods \\\n  --role=pod-reader --serviceaccount=prod:metrics-sa',
        whatChanged: ['RoleBinding wired metrics-sa to pod-reader strictly inside namespace prod'],
        addNodes: [
          { id: 'rb', label: 'RoleBinding', sublabel: 'metrics-sa → pod-reader', x: 525, y: 345, shape: 'cube', accent: 'orchid', status: 'confirm', statusLabel: 'Bound (ns: prod)', highlighted: true },
        ],
        addEdges: [
          { id: 'e-sa-rb', from: 'sa', to: 'rb', label: 'subject', kind: 'confirm', animated: true },
          { id: 'e-rb-r', from: 'rb', to: 'role', label: 'roleRef', kind: 'confirm', animated: true },
          { id: 'e-rb-api', from: 'rb', to: 'api', label: '200 OK pods', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Role + RB', value: '1 Namespace' },
          { label: 'ClusterRole + RB', value: 'Reuse in 1 NS!', tone: 'accent' },
          { label: 'ClusterRole + CRB', value: 'Whole Cluster' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'rb-5',
        shortLabel: 'Verify can-i',
        category: 'Flow',
        title: 'Always prove your RBAC with kubectl auth can-i --as=system:serviceaccount:...',
        paragraphs: [
          'Never guess on CKA/CKS! Test both positive AND negative cases with `kubectl auth can-i`: verify `get pods` returns `yes` AND `get secrets` returns `no`!',
        ],
        codeSnippet: 'kubectl auth can-i list pods -n prod --as=system:serviceaccount:prod:metrics-sa     # yes\nkubectl auth can-i get secrets -n prod --as=system:serviceaccount:prod:metrics-sa  # no',
        updateNodes: {
          api: { status: 'confirm', statusLabel: 'Verified can-i', highlighted: true },
        },
        metrics: [
          { label: 'list pods (prod)', value: 'yes', tone: 'confirm' },
          { label: 'get secrets', value: 'no (403 Denied)', tone: 'confirm' },
          { label: 'list pods (dev)', value: 'no (403 Denied)', tone: 'confirm' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'rb-6',
        shortLabel: 'RBAC Locked',
        category: 'Recap',
        title: 'Watch out for privilege-escalation verbs: impersonate, bind, escalate, create pods!',
        paragraphs: [
          'CKS audit tip: even without `cluster-admin`, granting `create pods` (mounts secrets!), `pods/exec`, or `impersonate` in a privileged namespace is an indirect root escalation path — audit them aggressively!',
        ],
        updateNodes: {
          sa: { highlighted: true },
          role: { highlighted: true },
          rb: { highlighted: true },
        },
        metrics: [
          { label: 'Tokens', value: 'Projected 1h / Off', tone: 'confirm' },
          { label: 'Scope', value: 'Least-Privilege', tone: 'confirm' },
          { label: 'Audit', value: 'kubectl auth can-i', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'api-server-hardening-tls',
    moduleId: 'mod-08-security-cks',
    orderInModule: 2,
    title: 'API Server Hardening, CIS kube-bench & TLS PKI',
    subtitle: 'Fix real CKS CIS Benchmark findings: disable anonymous auth, enforce Node+RBAC, lock kubelet webhook auth, and rotate expiring PKI certs.',
    durationMin: 12,
    level: 'Advanced',
    examTag: 'CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'How to run CIS Benchmark audits with kube-bench and pinpoint FAIL findings on master & worker nodes',
      'Critical kube-apiserver flags: --anonymous-auth=false, --authorization-mode=Node,RBAC, NodeRestriction admission',
      'Critical kubelet hardening: --anonymous-auth=false and --authorization-mode=Webhook (blocking port 10250 RCE!)',
      'How to inspect and renew expiring Kubernetes PKI certificates with kubeadm certs check-expiration / renew',
    ],
    steps: buildLinearSteps([
      {
        id: 'ah-1',
        shortLabel: 'kube-bench FAIL',
        category: 'Problem',
        title: 'CIS Benchmark scan (kube-bench) flags 3 critical control-plane & kubelet holes!',
        paragraphs: [
          'Running `kube-bench run --targets=master,node` checks 100+ CIS Kubernetes Benchmark controls. Here it flags three classic CKS vulnerabilities: `AlwaysAllow` authorization on API Server, `--anonymous-auth=true` on kubelet `:10250`, and world-readable `/etc/kubernetes/admin.conf`!',
        ],
        codeSnippet: 'kube-bench run --targets master,node\n# [FAIL] 1.2.7 Ensure --authorization-mode is not AlwaysAllow\n# [FAIL] 4.2.1 Ensure kubelet --anonymous-auth is false',
        keyIdea: 'An unauthenticated kubelet port 10250 (--anonymous-auth=true + AlwaysAllow) allows anyone on the network to run remote commands inside every Pod on that node!',
        metrics: [
          { label: 'CIS Scanner', value: 'kube-bench', tone: 'accent' },
          { label: 'API AuthZ', value: 'AlwaysAllow (FAIL!)', tone: 'alert' },
          { label: 'Kubelet :10250', value: 'Anon Open (FAIL!)', tone: 'alert' },
        ],
        addNodes: [
          { id: 'bench', label: 'CIS kube-bench', sublabel: '100+ Security Checks', x: 130, y: 225, shape: 'hex', accent: 'tangerine', highlighted: true },
          { id: 'api', label: 'kube-apiserver', sublabel: 'AlwaysAllow · Anon ON!', x: 425, y: 125, shape: 'platform', accent: 'alert', status: 'alert', statusLabel: 'CIS FAIL 1.2.x', highlighted: true },
          { id: 'kub', label: 'kubelet (:10250)', sublabel: 'anonymous: true (RCE!)', x: 425, y: 335, shape: 'cube', accent: 'alert', status: 'alert', statusLabel: 'CIS FAIL 4.2.1', highlighted: true },
        ],
        addEdges: [
          { id: 'e-b-api', from: 'bench', to: 'api', label: 'FAIL 1.2.7', kind: 'alert', animated: true },
          { id: 'e-b-kub', from: 'bench', to: 'kub', label: 'FAIL 4.2.1', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ah-2',
        shortLabel: 'Harden API Server',
        category: 'Mechanism',
        title: 'Fix 1: Lock kube-apiserver to --authorization-mode=Node,RBAC + NodeRestriction',
        paragraphs: [
          'Edit `/etc/kubernetes/manifests/kube-apiserver.yaml`: remove `AlwaysAllow`, enforce `--authorization-mode=Node,RBAC`, set `--anonymous-auth=false`, ensure `NodeRestriction` is in `--enable-admission-plugins`, and verify `--profiling=false`!',
          'Always back up the static manifest (`cp kube-apiserver.yaml /tmp/`) before editing — a YAML typo takes the API Server offline!',
        ],
        codeSnippet: '# /etc/kubernetes/manifests/kube-apiserver.yaml\n- --anonymous-auth=false\n- --authorization-mode=Node,RBAC\n- --enable-admission-plugins=NodeRestriction',
        whatChanged: ['kube-apiserver hardened with Node,RBAC + NodeRestriction + anonymous-auth=false'],
        updateNodes: {
          api: { accent: 'plum', sublabel: 'Node,RBAC + NodeRestriction', status: 'confirm', statusLabel: 'CIS PASS 1.2.x', highlighted: true },
        },
        updateEdges: {
          'e-b-api': { label: 'PASS 1.2.x', kind: 'confirm' },
        },
        metrics: [
          { label: 'AuthZ Mode', value: 'Node,RBAC', tone: 'confirm' },
          { label: 'Admission', value: 'NodeRestriction', tone: 'confirm' },
          { label: 'Anon Auth', value: 'false', tone: 'confirm' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'ah-3',
        shortLabel: 'Lock Kubelet 10250',
        category: 'Mechanism',
        title: 'Fix 2: Lock kubelet /var/lib/kubelet/config.yaml → anonymous: false + Webhook',
        paragraphs: [
          'On every worker node, edit `/var/lib/kubelet/config.yaml`: set `authentication.anonymous.enabled: false`, `authorization.mode: Webhook`, and `readOnlyPort: 0`, then `systemctl restart kubelet`! Now port `10250` demands API-Server-verified TLS credentials!',
        ],
        codeSnippet: '# /var/lib/kubelet/config.yaml\nauthentication: { anonymous: { enabled: false } }\nauthorization:  { mode: Webhook }\nreadOnlyPort: 0',
        whatChanged: ['Kubelet port 10250 locked with anonymous=false + Webhook authZ'],
        updateNodes: {
          kub: { accent: 'marigold', sublabel: 'Anon: false · Mode: Webhook', status: 'confirm', statusLabel: 'CIS PASS 4.2.1', highlighted: true },
        },
        updateEdges: {
          'e-b-kub': { label: 'PASS 4.2.1', kind: 'confirm' },
        },
        metrics: [
          { label: 'Kubelet Anon', value: 'false (Locked)', tone: 'confirm' },
          { label: 'Kubelet AuthZ', value: 'Webhook', tone: 'confirm' },
          { label: 'Port 10255 RO', value: 'Disabled (0)', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'ah-4',
        shortLabel: 'PKI & etcd mTLS',
        category: 'Internals',
        title: 'Fix 3: Verify mutual TLS across API ↔ etcd & lock PKI file permissions (0600)',
        paragraphs: [
          'Every control-plane link uses **mutual TLS (mTLS)** signed by `/etc/kubernetes/pki/ca.crt` (and a separate `/etc/kubernetes/pki/etcd/ca.crt` for etcd!). Verify `--client-cert-auth=true` on etcd and `chmod 600 /etc/kubernetes/admin.conf`!',
        ],
        whatChanged: ['PKI Certificate Authority & mTLS trust chain verified across cluster'],
        addNodes: [
          { id: 'pki', label: 'Cluster PKI / CA', sublabel: 'mTLS · 0600 Keys', x: 700, y: 225, shape: 'storage', accent: 'saffron', status: 'confirm', statusLabel: 'mTLS Enforced', highlighted: true },
        ],
        addEdges: [
          { id: 'e-api-pki', from: 'api', to: 'pki', label: 'mTLS verify', kind: 'confirm', animated: true },
          { id: 'e-kub-pki', from: 'kub', to: 'pki', label: 'client cert', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'etcd mTLS', value: 'client-cert-auth=true', tone: 'confirm' },
          { label: 'File Perms', value: '0600 / root:root', tone: 'confirm' },
          { label: 'Ingress/Egress', value: 'TLS 1.3 Only' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ah-5',
        shortLabel: 'Cert Renewal',
        category: 'Flow',
        title: 'Inspect & renew expiring control-plane certificates before Day-365 outage!',
        paragraphs: [
          'Default `kubeadm` certs expire in 1 year — causing instant cluster outage if ignored! Check expiration with `kubeadm certs check-expiration` and renew cleanly with `kubeadm certs renew all` (then restart control-plane static Pods)!',
        ],
        codeSnippet: 'kubeadm certs check-expiration\nkubeadm certs renew all',
        updateNodes: {
          pki: { sublabel: 'Valid +365d · Renewed', statusLabel: 'Certs Fresh', highlighted: true },
        },
        metrics: [
          { label: 'Check Cmd', value: 'certs check-expiration', tone: 'accent' },
          { label: 'Renew Cmd', value: 'kubeadm certs renew all', tone: 'confirm' },
          { label: 'Kubelet Auto', value: 'rotateCertificates: true' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ah-6',
        shortLabel: 'CIS Hardened',
        category: 'Recap',
        title: 'Re-run kube-bench → Control Plane & Worker CIS Controls PASS!',
        paragraphs: [
          'Always verify `kubectl get nodes` and re-run `kube-bench` right after modifying `/etc/kubernetes/manifests/*.yaml` or `/var/lib/kubelet/config.yaml`.',
        ],
        updateNodes: {
          bench: { status: 'confirm', statusLabel: 'All Critical PASS', highlighted: true },
          api: { highlighted: true },
          kub: { highlighted: true },
        },
        metrics: [
          { label: 'API Server', value: 'Hardened', tone: 'confirm' },
          { label: 'Kubelet :10250', value: 'Webhook Locked', tone: 'confirm' },
          { label: 'PKI / mTLS', value: 'Verified', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'pod-security-admission',
    moduleId: 'mod-08-security-cks',
    orderInModule: 3,
    title: 'Pod Security Admission (PSA), CEL & OPA Gatekeeper',
    subtitle: 'Block privileged root containers automatically at namespace admission using built-in Pod Security Standards, ValidatingAdmissionPolicy (CEL), and OPA/Kyverno.',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'The 3 Pod Security Standards profiles: Privileged, Baseline (blocks hostPath/hostNetwork/privileged), and Restricted (non-root + drop ALL + seccomp)',
      'How enforce, warn, and audit namespace labels let teams roll out strict security without breaking prod',
      'How native ValidatingAdmissionPolicy uses lightweight CEL expressions inside kube-apiserver with zero webhooks',
      'When to use OPA Gatekeeper / Kyverno for organization-wide custom compliance rules',
    ],
    steps: buildLinearSteps([
      {
        id: 'psa-1',
        shortLabel: 'Privileged Pod',
        category: 'Problem',
        title: 'Without admission guardrails, any developer can deploy privileged: true + hostPath: /!',
        paragraphs: [
          'RBAC only checks if a user can `create pods` — it does NOT inspect whether that Pod sets `privileged: true` or mounts the host root filesystem `/`! That is why **Pod Security Admission (PSA)** exists (replacing deprecated PodSecurityPolicy).',
        ],
        keyIdea: 'RBAC controls WHO can create Pods; Pod Security Admission (PSA) and Policy Engines control HOW SAFE those Pod specs must be.',
        metrics: [
          { label: 'Incoming Pod', value: 'privileged: true', tone: 'alert' },
          { label: 'PSA Label', value: 'None (Unprotected!)', tone: 'alert' },
          { label: 'Host Risk', value: 'Full Root Escape', tone: 'alert' },
        ],
        addNodes: [
          { id: 'badpod', label: 'Pod: debug-root', sublabel: 'privileged: true · UID 0', x: 125, y: 125, shape: 'pod', accent: 'alert', status: 'alert', statusLabel: 'Unsafe Spec', highlighted: true },
          { id: 'ns', label: 'Namespace: prod', sublabel: 'No PSA labels set', x: 675, y: 225, shape: 'platform', accent: 'marigold' },
        ],
        addEdges: [
          { id: 'e-bad-ns', from: 'badpod', to: 'ns', label: 'admitted unchecked!', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'psa-2',
        shortLabel: 'PSA Restricted',
        category: 'Mechanism',
        title: 'Label namespace prod with pod-security.kubernetes.io/enforce=restricted!',
        paragraphs: [
          'Add one label to namespace `prod`: `pod-security.kubernetes.io/enforce=restricted`. Built-in **Pod Security Admission** immediately REJECTS `debug-root` at the API Server gate before it touches etcd!',
          'Use `warn=restricted` and `audit=restricted` first during rollout to surface warnings without blocking deployments!',
        ],
        codeSnippet: 'kubectl label ns prod \\\n  pod-security.kubernetes.io/enforce=restricted \\\n  pod-security.kubernetes.io/warn=restricted',
        whatChanged: ['PSA Restricted admission gate activated — debug-root immediately REJECTED!'],
        removeEdgeIds: ['e-bad-ns'],
        addNodes: [
          { id: 'psa', label: 'PSA Gate (Restricted)', sublabel: 'enforce=restricted', x: 395, y: 225, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Blocking Unsafe', highlighted: true },
        ],
        addEdges: [
          { id: 'e-bad-psa', from: 'badpod', to: 'psa', label: '403 VIOLATES PSA!', kind: 'dashed' },
        ],
        updateNodes: {
          badpod: { status: 'alert', statusLabel: 'Rejected 403!' },
          ns: { sublabel: 'enforce=restricted', status: 'confirm', statusLabel: 'PSA Protected' },
        },
        metrics: [
          { label: 'Profile', value: 'Restricted (Strictest)', tone: 'confirm' },
          { label: 'debug-root', value: '403 Rejected!', tone: 'confirm' },
          { label: 'Modes', value: 'enforce / warn / audit' },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'psa-3',
        shortLabel: 'Compliant Pod',
        category: 'Flow',
        title: 'What a PSA Restricted-compliant Pod MUST declare (memorize for CKS!)',
        paragraphs: [
          'To pass `Restricted`, a Pod must set ALL four: `runAsNonRoot: true`, `allowPrivilegeEscalation: false`, `capabilities.drop: ["ALL"]`, and `seccompProfile.type: RuntimeDefault`!',
        ],
        codeSnippet: 'securityContext:\n  runAsNonRoot: true\n  seccompProfile: { type: RuntimeDefault }\n  allowPrivilegeEscalation: false\n  capabilities: { drop: ["ALL"] }',
        whatChanged: ['Hardened app-safe Pod passed PSA Restricted and entered prod cleanly'],
        addNodes: [
          { id: 'goodpod', label: 'Pod: app-safe', sublabel: 'NonRoot · Drop ALL · Seccomp', x: 125, y: 330, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Restricted OK', highlighted: true },
        ],
        addEdges: [
          { id: 'e-g-psa', from: 'goodpod', to: 'psa', label: 'passes 4 checks', kind: 'confirm', animated: true },
          { id: 'e-psa-ns', from: 'psa', to: 'ns', label: 'admitted!', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'app-safe', value: 'Admitted (201)', tone: 'confirm' },
          { label: '4 Requirements', value: 'NonRoot+NoEsc+Drop+Seccomp' },
          { label: 'External Webhook?', value: 'None (Built-In!)', tone: 'confirm' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'psa-4',
        shortLabel: 'Native CEL Policy',
        category: 'Mechanism',
        title: 'Custom rules without webhooks: ValidatingAdmissionPolicy (CEL in-process)',
        paragraphs: [
          'Need custom checks beyond PSA (e.g., "every Deployment must have an `owner` label" or "images must come from `registry.corp.io/`")? Kubernetes 1.30+ GA **`ValidatingAdmissionPolicy`** evaluates ultra-fast **CEL** expressions natively inside `kube-apiserver`!',
        ],
        codeSnippet: 'kind: ValidatingAdmissionPolicy\nspec:\n  validations:\n    - expression: "object.spec.template.spec.containers.all(c, c.image.startsWith(\'registry.corp.io/\'))"',
        whatChanged: ['Native CEL ValidatingAdmissionPolicy added for custom registry & label rules'],
        addNodes: [
          { id: 'cel', label: 'CEL / OPA Gatekeeper', sublabel: 'Custom Org Compliance Rules', x: 395, y: 80, shape: 'cube', accent: 'saffron', status: 'confirm', statusLabel: 'Policy Engine', highlighted: true },
        ],
        addEdges: [
          { id: 'e-cel-psa', from: 'cel', to: 'psa', label: 'evaluate rules', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Native K8s', value: 'ValidatingAdmissionPolicy', tone: 'confirm' },
          { label: 'Language', value: 'CEL (Sub-ms)', tone: 'accent' },
          { label: 'Ecosystem', value: 'OPA Gatekeeper / Kyverno' },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'psa-5',
        shortLabel: 'OPA / Kyverno',
        category: 'Internals',
        title: 'When to layer OPA Gatekeeper (Rego) or Kyverno (YAML) for Mutations & Audits',
        paragraphs: [
          'Use **OPA Gatekeeper** (`ConstraintTemplate` + `Constraint`) or **Kyverno** when you need cluster-wide audit reports, image signature verification, or mutating policies that auto-generate NetworkPolicies on new namespaces!',
        ],
        updateNodes: {
          cel: { highlighted: true },
        },
        metrics: [
          { label: 'OPA Gatekeeper', value: 'Rego ConstraintTemplates' },
          { label: 'Kyverno', value: 'YAML Validate + Mutate + Sign', tone: 'accent' },
          { label: 'PSA Built-In', value: 'Always Baseline First', tone: 'confirm' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'psa-6',
        shortLabel: 'Admission Hardened',
        category: 'Recap',
        title: 'Layered Admission Security stops misconfigurations BEFORE Pods ever start',
        paragraphs: [
          'Combine Namespace PSA (`enforce=restricted`) + Native CEL / OPA Gatekeeper so insecure YAML fails fast in CI/CD and `kubectl apply` instead of reaching production nodes!',
        ],
        removeNodeIds: ['badpod'],
        updateNodes: {
          psa: { highlighted: true },
          goodpod: { highlighted: true },
          ns: { highlighted: true },
        },
        metrics: [
          { label: 'Privileged Pods', value: '0% Allowed', tone: 'confirm' },
          { label: 'Custom Rules', value: 'CEL / OPA / Kyverno', tone: 'confirm' },
          { label: 'CKS Ready', value: 'Mastered', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'supply-chain-sbom-cosign',
    moduleId: 'mod-08-security-cks',
    orderInModule: 4,
    title: 'Supply Chain Security: Digests, Trivy, SBOM & Cosign',
    subtitle: 'Secure the entire build-to-cluster pipeline: pin immutable SHA-256 digests, scan CVEs with Trivy, attach SBOMs, sign with Cosign, and verify via Admission.',
    durationMin: 11,
    level: 'Advanced',
    examTag: 'CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'Why mutable tags like nginx:latest allow silent supply-chain poisoning vs immutable @sha256: digests',
      'How Trivy and Bom/Syft scan container images for CRITICAL CVEs and generate SPDX/CycloneDX SBOMs',
      'How Sigstore Cosign cryptographically signs OCI images and stores attestations right alongside the image',
      'How ImagePolicyWebhook / Kyverno rejects unsigned or unverified images before scheduling',
    ],
    steps: buildLinearSteps([
      {
        id: 'sc-1',
        shortLabel: 'Mutable Tag Risk',
        category: 'Problem',
        title: 'Deploying image: api:latest lets a compromised registry silently swap malicious bytes!',
        paragraphs: [
          'Container tags (`:latest`, `:1.2`) are mutable pointers! If a CI token leaks, an attacker can overwrite `api:1.2` with a cryptominer and every scaled Pod pulls the poisoned binary.',
          'Always pin production manifests to immutable **`@sha256:...`** digests!',
        ],
        codeSnippet: '# UNSAFE: image: ghcr.io/acme/api:1.2\n# SAFE:   image: ghcr.io/acme/api@sha256:9f86d081884c7d659a2feaa0...',
        keyIdea: 'A complete CKS supply chain verifies 4 things before running a byte: Minimal Distroless base → Clean Trivy CVE scan → Signed Cosign digest → Admission enforcement.',
        metrics: [
          { label: 'Mutable Tag', value: ':latest (Poison Risk!)', tone: 'alert' },
          { label: 'Pinned Digest', value: '@sha256:... (Immutable)', tone: 'confirm' },
          { label: 'Pipeline Gates', value: '0 / 3 Verified' },
        ],
        addNodes: [
          { id: 'build', label: 'CI Build (Distroless)', sublabel: 'Produces @sha256:9f86...', x: 115, y: 225, shape: 'cube', accent: 'marigold', highlighted: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'sc-2',
        shortLabel: 'Trivy + SBOM',
        category: 'Mechanism',
        title: 'Gate 1: Scan for CRITICAL CVEs with Trivy & generate an SPDX/CycloneDX SBOM',
        paragraphs: [
          'Before pushing to production, run **Trivy** (`--severity HIGH,CRITICAL --exit-code 1`) to fail the build if vulnerable OS/app packages exist, and generate a Software Bill of Materials (**SBOM**) with `bom` or `syft` listing every transitive library!',
        ],
        codeSnippet: 'trivy image --severity CRITICAL,HIGH --exit-code 1 ghcr.io/acme/api:v2\nbom generate --image ghcr.io/acme/api:v2 --output sbom.spdx.json',
        whatChanged: ['Trivy CVE scanner + SBOM generator verified 0 CRITICAL vulnerabilities'],
        addNodes: [
          { id: 'trivy', label: 'Trivy + SBOM', sublabel: '0 CRITICAL · SPDX JSON', x: 315, y: 120, shape: 'hex', accent: 'tangerine', status: 'confirm', statusLabel: '0 Critical CVEs', highlighted: true },
        ],
        addEdges: [
          { id: 'e-b-tr', from: 'build', to: 'trivy', label: 'scan + SBOM', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Trivy Scan', value: '0 CRITICAL / HIGH', tone: 'confirm' },
          { label: 'SBOM Format', value: 'SPDX / CycloneDX', tone: 'accent' },
          { label: 'Base Image', value: 'Distroless Non-Root' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'sc-3',
        shortLabel: 'Cosign Sign',
        category: 'Mechanism',
        title: 'Gate 2: Cryptographically sign the image digest & SBOM with Sigstore Cosign',
        paragraphs: [
          '**Cosign** signs the exact `@sha256:` digest (keyless OIDC via Fulcio/Rekor transparency log, or private KMS key) and pushes the `.sig` and `.att` attestation artifacts straight into the **OCI Registry** beside the image!',
        ],
        codeSnippet: 'cosign sign --key cosign.key ghcr.io/acme/api@sha256:9f86...\ncosign attest --predicate sbom.spdx.json ghcr.io/acme/api@sha256:9f86...',
        whatChanged: ['Cosign signature + SBOM attestation published to OCI Registry'],
        addNodes: [
          { id: 'cosign', label: 'Cosign + Registry', sublabel: 'Image + .sig + .att SBOM', x: 315, y: 335, shape: 'storage', accent: 'plum', status: 'confirm', statusLabel: 'Cryptographically Signed', highlighted: true },
        ],
        addEdges: [
          { id: 'e-tr-co', from: 'trivy', to: 'cosign', label: 'sign @sha256', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Signature', value: 'Cosign .sig Attached', tone: 'confirm' },
          { label: 'Transparency', value: 'Rekor Immutable Log' },
          { label: 'Tamper Proof?', value: '100% Verified', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'sc-4',
        shortLabel: 'Admission Gate',
        category: 'Mechanism',
        title: 'Gate 3: ImagePolicyWebhook / Kyverno verifies Cosign signature at Admission!',
        paragraphs: [
          'Signing is useless unless the cluster enforces it! Configure **`ImagePolicyWebhook`** (with `defaultAllow: false` — fail-closed!) or **Kyverno `verifyImages`** so `kube-apiserver` checks the Cosign public key before admitting ANY Pod!',
        ],
        codeSnippet: '# ImagePolicyWebhook AdmissionConfiguration:\nimagePolicy:\n  kubeConfigFile: /etc/kubernetes/epconfig/kubeconfig.yaml\n  defaultAllow: false   # CRITICAL CKS: Fail-Closed!',
        whatChanged: ['Fail-closed ImagePolicyWebhook / Kyverno verifier placed before cluster nodes'],
        addNodes: [
          { id: 'verify', label: 'ImagePolicy / Kyverno', sublabel: 'defaultAllow: false · Verify .sig', x: 530, y: 225, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'Fail-Closed Gate', highlighted: true },
        ],
        addEdges: [
          { id: 'e-co-ver', from: 'cosign', to: 'verify', label: 'verify .sig + pubkey', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'defaultAllow', value: 'false (Fail-Closed!)', tone: 'confirm' },
          { label: 'Unsigned Image', value: '403 Rejected!', tone: 'confirm' },
          { label: 'Signed Digest', value: 'Admitted!', tone: 'confirm' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'sc-5',
        shortLabel: 'Trusted Run',
        category: 'Flow',
        title: 'Only verified, CVE-clean, signed digests ever run on production worker nodes',
        paragraphs: [
          'Verified `api@sha256:9f86...` passes Admission and runs safely on worker nodes, while any unsigned `docker.io/random/tool:latest` is blocked at the door!',
        ],
        addNodes: [
          { id: 'prod', label: 'Prod Cluster Nodes', sublabel: 'Runs ONLY Verified Digests', x: 715, y: 225, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Trusted Workload', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ver-p', from: 'verify', to: 'prod', label: 'admit verified!', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Cluster Trust', value: 'Zero Unsigned Images', tone: 'confirm' },
          { label: 'SBOM Traceable', value: 'Every Running Pod', tone: 'confirm' },
          { label: 'CKS Ready', value: 'Full Supply Chain', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
      {
        id: 'sc-6',
        shortLabel: 'Chain Complete',
        category: 'Recap',
        title: 'CKS Supply Chain Checklist: Static Analysis + Digests + Trivy + Fail-Closed Webhook',
        paragraphs: [
          'Also remember static YAML/Dockerfile linters (**Kubesec**, **Kubescape**, **Hadolint**) to catch root users and missing securityContexts before builds even start!',
        ],
        updateNodes: {
          trivy: { highlighted: true },
          cosign: { highlighted: true },
          verify: { highlighted: true },
        },
        metrics: [
          { label: 'Pinning', value: '@sha256 Digest', tone: 'confirm' },
          { label: 'Scanning', value: 'Trivy + SBOM', tone: 'confirm' },
          { label: 'Enforcement', value: 'Cosign + defaultAllow:false', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'runtime-security-falco-sandboxes',
    moduleId: 'mod-08-security-cks',
    orderInModule: 5,
    title: 'Audit Logging, Falco eBPF & gVisor / Kata Sandboxes',
    subtitle: 'Detect live container breakouts via Kubernetes Audit Logs and Falco eBPF syscall rules, and isolate untrusted workloads with RuntimeClass (gVisor / Kata).',
    durationMin: 12,
    level: 'Advanced',
    examTag: 'CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'How Kubernetes Audit Policy levels (None, Metadata, Request, RequestResponse) log WHO did WHAT to kube-apiserver',
      'How Falco hooks Linux kernel syscalls via eBPF to detect real-time anomalies (shell spawns, reading /etc/shadow)',
      'How RuntimeClass swaps default runc for gVisor (user-space Sentry kernel) or Kata Containers (microVM)',
      'How to respond cleanly to a compromised container: immutable rootfs, isolate via NetworkPolicy, inspect, and terminate',
    ],
    steps: buildLinearSteps([
      {
        id: 'rf-1',
        shortLabel: 'API Audit Policy',
        category: 'Mechanism',
        title: 'Layer 1 (Control Plane): Kubernetes Audit Logs record every sensitive API action',
        paragraphs: [
          'Configure `--audit-policy-file=/etc/kubernetes/audit/policy.yaml` and `--audit-log-path` on `kube-apiserver`. Log **Secrets** at level **`Metadata`** (NEVER `RequestResponse`, or you leak secret values into log files!) and `pods/exec` at **`RequestResponse`**!',
        ],
        codeSnippet: 'apiVersion: audit.k8s.io/v1\nkind: Policy\nrules:\n  - level: Metadata         # Safe for Secrets (no body leaked!)\n    resources: [{ group: "", resources: ["secrets"] }]\n  - level: RequestResponse  # Full forensics on Deployments/Namespaces\n    namespaces: ["prod"]',
        keyIdea: 'Static scanning catches known bugs before deploy; Audit Logging + Falco eBPF catch live zero-day attacks at runtime; gVisor/Kata contains kernel escapes.',
        metrics: [
          { label: 'Secrets Level', value: 'Metadata (No Leak!)', tone: 'confirm' },
          { label: '4 Audit Levels', value: 'None/Meta/Req/ReqResp' },
          { label: 'Target', value: 'kube-apiserver' },
        ],
        addNodes: [
          { id: 'api', label: 'kube-apiserver', sublabel: 'Audit Policy Active', x: 135, y: 125, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Auditing API', highlighted: true },
          { id: 'audit', label: 'audit.log (JSON)', sublabel: 'Who · What · When · Verb', x: 135, y: 335, shape: 'storage', accent: 'saffron', status: 'confirm', statusLabel: 'Forensics Log', highlighted: true },
        ],
        addEdges: [
          { id: 'e-api-aud', from: 'api', to: 'audit', label: 'Metadata / ReqResp', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'rf-2',
        shortLabel: 'Falco eBPF Probe',
        category: 'Mechanism',
        title: 'Layer 2 (Runtime): Falco DaemonSet inspects live Linux syscalls via eBPF!',
        paragraphs: [
          'Kubernetes Audit Logs only see API calls — NOT what happens inside a running container! **Falco** loads an **eBPF probe** in the host kernel watching `execve`, `openat`, and `connect` syscalls across EVERY container in real time!',
        ],
        whatChanged: ['Falco eBPF sensor deployed inspecting live syscalls from worker Pods'],
        addNodes: [
          { id: 'pod', label: 'Pod: untrusted-app', sublabel: 'Running on worker-01', x: 420, y: 125, shape: 'pod', accent: 'marigold', highlighted: true },
          { id: 'falco', label: 'Falco eBPF Engine', sublabel: 'Watches execve / openat', x: 420, y: 335, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'Monitoring Kernel', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-fal', from: 'pod', to: 'falco', label: 'eBPF syscall stream', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Runtime IDS', value: 'Falco (CNCF Graduated)', tone: 'accent' },
          { label: 'Driver', value: 'Modern eBPF Probe', tone: 'confirm' },
          { label: 'Overhead', value: '< 1% CPU' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'rf-3',
        shortLabel: 'Attack Alert!',
        category: 'Failure',
        title: 'Intrusion Detected: Attacker spawns /bin/sh & reads /etc/shadow → Falco ALERTS!',
        paragraphs: [
          'The instant an attacker exploits `untrusted-app` and runs `cat /etc/shadow`, **Falco** matches its YAML rule (`proc.name=cat and fd.name=/etc/shadow`) and fires a **CRITICAL** alert containing exact `k8s.pod.name`, `container.id`, and `user.name`!',
        ],
        codeSnippet: '- rule: Read sensitive file untrusted\n  condition: open_read and fd.name=/etc/shadow and container.id != host\n  output: "ALERT %evt.time %user.name %k8s.pod.name %proc.cmdline"\n  priority: CRITICAL',
        whatChanged: ['Falco detected unauthorized /etc/shadow read and fired CRITICAL alert with Pod metadata'],
        updateNodes: {
          pod: { accent: 'alert', status: 'alert', statusLabel: 'Compromised!', highlighted: true },
          falco: { accent: 'alert', status: 'alert', statusLabel: 'CRITICAL Alert!', highlighted: true },
        },
        updateEdges: {
          'e-p-fal': { label: 'open(/etc/shadow)!', kind: 'alert', animated: true },
        },
        metrics: [
          { label: 'Falco Priority', value: 'CRITICAL', tone: 'alert' },
          { label: 'Detected', value: 'cat /etc/shadow', tone: 'alert' },
          { label: 'CKS Tip', value: 'Keep Rules in falco_rules.local.yaml' },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'rf-4',
        shortLabel: 'gVisor / Kata',
        category: 'Mechanism',
        title: 'Layer 3 (Kernel Isolation): RuntimeClass switches runc → gVisor (runsc) or Kata!',
        paragraphs: [
          'Standard `runc` containers share the host Linux kernel directly! For untrusted multi-tenant code, create a **`RuntimeClass`** (`handler: runsc` for **gVisor** user-space Go kernel Sentry, or `handler: kata` for lightweight hardware microVMs) so even a Linux kernel zero-day cannot escape!',
        ],
        codeSnippet: 'kind: RuntimeClass\nmetadata: { name: gvisor }\nhandler: runsc\n---\n# In Pod spec:\nspec:\n  runtimeClassName: gvisor',
        whatChanged: ['gVisor (runsc) / Kata RuntimeClass sandbox inserted isolating untrusted-app from host kernel'],
        addNodes: [
          { id: 'sandbox', label: 'RuntimeClass: gVisor', sublabel: 'runsc Sentry / Kata microVM', x: 700, y: 225, shape: 'platform', accent: 'orchid', status: 'confirm', statusLabel: 'Kernel Sandboxed', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-sb', from: 'pod', to: 'sandbox', label: 'runtimeClassName', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          pod: { accent: 'marigold', status: 'confirm', statusLabel: 'Sandboxed' },
          falco: { accent: 'tangerine', status: 'confirm', statusLabel: 'Watching Clean' },
        },
        updateEdges: {
          'e-p-fal': { label: 'syscalls audited', kind: 'confirm' },
        },
        metrics: [
          { label: 'gVisor (runsc)', value: 'User-Space Kernel', tone: 'confirm' },
          { label: 'Kata Containers', value: 'Dedicated microVM', tone: 'confirm' },
          { label: 'Host Kernel Hit', value: 'Intercepted!', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'rf-5',
        shortLabel: 'Immutable Pods',
        category: 'Internals',
        title: 'Incident Response: Enforce readOnlyRootFilesystem + isolate before terminating!',
        paragraphs: [
          'Making containers **immutable** (`readOnlyRootFilesystem: true`, mounting `/tmp` only as `emptyDir`) stops attackers from dropping malware binaries. When Falco alerts: (1) apply a quarantine `NetworkPolicy`, (2) capture logs/forensics, (3) delete & patch!',
        ],
        metrics: [
          { label: 'Root FS', value: 'readOnlyRootFilesystem: true', tone: 'confirm' },
          { label: 'Response #1', value: 'Quarantine NetPol' },
          { label: 'Response #2', value: 'Logs + Delete + Patch' },
        ],
        updateNodes: {
          sandbox: { highlighted: true },
        },
        completedObjectives: [3],
      },
      {
        id: 'rf-6',
        shortLabel: 'CKS Mastered!',
        category: 'Recap',
        title: 'Complete CKS Runtime Defense-in-Depth Stack',
        paragraphs: [
          'API **Audit Logs** (control plane) + **Falco eBPF** (live syscall intrusion detection) + **gVisor / Kata RuntimeClass** (kernel boundary isolation) give you end-to-end runtime security.',
        ],
        updateNodes: {
          audit: { highlighted: true },
          falco: { highlighted: true },
          sandbox: { highlighted: true },
        },
        metrics: [
          { label: 'API Forensics', value: 'Audit Policy', tone: 'confirm' },
          { label: 'Runtime IDS', value: 'Falco eBPF', tone: 'confirm' },
          { label: 'Sandboxing', value: 'gVisor / Kata', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
];
