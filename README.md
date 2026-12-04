# InfraAtlas

**The Open-Source Interactive Visual Guide to Linux, Networking, Load Balancing, Containers & Kubernetes (CKA + CKS)**

InfraAtlas is a one-stop, strictly sequenced visual learning platform that takes you from **Beginner to Production SRE** — starting at Linux syscalls and TCP packets, moving through L4/L7 load balancing and container kernel isolation, and culminating in full **CKA + CKS Kubernetes** internals across **Docker, Podman, containerd, K8s, K3s, kind, AWS EKS, and Azure AKS**.

---

## Key Features

- **60 Sequential Interactive Lessons (5 Phases · 14 Modules)** — Structured strictly from Beginner to Advanced: Linux OS → Linux Networking → Load Balancing → Containers & OCI → Kubernetes (CKA) → Security (CKS) & Production SRE.
- **Strictly Linear Cumulative Diagrams** — Every diagram builds step-by-step in place without resetting the scene, showing exactly what appeared, connected, or failed at each transition.
- **8 Switchable Runtimes & Distributions** — Toggle lessons and side-by-side comparisons across **Docker, Podman, containerd, upstream Kubernetes, K3s, kind, AWS EKS, and Azure AKS**.
- **2 Live Interactive Sandboxes** —
  1. **Cluster Orchestrator Lab**: Scale workloads, run v1 → v2 rolling updates, inject `OOMKilled` / `CrashLoopBackOff` faults, and take worker nodes offline to observe real reconciliation.
  2. **Load Balancer Simulator**: Dispatch live single requests or 10-request bursts across **Round Robin, Smooth Weighted RR, Least Connections, and Consistent Hashing** with live backend health-probe failover.
- **Topic & Exam Track Filters, Cheatsheets & 15-Question Quiz** — Filter by `All`, `Linux`, `LB & Net`, `Containers`, `K8s`, or `CKS`, deep-link directly to any step (`#/lesson-id/step`), copy real CLI commands, and verify mastery.
- **Zero Backend Required** — 100% static client bundle ready for GitHub Pages, Vercel, Netlify, or Cloudflare Pages.

---

## Complete Learning Path (5 Phases · 14 Modules · 60 Lessons)

| Phase | # | Module | Lessons |
|-------|---|--------|---------|
| **Phase 1 · Linux Foundations** | 01 | Linux OS, Processes & I/O | Kernel & Syscalls, Processes & Signals, Filesystem & Permissions, Virtual Memory & I/O, Linux Troubleshooting Tools |
| **Phase 1 · Linux Foundations** | 02 | Linux Networking Internals | OSI & TCP/IP Encapsulation, TCP & TLS 1.3 Handshakes, Network Namespaces / veth / Bridges, iptables NAT & eBPF |
| **Phase 2 · Load Balancing** | 03 | Load Balancing Deep Dive | L4 vs L7 Load Balancing, Balancing Algorithms, Health Checks & Failover, TLS Termination & Sticky Sessions, Rate Limiting & Circuit Breakers, Global Anycast & K8s Integration |
| **Phase 3 · Containers & OCI** | 04 | Container Kernel Isolation | Linux Namespaces, Cgroups v2 & OOMKilled, OverlayFS Layers, Capabilities / Seccomp / AppArmor |
| **Phase 3 · Containers & OCI** | 05 | Docker, Podman & OCI | Docker vs Podman, OCI Lifecycle, BuildKit Multi-Stage Builds, Container Networking & Volumes |
| **Phase 4 · Kubernetes (CKA)** | 06 | Control Plane & etcd | `kubectl apply` Anatomy, etcd Raft Backup & Restore, Reconciliation Loop, kubeadm Bootstrap & Upgrades |
| **Phase 4 · Kubernetes (CKA)** | 07 | Scheduling & Quotas | Scheduler Filter & Score, Taints / Tolerations / Affinity, Topology Spread & Priority, ResourceQuotas & LimitRanges |
| **Phase 4 · Kubernetes (CKA)** | 08 | Workloads & Scaling | Worker Node & Pause Sandbox, Linear Pod Scaling, Rolling Updates & Rollbacks, StatefulSets / DaemonSets / Jobs, HPA & Cluster Autoscaling |
| **Phase 4 · Kubernetes (CKA)** | 09 | K8s Networking & LB | CNI Pod Networking, Services & `kube-proxy`, External LB → Service → Pod Packet Walk, Ingress & Gateway API, CoreDNS & `ndots:5`, Zero-Trust NetworkPolicies |
| **Phase 4 · Kubernetes (CKA)** | 10 | Storage, CSI & Secrets | PV / PVC / CSI Provisioning, ConfigMaps / Secrets & etcd Encryption, Volume Expansion & Snapshots |
| **Phase 5 · Security & Production** | 11 | Cluster Security (CKS) | RBAC & ServiceAccounts, API Server Hardening & CIS, Pod Security Admission, Supply Chain (SBOM / Trivy / Cosign), Audit Logs + Falco eBPF + Sandboxes |
| **Phase 5 · Security & Production** | 12 | Troubleshooting & Mesh | Probes / CrashLoopBackOff / `kubectl debug`, NotReady Nodes & Static Pod Triage, Cilium eBPF & Service Mesh mTLS |
| **Phase 5 · Security & Production** | 13 | K3s, kind, EKS, AKS & GitOps | K3s vs kind vs Minikube, AWS EKS vs Azure AKS Internals, Helm / Kustomize / Operators & GitOps |
| **Phase 5 · Security & Production** | 14 | Observability & Prod SRE | Metrics / Logs / OTel Traces & SLOs, Multi-Cluster HA & DR Failover, FinOps & Bin-Packing, End-to-End Production Architecture |

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server (http://localhost:3000)
npm run dev

# 3. Run unit, simulator & curriculum linearity tests
npx tsx --test src/logic/courseEngine.test.ts src/logic/clusterSimulator.test.ts src/logic/loadBalancerSimulator.test.ts

# 4. Type-check and build production bundle
npm run lint
npm run build
```

---

## Contributing & License

Contributions are welcome! See [CONTRIBUTING.md](./CONTRIBUTING.md) for guidelines on authoring linear lessons with `buildLinearSteps`.

Released under the [MIT License](./LICENSE).
