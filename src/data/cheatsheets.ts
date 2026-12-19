import type { CheatsheetGroup, QuizQuestion } from '../types/course';

export const CHEATSHEET_GROUPS: CheatsheetGroup[] = [
  {
    id: 'linux-networking-cli',
    title: 'Linux Kernel, Processes & Networking Internals',
    category: 'Linux & Networking',
    description: 'Essential commands to inspect syscalls, open sockets, routing tables, network namespaces, and iptables/eBPF packet paths.',
    commands: [
      {
        cmd: 'ss -tulpn && ip -br addr && ip route show',
        purpose: 'List listening TCP/UDP sockets with PIDs, interface IPs, and kernel routing table',
      },
      {
        cmd: 'strace -f -e trace=network,openat -p <PID>',
        purpose: 'Trace real-time Linux syscalls made by a running service across the User/Kernel boundary',
      },
      {
        cmd: 'ip netns add ns1 && ip link add veth0 type veth peer name veth1 && ip link set veth1 netns ns1',
        purpose: 'Manually construct the exact Linux network namespace + veth pair used by Docker and Kubernetes CNIs',
      },
      {
        cmd: 'iptables -t nat -L PREROUTING -n -v --line-numbers',
        purpose: 'Inspect live DNAT rules and packet hit counters in the Linux Netfilter NAT table',
      },
      {
        cmd: 'tcpdump -i any -nn port 443 -c 20',
        purpose: 'Capture live TCP handshake and TLS packet flow without reverse DNS slowdowns',
      },
    ],
  },
  {
    id: 'load-balancing-cli',
    title: 'Load Balancing, TLS & Traffic Engineering',
    category: 'Load Balancing',
    description: 'Verify L4/L7 routing, TLS handshakes, health probes, keep-alive pools, and rate-limiting behavior live.',
    commands: [
      {
        cmd: 'curl -svo /dev/null --resolve api.example.com:443:203.0.113.10 https://api.example.com/healthz',
        purpose: 'Inspect TLS 1.3 ALPN negotiation, SNI routing, and L7 backend health response headers',
      },
      {
        cmd: 'for i in $(seq 1 8); do curl -s https://api.example.com/whoami; echo; done',
        purpose: 'Verify Round Robin, Weighted, or Consistent Hash distribution across upstream pods',
      },
      {
        cmd: 'openssl s_client -connect api.example.com:443 -servername api.example.com -tls1_3',
        purpose: 'Inspect certificate chain, cipher suite, and TLS 1.3 termination directly at the edge load balancer',
      },
      {
        cmd: 'kubectl get svc api -o jsonpath="{.spec.externalTrafficPolicy}" && kubectl get httproute -A',
        purpose: 'Check whether Kubernetes LoadBalancer preserves client source IP (Local) and inspect Gateway API HTTPRoutes',
      },
    ],
  },
  {
    id: 'docker-podman-cli',
    title: 'Docker & Podman Runtime Essentials',
    category: 'Docker & Podman',
    description: 'Day-to-day commands for inspecting namespaces, cgroups, OverlayFS layers, and rootless containers.',
    commands: [
      {
        cmd: 'docker run -d --name api --memory=256m --cpus=0.5 nginx:alpine',
        purpose: 'Start container with hard cgroup v2 memory & CFS CPU quota',
        note: 'Swap docker with podman for daemonless rootless execution.',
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
        cmd: 'podman pod create --name web-pod -p 8080:80 && podman generate kube web-pod > pod.yaml',
        purpose: 'Create a Kubernetes-style Pod natively in Podman and export ready-to-apply K8s YAML',
      },
      {
        cmd: 'docker buildx build --progress=plain --secret id=npmrc,src=.npmrc --target prod -t api:v2 .',
        purpose: 'Run a multi-stage BuildKit DAG build without baking secrets into image layers',
      },
    ],
  },
  {
    id: 'cka-exam-speed',
    title: 'CKA Exam Speed: Imperative Generators, etcd & Upgrades',
    category: 'Kubernetes',
    description: 'High-leverage commands for fast YAML scaffolding, etcd backup/restore, node drains, and rollouts.',
    commands: [
      {
        cmd: 'export do="--dry-run=client -o yaml" && kubectl run web --image=nginx:1.27 $do > pod.yaml',
        purpose: 'Scaffold clean Pod/Deployment/Service YAML instantly without writing boilerplate by hand',
      },
      {
        cmd: 'ETCDCTL_API=3 etcdctl snapshot save /opt/etcd-backup.db --endpoints=https://127.0.0.1:2379 --cacert=/etc/kubernetes/pki/etcd/ca.crt --cert=/etc/kubernetes/pki/etcd/server.crt --key=/etc/kubernetes/pki/etcd/server.key',
        purpose: 'Take a consistent CKA etcd backup snapshot using certs from /etc/kubernetes/manifests/etcd.yaml',
      },
      {
        cmd: 'etcdutl snapshot restore /opt/etcd-backup.db --data-dir=/var/lib/etcd-restored',
        purpose: 'Restore an etcd snapshot offline (etcd 3.5+/3.6+ standard) into a clean new data-dir before updating etcd.yaml hostPath',
      },
      {
        cmd: 'kubectl drain worker-01 --ignore-daemonsets --delete-emptydir-data',
        purpose: 'Cordon and gracefully evict workloads off a worker node prior to kubeadm upgrade node',
      },
      {
        cmd: 'kubectl get endpointslices -l kubernetes.io/service-name=api && kubectl rollout undo deploy/api',
        purpose: 'Verify Ready Service endpoints or instantly roll back a broken Deployment revision',
      },
      {
        cmd: 'kubectl autoscale deployment api --cpu-percent=70 --min=2 --max=10',
        purpose: 'Attach a HorizontalPodAutoscaler (requires Metrics Server + CPU requests on Pods)',
      },
    ],
  },
  {
    id: 'cks-security-hardening',
    title: 'CKS Security Hardening, CIS & Supply Chain',
    category: 'Kubernetes',
    description: 'Essential CKS commands for RBAC audits, PSA enforcement, etcd secret encryption, Trivy, Cosign, and CIS checks.',
    commands: [
      {
        cmd: 'kubectl auth can-i get secrets -n prod --as=system:serviceaccount:prod:metrics-sa',
        purpose: 'Prove exact least-privilege RBAC allow/deny rules evaluated by kube-apiserver',
      },
      {
        cmd: 'kubectl label ns prod pod-security.kubernetes.io/enforce=restricted pod-security.kubernetes.io/warn=restricted',
        purpose: 'Enforce Pod Security Admission Restricted profile blocking privileged/root Pods',
      },
      {
        cmd: 'kubectl get secrets -A -o json | kubectl replace -f -',
        purpose: 'Re-encrypt all pre-existing plaintext Secrets in etcd after enabling EncryptionConfiguration',
      },
      {
        cmd: 'kube-bench run --targets master,node',
        purpose: 'Audit control plane, etcd, and kubelet against the CIS Kubernetes Benchmark',
      },
      {
        cmd: 'trivy image --severity CRITICAL,HIGH --exit-code 1 ghcr.io/acme/api:v2',
        purpose: 'Scan an OCI image for critical OS and application CVEs before production admission',
      },
      {
        cmd: 'kubeadm certs check-expiration && kubeadm certs renew all',
        purpose: 'Inspect and renew expiring control-plane PKI certificates before Day-365 outage',
      },
    ],
  },
  {
    id: 'distros-cloud',
    title: 'K3s, kind, AWS EKS, Azure AKS & Helm Workflows',
    category: 'Distros & Cloud',
    description: 'Bootstrap, inspect, and manage local, edge, managed cloud, and GitOps clusters.',
    commands: [
      {
        cmd: 'curl -sfL https://get.k3s.io | sh -s - --write-kubeconfig-mode 644',
        purpose: 'Install single-binary K3s server with bundled containerd, Flannel & SQLite/Kine',
        note: 'Use mode 600 on shared hosts to protect cluster-admin credentials.',
      },
      {
        cmd: 'kind create cluster --name lab --config multi-node.yaml && kind load docker-image app:dev --name lab',
        purpose: 'Boot a local multi-node cluster inside Docker and side-load images with zero registry push',
      },
      {
        cmd: 'aws eks update-kubeconfig --region us-east-1 --name prod-cluster',
        purpose: 'Configure kubectl with AWS STS IAM token authentication for an EKS cluster',
      },
      {
        cmd: 'az aks get-credentials --resource-group rg-prod --name aks-core',
        purpose: 'Fetch kubeconfig with Microsoft Entra ID credentials for an Azure AKS cluster',
      },
      {
        cmd: 'helm upgrade --install app ./chart -n prod -f prod.yaml && helm rollback app 1 -n prod',
        purpose: 'Deploy a versioned Helm release and roll back cleanly to revision 1 if needed',
      },
    ],
  },
  {
    id: 'pod-debugging',
    title: 'Pod, Node & Control Plane Troubleshooting Playbook',
    category: 'Debugging',
    description: 'Rapid diagnostics for CrashLoopBackOff, OOMKilled (137), Distroless debugging, NotReady nodes, and broken static Pods.',
    commands: [
      {
        cmd: 'kubectl logs <pod> --previous && kubectl describe pod <pod>',
        purpose: 'Read logs from the crashed previous container and inspect scheduler/probe events',
      },
      {
        cmd: 'kubectl debug -it <pod> --image=busybox:1.36 --target=app',
        purpose: 'Attach an ephemeral debug container into a Distroless Pod sharing PID & NET namespaces',
      },
      {
        cmd: 'kubectl get pod <pod> -o jsonpath="{.status.containerStatuses[*].lastState}"',
        purpose: 'Confirm exact kernel exit code (137 = SIGKILL/OOMKilled, 143 = SIGTERM, 127 = bad binary)',
      },
      {
        cmd: 'systemctl status kubelet containerd && journalctl -u kubelet -xe --no-pager | tail -n 30',
        purpose: 'Diagnose a NotReady worker node directly via systemd and journald logs',
      },
      {
        cmd: 'crictl --runtime-endpoint unix:///run/containerd/containerd.sock ps -a && crictl logs <cid>',
        purpose: 'Bypass a crashed kube-apiserver (:6443 refused) to inspect control-plane static Pod failures',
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
    topic: 'CKA · Control Plane & etcd',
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
    topic: 'CKA · Cgroups & Pod Failures',
    question: 'A Pod exits with Exit Code 137 and status OOMKilled. What actually killed the process?',
    options: [
      'kube-scheduler evicted the Pod due to node affinity',
      'The Linux kernel OOM killer sent SIGKILL because the container exceeded its cgroup memory.max limit',
      'CoreDNS timed out resolving the Service ClusterIP',
      'The Readiness Probe returned HTTP 503 three times',
    ],
    correctIndex: 1,
    explanation:
      'Exit 137 = 128 + 9 (SIGKILL). When memory usage hits the cgroup memory.max cap set by resources.limits.memory, the kernel OOM killer immediately terminates the container.',
  },
  {
    id: 'q5',
    topic: 'CKA · Scheduling',
    question: 'You taint gpu-node-1 with gpu=true:NoSchedule and add a matching toleration to ml-pod. Is ml-pod guaranteed to land on gpu-node-1?',
    options: [
      'Yes — tolerations always force Pods onto tainted nodes',
      'No — tolerations only PERMIT scheduling on tainted nodes; you must also add nodeSelector or nodeAffinity to ATTRACT ml-pod there',
      'Yes — as long as the Pod has PriorityClass 1000',
      'No — NoSchedule taints cannot be tolerated by Pods',
    ],
    correctIndex: 1,
    explanation:
      'Taints REPEL Pods and tolerations merely lift that repulsion. To dedicate a node pool exclusively to specific Pods, pair a Taint+Toleration with a label+nodeAffinity.',
  },
  {
    id: 'q6',
    topic: 'CKA · etcd Quorum',
    question: 'How many etcd node failures can a 4-node etcd cluster tolerate compared to a 3-node etcd cluster?',
    options: [
      'Both tolerate at most 1 node failure (4-node quorum is 3, 3-node quorum is 2) — so odd sizes (3 or 5) are always preferred',
      'A 4-node cluster tolerates 2 failures while a 3-node cluster tolerates 1',
      'A 4-node cluster tolerates 3 failures',
      'etcd does not require quorum for writes',
    ],
    correctIndex: 0,
    explanation:
      'Raft quorum is floor(N/2) + 1. For N=3 quorum is 2 (1 failure); for N=4 quorum is 3 (still only 1 failure with higher replication latency!). Always deploy 3 or 5 members.',
  },
  {
    id: 'q7',
    topic: 'CKA + CKS · NetworkPolicies',
    question: 'After applying a Default-Deny Egress NetworkPolicy to namespace prod, Pods can no longer resolve Service names. Why?',
    options: [
      'CoreDNS shuts down whenever a NetworkPolicy exists',
      'Default-Deny Egress blocks UDP/TCP port 53 traffic to kube-system CoreDNS until explicitly allowed',
      'NetworkPolicies disable /etc/resolv.conf mounts',
      'Services stop allocating ClusterIPs under NetworkPolicies',
    ],
    correctIndex: 1,
    explanation:
      'Any NetworkPolicy selecting Egress drops ALL outbound traffic not explicitly permitted — you must explicitly allow UDP and TCP port 53 to CoreDNS in kube-system.',
  },
  {
    id: 'q8',
    topic: 'CKS · Secrets Encryption at Rest',
    question: 'You enabled EncryptionConfiguration (aescbc first, identity second) on kube-apiserver. What must you run so ALREADY EXISTING Secrets become encrypted in etcd?',
    options: [
      'Nothing — etcd automatically re-encrypts all old keys on startup',
      'kubectl get secrets --all-namespaces -o json | kubectl replace -f -',
      'kubectl rollout restart daemonset/kube-proxy -n kube-system',
      'base64 -d /var/lib/etcd/member/snap/db',
    ],
    correctIndex: 1,
    explanation:
      'EncryptionConfiguration only encrypts new/updated writes going forward. Rewriting existing Secrets via kubectl replace forces kube-apiserver to re-persist them using aescbc.',
  },
  {
    id: 'q9',
    topic: 'CKS · Pod Security Admission',
    question: 'Which 4 securityContext settings are required for a Pod to pass the Pod Security Admission "Restricted" profile?',
    options: [
      'privileged: true, hostNetwork: true, runAsUser: 0, allowPrivilegeEscalation: true',
      'runAsNonRoot: true, allowPrivilegeEscalation: false, capabilities.drop: ["ALL"], and seccompProfile.type: RuntimeDefault (or Localhost)',
      'readOnlyRootFilesystem: false and hostPID: true',
      'Only setting automountServiceAccountToken: false',
    ],
    correctIndex: 1,
    explanation:
      'The Restricted PSS enforces non-root execution, no privilege escalation, dropping ALL Linux capabilities, and an explicit Seccomp profile (RuntimeDefault or Localhost).',
  },
  {
    id: 'q10',
    topic: 'CKS · Runtime & Audit Security',
    question: 'In a Kubernetes Audit Policy, which audit level should you use for Secret resources to record WHO accessed them without leaking raw secret payloads into audit.log?',
    options: [
      'RequestResponse',
      'Request',
      'Metadata',
      'None',
    ],
    correctIndex: 2,
    explanation:
      'Level Metadata logs the user, timestamp, verb, and resource name without logging the request or response bodies — preventing secret values from being exposed in plaintext log files.',
  },
  {
    id: 'q11',
    topic: 'CKA · Troubleshooting',
    question: 'After editing /etc/kubernetes/manifests/kube-apiserver.yaml, every kubectl command fails with "connection to server :6443 was refused". How do you read the API server crash logs?',
    options: [
      'Run kubectl logs kube-apiserver-controlplane -n kube-system',
      'SSH to controlplane and run crictl ps -a / crictl logs <cid> (or inspect /var/log/pods/)',
      'Delete /var/lib/etcd immediately',
      'Reboot all worker nodes',
    ],
    correctIndex: 1,
    explanation:
      'Because kubectl depends on a live API Server, you must bypass it on the control-plane host using crictl against containerd (or reading /var/log/pods/) and fix the static Pod YAML.',
  },
  {
    id: 'q12',
    topic: 'K3s, EKS & AKS',
    question: 'How do AWS EKS (Pod Identity / IRSA) and Azure AKS (Workload Identity) grant Pods access to S3 or Key Vault without storing static cloud credentials?',
    options: [
      'By exchanging short-lived Kubernetes Projected ServiceAccount OIDC JWTs for temporary cloud IAM tokens',
      'By mounting /etc/shadow from the worker node into every Pod',
      'By storing long-lived AWS Root keys inside a public ConfigMap',
      'By disabling RBAC across the cluster',
    ],
    correctIndex: 0,
    explanation:
      'Both EKS Pod Identity/IRSA and AKS Workload Identity exchange short-lived projected ServiceAccount JWT tokens for temporary least-privilege cloud IAM roles with zero static keys.',
  },
  {
    id: 'q13',
    topic: 'Linux OS & Syscalls',
    question: 'Why does a container receiving SIGTERM during kubectl delete pod sometimes get hard-killed 30 seconds later with Exit Code 137?',
    options: [
      'Linux ignores SIGTERM on all Docker containers',
      'PID 1 inside the container did not install a SIGTERM handler (or a wrapper shell swallowed it), so kubelet sends SIGKILL after terminationGracePeriodSeconds',
      'OverlayFS locks the process table for 30 seconds',
      'cgroups v2 automatically converts SIGTERM into OOMKilled',
    ],
    correctIndex: 1,
    explanation:
      'PID 1 has special signal semantics in Linux: unhandled SIGTERM signals are ignored by PID 1. Use exec form in ENTRYPOINT/CMD and handle SIGTERM cleanly to drain in-flight requests.',
  },
  {
    id: 'q14',
    topic: 'Linux Networking & CNIs',
    question: 'How does a Linux container inside its own network namespace send packets out to the host bridge or other Pods?',
    options: [
      'Through a virtual Ethernet (veth) pair with one end inside the container netns and the other attached to the host bridge or eBPF hook',
      'By mounting /etc/hosts from the router',
      'By opening a Unix socket directly to the NIC hardware driver',
      'Via OverlayFS upperdir writes',
    ],
    correctIndex: 0,
    explanation:
      'A veth pair acts like a virtual patch cable crossing the network namespace boundary: frames transmitted into eth0 inside the Pod emerge instantly on the host-side veth interface.',
  },
  {
    id: 'q15',
    topic: 'Load Balancing Internals',
    question: 'When should you prefer Least Connections or Consistent Hashing over basic Round Robin at your Load Balancer?',
    options: [
      'Never — Round Robin is always optimal for every workload',
      'Use Least Connections when request durations vary widely (slow queries/WebSockets) and Consistent Hashing when sticky cache locality matters with minimal remapping on server failure',
      'Use Consistent Hashing only for UDP DNS queries',
      'Use Least Connections only when TLS is disabled',
    ],
    correctIndex: 1,
    explanation:
      'Round Robin ignores in-flight slow requests (causing tail-latency skew) and ignores cache affinity. Least Connections balances real active work, while Consistent Hashing minimizes key remapping to ~1/N when a backend drops.',
  },
];
