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

export interface SceneNode {
  id: string;
  label: string;
  sublabel?: string;
  /** X coordinate in SVG viewBox (0..820) */
  x: number;
  /** Y coordinate in SVG viewBox (0..460) */
  y: number;
  shape: NodeShape;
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
    Partial<Pick<SceneNode, 'label' | 'sublabel' | 'callout' | 'accent' | 'shape' | 'dimmed'>>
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
    | 'CKA + CKS';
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
