import type { ClusterSimState } from '../types/course';
import { createInitialCluster, injectPodFault } from '../logic/clusterSimulator';

export type ChallengeMode = 'yaml' | 'cluster';

export interface LabChallenge {
  id: string;
  examTag: 'CKA' | 'CKS' | 'SRE';
  domain: 'Foundations' | 'Scheduling' | 'Networking' | 'Security' | 'Reliability';
  difficulty: 'Starter' | 'Intermediate' | 'Hard';
  mode: ChallengeMode;
  title: string;
  symptom: string;
  mission: string;
  hint: string;
  description: string;
  fileName?: string;
  starterYaml?: string;
  solutionYaml?: string;
}

export const LAB_CHALLENGES: LabChallenge[] = [
  // ── 5 Core Existing Labs ──────────────────────────────────────────────
  {
    id: 'readiness-probe',
    examTag: 'CKA',
    domain: 'Foundations',
    difficulty: 'Starter',
    mode: 'yaml',
    title: 'Fix Failing Readiness Probe',
    symptom: '0/3 Pods Ready — kubelet reports Readiness probe failed: HTTP 404 / connection refused on port 9090.',
    description: 'Service endpoints stay empty whenever readiness probes target the wrong port or path.',
    mission:
      'Update the readinessProbe in payments-api so it checks the correct container port (8080) and health endpoint (/healthz or /readyz).',
    hint: 'Compare containers[].ports[].containerPort (8080) with readinessProbe.httpGet.port and update path from /wrong-health to /healthz.',
    fileName: 'payments-probe.yaml',
    starterYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments-api
  namespace: prod
spec:
  replicas: 3
  selector:
    matchLabels:
      app: payments-api
  template:
    metadata:
      labels:
        app: payments-api
    spec:
      containers:
        - name: api
          image: ghcr.io/app/payments:v1.2.0
          ports:
            - containerPort: 8080
          readinessProbe:
            httpGet:
              path: /wrong-health
              port: 9090
            initialDelaySeconds: 5
            periodSeconds: 5`,
    solutionYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: payments-api
  namespace: prod
spec:
  replicas: 3
  selector:
    matchLabels:
      app: payments-api
  template:
    metadata:
      labels:
        app: payments-api
    spec:
      containers:
        - name: api
          image: ghcr.io/app/payments:v1.2.0
          ports:
            - containerPort: 8080
          readinessProbe:
            httpGet:
              path: /healthz
              port: 8080
            initialDelaySeconds: 5
            periodSeconds: 5`,
  },
  {
    id: 'service-selector',
    examTag: 'CKA',
    domain: 'Networking',
    difficulty: 'Starter',
    mode: 'yaml',
    title: 'Repair Mismatched Service Selector',
    symptom: 'Requests to checkout-svc return connection refused. kubectl get endpoints checkout-svc shows <none>.',
    description: 'Mismatched labels disconnect Service routing from healthy Deployment Pods.',
    mission:
      'Match the Service selector label to the Deployment Pod template label (app: checkout-api) and align targetPort with containerPort 8080.',
    hint: 'Check spec.template.metadata.labels in the Deployment and update spec.selector and spec.ports[0].targetPort in the Service document.',
    fileName: 'checkout-stack.yaml',
    starterYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout-api
  namespace: shop
spec:
  replicas: 2
  selector:
    matchLabels:
      app: checkout-api
  template:
    metadata:
      labels:
        app: checkout-api
    spec:
      containers:
        - name: web
          image: ghcr.io/app/checkout:v2.0.1
          ports:
            - containerPort: 8080
---
apiVersion: v1
kind: Service
metadata:
  name: checkout-svc
  namespace: shop
spec:
  type: ClusterIP
  selector:
    app: checkout-old
  ports:
    - name: http
      port: 80
      targetPort: 3000`,
    solutionYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: checkout-api
  namespace: shop
spec:
  replicas: 2
  selector:
    matchLabels:
      app: checkout-api
  template:
    metadata:
      labels:
        app: checkout-api
    spec:
      containers:
        - name: web
          image: ghcr.io/app/checkout:v2.0.1
          ports:
            - containerPort: 8080
---
apiVersion: v1
kind: Service
metadata:
  name: checkout-svc
  namespace: shop
spec:
  type: ClusterIP
  selector:
    app: checkout-api
  ports:
    - name: http
      port: 80
      targetPort: 8080`,
  },
  {
    id: 'pss-restricted',
    examTag: 'CKS',
    domain: 'Security',
    difficulty: 'Intermediate',
    mode: 'yaml',
    title: 'Harden Pod for PSS Restricted',
    symptom: 'Admission controller rejected billing-worker: violates Pod Security Standard "restricted:latest".',
    description: 'Namespaces enforcing the Restricted profile reject root, privilege escalation, and unbounded capabilities.',
    mission:
      'Set runAsNonRoot: true, allowPrivilegeEscalation: false, seccompProfile.type: RuntimeDefault, and drop ALL Linux capabilities.',
    hint: 'Add seccompProfile under securityContext (pod or container level) and capabilities: { drop: ["ALL"] } under container securityContext.',
    fileName: 'billing-worker.yaml',
    starterYaml: `apiVersion: v1
kind: Pod
metadata:
  name: billing-worker
  namespace: finance
spec:
  securityContext:
    runAsNonRoot: false
  containers:
    - name: worker
      image: ghcr.io/app/billing:v1.8.0
      securityContext:
        allowPrivilegeEscalation: true`,
    solutionYaml: `apiVersion: v1
kind: Pod
metadata:
  name: billing-worker
  namespace: finance
spec:
  securityContext:
    runAsNonRoot: true
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: worker
      image: ghcr.io/app/billing:v1.8.0
      securityContext:
        allowPrivilegeEscalation: false
        capabilities:
          drop: ["ALL"]`,
  },
  {
    id: 'oom-limits',
    examTag: 'CKA',
    domain: 'Foundations',
    difficulty: 'Intermediate',
    mode: 'yaml',
    title: 'Fix OOMKilled Container Limits',
    symptom: 'analytics-api keeps restarting with Last State: Terminated · Reason: OOMKilled (Exit Code 137).',
    description: 'Under-provisioned memory limits trigger the Linux kernel cgroup OOM killer during traffic spikes.',
    mission:
      'Raise resources.limits.memory to at least 256Mi, set requests.memory to at least 128Mi, and ensure requests <= limits.',
    hint: 'The app spikes to ~220Mi under load. Try requests.memory: 128Mi and limits.memory: 512Mi.',
    fileName: 'analytics-deploy.yaml',
    starterYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: analytics-api
  namespace: data
spec:
  replicas: 2
  selector:
    matchLabels:
      app: analytics-api
  template:
    metadata:
      labels:
        app: analytics-api
    spec:
      containers:
        - name: api
          image: ghcr.io/app/analytics:v3.1.0
          resources:
            requests:
              cpu: 100m
              memory: 32Mi
            limits:
              cpu: 500m
              memory: 64Mi`,
    solutionYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: analytics-api
  namespace: data
spec:
  replicas: 2
  selector:
    matchLabels:
      app: analytics-api
  template:
    metadata:
      labels:
        app: analytics-api
    spec:
      containers:
        - name: api
          image: ghcr.io/app/analytics:v3.1.0
          resources:
            requests:
              cpu: 100m
              memory: 128Mi
            limits:
              cpu: 500m
              memory: 512Mi`,
  },
  {
    id: 'traffic-spike-cluster',
    examTag: 'CKA',
    domain: 'Reliability',
    difficulty: 'Hard',
    mode: 'cluster',
    title: 'Scale & Survive a Traffic Spike',
    symptom: 'Live traffic doubled while 1 pod entered CrashLoopBackOff. Production is still running api:v1 with only 2 desired replicas.',
    description: 'Combine live scaling, reconciliation healing, and zero-downtime rolling updates in the Cluster Simulator.',
    mission:
      'Heal the failing pod, scale desiredReplicas to at least 4, and trigger a zero-downtime rolling update to api:v2 until all 4+ pods are Ready.',
    hint: 'Click "+ Scale" (or type kubectl scale deployment/api --replicas=4), run Rollout v1 → v2, and reconcile until all pods are Ready.',
  },

  // ── 10 New Progressive Production Incident Labs ───────────────────────
  {
    id: 'oom-vs-cpu-throttle',
    examTag: 'SRE',
    domain: 'Reliability',
    difficulty: 'Intermediate',
    mode: 'yaml',
    title: 'OOMKilled vs CFS CPU Throttling',
    symptom: 'P99 latency jumped from 18ms to 420ms and pods intermittently OOMKill during GC cycles.',
    description: 'Tight CPU limits cause CFS quota throttling (cpu.stat nr_throttled spikes) while tight memory limits trigger SIGKILL 137.',
    mission:
      'Raise limits.memory to >= 512Mi, set requests.cpu >= 250m, and remove the artificial CPU bottleneck (set limits.cpu >= 1000m or remove limits.cpu).',
    hint: 'Keep memory limits set (e.g., 512Mi) to protect nodes, set requests.cpu: 250m, and bump limits.cpu: 1000m (or delete limits.cpu to prevent CFS throttling).',
    fileName: 'orders-svc.yaml',
    starterYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-svc
  namespace: prod
spec:
  replicas: 3
  template:
    spec:
      containers:
        - name: orders
          image: ghcr.io/app/orders:v2.4.0
          resources:
            requests:
              cpu: 50m
              memory: 64Mi
            limits:
              cpu: 100m
              memory: 128Mi`,
    solutionYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-svc
  namespace: prod
spec:
  replicas: 3
  template:
    spec:
      containers:
        - name: orders
          image: ghcr.io/app/orders:v2.4.0
          resources:
            requests:
              cpu: 250m
              memory: 256Mi
            limits:
              cpu: 1000m
              memory: 512Mi`,
  },
  {
    id: 'pdb-blocking-drain',
    examTag: 'SRE',
    domain: 'Reliability',
    difficulty: 'Intermediate',
    mode: 'yaml',
    title: 'Unblock Node Drain Stuck on PDB',
    symptom: 'kubectl drain worker-node-02 hangs indefinitely: "Cannot evict pod as it would violate the pod\'s disruption budget."',
    description: 'Setting minAvailable: 1 on a 1-replica Deployment leaves zero allowed disruptions, deadlocking cluster upgrades.',
    mission:
      'Scale Deployment replicas to at least 2 AND adjust the PodDisruptionBudget so at least 1 disruption is allowed during node drains (minAvailable: 1 with replicas >= 2, or maxUnavailable: 1).',
    hint: 'Change spec.replicas from 1 to 2 (or 3) so maintaining minAvailable: 1 still permits one voluntary eviction during upgrades.',
    fileName: 'auth-drain-fix.yaml',
    starterYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: auth-gateway
  namespace: prod
spec:
  replicas: 1
  selector:
    matchLabels:
      app: auth-gateway
  template:
    metadata:
      labels:
        app: auth-gateway
    spec:
      containers:
        - name: auth
          image: ghcr.io/app/auth:v4.0.0
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: auth-gateway-pdb
  namespace: prod
spec:
  minAvailable: 1
  selector:
    matchLabels:
      app: auth-gateway`,
    solutionYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: auth-gateway
  namespace: prod
spec:
  replicas: 2
  selector:
    matchLabels:
      app: auth-gateway
  template:
    metadata:
      labels:
        app: auth-gateway
    spec:
      containers:
        - name: auth
          image: ghcr.io/app/auth:v4.0.0
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: auth-gateway-pdb
  namespace: prod
spec:
  minAvailable: 1
  selector:
    matchLabels:
      app: auth-gateway`,
  },
  {
    id: 'netpol-dns-break',
    examTag: 'CKS',
    domain: 'Networking',
    difficulty: 'Intermediate',
    mode: 'yaml',
    title: 'Fix Default-Deny Breaking CoreDNS',
    symptom: 'After applying default-deny egress, checkout Pods fail all outbound API calls with "i/o timeout" resolving kube-dns.',
    description: 'Applying Egress policyType without explicitly permitting UDP/TCP port 53 silently drops every DNS lookup packet.',
    mission:
      'Allow egress traffic to CoreDNS on BOTH UDP port 53 and TCP port 53 (keeping the namespace default-deny posture intact).',
    hint: 'Add an egress rule targeting k8s-app: kube-dns in namespace kube-system with ports UDP 53 and TCP 53.',
    fileName: 'default-deny-egress.yaml',
    starterYaml: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-egress
  namespace: checkout
spec:
  podSelector: {}
  policyTypes:
    - Egress
  egress: []`,
    solutionYaml: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-egress
  namespace: checkout
spec:
  podSelector: {}
  policyTypes:
    - Egress
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53`,
  },
  {
    id: 'taint-topology-pending',
    examTag: 'CKA',
    domain: 'Scheduling',
    difficulty: 'Intermediate',
    mode: 'yaml',
    title: 'Schedule Pending Pods on Tainted Nodes',
    symptom: '0/3 Pods Scheduled — FailedScheduling: "3 node(s) had untolerated taint {workload: critical}."',
    description: 'Pods stay Pending when worker nodes carry a NoSchedule taint without matching tolerations, or when topology spread rules are impossible.',
    mission:
      'Add a toleration matching key: workload, value: critical, effect: NoSchedule, and ensure topologySpreadConstraints uses ScheduleAnyway (or valid maxSkew: 1 with topology.kubernetes.io/zone).',
    hint: 'Add tolerations: [{ key: "workload", operator: "Equal", value: "critical", effect: "NoSchedule" }] under spec.template.spec.',
    fileName: 'critical-scheduler.yaml',
    starterYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: search-api
  namespace: prod
spec:
  replicas: 3
  template:
    metadata:
      labels:
        app: search-api
    spec:
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: DoNotSchedule
          labelSelector:
            matchLabels:
              app: search-api
      containers:
        - name: search
          image: ghcr.io/app/search:v1.9.0`,
    solutionYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: search-api
  namespace: prod
spec:
  replicas: 3
  template:
    metadata:
      labels:
        app: search-api
    spec:
      tolerations:
        - key: workload
          operator: Equal
          value: critical
          effect: NoSchedule
      topologySpreadConstraints:
        - maxSkew: 1
          topologyKey: topology.kubernetes.io/zone
          whenUnsatisfiable: ScheduleAnyway
          labelSelector:
            matchLabels:
              app: search-api
      containers:
        - name: search
          image: ghcr.io/app/search:v1.9.0`,
  },
  {
    id: 'imagepull-secret',
    examTag: 'CKA',
    domain: 'Foundations',
    difficulty: 'Starter',
    mode: 'yaml',
    title: 'Fix Private Registry ImagePullBackOff',
    symptom: 'Pods fail with ErrImagePull: "pull access denied for ghcr.io/acme/ledger:v2.1, unauthorized."',
    description: 'Pulling from private container registries fails unless imagePullSecrets references a valid dockerconfigjson Secret.',
    mission:
      'Attach imagePullSecrets referencing ghcr-creds on the Pod spec (or ServiceAccount) and keep a pinned immutable image tag (avoid :latest).',
    hint: 'Add imagePullSecrets: [{ name: ghcr-creds }] under spec.template.spec and replace :latest with :v2.1.0.',
    fileName: 'ledger-pull.yaml',
    starterYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ledger-api
  namespace: finance
spec:
  replicas: 2
  template:
    metadata:
      labels:
        app: ledger-api
    spec:
      serviceAccountName: ledger-sa
      containers:
        - name: ledger
          image: ghcr.io/acme/ledger:latest`,
    solutionYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ledger-api
  namespace: finance
spec:
  replicas: 2
  template:
    metadata:
      labels:
        app: ledger-api
    spec:
      serviceAccountName: ledger-sa
      imagePullSecrets:
        - name: ghcr-creds
      containers:
        - name: ledger
          image: ghcr.io/acme/ledger:v2.1.0`,
  },
  {
    id: 'rbac-least-privilege',
    examTag: 'CKS',
    domain: 'Security',
    difficulty: 'Hard',
    mode: 'yaml',
    title: 'Audit & Fix RBAC Privilege Escalation',
    symptom: 'Security scan flaggedci-reader Role: wildcard verbs ["*"] and pods/exec grant full cluster takeover via compromised CI tokens.',
    description: 'Least-privilege RBAC prevents lateral movement if a single workload token leaks.',
    mission:
      'Remove wildcard "*" from resources and verbs, remove "pods/exec" and "secrets", and scope access strictly to read-only ("get", "list", "watch") on "pods".',
    hint: 'Replace resources with ["pods"] and verbs with ["get", "list", "watch"].',
    fileName: 'ci-reader-rbac.yaml',
    starterYaml: `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: ci-reader
  namespace: apps
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/exec", "secrets", "*"]
    verbs: ["*"]`,
    solutionYaml: `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: ci-reader
  namespace: apps
rules:
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["get", "list", "watch"]`,
  },
  {
    id: 'pss-readonly-fs',
    examTag: 'CKS',
    domain: 'Security',
    difficulty: 'Hard',
    mode: 'yaml',
    title: 'Immutable Root Filesystem Hardening',
    symptom: 'Red-team drill succeeded writing a reverse shell binary into /usr/local/bin inside payment-worker.',
    description: 'readOnlyRootFilesystem combined with runAsNonRoot, drop ALL caps, and seccomp stops post-exploitation payload writes.',
    mission:
      'Enable readOnlyRootFilesystem: true, runAsNonRoot: true, allowPrivilegeEscalation: false, drop ["ALL"], and mount an emptyDir at /tmp for scratch writes.',
    hint: 'Set readOnlyRootFilesystem: true inside container securityContext and add a volumeMounts entry for /tmp backed by emptyDir: {}.',
    fileName: 'payment-immutable.yaml',
    starterYaml: `apiVersion: v1
kind: Pod
metadata:
  name: payment-worker
  namespace: prod
spec:
  securityContext:
    runAsNonRoot: true
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: worker
      image: ghcr.io/app/payment:v3.0.0
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: false
        capabilities:
          drop: ["ALL"]`,
    solutionYaml: `apiVersion: v1
kind: Pod
metadata:
  name: payment-worker
  namespace: prod
spec:
  securityContext:
    runAsNonRoot: true
    seccompProfile:
      type: RuntimeDefault
  volumes:
    - name: tmp
      emptyDir: {}
  containers:
    - name: worker
      image: ghcr.io/app/payment:v3.0.0
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
      volumeMounts:
        - name: tmp
          mountPath: /tmp`,
  },
  {
    id: 'hpa-missing-requests',
    examTag: 'CKA',
    domain: 'Scheduling',
    difficulty: 'Starter',
    mode: 'yaml',
    title: 'Fix HPA Stuck at <unknown>/70%',
    symptom: 'kubectl get hpa shows TARGETS: <unknown>/70% during peak traffic — autoscaling refuses to add replicas.',
    description: 'Utilization-based HPA divides actual CPU usage by resources.requests.cpu; without requests, percentage is mathematically undefined.',
    mission:
      'Add resources.requests.cpu (e.g. 200m) to the Deployment container and ensure HPA maxReplicas is >= 6.',
    hint: 'Under containers[].resources, define requests: { cpu: 200m, memory: 256Mi } and confirm maxReplicas: 10 in the HPA.',
    fileName: 'hpa-cpu-fix.yaml',
    starterYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-api
  namespace: shop
spec:
  replicas: 2
  template:
    spec:
      containers:
        - name: catalog
          image: ghcr.io/app/catalog:v1.5.0
          resources:
            limits:
              cpu: 500m
              memory: 512Mi
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: catalog-hpa
  namespace: shop
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: catalog-api
  minReplicas: 2
  maxReplicas: 4
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70`,
    solutionYaml: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: catalog-api
  namespace: shop
spec:
  replicas: 2
  template:
    spec:
      containers:
        - name: catalog
          image: ghcr.io/app/catalog:v1.5.0
          resources:
            requests:
              cpu: 200m
              memory: 256Mi
            limits:
              cpu: 500m
              memory: 512Mi
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: catalog-hpa
  namespace: shop
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: catalog-api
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
    id: 'ingress-502-mismatch',
    examTag: 'CKA',
    domain: 'Networking',
    difficulty: 'Intermediate',
    mode: 'yaml',
    title: 'Debug Ingress 502 Bad Gateway',
    symptom: 'https://api.example.com/v1/users returns HTTP 502 Bad Gateway from the Ingress controller.',
    description: 'Ingress pathType rules and backend service port numbers must match the Service definition exactly.',
    mission:
      'Set pathType: Prefix, point backend.service.name to users-svc, and match backend.service.port.number to the Service port (80).',
    hint: 'Compare Service metadata.name (users-svc) and spec.ports[0].port (80) against Ingress spec.rules[0].http.paths[0].',
    fileName: 'ingress-502.yaml',
    starterYaml: `apiVersion: v1
kind: Service
metadata:
  name: users-svc
  namespace: prod
spec:
  ports:
    - name: http
      port: 80
      targetPort: 8080
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: users-ingress
  namespace: prod
spec:
  rules:
    - host: api.example.com
      http:
        paths:
          - path: /v1/users
            pathType: Exact
            backend:
              service:
                name: user-service-wrong
                port:
                  number: 8080`,
    solutionYaml: `apiVersion: v1
kind: Service
metadata:
  name: users-svc
  namespace: prod
spec:
  ports:
    - name: http
      port: 80
      targetPort: 8080
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: users-ingress
  namespace: prod
spec:
  rules:
    - host: api.example.com
      http:
        paths:
          - path: /v1/users
            pathType: Prefix
            backend:
              service:
                name: users-svc
                port:
                  number: 80`,
  },
  {
    id: 'statefulset-headless-dns',
    examTag: 'SRE',
    domain: 'Networking',
    difficulty: 'Hard',
    mode: 'yaml',
    title: 'Fix StatefulSet Headless DNS Identity',
    symptom: 'postgres-1 cannot reach postgres-0.postgres-hs.db.svc.cluster.local — replication stays split-brain.',
    description: 'StatefulSets require a headless Service (clusterIP: None) whose metadata.name matches spec.serviceName exactly.',
    mission:
      'Set clusterIP: None on the governing Service and make StatefulSet spec.serviceName match the Service name (postgres-hs).',
    hint: 'Update Service spec.clusterIP from ClusterIP (or remove static IP) to None, and match StatefulSet spec.serviceName: postgres-hs.',
    fileName: 'postgres-headless.yaml',
    starterYaml: `apiVersion: v1
kind: Service
metadata:
  name: postgres-hs
  namespace: db
spec:
  selector:
    app: postgres
  ports:
    - port: 5432
      name: pg
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: db
spec:
  serviceName: postgres-wrong
  replicas: 3
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
        - name: pg
          image: postgres:16-alpine`,
    solutionYaml: `apiVersion: v1
kind: Service
metadata:
  name: postgres-hs
  namespace: db
spec:
  clusterIP: None
  selector:
    app: postgres
  ports:
    - port: 5432
      name: pg
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: db
spec:
  serviceName: postgres-hs
  replicas: 3
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
        - name: pg
          image: postgres:16-alpine`,
  },
];

export function createInitialChallengeCluster(): ClusterSimState {
  const base = createInitialCluster('k8s', 2);
  return injectPodFault(base, 'CrashLoopBackOff');
}
