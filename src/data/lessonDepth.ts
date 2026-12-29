import type { Lesson, LessonCheckQuestion, PlatformId, RuntimeOverride } from '../types/course';

interface LessonDepthSpec {
  interviewTag?: boolean;
  checkQuestion?: LessonCheckQuestion;
  stepDepth?: Record<
    number,
    {
      underTheHood?: string;
      productionGotcha?: string;
      verifyCommand?: string;
      runtimeOverrides?: Partial<Record<PlatformId, RuntimeOverride>>;
    }
  >;
}

/**
 * Curated dual-audience enrichment (under-the-hood internals, real production outages,
 * copy-ready diagnostic verify commands, active-recall quiz questions, and honest runtime overrides)
 * applied cleanly across the top 25+ flagship DevOps/SRE/CKA/CKS/Interview lessons.
 */
const FLAGSHIP_DEPTH: Record<string, LessonDepthSpec> = {
  'linux-kernel-syscalls': {
    interviewTag: true,
    checkQuestion: {
      question: 'Which Linux mechanism safely transitions a process from Ring 3 (user space) into Ring 0 (kernel space) to read a file or open a socket?',
      options: ['System call (syscall)', 'Environment variable', 'Cron daemon', 'YAML manifest'],
      correctIndex: 0,
      explanation: 'User-space processes cannot access hardware directly; they execute CPU trap instructions (syscall) into vetted kernel handlers.',
    },
    stepDepth: {
      0: {
        underTheHood: 'On x86_64 Linux, glibc wraps the `syscall` opcode placing the call number in `%rax` and args in `%rdi, %rsi, %rdx, %r10, %r8, %r9`.',
        verifyCommand: 'strace -c ls /tmp',
      },
      2: {
        productionGotcha: 'Excessive small `read()`/`write()` syscalls or `stat()` loops (common in unbuffered loggers) cause massive user↔kernel context-switch CPU overhead.',
        verifyCommand: 'vmstat 1 5  # watch the "cs" (context switches) and "sy" (kernel %) columns',
      },
    },
  },
  'linux-processes-signals': {
    interviewTag: true,
    checkQuestion: {
      question: 'What exit code does Kubernetes report when a container ignores SIGTERM and gets forcefully killed by SIGKILL (signal 9)?',
      options: ['0', '1', '137', '143'],
      correctIndex: 2,
      explanation: 'Linux exit status for fatal signals is 128 + signal number. SIGKILL is signal 9, so 128 + 9 = 137 (whereas graceful SIGTERM 15 is 143).',
    },
    stepDepth: {
      1: {
        underTheHood: 'The kernel sends SIGTERM to PID 1 inside the container PID namespace; PID 1 is special and ignores signals without an explicitly registered handler.',
        productionGotcha: 'Using shell form `CMD node server.js` makes `/bin/sh` PID 1 — which often fails to forward SIGTERM, turning every rolling update into a 30s hang + Exit 137!',
        verifyCommand: 'kubectl exec <pod> -- ps -o pid,ppid,comm -e',
      },
    },
  },
  'linux-memory-virtual-io': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'Linux maps virtual pages via MMU page tables; dirty anonymous heap pages require swap or OOM-killer eviction when `memory.max` is reached.',
        productionGotcha: 'Linux page cache counts toward cgroup v1 `memory.usage_in_bytes` alerts even though the kernel reclaims clean cache instantly under pressure!',
        verifyCommand: 'free -h && cat /proc/meminfo | head -n 12',
      },
    },
  },
  'linux-troubleshooting-tools': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'USE Method (Utilization, Saturation, Errors) checks CPU (`uptime`, `mpstat`), memory (`free -h`, `dmesg`), disk (`iostat -xz`), and network (`ss -s`).',
        verifyCommand: 'ss -tulnp && dmesg -T | tail -n 20',
      },
    },
  },
  'linux-tcp-tls-handshake': {
    interviewTag: true,
    checkQuestion: {
      question: 'How many round trips (RTT) does a fresh TLS 1.3 handshake add on top of TCP?',
      options: ['0 RTT always', '1 RTT (down from 2 RTT in TLS 1.2)', '3 RTT', '4 RTT'],
      correctIndex: 1,
      explanation: 'TLS 1.3 sends key shares inside ClientHello, completing key exchange in 1 RTT (and supporting 0-RTT session resumption).',
    },
    stepDepth: {
      0: {
        underTheHood: 'TCP stores half-open SYNs in `net.ipv4.tcp_max_syn_backlog` and fully established sockets awaiting `accept()` in `net.core.somaxconn`.',
        productionGotcha: 'When an app cannot `accept()` fast enough, `somaxconn` overflows and Linux silently drops SYNs or sends RSTs — visible in `nstat TcpExtListenDrops`.',
        verifyCommand: 'nstat -az | grep -E "ListenOverflows|ListenDrops"',
      },
    },
  },
  'linux-dns-arp-bgp': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'glibc resolver parses `/etc/resolv.conf` search domains and `ndots:5` sequentially before issuing the absolute FQDN query.',
        productionGotcha: 'With `ndots:5`, external names like `api.stripe.com` generate 3 search-domain NXDOMAIN lookups (up to 6 A+AAAA packets) before resolving!',
        verifyCommand: 'dig +trace +nodnssec api.stripe.com',
      },
    },
  },
  'linux-iptables-nat-ebpf': {
    interviewTag: true,
    stepDepth: {
      1: {
        underTheHood: 'Netfilter hooks execute strictly in order: PREROUTING → routing → (INPUT | FORWARD) → POSTROUTING; `conntrack` tracks stateful NAT translations.',
        productionGotcha: 'Exhausting `nf_conntrack_max` drops new packets silently on busy NAT gateways — always alert when `nf_conntrack_count / nf_conntrack_max > 0.8`.',
        verifyCommand: 'sysctl net.netfilter.nf_conntrack_count net.netfilter.nf_conntrack_max',
      },
    },
  },
  'lb-fundamentals-l4-l7': {
    interviewTag: true,
    checkQuestion: {
      question: 'When should you prefer an L4 (TCP/UDP) load balancer over an L7 (HTTP) load balancer?',
      options: [
        'When you need URL path routing (/api vs /static)',
        'When you need ultra-low latency passthrough TLS or non-HTTP protocols',
        'When injecting HTTP response headers',
        'When inspecting JWT cookies at the edge',
      ],
      correctIndex: 1,
      explanation: 'L4 load balancers forward packets by IP/Port without terminating TLS or parsing HTTP headers, delivering millions of PPS with minimal CPU.',
    },
    stepDepth: {
      0: {
        underTheHood: 'L4 LB rewrites L3/L4 headers (or DSR MAC address); L7 LB terminates TCP+TLS, parses HTTP/2 frames, and opens a fresh upstream connection pool.',
        productionGotcha: 'gRPC runs over persistent HTTP/2 TCP connections — an L4 load balancer sends 100% of RPCs to a single backend Pod! Use L7 HTTP/2 balancing.',
      },
    },
  },
  'lb-algorithms-internals': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'Consistent hashing maps nodes & keys onto a 2³² ring with virtual nodes (vnodes) so adding/removing a backend remaps only ~1/N keys.',
        verifyCommand: 'curl -sI https://example.com | grep -iE "server|via|x-cache"',
      },
    },
  },
  'lb-rate-limiting-backpressure': {
    interviewTag: true,
    stepDepth: {
      0: {
        productionGotcha: 'Retrying failed 503/429 responses synchronously without exponential backoff + jitter turns a small outage into a self-inflicted DDoS retry storm.',
      },
    },
  },
  'namespaces-isolation': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'Linux creates container isolation via `clone(CLONE_NEWPID | CLONE_NEWNET | CLONE_NEWNS | CLONE_NEWIPC | CLONE_NEWUTS | CLONE_NEWUSER)` — zero hypervisor overhead.',
        verifyCommand: 'sudo lsns -t pid,net,mnt',
      },
    },
  },
  'cgroups-limits': {
    interviewTag: true,
    checkQuestion: {
      question: 'On Linux cgroups v2, what happens when a container exceeds its CPU limit vs its memory limit?',
      options: [
        'Both trigger SIGKILL immediately',
        'CPU is throttled (latency spikes); memory triggers the OOM killer (Exit 137)',
        'Memory is throttled; CPU triggers OOM killer',
        'Both are ignored in Kubernetes',
      ],
      correctIndex: 1,
      explanation: 'CPU is compressible (CFS quota throttles threads via cpu.max), while memory is incompressible (exceeding memory.max triggers SIGKILL 137).',
    },
    stepDepth: {
      0: {
        underTheHood: 'cgroup v2 unified hierarchy exposes `/sys/fs/cgroup/memory.max`, `memory.current`, `cpu.max`, and `cpu.stat` (`nr_throttled`).',
        verifyCommand: 'cat /sys/fs/cgroup/memory.max && cat /sys/fs/cgroup/cpu.stat',
      },
    },
  },
  'docker-vs-podman': {
    interviewTag: true,
    stepDepth: {
      0: {
        runtimeOverrides: {
          docker: {
            runtimeNote: 'Docker CLI talks REST over /var/run/docker.sock (root daemon) → containerd → runc.',
          },
          podman: {
            runtimeNote: 'Podman is daemonless & rootless by default: forks conmon + crun directly inside user namespaces (no root socket!).',
          },
          containerd: {
            runtimeNote: 'containerd skips dockerd completely — kubelet invokes it directly via CRI gRPC on /run/containerd/containerd.sock.',
          },
        },
        verifyCommand: 'podman info --format "{{.Host.Security.Rootless}}"',
      },
    },
  },
  'etcd-raft-backup-restore': {
    interviewTag: true,
    checkQuestion: {
      question: 'In a 3-node etcd Raft cluster, what happens if 2 nodes lose power simultaneously?',
      options: [
        'The surviving node continues accepting writes normally',
        'Quorum is lost: writes AND default linearizable reads fail (only stale serializable reads succeed)',
        'Kubernetes switches automatically to SQLite',
        'Pods are immediately deleted from all workers',
      ],
      correctIndex: 1,
      explanation: 'Quorum requires floor(N/2)+1 = 2 nodes. With only 1 node up, writes and linearizable reads fail; only `--consistency=s` stale local reads work.',
    },
    stepDepth: {
      1: {
        underTheHood: 'etcd uses etcdutl (v3.5+/3.6) for offline snapshot restore into a fresh `--data-dir`; always verify integrity with `etcdutl snapshot status`.',
        verifyCommand: 'ETCDCTL_API=3 etcdutl snapshot status /backup/etcd.db --write-out=table',
      },
    },
  },
  'reconciliation-loop': {
    interviewTag: true,
    stepDepth: {
      0: {
        runtimeOverrides: {
          k8s: { runtimeNote: 'Upstream kube-controller-manager runs dozens of loops watching kube-apiserver over Informer caches.' },
          k3s: { runtimeNote: 'K3s embeds controller-manager inside a single lightweight binary backed by SQLite via Kine.' },
          eks: { runtimeNote: 'AWS EKS hosts HA controller-manager loops inside an AWS-managed VPC control plane.' },
          aks: { runtimeNote: 'Azure AKS manages multi-AZ control plane controllers with SLA-backed uptime.' },
        },
      },
    },
  },
  'scheduler-placement': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'kube-scheduler runs two sequential phases via the Scheduling Framework: Filter (eliminate invalid nodes) then Score (rank remaining 0–100).',
        productionGotcha: 'Over-requesting `resources.requests` leaves Nodes at 90% "allocated" while real CPU usage sits at 12%, causing Pending pods despite idle machines!',
        verifyCommand: 'kubectl describe nodes | grep -E "Name:|Allocated resources|cpu |memory "',
      },
    },
  },
  'rolling-updates': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'Setting `maxSurge: 1, maxUnavailable: 0` guarantees readyCount never drops below desiredReplicas during a rollout.',
        verifyCommand: 'kubectl rollout status deployment/api --timeout=120s',
      },
    },
  },
  'hpa-cluster-autoscaling': {
    interviewTag: true,
    stepDepth: {
      0: {
        productionGotcha: 'HPA CPU utilization formula is `desired = ceil[currentReplicas * (currentMetric / target)]`. If `resources.requests.cpu` is missing, HPA shows `<unknown>` and NEVER scales!',
        verifyCommand: 'kubectl get hpa -A && kubectl describe hpa <name>',
      },
    },
  },
  'cni-pod-networking': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'Kubelet calls the CNI binary (`ADD`/`DEL`) inside `/opt/cni/bin/` passing the Pod netns path, wiring a veth pair + IPAM address.',
        verifyCommand: 'ls -la /etc/cni/net.d/ && ip -br link',
      },
    },
  },
  'services-kubeproxy-coredns': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'EndpointSlice controllers split large Services (>100 endpoints) into smaller chunks so kube-proxy/Cilium updates stay O(1) incremental.',
        verifyCommand: 'kubectl get endpointslice -A | head -n 20',
      },
    },
  },
  'ingress-gateway-api': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'Gateway API separates personas cleanly: `GatewayClass` (infra vendor), `Gateway` (platform ops/TLS), and `HTTPRoute` (app developers/canaries).',
        verifyCommand: 'kubectl get gatewayclass,gateway,httproute -A',
      },
    },
  },
  'network-policies': {
    interviewTag: true,
    stepDepth: {
      0: {
        productionGotcha: 'Adding a default-deny Egress NetworkPolicy without explicitly allowing UDP/TCP port 53 to kube-dns breaks EVERY DNS lookup in that namespace!',
        verifyCommand: 'kubectl get netpol -A -o wide',
      },
    },
  },
  'volumes-pv-pvc-csi': {
    interviewTag: true,
    stepDepth: {
      0: {
        productionGotcha: 'Default `WaitForFirstConsumer` binding prevents multi-AZ volume errors where an EBS disk created in `us-east-1a` cannot attach to a Pod scheduled in `us-east-1b`.',
        verifyCommand: 'kubectl get sc,pv,pvc -A',
      },
    },
  },
  'pod-probes-crashloop': {
    interviewTag: true,
    checkQuestion: {
      question: 'Which probe should you add for a legacy app that takes 90 seconds to warm up on boot, WITHOUT raising livenessProbe timeout forever?',
      options: ['ReadinessProbe only', 'StartupProbe', 'CronJob', 'NodeSelector'],
      correctIndex: 1,
      explanation: 'StartupProbe pauses both readiness and liveness probes until initial boot succeeds, keeping steady-state failure detection fast afterward.',
    },
    stepDepth: {
      0: {
        productionGotcha: 'Pointing `livenessProbe` at a downstream DB check causes a cascading total-outage restart loop whenever the database blips briefly!',
        verifyCommand: 'kubectl get events --field-selector reason=Unhealthy -A',
      },
    },
  },
  'rbac-serviceaccounts': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'Bound ServiceAccount projected tokens (OIDC JWTs with `exp`) replaced legacy non-expiring Secret tokens in Kubernetes 1.24+.',
        verifyCommand: 'kubectl auth can-i --as=system:serviceaccount:default:app-sa get secrets',
      },
    },
  },
  'pod-security-admission': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'PSA labels enforce `privileged`, `baseline`, or `restricted` per namespace via `enforce`, `warn`, and `audit` modes built straight into kube-apiserver.',
        verifyCommand: 'kubectl get ns --show-labels | grep pod-security',
      },
    },
  },
  'secrets-kms-vault-external-secrets': {
    interviewTag: true,
    stepDepth: {
      0: {
        productionGotcha: 'Kubernetes `Secret` values are only base64-encoded (NOT encrypted) unless you enable KMS EncryptionConfiguration at rest on kube-apiserver!',
        verifyCommand: 'kubectl get externalsecrets -A',
      },
    },
  },
  'incident-response-forensics-k8s': {
    interviewTag: true,
    stepDepth: {
      0: {
        underTheHood: 'Preserve volatile evidence BEFORE deleting a compromised Pod: snapshot logs, `crictl inspect`, network sockets, and quarantine via deny-all NetworkPolicy.',
        verifyCommand: 'kubectl logs --previous <pod> && kubectl get events --sort-by=.lastTimestamp | tail -n 20',
      },
    },
  },
};

export function applyFlagshipDepth(lessons: Lesson[]): Lesson[] {
  return lessons.map((lesson) => {
    const spec = FLAGSHIP_DEPTH[lesson.id];
    if (!spec) return lesson;
    return {
      ...lesson,
      interviewTag: spec.interviewTag ?? lesson.interviewTag,
      checkQuestion: spec.checkQuestion ?? lesson.checkQuestion,
      steps: lesson.steps.map((step, idx) => {
        const s = spec.stepDepth?.[idx];
        if (!s) return step;
        return {
          ...step,
          underTheHood: step.underTheHood ?? s.underTheHood,
          productionGotcha: step.productionGotcha ?? s.productionGotcha,
          verifyCommand: step.verifyCommand ?? s.verifyCommand,
          runtimeOverrides: s.runtimeOverrides
            ? { ...(step.runtimeOverrides ?? {}), ...s.runtimeOverrides }
            : step.runtimeOverrides,
        };
      }),
    };
  });
}
