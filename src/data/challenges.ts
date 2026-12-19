import type { ClusterSimState } from '../types/course';
import { createInitialCluster, injectPodFault } from '../logic/clusterSimulator';

export type ChallengeMode = 'yaml' | 'cluster';

export interface LabChallenge {
  id: string;
  examTag: 'CKA' | 'CKS';
  difficulty: 'Starter' | 'Intermediate' | 'Hard';
  mode: ChallengeMode;
  title: string;
  symptom: string;
  mission: string;
  hint: string;
  fileName?: string;
  starterYaml?: string;
  solutionYaml?: string;
}

export const LAB_CHALLENGES: LabChallenge[] = [
  {
    id: 'readiness-probe',
    examTag: 'CKA',
    difficulty: 'Starter',
    mode: 'yaml',
    title: 'Fix Failing Readiness Probe',
    symptom: '0/3 Pods Ready — kubelet reports Readiness probe failed: HTTP 404 / connection refused on port 9090.',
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
    difficulty: 'Starter',
    mode: 'yaml',
    title: 'Repair Mismatched Service Selector',
    symptom: 'Requests to checkout-svc return connection refused. `kubectl get endpoints checkout-svc` shows <none>.',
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
    difficulty: 'Intermediate',
    mode: 'yaml',
    title: 'Harden Pod for PSS Restricted',
    symptom: 'Admission controller rejected billing-worker: violates Pod Security Standard "restricted:latest".',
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
    difficulty: 'Intermediate',
    mode: 'yaml',
    title: 'Fix OOMKilled Container Limits',
    symptom: 'analytics-api keeps restarting with Last State: Terminated · Reason: OOMKilled (Exit Code 137).',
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
    difficulty: 'Hard',
    mode: 'cluster',
    title: 'Scale & Survive a Traffic Spike',
    symptom: 'Live traffic doubled while 1 pod entered CrashLoopBackOff. Production is still running api:v1 with only 2 desired replicas.',
    mission:
      'Heal the failing pod, scale desiredReplicas to at least 4, and trigger a zero-downtime rolling update to api:v2 until all 4+ pods are Ready.',
    hint: 'Click "+ Scale" to reach 4 replicas, trigger "Rollout v1 → v2", and step or let Auto-Reconcile heal the CrashLoop pod and surge api:v2 pods cleanly.',
  },
];

export function createInitialChallengeCluster(): ClusterSimState {
  const base = createInitialCluster('k8s', 2);
  return injectPodFault(base, 'CrashLoopBackOff');
}
