# Built to Orchestrate

**The Complete Open-Source Visual Learning Platform for Linux, Networking, Kubernetes & Security**

Built to Orchestrate takes engineers strictly from **Beginner to Production-Ready** in one continuous linear path: **Linux → Networking (including Load Balancing) → Kubernetes (including Containers & OCI) → Security** — complete with interactive step-by-step diagrams across **Docker, Podman, containerd, K8s, K3s, kind, AWS EKS, and Azure AKS**.

---

## Key Features

- **65 Complete Sequential Lessons (4 Core Sections · 14 Modules)** — Zero unfinished phases or gaps. Learn strictly from Beginner to Advanced across **Linux**, **Networking**, **Kubernetes**, and **Security**.
- **Strictly Linear Cumulative Diagrams** — Diagrams evolve in place step by step without resetting the stage, highlighting every newly added node, connection, or failure transition.
- **8 Switchable Runtimes & Distributions** — Toggle any lesson or side-by-side comparison across **Docker, Podman, containerd, upstream Kubernetes, K3s, kind, AWS EKS, and Azure AKS**.
- **2 Live Interactive Labs** —
  1. **Cluster Orchestrator**: Scale workloads, trigger v1 → v2 rolling updates, inject `OOMKilled` / `CrashLoopBackOff` faults, and take worker nodes offline to observe real reconciliation.
  2. **Load Balancer Simulator**: Dispatch live requests and bursts across **Round Robin, Smooth Weighted RR, Least Connections, and Consistent Hashing** with live backend health-probe failover.
- **CLI Cheatsheets & 15 Scenario Questions** — Copy real production commands across Linux, Networking, Load Balancing, Docker, Podman, and Kubernetes, deep-link directly to any step (`#/lesson-id/step`), and check mastery interactively.
- **Vibrant Light & Dark Themes + Fullscreen Stage** — Switch seamlessly between warm editorial Light Mode and espresso Dark Mode, expand any diagram fullscreen, and read cleanly on desktop or mobile.
- **100% Static Open-Source Deployment** — Zero backend required; deploys effortlessly on Vercel, Cloudflare Pages, or GitHub Pages. See [OPEN_SOURCE_LAUNCH_GUIDE.md](./OPEN_SOURCE_LAUNCH_GUIDE.md) for deployment steps and community launch instructions.

---

## Complete Curriculum (Beginner → Advanced · 65 Lessons)

| Section | # | Module | Lessons |
|---------|---|--------|---------|
| **Linux** | 01 | Linux OS, Processes & Permissions | Kernel & Syscalls, Processes & Signals, Users/Permissions/sudo & SSH, Filesystem/Inodes/Mounts & systemd, Virtual Memory & OOM Killer, Linux Diagnostics (`ss`/`ps`/`lsof`/`tcpdump`/`dig`) |
| **Networking** | 02 | Linux Networking, DNS & Routing | OSI & TCP/IP Encapsulation, TCP & TLS 1.3 Handshakes, ARP/DHCP/Recursive DNS & BGP, Network Namespaces / veth / Bridges, iptables NAT & eBPF |
| **Networking** | 03 | Load Balancing & Traffic Engineering | L4 vs L7 Load Balancing, Balancing Algorithms (RR/WRR/Least-Conn/P2C/Consistent Hash), Health Checks & Failover, TLS Termination & Sticky Sessions, Rate Limiting & Circuit Breakers, Global Anycast / Cloud NLB / MetalLB |
| **Kubernetes** | 04 | Container Kernel Isolation | Linux Namespaces, Cgroups v2 & OOMKilled, OverlayFS Layers, Capabilities / Seccomp / AppArmor |
| **Kubernetes** | 05 | Docker, Podman & OCI | Docker vs Podman, OCI Lifecycle, BuildKit Multi-Stage Builds, Container Networking & Volumes |
| **Kubernetes** | 06 | Control Plane & etcd (CKA) | `kubectl apply` Anatomy, etcd Raft Backup & Restore, Reconciliation Loop, kubeadm Bootstrap & Upgrades |
| **Kubernetes** | 07 | Scheduling & Quotas (CKA) | Scheduler Filter & Score, Taints / Tolerations / Affinity, Topology Spread & Priority, ResourceQuotas & LimitRanges |
| **Kubernetes** | 08 | Workloads & Scaling (CKA) | Worker Node & Pause Sandbox, Linear Pod Scaling, Rolling Updates & Rollbacks, StatefulSets / DaemonSets / Jobs, HPA & Cluster Autoscaling |
| **Kubernetes** | 09 | K8s Networking & Gateway (CKA) | CNI Pod Networking, Services & `kube-proxy`, External LB → Service → Pod Packet Walk, Ingress & Gateway API, CoreDNS & `ndots:5`, Zero-Trust NetworkPolicies |
| **Kubernetes** | 10 | Storage, CSI & Secrets | PV / PVC / CSI Provisioning, ConfigMaps / Secrets & etcd Encryption, Volume Expansion & Snapshots |
| **Kubernetes** | 11 | Troubleshooting & Service Mesh | Probes / CrashLoopBackOff / `kubectl debug`, NotReady Nodes & Static Pod Triage, Cilium eBPF & Service Mesh mTLS |
| **Kubernetes** | 12 | K3s, kind, EKS, AKS & GitOps | K3s vs kind vs Minikube, AWS EKS vs Azure AKS Internals, Helm / Kustomize / Operators & GitOps |
| **Kubernetes** | 13 | Production Observability & SRE | Metrics / Logs / OTel Traces & SLOs, Multi-Cluster HA & DR Failover, FinOps & Bin-Packing, End-to-End Production Architecture |
| **Security** | 14 | Cluster, Zero-Trust & Incident Security | RBAC & ServiceAccounts, API Server Hardening & CIS, Pod Security Admission, Supply Chain (SBOM / Trivy / Cosign), Runtime Security (Audit / Falco eBPF / Sandboxes), Secrets Management (KMS v2 / Vault / ESO / CSI), Zero-Trust (SPIFFE/SPIRE mTLS & FQDN Egress), Incident Response & Container Forensics |

---

## Quick Start

```bash
git clone https://github.com/trivediayush/built-to-orchestrate.git
cd built-to-orchestrate
npm install
npm run dev
npx tsx --test src/logic/courseEngine.test.ts src/logic/clusterSimulator.test.ts src/logic/loadBalancerSimulator.test.ts src/logic/stageCamera.test.ts
npm run lint
npm run build
```

---

## Maintainer, Launch & License

- **Created & Maintained by**: **Ayush Trivedi** ([@trivediayush](https://github.com/trivediayush))
- **Repository**: [github.com/trivediayush/built-to-orchestrate](https://github.com/trivediayush/built-to-orchestrate)
- **Open-Source Launch & LinkedIn Playbook**: [OPEN_SOURCE_LAUNCH_GUIDE.md](./OPEN_SOURCE_LAUNCH_GUIDE.md)
- **Security Policy**: [SECURITY.md](./SECURITY.md)
- **Contributing**: [CONTRIBUTING.md](./CONTRIBUTING.md)
- **Code License**: [Apache License 2.0](./LICENSE) (same open-source license as Kubernetes, with Section 6 trademark exclusion & [NOTICE](./NOTICE))
- **Curriculum & Brand Policy**: Educational lessons & diagrams (`src/data/`) are licensed under [CC BY-NC-SA 4.0](./CONTENT_LICENSE.md) (free to learn and contribute; no commercial or ad-monetized clones, and the **Built to Orchestrate** name & logo are reserved trademarks of Ayush Trivedi)
