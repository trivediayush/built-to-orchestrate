import type {
  IsoPrimitive,
  IsoVisualArchetype,
  NodeShape,
  ResolvedIsoVisual,
  SceneNode,
} from '../types/course';

type ResolvableNode = Pick<SceneNode, 'id' | 'label' | 'shape'> & {
  sublabel?: string;
  visual?: IsoVisualArchetype;
  statusLabel?: string;
};

interface PrimitiveRule {
  primitive: Exclude<IsoPrimitive, 'iso-block'>;
  pattern: RegExp;
}

/**
 * Strict 15-tier word-boundary priority resolver mapping all curriculum nodes
 * to their true 3D physical/architectural silhouette.
 *
 * Notice: branches ending in punctuation (`:`, `-`, `+`, `/`) deliberately omit
 * a trailing `\b` because JavaScript treats punctuation-to-space as non-word.
 */
const PRIMITIVE_RULES: PrimitiveRule[] = [
  // 1. People / traffic crowd
  {
    primitive: 'iso-crowd',
    pattern:
      /\b(?:users|clients|traffic|visitors|customers|subscribers|spike|scraper|load\s*gen)\b/i,
  },
  // 2. Laptop / terminal / browser / CLI (runs BEFORE global/edge/internet)
  {
    primitive: 'iso-device',
    pattern:
      /\b(?:client|browser|laptop|workstation|kubectl|cli|terminal|curl|dig)\b|\buser:|\bss\s+-/i,
  },
  // 3. Vault / KMS / HSM / PKI / TLS / SSH
  {
    primitive: 'iso-vault',
    pattern:
      /\b(?:vault|kms|hsm|secret\s*store|secret\.key|pki|cert-?manager|tls\s*1\.3|mtls|openssh|sshd|spire|cosign)\b|\bca\b/i,
  },
  // 4. Control Plane / API Server / Schedulers / Controllers / Operators / Daemons
  //    (runs BEFORE csi/storage so "ESO / CSI Driver" and "CSI Driver" -> iso-api)
  {
    primitive: 'iso-api',
    pattern:
      /\b(?:apiserver|api-?server|control\s*plane|controlplane|scheduler|controller|operator|eso|csi\s*driver|kubelet|systemd|journald|pid\s*1|dockerd|containerd|runc|syscall|workqueue|reconcile|hpa|keda|autoscaler|karpenter|kubeadm|webhook|admission|informer)\b/i,
  },
  // 5. Multi-node clusters & regions (runs BEFORE iso-zone)
  {
    primitive: 'iso-cluster',
    pattern:
      /\b(?:cluster|region\s*[a-z0-9]|availability\s*zone|node\s*pool|eks\s*nodes|aks\s*nodes|fleet)\b|\bzone:\s*us-/i,
  },
  // 6. GitOps / repos / YAML / Helm / manifests / layers
  {
    primitive: 'iso-gitops',
    pattern:
      /\b(?:gitops|git\s*repo|repository|argocd|argo\s*cd|flux|helm|kustomize|yaml|manifest|encryptionconfig|developer\s*cr|image\s*layers|oci\s*bundle|audit\.log|single-stage|ci\s*build)\b|\bsource\s*\+|\bstage\s*[12]:/i,
  },
  // 7. Observability / metrics / alerts / FinOps
  {
    primitive: 'iso-monitor',
    pattern:
      /\b(?:prometheus|otel|alertmanager|metrics\s*server|slo\s*analysis|opencost|vpa\s*recommender|hubble|tcpdump|prober|telemetry)\b|\bps\s*\+\s*lsof/i,
  },
  // 8. Firewalls / Falco / NetworkPolicy / RBAC / OPA / Admission / Limiters
  {
    primitive: 'iso-shield',
    pattern:
      /\b(?:falco|firewall|fw|netpol|networkpolicy|quarantine|psa\s*gate|capabilities\s*gate|seccomp|apparmor|rbac|authz|authn|rolebinding|serviceaccount|pdb|circuit\s*breaker|token\s*bucket|limiter|shedder|trivy|sbom|kube-bench|kyverno|opa|policy|policies|sudo\s*policy|posix|iam|oidc)\b|\brole:/i,
  },
  // 9. Linux kernel / hardware / CPU / RAM / GPU / eBPF verifier
  {
    primitive: 'iso-chip',
    pattern:
      /\b(?:kernel|hardware|cpu|ram|memory|cgroups|gpu|h100|mig\s*slice|ebpf\s*verifier|vfs|runtimeclass|gvisor)\b|\/proc\b/i,
  },
  // 10. Global edge / DNS / Anycast / Internet / Registries
  {
    primitive: 'iso-globe',
    pattern:
      /\b(?:global\s*edge|l4\/l7\s*edge|anycast|geodns|coredns|kube-dns|dns|resolver|cdn|internet|oci\s*registry|evil-c2)\b|root\s*→\s*tld/i,
  },
  // 11. Load balancers / gateways / bridges / CNI / proxies / NICs
  {
    primitive: 'iso-switch',
    pattern:
      /\b(?:load\s*balancer|lb|nlb|alb|ingress|gateway|router|route\s*table|bridge|br0|cni|ebpf|xdp|iptables|prerouting|postrouting|nat|envoy|nginx|haproxy|kube-?proxy|service\s*mesh|ambient\s*ztunnel|nic|eth0|bgp\s*peer|httproute|gatewayclass|headless\s*service)\b|\bforward\s*\(|\bservice:/i,
  },
  // 12. Databases / etcd / storage / volumes / caches
  {
    primitive: 'iso-cylinder',
    pattern:
      /\b(?:etcd|db|database|postgres|mysql|redis|sql|kine|storage|storageclass|pv|pvc|volume|snapshot|disk|swap|page\s*cache|log\s*store|trace\s*store|forensic|content\s*store|endpointslice|tmpfs|backup|hash\s*maps)\b|\bmount:|\/etc\s*&\s*\/var|\/tmp\b|\/var\/log\b/i,
  },
  // 13. Passive grouping boundaries (namespaces, netns, sandboxes, VPCs, subnets)
  {
    primitive: 'iso-zone',
    pattern:
      /\b(?:namespace|pause\s*sandbox|tenant|quota|limitrange|vpc|subnet)\b|\bnetns:|\bns:/i,
  },
  // 14. Pods / containers / workloads
  {
    primitive: 'iso-pod',
    pattern:
      /\b(?:pod|pods|container|deployment|stateful|daemonset|replicaset|rs-v|cronjob|sidecar|workload|billing\s*api|frontend|distroless|canary|user\s*app|user\s*process|worker-[0-9]|pid\s*41)\b|\bjob:|\bapp:|\binit:|\bstable\s*\(v1\)/i,
  },
  // 15. Servers / worker nodes / hosts / VMs
  {
    primitive: 'iso-server',
    pattern: /\b(?:server|backend|node|host|vm|spot\s*worker|fleet)\b/i,
  },
];

const EXPLICIT_VISUAL_MAP: Record<IsoVisualArchetype, Exclude<IsoPrimitive, 'iso-block'>> = {
  'iso-device': 'iso-device',
  'iso-crowd': 'iso-crowd',
  'iso-cluster': 'iso-cluster',
  'iso-server': 'iso-server',
  'iso-pod': 'iso-pod',
  'iso-chip': 'iso-chip',
  'iso-switch': 'iso-switch',
  'iso-api': 'iso-api',
  'iso-vault': 'iso-vault',
  'iso-shield': 'iso-shield',
  'iso-monitor': 'iso-monitor',
  'iso-gitops': 'iso-gitops',
  'iso-cylinder': 'iso-cylinder',
  'iso-globe': 'iso-globe',
  'iso-zone': 'iso-zone',
  // Legacy semantic names
  'client-terminal': 'iso-device',
  'user-crowd': 'iso-crowd',
  'cloud-region': 'iso-cluster',
  'server-rack': 'iso-server',
  'container-pod': 'iso-pod',
  'cpu-kernel': 'iso-chip',
  'gpu-accelerator': 'iso-chip',
  'network-switch': 'iso-switch',
  'load-balancer': 'iso-switch',
  'api-hub': 'iso-api',
  'firewall-shield': 'iso-shield',
  'observability-monitor': 'iso-monitor',
  'git-blueprint': 'iso-gitops',
  'database-raft': 'iso-cylinder',
  'globe-dns': 'iso-globe',
  'namespace-zone': 'iso-zone',
};

const SHAPE_FALLBACK: Record<NodeShape, Exclude<IsoPrimitive, 'iso-block'>> = {
  pod: 'iso-pod',
  cube: 'iso-pod',
  storage: 'iso-cylinder',
  hex: 'iso-api',
  kernel: 'iso-chip',
  tower: 'iso-server',
  platform: 'iso-server',
  cloud: 'iso-globe',
};

function matchPrimitiveRules(text: string): Exclude<IsoPrimitive, 'iso-block'> | null {
  for (const rule of PRIMITIVE_RULES) {
    if (rule.pattern.test(text)) {
      return rule.primitive;
    }
  }
  return null;
}

/**
 * Resolves any SceneNode to one of the 15 distinct 3D isometric silhouettes.
 * Always evaluates `node.visual` override first, then `node.label`, then `node.sublabel`
 * (for non-pod shapes), and finally `node.shape` fallback.
 */
export function resolveNodePrimitive(node: ResolvableNode): ResolvedIsoVisual {
  if (node.visual && EXPLICIT_VISUAL_MAP[node.visual]) {
    return { primitive: EXPLICIT_VISUAL_MAP[node.visual] };
  }

  // Pass 1: Authoritative visible label always wins.
  const labelMatch = matchPrimitiveRules(node.label);
  if (labelMatch) {
    return { primitive: labelMatch };
  }

  // Pass 2: Fall back to sublabel when label is generic (skipping explicit pod workloads).
  if (node.shape !== 'pod' && node.sublabel) {
    const subMatch = matchPrimitiveRules(node.sublabel);
    if (subMatch) {
      return { primitive: subMatch };
    }
  }

  // Pass 3: Structural shape fallback.
  return { primitive: SHAPE_FALLBACK[node.shape] ?? 'iso-server' };
}

/**
 * Convenience helper returning the resolved 3D isometric archetype id directly.
 */
export function resolveVisualArchetype(
  node: ResolvableNode
): Exclude<IsoPrimitive, 'iso-block'> {
  const res = resolveNodePrimitive(node);
  return res.primitive === 'iso-block' ? 'iso-server' : res.primitive;
}

/**
 * Returns true when a node explicitly represents a Raft / consensus / control leader.
 */
export function isLeaderNode(
  node: Pick<SceneNode, 'label' | 'sublabel' | 'statusLabel'>
): boolean {
  const combined = `${node.label} ${node.sublabel ?? ''} ${node.statusLabel ?? ''}`;
  return /\bleader\b/i.test(combined);
}

/**
 * Derives a compact uppercase mono corner tag for `iso-zone` floor tiles (e.g. NS, VPC, CIDR, ZONE).
 */
export function getZoneCornerTag(node: Pick<SceneNode, 'label' | 'sublabel'>): string {
  const text = `${node.label} ${node.sublabel ?? ''}`;
  if (/\bnamespace\b|\bns:/i.test(text)) return 'NS';
  if (/\bnetns:/i.test(text)) return 'NETNS';
  if (/\bvpc\b/i.test(text)) return 'VPC';
  if (/\bsubnet\b/i.test(text)) return 'SUBNET';
  if (/\bcidr\b/i.test(text)) return 'CIDR';
  if (/\bquota|limitrange\b/i.test(text)) return 'QUOTA';
  if (/\btenant\b/i.test(text)) return 'TENANT';
  if (/\bsandbox\b/i.test(text)) return 'SANDBOX';
  return 'ZONE';
}
