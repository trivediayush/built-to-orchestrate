import type { SceneEdge, SceneNode, StageMetric } from '../types/course';

export type K8sCommandId =
  | 'apply'
  | 'create'
  | 'rollback'
  | 'helm-rollback'
  | 'delete'
  | 'scale'
  | 'replace';

export type YamlTemplateId =
  | 'deployment'
  | 'pod'
  | 'service'
  | 'ingress'
  | 'statefulset'
  | 'daemonset'
  | 'job'
  | 'cronjob'
  | 'configmap'
  | 'secret'
  | 'pvc'
  | 'hpa'
  | 'networkpolicy'
  | 'rbac'
  | 'pdb'
  | 'resourcequota'
  | 'httproute'
  | 'helm-release'
  | 'multi-doc';

export interface YamlTemplateOption {
  id: YamlTemplateId;
  label: string;
  fileName: string;
  recommendedCommand: K8sCommandId;
  defaultYaml: string;
}

export interface CommandOption {
  id: K8sCommandId;
  shortLabel: string;
  summary: string;
}

export interface YamlLineSections {
  header: [number, number];
  metadata: [number, number];
  specPrimary: [number, number];
  specSecondary: [number, number];
  selectorOrTarget: [number, number];
  payloadOrRules: [number, number];
}

export interface ParsedYamlDocumentSummary {
  kind: string;
  apiVersion: string;
  name: string;
  namespace: string;
  startLine: number;
  endLine: number;
}

export interface ParsedYamlManifest {
  apiVersion: string;
  kind: string;
  name: string;
  namespace: string;
  replicas: number;
  image: string;
  imageTag: string;
  port: number;
  targetPort: number;
  host: string;
  serviceType: string;
  storageSize: string;
  storageClass: string;
  schedule: string;
  strategy: string;
  minReplicas: number;
  maxReplicas: number;
  targetCpu: number;
  currentRevision: number;
  targetRevision: number;
  gracePeriodSeconds: number;
  containerNames: string[];
  configMapRefs: string[];
  secretRefs: string[];
  pvcRefs: string[];
  hasServiceDoc: boolean;
  hasIngressDoc: boolean;
  hasHpaDoc: boolean;
  hasNetPolDoc: boolean;
  hasConfigMapDoc: boolean;
  hasSecretDoc: boolean;
  hasPvcDoc: boolean;
  hasRbacDoc: boolean;
  serviceName: string | null;
  ingressHost: string | null;
  documents: ParsedYamlDocumentSummary[];
  lines: string[];
  lineMap: YamlLineSections;
  parseWarnings: string[];
}

export interface CommandTraceStep {
  id: string;
  shortLabel: string;
  title: string;
  highlightLines: [number, number];
  lineNote: string;
  backgroundSummary: string;
  apiCall: string;
  nodes: SceneNode[];
  edges: SceneEdge[];
  metrics: StageMetric[];
}

export interface CommandTracePlan {
  commandId: K8sCommandId;
  cliCommand: string;
  fileName: string;
  manifest: ParsedYamlManifest;
  steps: CommandTraceStep[];
}

export const K8S_COMMANDS: CommandOption[] = [
  { id: 'apply', shortLabel: 'kubectl apply', summary: 'Declarative 3-Way Patch' },
  { id: 'create', shortLabel: 'kubectl create', summary: 'Fresh POST (409 if Exists)' },
  { id: 'rollback', shortLabel: 'kubectl rollback', summary: 'Revert Revision Pointer' },
  { id: 'helm-rollback', shortLabel: 'helm rollback', summary: 'Restore Release Secret' },
  { id: 'delete', shortLabel: 'kubectl delete', summary: 'Drain, Finalizers & Purge' },
  { id: 'scale', shortLabel: 'kubectl scale', summary: 'Atomic /scale Subresource' },
  { id: 'replace', shortLabel: 'kubectl replace', summary: 'Force Recreate Object' },
];

export const YAML_TEMPLATES: YamlTemplateOption[] = [
  {
    id: 'deployment',
    label: 'Deployment',
    fileName: 'deployment.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments-api
  namespace: prod
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: payments-api
  template:
    metadata:
      labels:
        app: payments-api
    spec:
      terminationGracePeriodSeconds: 30
      containers:
        - name: api
          image: ghcr.io/app/payments:v1.2.0
          ports:
            - containerPort: 8080`,
  },
  {
    id: 'pod',
    label: 'Pod',
    fileName: 'pod.yaml',
    recommendedCommand: 'create',
    defaultYaml: `apiVersion: v1
kind: Pod
metadata:
  name: debug-shell
  namespace: default
  labels:
    role: diagnostics
spec:
  restartPolicy: Never
  terminationGracePeriodSeconds: 15
  containers:
    - name: toolbox
      image: nicolaka/netshoot:latest
      ports:
        - containerPort: 8080`,
  },
  {
    id: 'service',
    label: 'Service',
    fileName: 'service.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: v1
kind: Service
metadata:
  name: payments-svc
  namespace: prod
spec:
  type: LoadBalancer
  selector:
    app: payments-api
  ports:
    - name: http
      protocol: TCP
      port: 80
      targetPort: 8080`,
  },
  {
    id: 'ingress',
    label: 'Ingress',
    fileName: 'ingress.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: public-gateway
  namespace: prod
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - api.example.com
      secretName: tls-api-cert
  rules:
    - host: api.example.com
      http:
        paths:
          - path: /v1
            pathType: Prefix
            backend:
              service:
                name: payments-svc
                port:
                  number: 80`,
  },
  {
    id: 'statefulset',
    label: 'StatefulSet',
    fileName: 'statefulset.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: orders-db
  namespace: data
spec:
  serviceName: orders-db-headless
  replicas: 3
  podManagementPolicy: OrderedReady
  selector:
    matchLabels:
      app: orders-db
  template:
    spec:
      containers:
        - name: postgres
          image: postgres:16-alpine
          ports:
            - containerPort: 5432
  volumeClaimTemplates:
    - metadata:
        name: pgdata
      spec:
        resources:
          requests:
            storage: 50Gi`,
  },
  {
    id: 'daemonset',
    label: 'DaemonSet',
    fileName: 'daemonset.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: apps/v1
kind: DaemonSet
metadata:
  name: fluent-agent
  namespace: logging
spec:
  updateStrategy:
    type: RollingUpdate
  selector:
    matchLabels:
      app: fluent-agent
  template:
    spec:
      containers:
        - name: collector
          image: fluent/fluent-bit:3.1
          ports:
            - containerPort: 2020`,
  },
  {
    id: 'job',
    label: 'Job',
    fileName: 'job.yaml',
    recommendedCommand: 'create',
    defaultYaml: `apiVersion: batch/v1
kind: Job
metadata:
  name: db-migration
  namespace: prod
spec:
  completions: 2
  parallelism: 1
  backoffLimit: 3
  template:
    spec:
      restartPolicy: OnFailure
      containers:
        - name: migrate
          image: ghcr.io/app/migrator:v2.1.0`,
  },
  {
    id: 'cronjob',
    label: 'CronJob',
    fileName: 'cronjob.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-backup
  namespace: ops
spec:
  schedule: "0 2 * * *"
  concurrencyPolicy: Forbid
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: snapshot
              image: ghcr.io/ops/pg-backup:v1.4`,
  },
  {
    id: 'configmap',
    label: 'ConfigMap',
    fileName: 'configmap.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: v1
kind: ConfigMap
metadata:
  name: feature-flags
  namespace: prod
data:
  LOG_LEVEL: info
  RATE_LIMIT_RPS: "250"
  app.yaml: |
    checkout_v2: true
    cache_ttl_sec: 60`,
  },
  {
    id: 'secret',
    label: 'Secret',
    fileName: 'secret.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: v1
kind: Secret
metadata:
  name: stripe-credentials
  namespace: prod
type: Opaque
stringData:
  STRIPE_WEBHOOK_KEY: whsec_demo_redacted
  DB_PASSWORD: rotated_vault_secret`,
  },
  {
    id: 'pvc',
    label: 'PVC / Storage',
    fileName: 'pvc.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: analytics-disk
  namespace: data
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: gp3-encrypted
  resources:
    requests:
      storage: 100Gi`,
  },
  {
    id: 'hpa',
    label: 'HPA Autoscaler',
    fileName: 'hpa.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: payments-hpa
  namespace: prod
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: payments-api
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70`,
  },
  {
    id: 'networkpolicy',
    label: 'NetworkPolicy',
    fileName: 'networkpolicy.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: isolate-payments
  namespace: prod
spec:
  podSelector:
    matchLabels:
      app: payments-api
  policyTypes:
    - Ingress
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: api-gateway
      ports:
        - protocol: TCP
          port: 8080`,
  },
  {
    id: 'rbac',
    label: 'RBAC Role + Binding',
    fileName: 'rbac.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
  namespace: prod
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: devops-read-pods
  namespace: prod
subjects:
  - kind: ServiceAccount
    name: ci-observer
roleRef:
  kind: Role
  name: pod-reader`,
  },
  {
    id: 'pdb',
    label: 'PodDisruptionBudget',
    fileName: 'pdb.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: payments-pdb
  namespace: prod
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app: payments-api`,
  },
  {
    id: 'resourcequota',
    label: 'ResourceQuota',
    fileName: 'resourcequota.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: v1
kind: ResourceQuota
metadata:
  name: team-alpha-quota
  namespace: team-alpha
spec:
  hard:
    requests.cpu: "4"
    requests.memory: 8Gi
    limits.cpu: "8"
    limits.memory: 16Gi
    pods: "20"`,
  },
  {
    id: 'httproute',
    label: 'HTTPRoute (Gateway API)',
    fileName: 'httproute.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: payments-canary-route
  namespace: prod
spec:
  parentRefs:
    - name: edge-gateway
      namespace: infra
  hostnames:
    - "api.example.com"
  rules:
    - matches:
        - path:
            type: PathPrefix
            value: /v2/payments
      backendRefs:
        - name: payments-v1-svc
          port: 80
          weight: 90
        - name: payments-v2-svc
          port: 80
          weight: 10`,
  },
  {
    id: 'helm-release',
    label: 'Helm Release',
    fileName: 'helm-release.yaml',
    recommendedCommand: 'helm-rollback',
    defaultYaml: `apiVersion: helm.sh/v3
kind: Release
metadata:
  name: storefront-chart
  namespace: shop
releaseHistory:
  currentRevision: 5
  targetRevision: 4
  storageBackend: secret
values:
  replicaCount: 3
  image:
    repository: ghcr.io/app/storefront
    tag: v3.4.0
  service:
    port: 80
  hooks:
    postRollback: smoke-test-job`,
  },
  {
    id: 'multi-doc',
    label: 'Multi-Doc Stack (---)',
    fileName: 'full-stack.yaml',
    recommendedCommand: 'apply',
    defaultYaml: `apiVersion: v1
kind: ConfigMap
metadata:
  name: web-env
  namespace: prod
data:
  ENV: production
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-app
  namespace: prod
spec:
  replicas: 3
  template:
    spec:
      containers:
        - name: web
          image: ghcr.io/app/web:v2.0
          ports:
            - containerPort: 8080
---
apiVersion: v1
kind: Service
metadata:
  name: web-svc
  namespace: prod
spec:
  type: ClusterIP
  selector:
    app: web-app
  ports:
    - port: 80
      targetPort: 8080`,
  },
];

export const YAML_TEMPLATE_MAP: Record<YamlTemplateId, YamlTemplateOption> =
  Object.fromEntries(YAML_TEMPLATES.map((t) => [t.id, t])) as Record<
    YamlTemplateId,
    YamlTemplateOption
  >;

export interface YamlTemplateGroup {
  id: string;
  label: string;
  templateIds: YamlTemplateId[];
}

export const YAML_TEMPLATE_GROUPS: YamlTemplateGroup[] = [
  {
    id: 'workloads',
    label: 'Workloads',
    templateIds: ['deployment', 'pod', 'statefulset', 'daemonset', 'job', 'cronjob'],
  },
  {
    id: 'networking',
    label: 'Networking & Gateway',
    templateIds: ['service', 'ingress', 'httproute', 'networkpolicy'],
  },
  {
    id: 'config-storage',
    label: 'Config & Storage',
    templateIds: ['configmap', 'secret', 'pvc'],
  },
  {
    id: 'scaling-policy',
    label: 'Scaling, Policy & RBAC',
    templateIds: ['hpa', 'pdb', 'resourcequota', 'rbac'],
  },
  {
    id: 'helm-stacks',
    label: 'Helm & Multi-Doc',
    templateIds: ['helm-release', 'multi-doc'],
  },
];

function stripQuotes(val: string): string {
  return val.trim().replace(/^["']|["']$/g, '').trim();
}

function findLineIndex(lines: string[], regex: RegExp, fallback: number): number {
  const idx = lines.findIndex((line) => regex.test(line));
  return idx >= 0 ? idx + 1 : fallback;
}

function clampRange(start: number, end: number, totalLines: number): [number, number] {
  const safeTotal = Math.max(1, totalLines);
  const s = Math.max(1, Math.min(start, safeTotal));
  const e = Math.max(s, Math.min(end, safeTotal));
  return [s, e];
}

export function parseEditableYaml(rawYaml: string): ParsedYamlManifest {
  const normalized = rawYaml.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const total = lines.length;
  const warnings: string[] = [];

  // Parse multi-document chunks (separated by ---)
  const documents: ParsedYamlDocumentSummary[] = [];
  let docStartLine = 1;
  let currentDocLines: Array<{ lineNo: number; text: string }> = [];

  const flushDoc = (endLineNo: number) => {
    const meaningful = currentDocLines.filter(
      (l) => l.text.trim().length > 0 && !l.text.trim().startsWith('#')
    );
    if (meaningful.length === 0) {
      currentDocLines = [];
      return;
    }
    let dKind = 'CustomResource';
    let dApi = 'v1';
    let dName = 'resource';
    let dNs = 'default';
    let inMeta = false;
    let gotName = false;
    let gotNs = false;
    for (const item of meaningful) {
      const tr = item.text.trim();
      if (/^metadata:/.test(tr)) {
        inMeta = true;
        continue;
      }
      if (/^(spec|data|stringData|rules|subjects|releaseHistory|values):/.test(tr) && !item.text.startsWith('    ')) {
        inMeta = false;
      }
      const k = tr.match(/^kind:\s*(.+)$/);
      if (k && dKind === 'CustomResource') dKind = stripQuotes(k[1]) || dKind;
      const a = tr.match(/^apiVersion:\s*(.+)$/);
      if (a && dApi === 'v1') dApi = stripQuotes(a[1]) || dApi;
      const n = tr.match(/^-?\s*name:\s*(.+)$/);
      if (n && inMeta && !gotName) {
        dName = stripQuotes(n[1]) || dName;
        gotName = true;
      }
      const ns = tr.match(/^namespace:\s*(.+)$/);
      if (ns && inMeta && !gotNs) {
        dNs = stripQuotes(ns[1]) || dNs;
        gotNs = true;
      }
    }
    documents.push({
      kind: dKind,
      apiVersion: dApi,
      name: dName,
      namespace: dNs,
      startLine: docStartLine,
      endLine: Math.max(docStartLine, endLineNo),
    });
    currentDocLines = [];
  };

  lines.forEach((line, idx) => {
    const lineNo = idx + 1;
    if (/^\s*---\s*$/.test(line)) {
      flushDoc(lineNo - 1);
      docStartLine = lineNo + 1;
    } else {
      currentDocLines.push({ lineNo, text: line });
    }
  });
  flushDoc(total);

  let apiVersion = documents[0]?.apiVersion ?? 'apps/v1';
  let kind = documents[0]?.kind ?? 'Deployment';
  let name = documents[0]?.name ?? 'workload';
  let namespace = documents[0]?.namespace ?? 'default';

  // Prefer primary workload/networking resource name when multi-doc stack starts with ConfigMap
  if (documents.length > 1) {
    const primaryDoc =
      documents.find((d) =>
        ['Deployment', 'StatefulSet', 'DaemonSet', 'Ingress', 'Service', 'Release'].includes(d.kind)
      ) ?? documents[0];
    kind = primaryDoc.kind;
    apiVersion = primaryDoc.apiVersion;
    name = primaryDoc.name;
    namespace = primaryDoc.namespace;
  }

  let replicas = 3;
  let image = 'ghcr.io/app/service:v1.0.0';
  let repo = '';
  let tag = '';
  let port = 8080;
  let targetPort = 8080;
  let host = 'api.example.com';
  let serviceType = 'ClusterIP';
  let storageSize = '50Gi';
  let storageClass = 'standard';
  let schedule = '0 2 * * *';
  let strategy = 'RollingUpdate';
  let minReplicas = 2;
  let maxReplicas = 10;
  let targetCpu = 70;
  let currentRevision = 3;
  let targetRevision = 2;
  let gracePeriodSeconds = 30;
  let foundReplicas = false;
  const containerNames: string[] = [];
  const configMapRefs: string[] = [];
  const secretRefs: string[] = [];
  const pvcRefs: string[] = [];
  let inContainers = false;
  let containersIndent = -1;
  let lastRefKind: '' | 'cm' | 'secret' | 'pvc' = '';

  const pushUnique = (arr: string[], val: string) => {
    const clean = stripQuotes(val).trim();
    if (clean && !arr.includes(clean)) arr.push(clean);
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed === '---') {
      if (trimmed === '---') {
        inContainers = false;
        containersIndent = -1;
        lastRefKind = '';
      }
      continue;
    }

    const indent = line.search(/\S/);
    if (inContainers && indent <= containersIndent && !trimmed.startsWith('-')) {
      inContainers = false;
      containersIndent = -1;
    }

    if (/^containers:\s*$/.test(trimmed)) {
      inContainers = true;
      containersIndent = indent;
      lastRefKind = '';
      continue;
    }

    if (inContainers) {
      const cNameMatch = trimmed.match(/^-\s*name:\s*(.+)$/);
      if (cNameMatch && indent >= containersIndent) {
        pushUnique(containerNames, cNameMatch[1]);
        continue;
      }
    }

    if (/^configMapRef:\s*$/.test(trimmed) || /^configMap:\s*$/.test(trimmed)) {
      lastRefKind = 'cm';
      continue;
    }
    if (/^secretRef:\s*$/.test(trimmed) || /^secret:\s*$/.test(trimmed) || /^secretKeyRef:\s*$/.test(trimmed)) {
      lastRefKind = 'secret';
      continue;
    }
    if (/^persistentVolumeClaim:\s*$/.test(trimmed)) {
      lastRefKind = 'pvc';
      continue;
    }
    const claimMatch = trimmed.match(/^claimName:\s*(.+)$/);
    if (claimMatch) {
      pushUnique(pvcRefs, claimMatch[1]);
      lastRefKind = '';
      continue;
    }
    const secretNameMatch = trimmed.match(/^secretName:\s*(.+)$/);
    if (secretNameMatch) {
      pushUnique(secretRefs, secretNameMatch[1]);
      lastRefKind = '';
      continue;
    }
    if (lastRefKind && /^name:\s*(.+)$/.test(trimmed)) {
      const val = trimmed.replace(/^name:\s*/, '');
      if (lastRefKind === 'cm') pushUnique(configMapRefs, val);
      if (lastRefKind === 'secret') pushUnique(secretRefs, val);
      if (lastRefKind === 'pvc') pushUnique(pvcRefs, val);
      lastRefKind = '';
      continue;
    }
    if (lastRefKind && !trimmed.startsWith('optional:')) {
      lastRefKind = '';
    }

    const repMatch = trimmed.match(/^(?:replicas|replicaCount|completions):\s*(.+)$/);
    if (repMatch && !foundReplicas) {
      const parsed = Number(stripQuotes(repMatch[1]));
      if (Number.isInteger(parsed) && parsed >= 0 && parsed <= 12) {
        replicas = parsed;
      } else {
        warnings.push('replicas / completions clamped safely between 0 and 12');
        replicas = Number.isFinite(parsed) ? Math.max(0, Math.min(12, Math.round(parsed))) : 3;
      }
      foundReplicas = true;
      continue;
    }

    const imgMatch = trimmed.match(/^image:\s*(.+)$/);
    if (imgMatch && !trimmed.startsWith('image: #')) {
      const v = stripQuotes(imgMatch[1]);
      if (v) image = v;
      continue;
    }

    const repoMatch = trimmed.match(/^repository:\s*(.+)$/);
    if (repoMatch) {
      repo = stripQuotes(repoMatch[1]);
      continue;
    }

    const tagMatch = trimmed.match(/^tag:\s*(.+)$/);
    if (tagMatch) {
      tag = stripQuotes(tagMatch[1]);
      continue;
    }

    const portMatch = trimmed.match(/^(?:-\s*containerPort|port|number):\s*(\d+)/);
    if (portMatch) {
      const p = Number(portMatch[1]);
      if (p > 0 && p <= 65535) port = p;
      continue;
    }

    const tPortMatch = trimmed.match(/^targetPort:\s*(\d+)/);
    if (tPortMatch) {
      targetPort = Number(tPortMatch[1]) || targetPort;
      continue;
    }

    const hostMatch = trimmed.match(/^(?:-\s*)?host:\s*(.+)$/);
    if (hostMatch) {
      host = stripQuotes(hostMatch[1]) || host;
      continue;
    }

    const hostnameItem = trimmed.match(/^-\s*["']?([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})["']?$/);
    if (hostnameItem && host === 'api.example.com') {
      host = hostnameItem[1];
      continue;
    }

    const typeMatch = trimmed.match(/^type:\s*(ClusterIP|NodePort|LoadBalancer|ExternalName|Opaque)/);
    if (typeMatch) {
      serviceType = typeMatch[1];
      continue;
    }

    const stratMatch = trimmed.match(/^type:\s*(RollingUpdate|Recreate)/);
    if (stratMatch) {
      strategy = stratMatch[1];
      continue;
    }

    const storMatch = trimmed.match(/^storage:\s*(.+)$/);
    if (storMatch) {
      storageSize = stripQuotes(storMatch[1]) || storageSize;
      continue;
    }

    const scMatch = trimmed.match(/^storageClassName:\s*(.+)$/);
    if (scMatch) {
      storageClass = stripQuotes(scMatch[1]) || storageClass;
      continue;
    }

    const schedMatch = trimmed.match(/^schedule:\s*(.+)$/);
    if (schedMatch) {
      schedule = stripQuotes(schedMatch[1]) || schedule;
      continue;
    }

    const minMatch = trimmed.match(/^minReplicas:\s*(\d+)/);
    if (minMatch) minReplicas = Math.max(1, Number(minMatch[1]));
    const maxMatch = trimmed.match(/^maxReplicas:\s*(\d+)/);
    if (maxMatch) maxReplicas = Math.max(minReplicas, Number(maxMatch[1]));
    const cpuMatch = trimmed.match(/^averageUtilization:\s*(\d+)/);
    if (cpuMatch) targetCpu = Math.max(10, Math.min(100, Number(cpuMatch[1])));

    const curRevMatch = trimmed.match(/(?:revision|currentRevision):\s*["']?(\d+)["']?/);
    if (curRevMatch) currentRevision = Math.max(2, Number(curRevMatch[1]));
    const tgtRevMatch = trimmed.match(/(?:to-revision|targetRevision):\s*["']?(\d+)["']?/);
    if (tgtRevMatch) targetRevision = Math.max(1, Number(tgtRevMatch[1]));

    const graceMatch = trimmed.match(/^terminationGracePeriodSeconds:\s*(\d+)/);
    if (graceMatch) gracePeriodSeconds = Math.max(0, Math.min(300, Number(graceMatch[1])));
  }

  if (documents.length === 0) {
    warnings.push('No valid YAML key/value fields detected yet');
  }

  if (repo) image = tag ? `${repo}:${tag}` : repo;
  const tagParts = image.split(':');
  const imageTag = tag || (tagParts.length > 1 ? tagParts[tagParts.length - 1] : 'latest');

  if (kind === 'HorizontalPodAutoscaler' && !foundReplicas) {
    replicas = maxReplicas;
  } else if ((kind === 'Pod' || kind === 'PersistentVolumeClaim') && !foundReplicas) {
    replicas = 1;
  }

  // Compute exact dynamic line ranges from user's YAML
  const apiLine = findLineIndex(lines, /^\s*apiVersion:/, 1);
  const kindLine = findLineIndex(lines, /^\s*kind:/, Math.min(2, total));
  const metaLine = findLineIndex(lines, /^\s*metadata:/, Math.min(3, total));
  const nsLine = findLineIndex(lines, /^\s*namespace:/, metaLine);
  const specPriLine = findLineIndex(
    lines,
    /^\s*(?:replicas|replicaCount|completions|schedule|storageClassName|type|ingressClassName|minReplicas|rules|releaseHistory):/,
    Math.min(6, total)
  );
  const specSecLine = findLineIndex(
    lines,
    /^\s*(?:strategy|terminationGracePeriodSeconds|finalizers|updateStrategy|podManagementPolicy|averageUtilization|accessModes|subjects|tls):/,
    specPriLine
  );
  const selectorLine = findLineIndex(
    lines,
    /^\s*(?:selector|podSelector|scaleTargetRef|serviceName|backend|storage|verbs):/,
    specPriLine
  );
  const payloadLine = findLineIndex(
    lines,
    /^\s*(?:image|repository|containerPort|port|data|stringData|resources|hooks):/,
    Math.min(total, specSecLine + 1)
  );

  const lineMap: YamlLineSections = {
    header: clampRange(Math.min(apiLine, kindLine), Math.max(apiLine, kindLine), total),
    metadata: clampRange(metaLine, Math.max(metaLine + 1, nsLine), total),
    specPrimary: clampRange(specPriLine, Math.min(total, specPriLine + 1), total),
    specSecondary: clampRange(specSecLine, Math.min(total, specSecLine + 2), total),
    selectorOrTarget: clampRange(selectorLine, Math.min(total, selectorLine + 2), total),
    payloadOrRules: clampRange(payloadLine, Math.min(total, payloadLine + 2), total),
  };

  const docKinds = new Set(documents.map((d) => d.kind.toLowerCase()));
  const serviceDoc = documents.find((d) => d.kind.toLowerCase() === 'service');
  const hasServiceDoc = Boolean(serviceDoc);
  const hasIngressDoc = docKinds.has('ingress') || docKinds.has('httproute');
  const hasHpaDoc = docKinds.has('horizontalpodautoscaler') || docKinds.has('hpa');
  const hasNetPolDoc = docKinds.has('networkpolicy');
  const hasConfigMapDoc = docKinds.has('configmap');
  const hasSecretDoc = docKinds.has('secret');
  const hasPvcDoc = docKinds.has('persistentvolumeclaim') || docKinds.has('pvc');
  const hasRbacDoc =
    docKinds.has('role') ||
    docKinds.has('rolebinding') ||
    docKinds.has('clusterrole') ||
    docKinds.has('clusterrolebinding');

  return {
    apiVersion,
    kind,
    name,
    namespace,
    replicas,
    image,
    imageTag,
    port,
    targetPort,
    host,
    serviceType,
    storageSize,
    storageClass,
    schedule,
    strategy,
    minReplicas,
    maxReplicas,
    targetCpu,
    currentRevision,
    targetRevision: Math.min(targetRevision, currentRevision - 1) || 1,
    gracePeriodSeconds,
    containerNames,
    configMapRefs,
    secretRefs,
    pvcRefs,
    hasServiceDoc,
    hasIngressDoc,
    hasHpaDoc,
    hasNetPolDoc,
    hasConfigMapDoc,
    hasSecretDoc,
    hasPvcDoc,
    hasRbacDoc,
    serviceName: serviceDoc?.name ?? null,
    ingressHost: hasIngressDoc ? host : null,
    documents,
    lines,
    lineMap,
    parseWarnings: warnings,
  };
}

/**
 * Generates the live Kubernetes architecture graph directly from the parsed YAML manifest.
 * Every replica change, sidecar, Service, Ingress, ConfigMap, Secret, PVC, HPA, or NetPol
 * added or removed in the YAML immediately morphs the isometric nodes and edges.
 */
export function buildLiveArchitectureGraph(
  m: ParsedYamlManifest,
  phase: 'reconcile' | 'activate' | 'converged',
  commandId: K8sCommandId
): { nodes: SceneNode[]; edges: SceneEdge[] } {
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];

  const isDelete = commandId === 'delete';
  const isConverged = phase === 'converged';
  const isStateful = m.kind.toLowerCase() === 'statefulset';
  const isSingleKindOnly =
    m.documents.length <= 1 &&
    [
      'configmap',
      'secret',
      'persistentvolumeclaim',
      'pvc',
      'role',
      'rolebinding',
      'clusterrole',
      'clusterrolebinding',
      'poddisruptionbudget',
      'resourcequota',
    ].includes(m.kind.toLowerCase());

  // Entry/routing left column
  const showIngress = m.hasIngressDoc;
  const showService = m.hasServiceDoc;
  const showNetPol = m.hasNetPolDoc;
  const showHpa = m.hasHpaDoc;
  const showConfigMap = m.hasConfigMapDoc || m.configMapRefs.length > 0;
  const showSecret = m.hasSecretDoc || m.secretRefs.length > 0;
  const showPvc = m.hasPvcDoc || m.pvcRefs.length > 0 || isStateful;
  const showRbac = m.hasRbacDoc;

  const hasRightDeps = showConfigMap || showSecret || showPvc || showRbac;
  const actualCount = Math.max(0, m.replicas);
  const renderedPods = actualCount === 0 ? 1 : actualCount <= 4 ? actualCount : 4;
  const useTwoColPods = renderedPods >= 3;

  // Generous horizontal spacing so every node cube + label + badge breathes cleanly
  const ingressX = showService ? 70 : 185;
  const routerX = showIngress && showService ? 260 : 190;
  const workloadX = useTwoColPods
    ? showIngress || showService
      ? 545
      : 495
    : showIngress || showService
    ? hasRightDeps
      ? 490
      : 525
    : 460;
  const depsX = useTwoColPods ? 840 : 755;

  let entryTargetId = '';

  // For pure standalone resource manifests (single ConfigMap/Secret/PVC/RBAC), keep focus on that object + consumers
  if (isSingleKindOnly) {
    const resourceAccent: SceneNode['accent'] = isDelete
      ? 'alert'
      : isConverged
      ? 'confirm'
      : 'plum';
    nodes.push({
      id: 'apiserver',
      label: 'kube-apiserver',
      sublabel: `ns/${m.namespace}`,
      x: 165,
      y: 225,
      shape: 'hex',
      accent: isConverged ? 'confirm' : 'tangerine',
    });
    nodes.push({
      id: 'live-primary',
      label: `${m.kind}`,
      sublabel: m.name,
      x: 410,
      y: 225,
      shape: m.kind.toLowerCase().includes('claim') || m.kind.toLowerCase() === 'pvc' ? 'storage' : 'platform',
      accent: resourceAccent,
      highlighted: !isConverged || isDelete,
      status: isDelete ? 'alert' : isConverged ? 'confirm' : undefined,
      statusLabel: isDelete
        ? 'Terminating'
        : m.kind.toLowerCase().includes('claim')
        ? `${m.storageSize} Bound`
        : isConverged
        ? 'Synced'
        : 'Applying',
    });
    nodes.push({
      id: 'consumer-pod',
      label: 'Target Pod',
      sublabel: m.kind.toLowerCase().includes('role') ? 'RBAC Subject' : 'Mounted / Bound',
      x: 650,
      y: 225,
      shape: 'pod',
      accent: isDelete ? 'alert' : isConverged ? 'confirm' : 'marigold',
      highlighted: isConverged,
    });
    edges.push({
      id: 'e-api-res',
      from: 'apiserver',
      to: 'live-primary',
      label: isDelete ? 'DELETE' : 'Sync',
      kind: isDelete ? 'alert' : isConverged ? 'confirm' : 'control',
      animated: true,
    });
    edges.push({
      id: 'e-res-pod',
      from: 'live-primary',
      to: 'consumer-pod',
      label: m.kind.toLowerCase().includes('claim') ? m.storageSize : m.kind.toLowerCase().includes('role') ? 'AuthZ' : 'Inject',
      kind: isDelete ? 'dashed' : isConverged ? 'confirm' : 'data',
      animated: !isDelete,
    });
    return { nodes, edges };
  }

  // Build Traffic / Entry nodes from YAML
  if (showIngress) {
    nodes.push({
      id: 'live-ingress',
      label: 'Ingress',
      sublabel: m.ingressHost ?? m.host,
      x: ingressX,
      y: 250,
      shape: 'cloud',
      accent: isDelete ? 'alert' : isConverged ? 'confirm' : 'orchid',
      highlighted: phase === 'activate',
      status: isDelete ? 'alert' : isConverged ? 'confirm' : undefined,
      statusLabel: isDelete ? 'Draining' : isConverged ? 'TLS Live' : undefined,
    });
    entryTargetId = 'live-ingress';
  }

  if (showService) {
    nodes.push({
      id: 'live-service',
      label: m.serviceName ?? 'Service',
      sublabel: `${m.serviceType} :${m.port}`,
      x: routerX,
      y: 250,
      shape: 'hex',
      accent: isDelete ? 'alert' : isConverged ? 'confirm' : 'tangerine',
      highlighted: phase === 'activate',
      status: isDelete ? 'alert' : isConverged ? 'confirm' : undefined,
      statusLabel: isDelete ? 'Detached' : isConverged ? `:${m.port}→:${m.targetPort}` : undefined,
    });
    if (showIngress) {
      edges.push({
        id: 'e-ing-svc',
        from: 'live-ingress',
        to: 'live-service',
        label: `:${m.port}`,
        kind: isDelete ? 'dashed' : isConverged ? 'confirm' : 'data',
        animated: !isDelete,
      });
    }
    entryTargetId = 'live-service';
  }

  if (!showIngress && !showService) {
    nodes.push({
      id: 'live-ctrl',
      label:
        m.kind.toLowerCase() === 'deployment'
          ? 'ReplicaSet Ctrl'
          : m.kind.toLowerCase() === 'statefulset'
          ? 'StatefulSet Ctrl'
          : m.kind.toLowerCase() === 'daemonset'
          ? 'DaemonSet Ctrl'
          : m.kind.toLowerCase() === 'job'
          ? 'Batch Job Ctrl'
          : m.kind.toLowerCase() === 'cronjob'
          ? 'CronJob Ctrl'
          : `${m.kind} Ctrl`,
      sublabel: `Desired: ${m.replicas}`,
      x: 190,
      y: 250,
      shape: 'tower',
      accent: isDelete ? 'alert' : isConverged ? 'confirm' : 'saffron',
      highlighted: phase === 'reconcile',
      status: actualCount === 0 ? undefined : isDelete ? 'alert' : isConverged ? 'confirm' : undefined,
      statusLabel:
        actualCount === 0
          ? '0/0 Ready'
          : isDelete
          ? 'Terminating'
          : isConverged
          ? `${actualCount}/${actualCount} Ready`
          : undefined,
    });
    entryTargetId = 'live-ctrl';
  }

  // Optional HPA placed high above workload column with generous clearance
  if (showHpa) {
    nodes.push({
      id: 'live-hpa',
      label: 'HPA',
      sublabel: `${m.minReplicas}–${m.maxReplicas} · ${m.targetCpu}% CPU`,
      x: workloadX,
      y: -6,
      shape: 'tower',
      accent: 'marigold',
    });
  }

  // Optional NetworkPolicy below entry/router with clean clearance
  if (showNetPol) {
    nodes.push({
      id: 'live-netpol',
      label: 'NetworkPolicy',
      sublabel: `eBPF :${m.port}`,
      x: showService ? routerX : 190,
      y: 445,
      shape: 'kernel',
      accent: 'plum',
      statusLabel: 'Enforced',
    });
  }

  // Build ACTUAL Pod/instance nodes dynamically from `replicas` & `containerNames`
  const podIds: string[] = [];
  const sidecarCount = Math.max(0, m.containerNames.length - 1);
  const containerSummary =
    m.containerNames.length > 1
      ? `${m.containerNames.slice(0, 2).join(' + ')}${m.containerNames.length > 2 ? ` +${m.containerNames.length - 2}` : ''}`
      : m.imageTag;

  // Non-overlapping coordinates per Pod count
  const getPodPos = (i: number): { x: number; y: number } => {
    if (renderedPods === 1) {
      return { x: workloadX, y: showHpa ? 265 : 250 };
    }
    if (renderedPods === 2) {
      const yTop = showHpa ? 195 : 135;
      const yBot = showHpa ? 375 : 345;
      return { x: workloadX, y: i === 0 ? yTop : yBot };
    }
    if (renderedPods === 3) {
      // Wide triangle/staggered triad: top-left, top-right, bottom-center — huge breathing room!
      const coords = [
        { x: workloadX - 88, y: showHpa ? 185 : 145 },
        { x: workloadX + 88, y: showHpa ? 185 : 145 },
        { x: workloadX, y: showHpa ? 360 : 345 },
      ];
      return coords[i] ?? coords[2];
    }
    // 4 Pods (or 3 Pods + "+N More Pods"): clean 2x2 grid with 180px horizontal & 175px vertical spacing
    const colX = i % 2 === 0 ? workloadX - 92 : workloadX + 92;
    const rowY = i < 2 ? (showHpa ? 190 : 155) : showHpa ? 368 : 340;
    return { x: colX, y: rowY };
  };

  for (let i = 0; i < renderedPods; i += 1) {
    const isZero = actualCount === 0;
    const isOverflowBucket = actualCount > 4 && i === renderedPods - 1;
    const remaining = actualCount - 3;
    const podId = isZero
      ? 'live-pod-zero'
      : isOverflowBucket
      ? 'live-pod-more'
      : `live-pod-${i}`;
    const pos = getPodPos(i);
    const shortName = m.name.length > 12 ? m.name.slice(0, 12) : m.name;

    const podLabel = isZero
      ? `${shortName} (0)`
      : isOverflowBucket
      ? `+${remaining} More Pods`
      : isStateful
      ? `${shortName}-${i}`
      : `${shortName} #${i + 1}`;

    const podSub = isZero
      ? 'Scaled to Zero'
      : isOverflowBucket
      ? `${actualCount} Total · ${m.imageTag}`
      : sidecarCount > 0
      ? containerSummary
      : `${m.imageTag} :${m.port}`;

    // Show Ready pill ONLY on the bottom-most Pod (plenty of clear canvas below it!)
    const isBadgeOwner = i === renderedPods - 1 && !isZero;

    nodes.push({
      id: podId,
      label: podLabel,
      sublabel: podSub,
      x: pos.x,
      y: pos.y,
      shape: isStateful ? 'storage' : 'pod',
      accent: isZero
        ? 'cream'
        : isDelete
        ? 'alert'
        : isConverged
        ? 'confirm'
        : phase === 'activate'
        ? 'tangerine'
        : 'marigold',
      dimmed: isZero,
      highlighted: !isZero && (phase === 'activate' || (isConverged && i === 0)),
      status: isZero ? undefined : isDelete ? 'alert' : isConverged ? 'confirm' : undefined,
      statusLabel: isBadgeOwner
        ? isDelete
          ? 'Terminating'
          : isConverged
          ? `${actualCount}/${actualCount} Ready`
          : sidecarCount > 0
          ? `${m.containerNames.length} Containers`
          : 'Booting'
        : undefined,
    });
    podIds.push(podId);

    if (entryTargetId) {
      edges.push({
        id: `e-entry-${podId}`,
        from: entryTargetId,
        to: podId,
        label: i === 0 ? (showService ? `:${m.targetPort}` : isDelete ? 'Drain' : 'Reconcile') : undefined,
        kind: isZero
          ? 'dashed'
          : isDelete
          ? 'alert'
          : isConverged
          ? 'confirm'
          : 'data',
        animated: !isZero,
      });
    }
  }

  if (showHpa && podIds[0]) {
    edges.push({
      id: 'e-hpa-pods',
      from: 'live-hpa',
      to: podIds[0],
      kind: 'control',
      animated: true,
    });
  }

  if (showNetPol && podIds[podIds.length - 1]) {
    edges.push({
      id: 'e-np-pods',
      from: 'live-netpol',
      to: podIds[podIds.length - 1],
      label: 'filter',
      kind: 'dashed',
    });
  }

  // Right-hand Dependency Column (ONLY nodes present in the YAML!)
  const deps: Array<{
    id: string;
    label: string;
    sublabel: string;
    shape: SceneNode['shape'];
    accent: SceneNode['accent'];
    edgeLabel: string;
  }> = [];

  if (showConfigMap) {
    deps.push({
      id: 'live-configmap',
      label: 'ConfigMap',
      sublabel: m.configMapRefs[0] ?? `${m.name}-config`,
      shape: 'platform',
      accent: isDelete ? 'alert' : 'saffron',
      edgeLabel: 'env/cfg',
    });
  }
  if (showSecret) {
    deps.push({
      id: 'live-secret',
      label: 'Secret',
      sublabel: m.secretRefs[0] ?? `${m.name}-secret`,
      shape: 'hex',
      accent: isDelete ? 'alert' : 'orchid',
      edgeLabel: 'tmpfs',
    });
  }
  if (showPvc) {
    deps.push({
      id: 'live-pvc',
      label: `PVC (${m.storageSize})`,
      sublabel: m.pvcRefs[0] ?? m.storageClass,
      shape: 'storage',
      accent: isDelete ? 'alert' : 'plum',
      edgeLabel: 'mount',
    });
  }
  if (showRbac) {
    deps.push({
      id: 'live-rbac',
      label: 'RBAC Policy',
      sublabel: `ns/${m.namespace}`,
      shape: 'hex',
      accent: 'tangerine',
      edgeLabel: 'AuthZ',
    });
  }

  const depAnchorPod = useTwoColPods ? podIds[1] ?? podIds[0] : podIds[Math.floor(podIds.length / 2)] ?? podIds[0];

  deps.forEach((dep, idx) => {
    const depY =
      deps.length === 1
        ? 250
        : deps.length === 2
        ? idx === 0
          ? 165
          : 345
        : Math.round(95 + idx * ((415 - 95) / Math.max(1, deps.length - 1)));
    nodes.push({
      id: dep.id,
      label: dep.label,
      sublabel: dep.sublabel,
      x: depsX,
      y: depY,
      shape: dep.shape,
      accent: isConverged && !isDelete ? 'confirm' : dep.accent,
      status: isDelete ? 'alert' : isConverged ? 'confirm' : undefined,
      statusLabel: isConverged && !isDelete ? 'Mounted' : undefined,
    });
    if (depAnchorPod) {
      edges.push({
        id: `e-pod-${dep.id}`,
        from: depAnchorPod,
        to: dep.id,
        label: dep.edgeLabel,
        kind: isDelete ? 'dashed' : isConverged ? 'confirm' : 'control',
        animated: !isDelete && (phase === 'activate' || isConverged),
      });
    }
  });

  return { nodes, edges };
}

export type YamlQuickAction =
  | 'add-replica'
  | 'remove-replica'
  | 'add-sidecar'
  | 'add-service'
  | 'add-ingress'
  | 'add-pvc'
  | 'add-configmap'
  | 'add-hpa';

/** Cleanly mutates any Kubernetes YAML manifest so users can grow the live architecture in 1 click or by typing */
export function applyYamlQuickAction(rawYaml: string, action: YamlQuickAction): string {
  const m = parseEditableYaml(rawYaml);
  const cleanName = m.name || 'app';
  const ns = m.namespace || 'prod';
  const trimmed = rawYaml.replace(/\s+$/, '');

  if (action === 'add-replica' || action === 'remove-replica') {
    const delta = action === 'add-replica' ? 1 : -1;
    const nextCount = Math.max(0, Math.min(12, m.replicas + delta));
    if (/^(\s*(?:replicas|replicaCount|completions):\s*)(\d+)/m.test(rawYaml)) {
      return rawYaml.replace(
        /^(\s*(?:replicas|replicaCount|completions):\s*)(\d+)/m,
        `$1${nextCount}`
      );
    }
    if (/^spec:\s*$/m.test(rawYaml)) {
      return rawYaml.replace(/^spec:\s*$/m, `spec:\n  replicas: ${nextCount}`);
    }
    return `${trimmed}\nspec:\n  replicas: ${nextCount}\n`;
  }

  if (action === 'add-sidecar') {
    if (m.containerNames.includes('metrics-sidecar')) return rawYaml;
    const lines = rawYaml.split('\n');
    const containersIdx = lines.findIndex((line) => /^\s*containers:\s*$/.test(line));
    if (containersIdx === -1) return `${trimmed}\n`;
    const containerKeyIndent = lines[containersIdx].match(/^(\s*)/)?.[1] ?? '';
    let itemIndent = `${containerKeyIndent}  `;
    for (let i = containersIdx + 1; i < lines.length; i += 1) {
      const itemMatch = lines[i].match(/^(\s*)-\s+/);
      if (itemMatch) {
        itemIndent = itemMatch[1];
        break;
      }
      if (lines[i].trim() !== '' && (lines[i].match(/^(\s*)/)?.[1].length ?? 0) <= containerKeyIndent.length) {
        break;
      }
    }
    const propIndent = `${itemIndent}  `;
    const subItemIndent = `${propIndent}  `;
    const sidecarLines = [
      `${itemIndent}- name: metrics-sidecar`,
      `${propIndent}image: prom/node-exporter:v1.8.2`,
      `${propIndent}ports:`,
      `${subItemIndent}- containerPort: 9100`,
    ];
    lines.splice(containersIdx + 1, 0, ...sidecarLines);
    return lines.join('\n');
  }

  if (action === 'add-service') {
    if (m.hasServiceDoc) return rawYaml;
    return `${trimmed}\n---\napiVersion: v1\nkind: Service\nmetadata:\n  name: ${cleanName}-svc\n  namespace: ${ns}\nspec:\n  type: ClusterIP\n  selector:\n    app: ${cleanName}\n  ports:\n    - port: 80\n      targetPort: ${m.port || 8080}\n`;
  }

  if (action === 'add-ingress') {
    if (m.hasIngressDoc) return rawYaml;
    return `${trimmed}\n---\napiVersion: networking.k8s.io/v1\nkind: Ingress\nmetadata:\n  name: ${cleanName}-ing\n  namespace: ${ns}\nspec:\n  rules:\n    - host: ${cleanName}.example.com\n      http:\n        paths:\n          - path: /\n            pathType: Prefix\n            backend:\n              service:\n                name: ${m.serviceName ?? `${cleanName}-svc`}\n                port:\n                  number: 80\n`;
  }

  if (action === 'add-pvc') {
    if (m.hasPvcDoc) return rawYaml;
    return `${trimmed}\n---\napiVersion: v1\nkind: PersistentVolumeClaim\nmetadata:\n  name: ${cleanName}-data\n  namespace: ${ns}\nspec:\n  accessModes:\n    - ReadWriteOnce\n  storageClassName: gp3\n  resources:\n    requests:\n      storage: 20Gi\n`;
  }

  if (action === 'add-configmap') {
    if (m.hasConfigMapDoc) return rawYaml;
    return `${trimmed}\n---\napiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: ${cleanName}-config\n  namespace: ${ns}\ndata:\n  LOG_LEVEL: info\n  APP_ENV: ${ns}\n`;
  }

  if (action === 'add-hpa') {
    if (m.hasHpaDoc) return rawYaml;
    return `${trimmed}\n---\napiVersion: autoscaling/v2\nkind: HorizontalPodAutoscaler\nmetadata:\n  name: ${cleanName}-hpa\n  namespace: ${ns}\nspec:\n  scaleTargetRef:\n    apiVersion: ${m.apiVersion}\n    kind: ${m.kind}\n    name: ${cleanName}\n  minReplicas: ${Math.max(1, m.replicas)}\n  maxReplicas: ${Math.max(4, m.replicas + 3)}\n  metrics:\n    - type: Resource\n      resource:\n        name: cpu\n        target:\n          type: Utilization\n          averageUtilization: 70\n`;
  }

  return rawYaml;
}

function getKindProfile(m: ParsedYamlManifest): {
  plural: string;
  controllerName: string;
  controllerSub: string;
  targetShape: SceneNode['shape'];
  targetLabel: string;
  targetSub: string;
  finalMetricLabel: string;
  finalMetricVal: string;
} {
  const k = m.kind.toLowerCase();
  const isMulti = m.documents.length > 1;
  if (isMulti) {
    const kindsSummary = m.documents.map((d) => d.kind).slice(0, 3).join(' + ');
    return {
      plural: 'resources',
      controllerName: 'Multi-Doc Graph',
      controllerSub: `${m.documents.length} Manifests Synced`,
      targetShape: 'platform',
      targetLabel: kindsSummary,
      targetSub: `ns/${m.namespace}`,
      finalMetricLabel: 'Stack Objects',
      finalMetricVal: `${m.documents.length} Active`,
    };
  }
  switch (k) {
    case 'service':
      return {
        plural: 'services',
        controllerName: 'EndpointSlice Ctrl',
        controllerSub: 'Syncing Backend IPs',
        targetShape: 'platform',
        targetLabel: `kube-proxy (${m.serviceType})`,
        targetSub: `Port ${m.port} → ${m.targetPort}`,
        finalMetricLabel: 'VIP Route',
        finalMetricVal: `:${m.port} → :${m.targetPort}`,
      };
    case 'ingress':
      return {
        plural: 'ingresses',
        controllerName: 'Ingress Controller',
        controllerSub: `Host ${m.host}`,
        targetShape: 'cloud',
        targetLabel: 'L7 Proxy + TLS',
        targetSub: `Routes → :${m.port}`,
        finalMetricLabel: 'Ingress Host',
        finalMetricVal: m.host,
      };
    case 'statefulset':
      return {
        plural: 'statefulsets',
        controllerName: 'StatefulSet Ctrl',
        controllerSub: 'Ordered Index + DNS',
        targetShape: 'storage',
        targetLabel: `${m.name}-0..${Math.max(0, m.replicas - 1)}`,
        targetSub: `${m.storageSize} PVC per Pod`,
        finalMetricLabel: 'Ordered Pods',
        finalMetricVal: `${m.replicas}/${m.replicas} Bound`,
      };
    case 'daemonset':
      return {
        plural: 'daemonsets',
        controllerName: 'DaemonSet Ctrl',
        controllerSub: '1 Pod / Worker Node',
        targetShape: 'platform',
        targetLabel: 'Every Worker Node',
        targetSub: m.imageTag,
        finalMetricLabel: 'Node Coverage',
        finalMetricVal: '100% Nodes',
      };
    case 'job':
      return {
        plural: 'jobs',
        controllerName: 'Batch Job Ctrl',
        controllerSub: `Completions: ${m.replicas}`,
        targetShape: 'pod',
        targetLabel: 'Batch Worker Pod',
        targetSub: 'Exit 0 · Succeeded',
        finalMetricLabel: 'Completions',
        finalMetricVal: `${m.replicas}/${m.replicas} Done`,
      };
    case 'cronjob':
      return {
        plural: 'cronjobs',
        controllerName: 'CronJob Ctrl',
        controllerSub: m.schedule,
        targetShape: 'pod',
        targetLabel: 'Scheduled Job Pod',
        targetSub: `Next Tick ${m.schedule}`,
        finalMetricLabel: 'Schedule',
        finalMetricVal: m.schedule,
      };
    case 'configmap':
      return {
        plural: 'configmaps',
        controllerName: 'kubelet Sync Loop',
        controllerSub: 'Projecting Keys',
        targetShape: 'platform',
        targetLabel: 'Pod Env & tmpfs Vol',
        targetSub: `Mounted in ${m.namespace}`,
        finalMetricLabel: 'Config State',
        finalMetricVal: 'Mounted Live',
      };
    case 'secret':
      return {
        plural: 'secrets',
        controllerName: 'KMS + RBAC Guard',
        controllerSub: 'Encrypted-at-Rest',
        targetShape: 'platform',
        targetLabel: 'RAM-Only tmpfs',
        targetSub: 'Zero Disk Write',
        finalMetricLabel: 'Encryption',
        finalMetricVal: 'AES-CBC / KMS',
      };
    case 'persistentvolumeclaim':
    case 'pvc':
      return {
        plural: 'persistentvolumeclaims',
        controllerName: 'CSI Provisioner',
        controllerSub: m.storageClass,
        targetShape: 'storage',
        targetLabel: `PV Volume (${m.storageSize})`,
        targetSub: 'NodePublishVolume',
        finalMetricLabel: 'Volume',
        finalMetricVal: `${m.storageSize} Bound`,
      };
    case 'horizontalpodautoscaler':
    case 'hpa':
      return {
        plural: 'horizontalpodautoscalers',
        controllerName: 'HPA + Metrics Srv',
        controllerSub: `Target CPU ${m.targetCpu}%`,
        targetShape: 'pod',
        targetLabel: `${m.minReplicas}–${m.maxReplicas} Pod Pool`,
        targetSub: 'PATCH /scale Live',
        finalMetricLabel: 'Bounds',
        finalMetricVal: `${m.minReplicas}..${m.maxReplicas} Pods`,
      };
    case 'networkpolicy':
      return {
        plural: 'networkpolicies',
        controllerName: 'CNI Policy Engine',
        controllerSub: 'Cilium / Calico',
        targetShape: 'kernel',
        targetLabel: 'eBPF Node Firewall',
        targetSub: `Port ${m.port} Enforced`,
        finalMetricLabel: 'Zero-Trust',
        finalMetricVal: 'eBPF Enforced',
      };
    case 'role':
    case 'rolebinding':
    case 'clusterrole':
    case 'clusterrolebinding':
      return {
        plural: 'roles',
        controllerName: 'RBAC Authorizer',
        controllerSub: 'Token & Rule Graph',
        targetShape: 'hex',
        targetLabel: 'Subject Policy Gate',
        targetSub: `ns/${m.namespace}`,
        finalMetricLabel: 'RBAC Status',
        finalMetricVal: 'Enforced in API',
      };
    case 'poddisruptionbudget':
      return {
        plural: 'poddisruptionbudgets',
        controllerName: 'Eviction Guard',
        controllerSub: 'Drain Quorum Gate',
        targetShape: 'hex',
        targetLabel: 'Disruption Policy',
        targetSub: `ns/${m.namespace}`,
        finalMetricLabel: 'Availability',
        finalMetricVal: 'Protected',
      };
    case 'resourcequota':
      return {
        plural: 'resourcequotas',
        controllerName: 'Quota Admission',
        controllerSub: 'Hard CPU/Mem Caps',
        targetShape: 'platform',
        targetLabel: 'Namespace Cap',
        targetSub: `ns/${m.namespace}`,
        finalMetricLabel: 'Quota Check',
        finalMetricVal: 'Enforced',
      };
    case 'httproute':
      return {
        plural: 'httproutes',
        controllerName: 'Gateway Controller',
        controllerSub: 'Canary Weight Split',
        targetShape: 'cloud',
        targetLabel: 'L7 Gateway Route',
        targetSub: `90% v1 / 10% v2`,
        finalMetricLabel: 'Route Host',
        finalMetricVal: m.host,
      };
    case 'release':
      return {
        plural: 'secrets (helm)',
        controllerName: 'Helm v3 Diff Engine',
        controllerSub: `Rev ${m.currentRevision} → v${m.targetRevision}`,
        targetShape: 'pod',
        targetLabel: `Chart ${m.name}`,
        targetSub: `${m.replicas} Pods (${m.imageTag})`,
        finalMetricLabel: 'Release Rev',
        finalMetricVal: `v${m.currentRevision + 1} Deployed`,
      };
    case 'pod':
      return {
        plural: 'pods',
        controllerName: 'kube-scheduler',
        controllerSub: 'Score & Bind Node',
        targetShape: 'pod',
        targetLabel: m.name,
        targetSub: m.imageTag,
        finalMetricLabel: 'Pod Phase',
        finalMetricVal: 'Running 1/1',
      };
    case 'deployment':
      return {
        plural: 'deployments',
        controllerName: 'Deployment + RS Ctrl',
        controllerSub: `${m.strategy} (${m.replicas})`,
        targetShape: 'pod',
        targetLabel: `${m.replicas} Ready Pods`,
        targetSub: m.imageTag,
        finalMetricLabel: 'Replicas',
        finalMetricVal: `${m.replicas}/${m.replicas} Ready`,
      };
    default:
      return {
        plural: `${k}s`,
        controllerName: `${m.kind} Operator`,
        controllerSub: 'Custom CRD Loop',
        targetShape: 'pod',
        targetLabel: `${m.kind} Child State`,
        targetSub: `ns/${m.namespace}`,
        finalMetricLabel: 'CRD Status',
        finalMetricVal: 'Reconciled',
      };
  }
}

export function buildCommandTrace(
  commandId: K8sCommandId,
  rawYaml: string,
  fileName = 'manifest.yaml'
): CommandTracePlan {
  const m = parseEditableYaml(rawYaml);
  const p = getKindProfile(m);
  const targetSlug = `${m.namespace}/${m.name}`;
  const isMulti = m.documents.length > 1;
  const multiBadge = isMulti ? `${m.documents.length} Docs` : m.kind;

  // Dynamic CLI command tailored to BOTH the chosen command and the parsed YAML kind
  let cliCommand = `kubectl apply -f ${fileName} -n ${m.namespace}`;
  if (commandId === 'create') {
    cliCommand = `kubectl create -f ${fileName} -n ${m.namespace}`;
  } else if (commandId === 'rollback') {
    cliCommand =
      m.kind === 'Release'
        ? `helm rollback ${m.name} ${m.targetRevision} -n ${m.namespace}`
        : `kubectl rollout undo ${m.kind.toLowerCase()}/${m.name} --to-revision=${m.targetRevision} -n ${m.namespace}`;
  } else if (commandId === 'helm-rollback') {
    cliCommand = `helm rollback ${m.name} ${m.targetRevision} -n ${m.namespace}`;
  } else if (commandId === 'delete') {
    cliCommand = `kubectl delete -f ${fileName} -n ${m.namespace}`;
  } else if (commandId === 'scale') {
    cliCommand = `kubectl scale ${m.kind.toLowerCase()}/${m.name} --replicas=${m.replicas} -n ${m.namespace}`;
  } else if (commandId === 'replace') {
    cliCommand = `kubectl replace --force -f ${fileName} -n ${m.namespace}`;
  }

  // Canonical isometric node helpers (spaced generously so callouts & edge labels never collide)
  const cliNode = (opts: Partial<SceneNode> = {}): SceneNode => ({
    id: 'cli',
    label: commandId === 'helm-rollback' ? 'Helm v3 CLI' : 'kubectl CLI',
    sublabel: multiBadge,
    x: 115,
    y: 230,
    shape: 'hex',
    accent: 'marigold',
    ...opts,
  });

  const apiNode = (opts: Partial<SceneNode> = {}): SceneNode => ({
    id: 'apiserver',
    label: 'kube-apiserver',
    sublabel: 'TLS · RBAC · Webhook',
    x: 315,
    y: 145,
    shape: 'hex',
    accent: 'tangerine',
    ...opts,
  });

  const etcdNode = (opts: Partial<SceneNode> = {}): SceneNode => ({
    id: 'etcd',
    label: 'etcd Store',
    sublabel: 'Raft Quorum Log',
    x: 315,
    y: 325,
    shape: 'storage',
    accent: 'plum',
    ...opts,
  });

  const ctrlNode = (opts: Partial<SceneNode> = {}): SceneNode => ({
    id: 'controller',
    label: p.controllerName,
    sublabel: p.controllerSub,
    x: 565,
    y: 140,
    shape: 'tower',
    accent: 'saffron',
    ...opts,
  });

  const nodeWorker = (opts: Partial<SceneNode> = {}): SceneNode => ({
    id: 'kubelet',
    label: 'Worker + kubelet',
    sublabel: 'CRI · CNI Network',
    x: 565,
    y: 330,
    shape: 'platform',
    accent: 'cream',
    ...opts,
  });

  const workloadNode = (opts: Partial<SceneNode> = {}): SceneNode => ({
    id: 'workload',
    label: p.targetLabel,
    sublabel: p.targetSub,
    x: 745,
    y: 230,
    shape: p.targetShape,
    accent: 'orchid',
    ...opts,
  });

  // =========================================================================
  // 1. ROLLBACK FLOWS (kubectl rollout undo OR helm rollback)
  // =========================================================================
  if (commandId === 'rollback' || commandId === 'helm-rollback') {
    const isHelm = commandId === 'helm-rollback' || m.kind === 'Release';
    const nextRev = m.currentRevision + 1;
    const revLabel = isHelm ? `Release v${m.targetRevision}` : `Rev #${m.targetRevision}`;

    return {
      commandId,
      cliCommand,
      fileName,
      manifest: m,
      steps: [
        {
          id: 'rb-1',
          shortLabel: isHelm ? 'Read Secret' : 'Find Rev',
          title: isHelm
            ? `Helm Fetches Saved Release Secret v${m.targetRevision}`
            : `kubectl Inspects Saved ${m.kind} Revisions`,
          highlightLines: m.lineMap.metadata,
          lineNote: isHelm
            ? `Loading sh.helm.release.v1.${m.name}.v${m.targetRevision} from cluster`
            : `Querying previous ${m.kind} snapshot (#${m.targetRevision}) for ${m.name}`,
          backgroundSummary: isHelm
            ? `Helm v3 stores full rendered YAML history inside compressed cluster Secrets. The CLI fetches revision v${m.targetRevision} directly via kube-apiserver.`
            : `Kubernetes retains historical ReplicaSet / ControllerRevision snapshots in etcd. kubectl locates snapshot #${m.targetRevision} before modifying anything.`,
          apiCall: isHelm
            ? `GET /api/v1/namespaces/${m.namespace}/secrets/sh.helm.release.v1.${m.name}.v${m.targetRevision}`
            : `GET /apis/${m.apiVersion}/namespaces/${m.namespace}/replicasets?label=${m.name}`,
          nodes: [
            cliNode({ highlighted: true, status: 'confirm', statusLabel: `Target ${revLabel}` }),
            apiNode({ sublabel: 'Reads History', loadPercent: 25 }),
            etcdNode({ dimmed: true }),
          ],
          edges: [
            { id: 'e1', from: 'cli', to: 'apiserver', label: `Fetch ${revLabel}`, kind: 'control', animated: true },
            { id: 'e2', from: 'apiserver', to: 'etcd', label: 'Query History', kind: 'dashed' },
          ],
          metrics: [
            { label: 'Resource', value: targetSlug },
            { label: 'Target', value: revLabel, tone: 'accent' },
            { label: 'Phase', value: 'History Lookup' },
          ],
        },
        {
          id: 'rb-2',
          shortLabel: isHelm ? '3-Way Diff' : 'Restore Spec',
          title: isHelm
            ? 'Compute Multi-Resource Chart Diff & Patch API'
            : `Patch ${m.kind} Spec Back to ${revLabel}`,
          highlightLines: m.lineMap.specPrimary,
          lineNote: `Preparing rollback of ${m.kind} "${m.name}" to ${revLabel}`,
          backgroundSummary: isHelm
            ? `Helm computes a 3-way diff across all objects in the chart (ConfigMaps, Services, Deployments) and prepares to apply the restored v${m.targetRevision} templates.`
            : `API server validates and patches the live ${m.kind} template back to the clean snapshot from revision #${m.targetRevision}.`,
          apiCall: isHelm
            ? `helm 3-way diff: rev ${m.currentRevision} → target v${m.targetRevision}`
            : `PATCH /apis/${m.apiVersion}/namespaces/${m.namespace}/${p.plural}/${m.name}`,
          nodes: [
            cliNode(),
            apiNode({ highlighted: true, status: 'confirm', statusLabel: 'Patch Valid', callout: '3-Way Diff OK' }),
            etcdNode({ accent: 'plum' }),
          ],
          edges: [
            { id: 'e1', from: 'cli', to: 'apiserver', label: 'PATCH Spec', kind: 'data', animated: true },
            { id: 'e2', from: 'apiserver', to: 'etcd', label: 'Stage Write', kind: 'control', animated: true },
          ],
          metrics: [
            { label: 'Resource', value: targetSlug },
            { label: 'Current Rev', value: `v${m.currentRevision}`, tone: 'alert' },
            { label: 'Next Rev', value: `v${nextRev}`, tone: 'confirm' },
          ],
        },
        {
          id: 'rb-3',
          shortLabel: isHelm ? `Save v${nextRev}` : 'Bump etcd',
          title: isHelm
            ? `etcd Writes Immutable Audit Secret v${nextRev}`
            : `etcd Commits Promoted Revision #${nextRev}`,
          highlightLines: m.lineMap.specSecondary,
          lineNote: `Persisting rollback audit revision v${nextRev} in Raft quorum`,
          backgroundSummary: isHelm
            ? `Helm never overwrites history: it writes a brand-new Secret v${nextRev} containing v${m.targetRevision}'s manifests and marks v${m.currentRevision} as superseded.`
            : `Kubernetes bumps the revision pointer to #${nextRev} in etcd so you retain an immutable audit trail and can still undo the rollback later.`,
          apiCall: isHelm
            ? `POST /secrets/sh.helm.release.v1.${m.name}.v${nextRev}`
            : `etcd PUT /registry/${p.plural}/${m.namespace}/${m.name} (rev=${nextRev})`,
          nodes: [
            apiNode(),
            etcdNode({ highlighted: true, status: 'confirm', statusLabel: `v${nextRev} Saved`, callout: 'Immutable History' }),
            ctrlNode({ dimmed: true }),
          ],
          edges: [
            { id: 'e1', from: 'apiserver', to: 'etcd', label: `Write v${nextRev}`, kind: 'control', animated: true },
            { id: 'e2', from: 'etcd', to: 'controller', label: 'Watch Event', kind: 'data', animated: true },
          ],
          metrics: [
            { label: 'etcd Key', value: `v${nextRev}`, tone: 'confirm' },
            { label: 'Audit Trail', value: 'Preserved' },
            { label: 'Phase', value: 'Persisted' },
          ],
        },
        {
          id: 'rb-4',
          shortLabel: 'Surge Old',
          title: `${p.controllerName} Spins Up Healthy ${revLabel} Pods`,
          highlightLines: m.lineMap.payloadOrRules,
          lineNote: `Booting restored ${m.image} (${m.replicas} Pods) before removing bad Pods`,
          backgroundSummary: `To avoid downtime during rollback, Kubernetes first brings up healthy Pods matching ${revLabel} while keeping traffic flowing until Readiness passes.`,
          apiCall: `Reconcile: scale UP ${revLabel} (+${m.replicas}) · hold drain until Ready`,
          ...buildLiveArchitectureGraph(m, 'reconcile', commandId),
          metrics: [
            { label: 'Strategy', value: m.strategy },
            { label: 'Target', value: revLabel, tone: 'accent' },
            { label: 'Pods', value: `${m.replicas} Creating` },
          ],
        },
        {
          id: 'rb-5',
          shortLabel: 'Drain Bad',
          title: `kubelet Drains Faulty v${m.currentRevision} & Routes to ${revLabel}`,
          highlightLines: m.lineMap.selectorOrTarget,
          lineNote: `Removing faulty endpoints from port ${m.port} & sending SIGTERM`,
          backgroundSummary: `Once restored Pods pass Readiness probes, Service Endpoints switch immediately and kubelet sends SIGTERM to old broken Pods.`,
          apiCall: `EndpointSlice swap → SIGTERM broken v${m.currentRevision} Pods`,
          ...buildLiveArchitectureGraph(m, 'activate', commandId),
          metrics: [
            { label: 'Drained', value: `v${m.currentRevision}`, tone: 'alert' },
            { label: 'Active', value: revLabel, tone: 'confirm' },
            { label: 'Drops', value: '0 Requests', tone: 'confirm' },
          ],
        },
        {
          id: 'rb-6',
          shortLabel: 'Restored',
          title: `Rollback Complete (${revLabel} Live as Audit v${nextRev})`,
          highlightLines: m.lineMap.header,
          lineNote: `${m.kind} "${m.name}" converged cleanly on restored version`,
          backgroundSummary: `All ${m.replicas} instances are healthy on ${revLabel}. The superseded ReplicaSet remains at 0 replicas for post-mortem inspection.`,
          apiCall: `Status: Deployed (revision ${nextRev} ← snapshot ${m.targetRevision})`,
          ...buildLiveArchitectureGraph(m, 'converged', commandId),
          metrics: [
            { label: 'Resource', value: targetSlug },
            { label: 'Revision', value: `v${nextRev} (${revLabel})`, tone: 'confirm' },
            { label: p.finalMetricLabel, value: p.finalMetricVal, tone: 'confirm' },
          ],
        },
      ],
    };
  }

  // =========================================================================
  // 2. DELETE FLOW (Terminating Timestamp, Endpoint Drain, Finalizers, GC)
  // =========================================================================
  if (commandId === 'delete') {
    return {
      commandId,
      cliCommand,
      fileName,
      manifest: m,
      steps: [
        {
          id: 'del-1',
          shortLabel: 'DELETE Call',
          title: `CLI Requests Foreground Deletion of ${m.kind}`,
          highlightLines: m.lineMap.header,
          lineNote: `Targeting ${m.kind} "${m.name}" in namespace "${m.namespace}"`,
          backgroundSummary: `kubectl sends HTTP DELETE with Foreground propagation policy. Objects are never wiped instantly if finalizers or owned Pods exist.`,
          apiCall: `DELETE /apis/${m.apiVersion}/namespaces/${m.namespace}/${p.plural}/${m.name}`,
          nodes: [
            cliNode({ highlighted: true, accent: 'alert', callout: 'DELETE Intent' }),
            apiNode({ sublabel: 'Receives DELETE' }),
            etcdNode(),
          ],
          edges: [
            { id: 'e1', from: 'cli', to: 'apiserver', label: 'HTTP DELETE', kind: 'alert', animated: true },
          ],
          metrics: [
            { label: 'Target', value: targetSlug, tone: 'alert' },
            { label: 'Policy', value: 'Foreground' },
            { label: 'Phase', value: 'Delete Sent' },
          ],
        },
        {
          id: 'del-2',
          shortLabel: 'Timestamp',
          title: 'API Server Stamps deletionTimestamp (Finalizer Lock)',
          highlightLines: m.lineMap.metadata,
          lineNote: `Marking metadata.deletionTimestamp while finalizers hold etcd lock`,
          backgroundSummary: `Instead of erasing from etcd, kube-apiserver writes metadata.deletionTimestamp onto "${m.name}" and transitions status to Terminating.`,
          apiCall: `etcd PATCH deletionTimestamp=now (finalizers=[foregroundDeletion])`,
          nodes: [
            apiNode({ highlighted: true }),
            etcdNode({ highlighted: true, accent: 'alert', status: 'alert', statusLabel: 'Terminating', callout: 'Finalizer Locked' }),
            ctrlNode(),
          ],
          edges: [
            { id: 'e1', from: 'apiserver', to: 'etcd', label: 'Set Timestamp', kind: 'alert', animated: true },
            { id: 'e2', from: 'etcd', to: 'controller', label: 'Terminate Watch', kind: 'control', animated: true },
          ],
          metrics: [
            { label: 'Resource', value: targetSlug },
            { label: 'etcd Lock', value: 'Finalizer Held', tone: 'alert' },
            { label: 'State', value: 'Terminating' },
          ],
        },
        {
          id: 'del-3',
          shortLabel: 'Endpoint Drain',
          title: 'EndpointSlice Strips Targets from Load Balancers First',
          highlightLines: m.lineMap.selectorOrTarget,
          lineNote: `Flushing port ${m.port} rules across ${m.replicas} Pods before stopping containers`,
          backgroundSummary: `In parallel with container shutdown, EndpointSlice removes backend IPs so kube-proxy and Ingress immediately stop routing new requests.`,
          apiCall: `EndpointSlice removes ${targetSlug} IPs from kube-proxy iptables/eBPF`,
          ...buildLiveArchitectureGraph(m, 'reconcile', commandId),
          metrics: [
            { label: 'Traffic', value: 'Detached', tone: 'accent' },
            { label: 'New Conns', value: 'Blocked' },
            { label: 'Grace', value: `${m.gracePeriodSeconds}s` },
          ],
        },
        {
          id: 'del-4',
          shortLabel: 'preStop + TERM',
          title: `kubelet Runs preStop Hook & SIGTERM (${m.gracePeriodSeconds}s Grace)`,
          highlightLines: m.lineMap.specSecondary,
          lineNote: `Honoring terminationGracePeriodSeconds=${m.gracePeriodSeconds}s for clean exit`,
          backgroundSummary: `kubelet invokes any preStop hook, sends SIGTERM to PID 1, and waits up to ${m.gracePeriodSeconds}s for in-flight work before falling back to SIGKILL.`,
          apiCall: `preStop hook → kill -SIGTERM PID 1 (wait <= ${m.gracePeriodSeconds}s)`,
          ...buildLiveArchitectureGraph(m, 'activate', commandId),
          metrics: [
            { label: 'Signal', value: 'SIGTERM (15)', tone: 'alert' },
            { label: 'Grace Window', value: `${m.gracePeriodSeconds}s` },
            { label: 'Containers', value: 'Exiting' },
          ],
        },
        {
          id: 'del-5',
          shortLabel: 'GC Cascade',
          title: 'Garbage Collector Deletes Child Objects & Releases Storage/IPs',
          highlightLines: m.lineMap.payloadOrRules,
          lineNote: `Walking ownerReferences graph for ${m.kind} "${m.name}"`,
          backgroundSummary: `CNI reclaims Pod IPs, CSI unmounts any PVC disks, and the Garbage Collector cascades deletion of child ReplicaSets and clears the finalizer.`,
          apiCall: `GC deletes children via ownerReferences → finalizers = []`,
          nodes: [
            etcdNode({ sublabel: 'Clearing Finalizer' }),
            ctrlNode({ highlighted: true, label: 'Garbage Collector', callout: 'Cascade Cleanup' }),
            nodeWorker({ sublabel: 'CNI IP Reclaimed', dimmed: true }),
          ],
          edges: [
            { id: 'e1', from: 'controller', to: 'etcd', label: 'Clear Finalizer', kind: 'control', animated: true },
            { id: 'e2', from: 'controller', to: 'kubelet', label: 'Reclaim Net/Vol', kind: 'dashed' },
          ],
          metrics: [
            { label: 'Owner Graph', value: 'Cleaned' },
            { label: 'Finalizers', value: 'Empty []', tone: 'confirm' },
            { label: 'CNI / CSI', value: 'Released' },
          ],
        },
        {
          id: 'del-6',
          shortLabel: 'etcd Purged',
          title: `${m.kind} "${m.name}" Permanently Purged from etcd`,
          highlightLines: m.lineMap.header,
          lineNote: `All cluster traces erased cleanly`,
          backgroundSummary: `Once metadata.finalizers is empty, kube-apiserver removes the key from etcd storage completely and returns deletion complete.`,
          apiCall: `etcd DELETE /registry/${p.plural}/${m.namespace}/${m.name} → 404 Gone`,
          nodes: [
            apiNode({ status: 'confirm', statusLabel: 'Purged' }),
            etcdNode({ highlighted: true, accent: 'confirm', status: 'confirm', statusLabel: 'Key Erased', callout: 'Clean Slate' }),
          ],
          edges: [
            { id: 'e1', from: 'apiserver', to: 'etcd', label: 'Purge Complete', kind: 'confirm' },
          ],
          metrics: [
            { label: 'Resource', value: targetSlug },
            { label: 'Replicas', value: '0 / 0' },
            { label: 'etcd State', value: 'Purged', tone: 'confirm' },
          ],
        },
      ],
    };
  }

  // =========================================================================
  // 3. APPLY / CREATE / SCALE / REPLACE FLOWS (Adapts to ANY YAML Kind!)
  // =========================================================================
  const isCreate = commandId === 'create';
  const isScale = commandId === 'scale';
  const isReplace = commandId === 'replace';

  const actionVerb = isCreate
    ? 'POST'
    : isScale
    ? 'PATCH /scale'
    : isReplace
    ? 'DELETE + POST'
    : 'PATCH (SSA)';

  const step1Title = isMulti
    ? `CLI Splits & Validates ${m.documents.length} YAML Documents`
    : `CLI Parses ${m.kind} YAML & Checks OpenAPI Schema`;

  const step2Title = isCreate
    ? `API Server Enforces Uniqueness (409 Check) & Admission`
    : isReplace
    ? `API Server Replaces Existing ${m.kind} Atomically`
    : `kube-apiserver Runs AuthN, RBAC & Admission Webhooks`;

  const step3Title = isScale
    ? `etcd Bumps spec.replicas=${m.replicas} & Generation`
    : isMulti
    ? `etcd Persists All ${m.documents.length} Objects with Raft Quorum`
    : `etcd Commits Desired ${m.kind} State in Raft Log`;

  return {
    commandId,
    cliCommand,
    fileName,
    manifest: m,
    steps: [
      {
        id: 'flow-1',
        shortLabel: 'Parse YAML',
        title: step1Title,
        highlightLines: m.lineMap.header,
        lineNote: isMulti
          ? `Found ${m.documents.length} YAML docs (${m.documents.map((d) => d.kind).join(', ')})`
          : `Reading apiVersion: ${m.apiVersion} · kind: ${m.kind}`,
        backgroundSummary: isCreate
          ? `kubectl validates ${m.kind} fields locally and prepares a strict HTTP POST (no 3-way merge, fails if "${m.name}" already exists).`
          : isMulti
          ? `kubectl separates the "---" stream into ${m.documents.length} ordered resources and computes Server-Side Apply field ownership before contacting the API server.`
          : `kubectl converts your ${m.kind} YAML into JSON, checks OpenAPI schema types, and prepares an HTTP ${actionVerb} request.`,
        apiCall: `openapi validate ${m.apiVersion}/${m.kind} (${m.lines.length} lines)`,
        nodes: [
          cliNode({ highlighted: true, status: 'confirm', statusLabel: `${multiBadge} Parsed` }),
          apiNode({ dimmed: true, sublabel: 'Awaiting TLS Request' }),
        ],
        edges: [
          { id: 'e1', from: 'cli', to: 'apiserver', label: actionVerb, kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'YAML Kind', value: multiBadge, tone: 'accent' },
          { label: 'Target', value: targetSlug },
          { label: 'HTTP Method', value: actionVerb },
        ],
      },
      {
        id: 'flow-2',
        shortLabel: 'API Server',
        title: step2Title,
        highlightLines: m.lineMap.metadata,
        lineNote: `Checking RBAC permissions in namespace "${m.namespace}" for "${m.name}"`,
        backgroundSummary: isCreate
          ? `kube-apiserver checks mTLS identity, RBAC rules, and ensures key /${m.namespace}/${m.name} does not already exist before running Mutating & Validating webhooks.`
          : `kube-apiserver verifies client certificates, evaluates RBAC authorization, and runs Mutating/Validating admission controllers to enforce cluster security defaults.`,
        apiCall: `${actionVerb} /apis/${m.apiVersion}/namespaces/${m.namespace}/${p.plural}/${m.name}`,
        nodes: [
          cliNode(),
          apiNode({ highlighted: true, status: 'confirm', statusLabel: 'RBAC + Webhook OK' }),
          etcdNode({ dimmed: true }),
        ],
        edges: [
          { id: 'e1', from: 'cli', to: 'apiserver', label: 'mTLS Verified', kind: 'confirm', animated: true },
          { id: 'e2', from: 'apiserver', to: 'etcd', label: 'Persist Key', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'AuthN / AuthZ', value: 'Allowed', tone: 'confirm' },
          { label: 'Namespace', value: m.namespace },
          { label: 'Webhooks', value: 'Passed' },
        ],
      },
      {
        id: 'flow-3',
        shortLabel: 'etcd Store',
        title: step3Title,
        highlightLines: m.lineMap.specPrimary,
        lineNote: `Persisting ${m.kind} desired spec (replicas=${m.replicas}, port=${m.port}) in etcd`,
        backgroundSummary: `kube-apiserver writes the serialized protobuf object to etcd under /registry/${p.plural}/${m.namespace}/${m.name}. Raft replicates the write to a majority of nodes and emits a Watch event.`,
        apiCall: `etcd PUT /registry/${p.plural}/${m.namespace}/${m.name} → Raft Quorum ACK`,
        nodes: [
          apiNode({ sublabel: 'TLS · RBAC Passed' }),
          etcdNode({ highlighted: true, status: 'confirm', statusLabel: 'Quorum ACK' }),
          ctrlNode({ dimmed: true }),
        ],
        edges: [
          { id: 'e1', from: 'apiserver', to: 'etcd', label: 'Raft Commit', kind: 'control', animated: true },
          { id: 'e2', from: 'etcd', to: 'controller', label: 'Watch', kind: 'data', animated: true },
        ],
        metrics: [
          { label: 'Storage', value: 'etcd Raft', tone: 'confirm' },
          { label: 'Generation', value: 'Incremented' },
          { label: 'Watch Event', value: 'MODIFIED / ADDED', tone: 'accent' },
        ],
      },
      {
        id: 'flow-4',
        shortLabel: 'Live Graph',
        title: `${p.controllerName} Builds Live Architecture from Your YAML`,
        highlightLines: m.lineMap.selectorOrTarget,
        lineNote: `${m.replicas} Pod(s) · ${m.documents.length} doc(s)${m.containerNames.length > 1 ? ` · ${m.containerNames.length} containers/Pod` : ''}`,
        backgroundSummary: `Subscribed via Informer Watch loops, ${p.controllerName} reconciles every replica, sidecar, Service, Ingress, ConfigMap, Secret, and PVC declared in your YAML.`,
        apiCall: `${p.controllerName}: reconcile ${targetSlug} → ${m.replicas} Pod(s), ${m.documents.length} doc(s)`,
        ...buildLiveArchitectureGraph(m, 'reconcile', commandId),
        metrics: [
          { label: 'Controller', value: p.controllerName, tone: 'accent' },
          { label: 'Replicas', value: `${m.replicas}` },
          { label: 'Resources', value: `${m.documents.length} Doc(s)` },
        ],
      },
      {
        id: 'flow-5',
        shortLabel: 'Node / Net',
        title: 'Worker Node Runtime, Network & Storage Wiring Execute',
        highlightLines: m.lineMap.payloadOrRules,
        lineNote: `Wiring ${m.imageTag} (:${m.port})${m.containerNames.length > 1 ? ` with ${m.containerNames.length} containers` : ''}`,
        backgroundSummary: `Down on worker nodes, kubelet, containerd, CNI/kube-proxy, and CSI storage plugins wire every container, port, Service endpoint, and volume mount live.`,
        apiCall: `Node agents wire ${m.imageTag} :${m.port} across ${m.replicas} Pod(s)`,
        ...buildLiveArchitectureGraph(m, 'activate', commandId),
        metrics: [
          { label: 'Image / Port', value: `${m.imageTag} :${m.port}` },
          { label: 'Containers', value: `${Math.max(1, m.containerNames.length)} / Pod` },
          { label: 'Status', value: 'Wiring', tone: 'accent' },
        ],
      },
      {
        id: 'flow-6',
        shortLabel: 'Converged',
        title: `${multiBadge} Live Architecture Converged`,
        highlightLines: m.lineMap.specSecondary,
        lineNote: `Desired YAML == Live Cluster (${m.replicas} Pod(s), ${m.documents.length} resource(s))`,
        backgroundSummary: `Readiness checks succeed and the live cluster topology matches your YAML manifest. Edit any field or append "---" resources to morph this diagram instantly.`,
        apiCall: `status update → ${targetSlug} (${p.finalMetricVal})`,
        ...buildLiveArchitectureGraph(m, 'converged', commandId),
        metrics: [
          { label: 'Resource', value: targetSlug },
          { label: p.finalMetricLabel, value: p.finalMetricVal, tone: 'confirm' },
          { label: 'Drift Guard', value: 'Active Loop', tone: 'confirm' },
        ],
      },
    ],
  };
}

export interface YamlMonitorEvent {
  id: string;
  timestamp: string;
  source: string;
  message: string;
  level: 'info' | 'ok' | 'warn' | 'exec';
}

export interface YamlComponentStateRow {
  id: string;
  component: string;
  detail: string;
  status: 'active' | 'done' | 'warn' | 'idle';
  value: string;
}

const CANONICAL_CP_ACTORS: Array<{ id: string; label: string; detail: string }> = [
  { id: 'cli', label: 'CLI Client', detail: 'OpenAPI & 3-Way Diff' },
  { id: 'apiserver', label: 'kube-apiserver', detail: 'AuthN · RBAC · Webhooks' },
  { id: 'etcd', label: 'etcd Store', detail: 'Raft Quorum Key-Value' },
  { id: 'controller', label: 'Controller Loop', detail: 'Informer Watch & Sync' },
  { id: 'kubelet', label: 'Worker + kubelet', detail: 'CRI · CNI · CSI Agent' },
  { id: 'workload', label: 'Live Workload', detail: 'Pods / Routes / Policy' },
];

/** Builds cumulative Event Monitor log lines and Algo Lab-style Component State rows for a trace step */
export function buildYamlMonitorAndState(
  plan: CommandTracePlan,
  stepIndex: number
): {
  events: YamlMonitorEvent[];
  whatChanged: string[];
  stateRows: YamlComponentStateRow[];
} {
  const clamped = Math.max(0, Math.min(stepIndex, plan.steps.length - 1));
  const events: YamlMonitorEvent[] = [];

  for (let i = 0; i <= clamped; i += 1) {
    const s = plan.steps[i];
    const baseMs = i * 165 + 40;
    const ts = `00:00:${String(Math.floor(baseMs / 1000)).padStart(2, '0')}.${String(baseMs % 1000).padStart(3, '0')}`;
    const ts2 = `00:00:${String(Math.floor((baseMs + 55) / 1000)).padStart(2, '0')}.${String((baseMs + 55) % 1000).padStart(3, '0')}`;

    const activeNode = s.nodes.find((n) => n.highlighted) ?? s.nodes[0];
    const source = (activeNode?.id ?? 'apiserver').toLowerCase();
    const isDeleteAlert = plan.commandId === 'delete' && i < plan.steps.length - 1;
    const level: YamlMonitorEvent['level'] =
      s.nodes.some((n) => n.status === 'alert') || isDeleteAlert
        ? 'warn'
        : i === plan.steps.length - 1 || s.nodes.some((n) => n.status === 'confirm')
        ? 'ok'
        : i === clamped
        ? 'exec'
        : 'info';

    events.push({
      id: `ym-${i}-a`,
      timestamp: ts,
      source,
      message: s.apiCall,
      level,
    });

    if (i === clamped) {
      events.push({
        id: `ym-${i}-b`,
        timestamp: ts2,
        source: 'trace',
        message: `${s.shortLabel}: ${s.lineNote}`,
        level: level === 'warn' ? 'warn' : 'ok',
      });
    }
  }

  const currentStep = plan.steps[clamped];
  const nodeById = new Map(currentStep.nodes.map((n) => [n.id, n]));
  const stepActorOrder = ['cli', 'apiserver', 'etcd', 'controller', 'kubelet', 'workload'];

  const stateRows: YamlComponentStateRow[] = CANONICAL_CP_ACTORS.map((actor, idx) => {
    const node = nodeById.get(actor.id);
    if (node) {
      const status: YamlComponentStateRow['status'] =
        node.status === 'alert'
          ? 'warn'
          : node.highlighted
          ? 'active'
          : node.status === 'confirm'
          ? 'done'
          : node.dimmed
          ? 'idle'
          : 'done';
      return {
        id: actor.id,
        component: node.label,
        detail: node.sublabel ?? actor.detail,
        status,
        value:
          node.statusLabel ??
          node.callout ??
          (node.highlighted ? 'Active' : node.dimmed ? 'Waiting' : 'Synced'),
      };
    }

    const reached = idx < Math.min(clamped + 1, stepActorOrder.length);
    return {
      id: actor.id,
      component: actor.label,
      detail: actor.detail,
      status: reached ? 'done' : 'idle',
      value: reached ? 'Completed' : 'Pending',
    };
  });

  const whatChanged: string[] = [
    currentStep.lineNote,
    ...currentStep.metrics.slice(0, 2).map((metric) => `${metric.label}: ${metric.value}`),
  ];

  return { events, whatChanged, stateRows };
}

