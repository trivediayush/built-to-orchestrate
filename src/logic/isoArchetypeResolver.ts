import type {
  IsoBlockGlyph,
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
  resolved: ResolvedIsoVisual;
  pattern: RegExp;
}

/**
 * Strict 7-tier word-boundary priority resolver for the 6 unified Rounded Isometric Primitives:
 * 1. iso-block (pod)       — pods, containers, workloads (NEVER laptop or server rack!)
 * 2. iso-zone              — namespaces, tenants, VPCs, subnets, CIDRs, regions, AZs
 * 3. iso-cylinder          — etcd, Raft, databases, storage, PV/PVC, snapshots, disks
 * 4. iso-globe             — DNS, CoreDNS, GeoDNS, Anycast, BGP, CDN, Internet
 * 5. iso-block (domain)    — network/bridges, LB/ingress, shield/RBAC, API hub, GPU, monitor, git, CPU, server
 * 6. iso-crowd             — plural users, traffic, visitors, clients, subscribers
 * 7. iso-device            — STRICT singular human/client devices (NEVER "dev", "team", or "app"!)
 */
const PRIMITIVE_RULES: PrimitiveRule[] = [
  // 1. Pod / Container workloads FIRST
  {
    resolved: { primitive: 'iso-block', glyph: 'pod' },
    pattern:
      /\b(?:pod|pods|container|containerd|docker|sidecar|initcontainer|workload|deployment|replica|replicas|daemonset|statefulset)\b|-pod\b|\bpod-/i,
  },
  // 2. Bounded floor zones (Namespaces, Tenants, VPCs, Regions, Zones)
  {
    resolved: { primitive: 'iso-zone' },
    pattern:
      /\b(?:namespace|tenant|quota|limitrange|sandbox|vpc|subnet|cidr|vrf|region|zone|az)\b|\bns:/i,
  },
  // 3. Databases & Storage Cylinders
  {
    resolved: { primitive: 'iso-cylinder' },
    pattern:
      /\b(?:etcd|raft|postgres|postgresql|mysql|redis|mongo|mongodb|db|database|storage|pv|pvc|csi|volume|snapshot|disk|s3|bucket|loki|opensearch)\b/i,
  },
  // 4. DNS / Global Edge Globe (explicit network protocols first)
  {
    resolved: { primitive: 'iso-globe' },
    pattern:
      /\b(?:dns|coredns|kube-dns|geodns|anycast|bgp|nameserver|cdn|route53)\b/i,
  },
  // 5. Multiple users / traffic platform (beats generic "global"/"internet")
  {
    resolved: { primitive: 'iso-crowd' },
    pattern: /\b(?:users|traffic|visitors|clients|subscribers)\b/i,
  },
  // 5b. Generic internet / global edge globe
  {
    resolved: { primitive: 'iso-globe' },
    pattern: /\b(?:internet|edge|global)\b/i,
  },
  // 6. Domain-glyph iso-blocks (most specific first)
  {
    resolved: { primitive: 'iso-block', glyph: 'network' },
    pattern:
      /\b(?:bridge|cni|veth|vxlan|ebpf|xdp|cilium|calico|flannel|switch|iptables|ipvs|conntrack|nat|mesh|envoy|istio|conduit)\b/i,
  },
  {
    resolved: { primitive: 'iso-block', glyph: 'lb' },
    pattern:
      /\b(?:load balancer|nlb|alb|elb|metallb|haproxy|nginx|ingress|gateway|router|vip|keepalived|vrrp|ecmp|reverse proxy)\b/i,
  },
  {
    resolved: { primitive: 'iso-block', glyph: 'shield' },
    pattern:
      /\b(?:firewall|rbac|tls|mtls|cert|pki|secret|secrets|vault|kms|kyverno|opa|policy|policies|seccomp|apparmor|falco|auth|iam|oidc|networkpolicy|waf|security)\b/i,
  },
  {
    resolved: { primitive: 'iso-block', glyph: 'api' },
    pattern:
      /\b(?:apiserver|api-server|kube-apiserver|control plane|scheduler|kube-scheduler|controller|kube-controller|operator|webhook|grpc|rest api)\b/i,
  },
  {
    resolved: { primitive: 'iso-block', glyph: 'gpu' },
    pattern:
      /\b(?:gpu|cuda|nvidia|mig|vllm|llm|tensor|inference|tpu|triton|ai cluster|model)\b/i,
  },
  {
    resolved: { primitive: 'iso-block', glyph: 'monitor' },
    pattern:
      /\b(?:prometheus|grafana|otel|opentelemetry|jaeger|metrics|logs|traces|alert|alertmanager|slo|monitor|dashboard|watch|fluent[\s-]?bit)\b/i,
  },
  {
    resolved: { primitive: 'iso-block', glyph: 'git' },
    pattern:
      /\b(?:git|github|gitops|argocd|argo\s*cd|flux|helm|terraform|yaml|manifest|ci|cd|pipeline|registry|oci|image)\b/i,
  },
  {
    resolved: { primitive: 'iso-block', glyph: 'cpu' },
    pattern:
      /\b(?:kernel|ring 0|syscall|linux|cpu|memory|ram|oom|systemd|process|pid|irq|hardware|nic)\b/i,
  },
  {
    resolved: { primitive: 'iso-block', glyph: 'server' },
    pattern:
      /\b(?:worker|node|host|vm|ec2|server|bare metal|kubelet|machine|instance|cluster)\b/i,
  },
  // 7. STRICT single client / human laptop (NEVER match "dev", "team", or "app")
  {
    resolved: { primitive: 'iso-device' },
    pattern:
      /\b(?:user|browser|laptop|workstation|cli|kubectl|curl|engineer|admin|mobile)\b/i,
  },
];

const EXPLICIT_VISUAL_MAP: Record<IsoVisualArchetype, ResolvedIsoVisual> = {
  'container-pod': { primitive: 'iso-block', glyph: 'pod' },
  'namespace-zone': { primitive: 'iso-zone' },
  'cloud-region': { primitive: 'iso-zone' },
  'database-raft': { primitive: 'iso-cylinder' },
  'globe-dns': { primitive: 'iso-globe' },
  'client-terminal': { primitive: 'iso-device' },
  'user-crowd': { primitive: 'iso-crowd' },
  'network-switch': { primitive: 'iso-block', glyph: 'network' },
  'load-balancer': { primitive: 'iso-block', glyph: 'lb' },
  'api-hub': { primitive: 'iso-block', glyph: 'api' },
  'firewall-shield': { primitive: 'iso-block', glyph: 'shield' },
  'cpu-kernel': { primitive: 'iso-block', glyph: 'cpu' },
  'observability-monitor': { primitive: 'iso-block', glyph: 'monitor' },
  'git-blueprint': { primitive: 'iso-block', glyph: 'git' },
  'gpu-accelerator': { primitive: 'iso-block', glyph: 'gpu' },
  'server-rack': { primitive: 'iso-block', glyph: 'server' },
};

const SHAPE_FALLBACK: Record<NodeShape, ResolvedIsoVisual> = {
  pod: { primitive: 'iso-block', glyph: 'pod' },
  cube: { primitive: 'iso-block', glyph: 'pod' },
  storage: { primitive: 'iso-cylinder' },
  hex: { primitive: 'iso-block', glyph: 'api' },
  kernel: { primitive: 'iso-block', glyph: 'cpu' },
  tower: { primitive: 'iso-block', glyph: 'server' },
  platform: { primitive: 'iso-block', glyph: 'server' },
  cloud: { primitive: 'iso-zone' },
};

const GLYPH_TO_ARCHETYPE: Record<IsoBlockGlyph, IsoVisualArchetype> = {
  pod: 'container-pod',
  network: 'network-switch',
  lb: 'load-balancer',
  api: 'api-hub',
  shield: 'firewall-shield',
  cpu: 'cpu-kernel',
  monitor: 'observability-monitor',
  git: 'git-blueprint',
  gpu: 'gpu-accelerator',
  server: 'server-rack',
};

function matchPrimitiveRules(text: string): ResolvedIsoVisual | null {
  for (const rule of PRIMITIVE_RULES) {
    if (rule.pattern.test(text)) {
      return rule.resolved;
    }
  }
  return null;
}

/**
 * Resolves any SceneNode to one of the 6 unified Rounded Isometric Primitives
 * (+ an optional centered glyph when `primitive === 'iso-block'`).
 * Always evaluates `node.label` before `node.sublabel`.
 */
export function resolveNodePrimitive(node: ResolvableNode): ResolvedIsoVisual {
  if (node.visual && EXPLICIT_VISUAL_MAP[node.visual]) {
    return EXPLICIT_VISUAL_MAP[node.visual];
  }

  // Pass 1: Authoritative visible label always wins.
  const labelMatch = matchPrimitiveRules(node.label);
  if (labelMatch) {
    return labelMatch;
  }

  // Pass 2: Fall back to sublabel when label is generic (skipping explicit pod workloads).
  if (node.shape !== 'pod' && node.sublabel) {
    const subMatch = matchPrimitiveRules(node.sublabel);
    if (subMatch) {
      return subMatch;
    }
  }

  // Pass 3: Structural shape fallback.
  return SHAPE_FALLBACK[node.shape] ?? { primitive: 'iso-block', glyph: 'pod' };
}

/**
 * Convenience helper mapping `resolveNodePrimitive` back to a descriptive semantic archetype name.
 */
export function resolveVisualArchetype(node: ResolvableNode): IsoVisualArchetype {
  const res = resolveNodePrimitive(node);
  switch (res.primitive) {
    case 'iso-zone':
      return 'namespace-zone';
    case 'iso-cylinder':
      return 'database-raft';
    case 'iso-globe':
      return 'globe-dns';
    case 'iso-device':
      return 'client-terminal';
    case 'iso-crowd':
      return 'user-crowd';
    case 'iso-block':
    default:
      return GLYPH_TO_ARCHETYPE[res.glyph ?? 'pod'];
  }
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
  if (/\b(?:namespace|ns:)\b/i.test(text)) return 'NS';
  if (/\bvpc\b/i.test(text)) return 'VPC';
  if (/\bsubnet\b/i.test(text)) return 'SUBNET';
  if (/\bcidr\b/i.test(text)) return 'CIDR';
  if (/\bquota|limitrange\b/i.test(text)) return 'QUOTA';
  if (/\btenant\b/i.test(text)) return 'TENANT';
  if (/\bregion\b/i.test(text)) return 'REGION';
  if (/\baz\b/i.test(text)) return 'AZ';
  return 'ZONE';
}
