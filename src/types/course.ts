export type PlatformId =
  | 'docker'
  | 'podman'
  | 'containerd'
  | 'k8s'
  | 'k3s'
  | 'kind'
  | 'eks'
  | 'aks';

export type PlatformScope = 'container' | 'orchestrator';

export type AppView = 'explore' | 'learn' | 'compare' | 'lab' | 'cheatsheets';

export type NodeAccent =
  | 'marigold'
  | 'tangerine'
  | 'plum'
  | 'orchid'
  | 'saffron'
  | 'cream'
  | 'confirm'
  | 'alert';

export type NodeShape =
  | 'hex'
  | 'cube'
  | 'platform'
  | 'tower'
  | 'pod'
  | 'kernel'
  | 'cloud'
  | 'storage';

export type IsoPrimitive =
  | 'iso-device'
  | 'iso-crowd'
  | 'iso-cluster'
  | 'iso-server'
  | 'iso-pod'
  | 'iso-chip'
  | 'iso-switch'
  | 'iso-api'
  | 'iso-vault'
  | 'iso-shield'
  | 'iso-monitor'
  | 'iso-gitops'
  | 'iso-cylinder'
  | 'iso-globe'
  | 'iso-zone'
  /** @deprecated Alias mapping to 'iso-server' for backwards compatibility */
  | 'iso-block';

export type IsoBlockGlyph =
  | 'pod'
  | 'network'
  | 'lb'
  | 'api'
  | 'shield'
  | 'cpu'
  | 'monitor'
  | 'git'
  | 'gpu'
  | 'server';

export interface ResolvedIsoVisual {
  primitive: IsoPrimitive;
  glyph?: IsoBlockGlyph;
}

export type IsoVisualArchetype =
  | Exclude<IsoPrimitive, 'iso-block'>
  | 'client-terminal'
  | 'globe-dns'
  | 'load-balancer'
  | 'firewall-shield'
  | 'cpu-kernel'
  | 'server-rack'
  | 'container-pod'
  | 'database-raft'
  | 'api-hub'
  | 'observability-monitor'
  | 'network-switch'
  | 'namespace-zone'
  | 'cloud-region'
  | 'git-blueprint'
  | 'gpu-accelerator'
  | 'user-crowd';

export interface SceneNode {
  id: string;
  label: string;
  sublabel?: string;
  /** X coordinate in SVG viewBox (0..820) */
  x: number;
  /** Y coordinate in SVG viewBox (0..460) */
  y: number;
  shape: NodeShape;
  /** Optional explicit 3D isometric visual archetype override */
  visual?: IsoVisualArchetype;
  accent: NodeAccent;
  /** Optional callout tag rendered crisp above the node */
  callout?: string;
  /** Optional CPU/load meter 0-100 */
  loadPercent?: number;
  /** Strict semantic state: confirm (ready/ok) or alert (pod crash/OOM/error) */
  status?: 'confirm' | 'alert';
  statusLabel?: string;
  /** Highlight ring when active in current step */
  highlighted?: boolean;
  /** Dimmed when secondary/cached */
  dimmed?: boolean;
}

export interface SceneEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  kind: 'control' | 'data' | 'confirm' | 'alert' | 'dashed';
  animated?: boolean;
  bidirectional?: boolean;
  /** Optional sequential choreography hop order (1-based). Defaults to edge order. */
  sequenceOrder?: number;
}

export interface StageMetric {
  label: string;
  value: string;
  tone?: 'default' | 'confirm' | 'alert' | 'accent';
}

export interface RuntimeOverride {
  /** Replace or augment specific node labels/sublabels/callouts/status for a chosen platform */
  nodePatches?: Record<
    string,
    Partial<Pick<SceneNode, 'label' | 'sublabel' | 'callout' | 'accent' | 'shape' | 'visual' | 'dimmed'>>
  >;
  /** Extra metrics override */
  metricsOverride?: StageMetric[];
  /** Dedicated explanation of how this selected platform handles this step */
  runtimeNote: string;
}

export interface LessonStep {
  id: string;
  shortLabel: string;
  category: 'Problem' | 'Internals' | 'Mechanism' | 'Flow' | 'Failure' | 'Recap';
  title: string;
  paragraphs: string[];
  codeSnippet?: string;
  keyIdea?: string;
  /** Exact kernel structures, /proc paths, syscalls, etcd/netfilter mechanics */
  underTheHood?: string;
  /** Real-world production outage pattern / why this breaks under load */
  productionGotcha?: string;
  /** Exact CLI diagnostic command to run on a real host/cluster */
  verifyCommand?: string;
  whatChanged?: string[];
  metrics: StageMetric[];
  nodes: SceneNode[];
  edges: SceneEdge[];
  /** Which "You'll learn" bullet indices (0-based) become confirmed at or after this step */
  completedObjectives: number[];
  /** Optional platform-specific adaptations when switching Docker/Podman/K8s/K3s/kind/EKS/AKS */
  runtimeOverrides?: Partial<Record<PlatformId, RuntimeOverride>>;
}

export type CurriculumSectionId =
  | 'linux'
  | 'networking'
  | 'kubernetes'
  | 'security';

export interface LessonCheckQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  orderInModule: number;
  title: string;
  subtitle: string;
  durationMin: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  examTag?:
    | 'Linux'
    | 'Networking'
    | 'Load Balancing'
    | 'Core'
    | 'CKA'
    | 'CKS'
    | 'CKA + CKS'
    | 'Platform'
    | 'Prod SRE';
  interviewTag?: boolean;
  checkQuestion?: LessonCheckQuestion;
  scope: PlatformScope;
  defaultPlatform: PlatformId;
  supportedPlatforms: PlatformId[];
  objectives: string[];
  steps: LessonStep[];
}

export interface CourseModule {
  id: string;
  index: string;
  title: string;
  sectionId: CurriculumSectionId;
  sectionLabel: 'Linux' | 'Networking' | 'Kubernetes' | 'Security';
  accent: NodeAccent;
  lessonIds: string[];
}

export interface PlatformProfile {
  id: PlatformId;
  name: string;
  shortName: string;
  scope: PlatformScope;
  tagline: string;
  accent: NodeAccent;
  architectureSummary: string;
  controlPlane: string;
  backingStore: string;
  containerRuntime: string;
  networking: string;
  memoryFootprint: string;
  securityModel: string;
  bestFor: string;
  tradeoffs: string;
  stackLayers: Array<{
    name: string;
    detail: string;
    accent: NodeAccent;
  }>;
  traceSteps: Array<{
    actor: string;
    action: string;
    latencyMs: number;
  }>;
}

export interface CheatsheetGroup {
  id: string;
  title: string;
  category:
    | 'Linux & Networking'
    | 'Load Balancing'
    | 'Docker & Podman'
    | 'Kubernetes'
    | 'Distros & Cloud'
    | 'Debugging';
  description: string;
  commands: Array<{
    cmd: string;
    purpose: string;
    note?: string;
  }>;
}

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export type PodPhase =
  | 'Pending'
  | 'ContainerCreating'
  | 'Running'
  | 'OOMKilled'
  | 'CrashLoopBackOff'
  | 'Terminating';

export interface SimPod {
  id: string;
  name: string;
  nodeId: string | null;
  version: 'v1' | 'v2';
  phase: PodPhase;
  restarts: number;
  cpuMillicores: number;
  memoryMi: number;
  ready: boolean;
}

export interface SimNode {
  id: string;
  name: string;
  role: 'control-plane' | 'worker' | 'host';
  zone: string;
  healthy: boolean;
  cordoned?: boolean;
  cpuCapacity: number;
  memCapacityMi: number;
}

export interface SimEvent {
  id: string;
  timestamp: string;
  type: 'Normal' | 'Warning';
  reason: string;
  object: string;
  message: string;
}

export interface ClusterSimState {
  platform: PlatformId;
  desiredReplicas: number;
  targetVersion: 'v1' | 'v2';
  tickCount: number;
  nodes: SimNode[];
  pods: SimPod[];
  events: SimEvent[];
  autoHealEnabled: boolean;
}
