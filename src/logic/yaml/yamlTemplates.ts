import type { K8sCommandId } from './commandPresets';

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
