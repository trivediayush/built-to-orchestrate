import type { CheatsheetGroup, QuizQuestion } from '../types/course';

export const CHEATSHEET_GROUPS: CheatsheetGroup[] = [
  {
    id: 'docker-podman-cli',
    title: 'Docker & Podman Runtime Essentials',
    category: 'Docker & Podman',
    description: 'Day-to-day commands for inspecting namespaces, cgroups, image layers, and rootless containers.',
    commands: [
      {
        cmd: 'docker run -d --name api --memory=256m --cpus=0.5 nginx:alpine',
        purpose: 'Start container with hard cgroup v2 memory & CFS CPU quota',
        note: 'Swap `docker` with `podman` for daemonless rootless execution.',
      },
      {
        cmd: 'docker history --no-trunc myapp:v2',
        purpose: 'Inspect every read-only OverlayFS image layer and its exact build instruction',
      },
      {
        cmd: 'lsns -p $(docker inspect -f "{{.State.Pid}}" api)',
        purpose: 'List the exact Linux PID, NET, MNT, UTS, and IPC namespaces of a container',
      },
      {
        cmd: 'podman pod create --name web-pod -p 8080:80',
        purpose: 'Create a Kubernetes-style Pod natively in Podman with a shared infra container',
      },
      {
        cmd: 'podman generate kube web-pod > pod.yaml',
        purpose: 'Export a local Podman pod directly into a valid Kubernetes YAML manifest',
      },
      {
        cmd: 'docker buildx build --progress=plain --target prod -t api:v2 .',
        purpose: 'Run a multi-stage BuildKit DAG build with explicit cache layer visibility',
      },
    ],
  },
  {
    id: 'kubectl-internals',
    title: 'Kubernetes Control Plane & Workload Inspection',
    category: 'Kubernetes',
    description: 'Inspect reconciliation state, API server paths, endpoints, and scheduler bindings.',
    commands: [
      {
        cmd: 'kubectl apply -f deploy.yaml --v=6',
        purpose: 'Trace exact HTTP REST calls sent by kubectl to kube-apiserver',
      },
      {
        cmd: 'kubectl get events --sort-by=.metadata.creationTimestamp',
        purpose: 'Stream chronological Scheduler, Controller, and kubelet reconciliation events',
      },
      {
        cmd: 'kubectl describe pod <pod-name>',
        purpose: 'Inspect scheduling decisions, probe failures, OOMKilled exit 137, and volume mounts',
      },
      {
        cmd: 'kubectl get endpointslices -l kubernetes.io/service-name=api',
        purpose: 'Verify which Ready Pod IPs kube-proxy currently programs into iptables/IPVS/eBPF',
      },
      {
        cmd: 'kubectl rollout status deployment/api && kubectl rollout undo deployment/api',
        purpose: 'Watch progressive ReplicaSet handoff or roll back instantly to previous revision',
      },
      {
        cmd: 'kubectl top pods --containers',
        purpose: 'Read live CPU & Memory metrics scraped from kubelet cAdvisor by Metrics Server',
      },
    ],
  },
  {
    id: 'distros-cloud',
    title: 'K3s, kind, AWS EKS & Azure AKS Workflows',
    category: 'Distros & Cloud',
    description: 'Bootstrap, inspect, and compare local, edge, and managed cloud clusters.',
    commands: [
      {
        cmd: 'curl -sfL https://get.k3s.io | sh -s - --write-kubeconfig-mode 644',
        purpose: 'Install single-binary K3s server with bundled containerd, Flannel & SQLite',
      },
      {
        cmd: 'kind create cluster --name lab --config multi-node.yaml',
        purpose: 'Spin up a multi-node Kubernetes cluster running inside local Docker containers',
      },
      {
        cmd: 'kind load docker-image myapp:dev --name lab',
        purpose: 'Side-load a local image straight into kind nested containerd without a registry push',
      },
      {
        cmd: 'aws eks update-kubeconfig --region us-east-1 --name prod-cluster',
        purpose: 'Configure kubectl with IAM token authentication for AWS EKS control plane',
      },
      {
        cmd: 'az aks get-credentials --resource-group rg-prod --name aks-core',
        purpose: 'Fetch kubeconfig with Microsoft Entra ID credentials for an Azure AKS cluster',
      },
      {
        cmd: 'crictl --runtime-endpoint unix:///run/containerd/containerd.sock ps',
        purpose: 'Inspect containers directly via CRI on any K8s/K3s/EKS/AKS worker node',
      },
    ],
  },
  {
    id: 'pod-debugging',
    title: 'Pod Failure & CrashLoopBackOff Playbook',
    category: 'Debugging',
    description: 'Fast diagnostic commands when pods turn red with OOMKilled, CrashLoopBackOff, or ImagePullBackOff.',
    commands: [
      {
        cmd: 'kubectl logs <pod> --previous',
        purpose: 'Read stdout/stderr from the terminated container instance that crashed',
      },
      {
        cmd: 'kubectl debug -it <pod> --image=busybox:1.36 --target=app',
        purpose: 'Attach an ephemeral debug container sharing the target PID/NET namespace',
      },
      {
        cmd: 'kubectl get pod <pod> -o jsonpath="{.status.containerStatuses[*].lastState}"',
        purpose: 'Confirm exact kernel exit code (137 = SIGKILL/OOMKilled, 143 = SIGTERM)',
      },
      {
        cmd: 'kubectl auth can-i create pods --as=system:serviceaccount:default:api-sa',
        purpose: 'Verify RBAC authorization rules evaluated by kube-apiserver before admission',
      },
    ],
  },
];

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'Container Internals',
    question: 'Why does a container NOT boot its own Linux kernel like a virtual machine?',
    options: [
      'Containers share the host Linux kernel and isolate processes using Namespaces and Cgroups',
      'Docker includes a mini hypervisor inside each image layer',
      'OverlayFS compiles the kernel into user space during docker build',
      'runc runs inside a lightweight Xen virtual machine',
    ],
    correctIndex: 0,
    explanation:
      'A container is simply a regular Linux process created with clone() flags (PID, NET, MNT, UTS, IPC, USER namespaces) and governed by cgroups v2 on the shared host kernel.',
  },
  {
    id: 'q2',
    topic: 'Docker vs Podman',
    question: 'What is the core architectural difference between Docker Engine and Podman?',
    options: [
      'Podman cannot run OCI images built with a Dockerfile',
      'Podman is daemonless and forks conmon per container in rootless user namespaces by default',
      'Docker skips containerd and executes runc directly from the CLI',
      'Podman requires etcd to store container layers',
    ],
    correctIndex: 1,
    explanation:
      'Docker relies on a central root dockerd daemon, whereas Podman uses a daemonless fork/exec model with conmon and unprivileged user namespaces by default.',
  },
  {
    id: 'q3',
    topic: 'Kubernetes Control Plane',
    question: 'Which Kubernetes component is the ONLY one that reads and writes directly to etcd?',
    options: [
      'kube-scheduler',
      'kubelet',
      'kube-apiserver',
      'kube-controller-manager',
    ],
    correctIndex: 2,
    explanation:
      'Every component (kubectl, scheduler, controllers, kubelet) communicates strictly through kube-apiserver, which enforces AuthN, AuthZ, Admission, and persists state to etcd.',
  },
  {
    id: 'q4',
    topic: 'Pod Failures',
    question: 'A Pod exits with Exit Code 137 and status OOMKilled. What actually killed the process?',
    options: [
      'kube-scheduler evicted the Pod due to node affinity',
      'The Linux kernel OOM killer sent SIGKILL because the container exceeded its cgroup memory limit',
      'CoreDNS timed out resolving the Service ClusterIP',
      'The Readiness Probe returned HTTP 503 three times',
    ],
    correctIndex: 1,
    explanation:
      'Exit 137 = 128 + 9 (SIGKILL). When memory usage hits the cgroup memory.max cap set by resources.limits.memory, the kernel OOM killer immediately terminates the container.',
  },
  {
    id: 'q5',
    topic: 'K3s & kind',
    question: 'How does K3s shrink Kubernetes memory footprint to ~512 MB for edge nodes?',
    options: [
      'It removes kube-apiserver and schedules pods over SSH',
      'It compiles control plane components into a single binary and replaces etcd with SQLite via Kine',
      'It runs every Kubernetes node inside nested Docker containers',
      'It offloads etcd into AWS RDS automatically',
    ],
    correctIndex: 1,
    explanation:
      'K3s bundles apiserver, scheduler, controllers, containerd, and Flannel into one <70MB binary and uses Kine to translate etcd gRPC calls to lightweight SQLite (or external SQL).',
  },
  {
    id: 'q6',
    topic: 'AWS EKS vs Azure AKS',
    question: 'What distinguishes Amazon VPC CNI on EKS from traditional overlay CNI networking?',
    options: [
      'VPC CNI assigns real, directly routable AWS VPC IP addresses to Pods via EC2 ENIs',
      'VPC CNI tunnels all Pod traffic through VXLAN headers over port 8472',
      'VPC CNI eliminates the need for kube-apiserver',
      'VPC CNI runs exclusively on local kind clusters',
    ],
    correctIndex: 0,
    explanation:
      'Amazon VPC CNI attaches Elastic Network Interfaces (ENIs) to EC2 nodes so Pods receive native VPC IPs with zero overlay encapsulation overhead.',
  },
];
