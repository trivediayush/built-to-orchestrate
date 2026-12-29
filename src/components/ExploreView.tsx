import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Compass,
  FileCode2,
  GitCompare,
  Layers,
  RefreshCw,
  ShieldCheck,
  Terminal,
  Waypoints,
  Wrench,
} from 'lucide-react';
import type { CourseModule, CurriculumSectionId, Lesson, SceneEdge, SceneNode, StageMetric } from '../types/course';
import { GitHubIcon } from './GitHubIcon';
import { IsometricStage } from './IsometricStage';
import type { SidebarFilter } from './CourseSidebar';

interface ExploreViewProps {
  modules: CourseModule[];
  lessonMap: Record<string, Lesson>;
  completedLessonIds: ReadonlySet<string>;
  activeLessonId: string;
  onNavigate: (path: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onSelectRoleFilter: (filter: SidebarFilter, targetLessonId: string) => void;
}

type HeroScenario = 'apply' | 'oomkill' | 'rollout';

const HERO_SCENARIOS: Record<
  HeroScenario,
  {
    label: string;
    caption: string;
    nodes: SceneNode[];
    edges: SceneEdge[];
    metrics: StageMetric[];
  }
> = {
  apply: {
    label: 'Apply Deployment',
    caption: 'API server validates YAML, commits to etcd, and kubelet starts 3 Ready Pods.',
    metrics: [
      { label: 'Desired', value: '3 Pods', tone: 'default' },
      { label: 'Ready', value: '3 / 3', tone: 'confirm' },
      { label: 'Version', value: 'api:v1', tone: 'accent' },
      { label: 'P99 Latency', value: '18 ms', tone: 'confirm' },
    ],
    nodes: [
      { id: 'client', label: 'Ingress', sublabel: 'HTTPS :443', shape: 'cloud', accent: 'cream', x: 140, y: 240 },
      { id: 'api', label: 'kube-apiserver', sublabel: 'Validate & Store', shape: 'hex', accent: 'plum', x: 350, y: 120, highlighted: true, callout: 'kubectl apply -f' },
      { id: 'etcd', label: 'etcd Raft', sublabel: 'Quorum 3/3', shape: 'storage', accent: 'orchid', x: 610, y: 120, status: 'confirm', statusLabel: 'Committed' },
      { id: 'pod1', label: 'api-pod-1', sublabel: 'worker-a · v1', shape: 'pod', accent: 'confirm', x: 390, y: 310, status: 'confirm', statusLabel: 'Ready' },
      { id: 'pod2', label: 'api-pod-2', sublabel: 'worker-b · v1', shape: 'pod', accent: 'confirm', x: 560, y: 360, status: 'confirm', statusLabel: 'Ready' },
      { id: 'pod3', label: 'api-pod-3', sublabel: 'worker-c · v1', shape: 'pod', accent: 'confirm', x: 720, y: 290, status: 'confirm', statusLabel: 'Ready' },
    ],
    edges: [
      { id: 'e-ing-p1', from: 'client', to: 'pod1', kind: 'data', animated: true, sequenceOrder: 1, label: 'TLS' },
      { id: 'e-api-etcd', from: 'api', to: 'etcd', kind: 'control', animated: true, sequenceOrder: 1, label: 'Write' },
      { id: 'e-api-p1', from: 'api', to: 'pod1', kind: 'control', animated: true, sequenceOrder: 2 },
      { id: 'e-api-p2', from: 'api', to: 'pod2', kind: 'control', animated: true, sequenceOrder: 2 },
      { id: 'e-api-p3', from: 'api', to: 'pod3', kind: 'control', animated: true, sequenceOrder: 3 },
      { id: 'e-p1-p2', from: 'pod1', to: 'pod2', kind: 'confirm', animated: false },
    ],
  },
  oomkill: {
    label: 'Trigger OOMKill',
    caption: 'Container hits cgroup memory.max (512Mi). Kernel sends SIGKILL (Exit 137) and kubelet restarts.',
    metrics: [
      { label: 'Desired', value: '3 Pods', tone: 'default' },
      { label: 'Ready', value: '2 / 3', tone: 'alert' },
      { label: 'Exit Code', value: '137 (SIGKILL)', tone: 'alert' },
      { label: 'Restarts', value: '1', tone: 'alert' },
    ],
    nodes: [
      { id: 'client', label: 'Ingress', sublabel: 'Draining pod-2', shape: 'cloud', accent: 'cream', x: 135, y: 245 },
      { id: 'api', label: 'kube-apiserver', sublabel: 'Event: OOMKilled', shape: 'hex', accent: 'plum', x: 350, y: 112 },
      { id: 'etcd', label: 'etcd Raft', sublabel: 'Quorum 3/3', shape: 'storage', accent: 'orchid', x: 620, y: 112, status: 'confirm', statusLabel: 'Healthy' },
      { id: 'pod1', label: 'api-pod-1', sublabel: 'worker-a · v1', shape: 'pod', accent: 'confirm', x: 335, y: 345, status: 'confirm', statusLabel: 'Ready', loadPercent: 62 },
      { id: 'pod2', label: 'api-pod-2', sublabel: '518Mi / 512Mi', shape: 'pod', accent: 'alert', x: 545, y: 380, highlighted: true, status: 'alert', statusLabel: 'OOMKilled 137', callout: 'memory.max hit', loadPercent: 99 },
      { id: 'pod3', label: 'api-pod-3', sublabel: 'worker-c · v1', shape: 'pod', accent: 'confirm', x: 720, y: 255, status: 'confirm', statusLabel: 'Ready', loadPercent: 74 },
    ],
    edges: [
      { id: 'e-ing-p1', from: 'client', to: 'pod1', kind: 'data', animated: true, sequenceOrder: 1, label: 'Failover' },
      { id: 'e-p2-api', from: 'pod2', to: 'api', kind: 'alert', animated: true, sequenceOrder: 1, label: 'SIGKILL' },
      { id: 'e-api-etcd', from: 'api', to: 'etcd', kind: 'alert', animated: true, sequenceOrder: 2, label: 'Event' },
      { id: 'e-ing-p3', from: 'client', to: 'pod3', kind: 'confirm', animated: true, sequenceOrder: 2 },
    ],
  },
  rollout: {
    label: 'Rolling Update v2',
    caption: 'maxSurge=1, maxUnavailable=0 replaces Pods one at a time with zero dropped requests.',
    metrics: [
      { label: 'Desired', value: '3 Pods', tone: 'default' },
      { label: 'Ready', value: '3 / 3', tone: 'confirm' },
      { label: 'Version', value: 'v1 → v2', tone: 'accent' },
      { label: '5xx Drops', value: '0', tone: 'confirm' },
    ],
    nodes: [
      { id: 'client', label: 'Ingress', sublabel: 'Zero-Downtime', shape: 'cloud', accent: 'cream', x: 140, y: 240 },
      { id: 'api', label: 'Deployment Ctrl', sublabel: 'maxSurge: 1', shape: 'hex', accent: 'marigold', x: 350, y: 120, highlighted: true, callout: 'image: api:v2' },
      { id: 'etcd', label: 'ReplicaSet v2', sublabel: 'Scaling Up', shape: 'storage', accent: 'plum', x: 610, y: 120, status: 'confirm', statusLabel: 'Active' },
      { id: 'pod1', label: 'api-pod-v2', sublabel: 'worker-a · v2', shape: 'pod', accent: 'marigold', x: 390, y: 310, status: 'confirm', statusLabel: 'Ready v2' },
      { id: 'pod2', label: 'api-pod-v2', sublabel: 'worker-b · v2', shape: 'pod', accent: 'marigold', x: 560, y: 360, status: 'confirm', statusLabel: 'Ready v2' },
      { id: 'pod3', label: 'api-pod-v1', sublabel: 'Terminating', shape: 'pod', accent: 'cream', x: 720, y: 290, dimmed: true, callout: 'SIGTERM → Drain' },
    ],
    edges: [
      { id: 'e-ing-p1', from: 'client', to: 'pod1', kind: 'confirm', animated: true, sequenceOrder: 1, label: 'v2' },
      { id: 'e-ing-p2', from: 'client', to: 'pod2', kind: 'confirm', animated: true, sequenceOrder: 2, label: 'v2' },
      { id: 'e-api-etcd', from: 'api', to: 'etcd', kind: 'control', animated: true, sequenceOrder: 1, label: 'Rollout' },
      { id: 'e-etcd-p1', from: 'etcd', to: 'pod1', kind: 'control', animated: true, sequenceOrder: 2 },
      { id: 'e-etcd-p3', from: 'etcd', to: 'pod3', kind: 'dashed', animated: false, label: 'Drain' },
    ],
  },
};

const TRACK_ORDER: CurriculumSectionId[] = ['linux', 'networking', 'kubernetes', 'security'];

const TRACK_META: Record<
  CurriculumSectionId,
  {
    label: string;
    icon: typeof Terminal;
    accent: string;
    summary: string;
  }
> = {
  linux: {
    label: 'Linux & OS',
    icon: Terminal,
    accent: '#F95738',
    summary: 'Kernel vs user space, syscalls, PID 1 & signals, memory, OOM killer, cgroups v2, and host debugging.',
  },
  networking: {
    label: 'Networking & eBPF',
    icon: Waypoints,
    accent: '#6D28D9',
    summary: 'TCP/TLS 1.3, DNS/ndots, BGP, netns, veth pairs, iptables vs eBPF XDP/TC, and L4/L7 load balancing.',
  },
  kubernetes: {
    label: 'Kubernetes Core',
    icon: Layers,
    accent: '#D91E75',
    summary: 'Docker/Podman/containerd, etcd Raft, scheduler, Deployments, Gateway API, CSI storage, and cloud distros.',
  },
  security: {
    label: 'Security & Platform SRE',
    icon: ShieldCheck,
    accent: '#E11D48',
    summary: 'CKS hardening, RBAC, PSA, supply chain, Falco, CRDs/Operators, progressive delivery, upgrades, and GPU/DRA.',
  },
};

export function ExploreView({
  modules,
  lessonMap,
  completedLessonIds,
  activeLessonId,
  onNavigate,
  onOpenLesson,
  onSelectRoleFilter,
}: ExploreViewProps) {
  const [scenario, setScenario] = useState<HeroScenario>('apply');
  const [replayKey, setReplayKey] = useState(1);
  const [selectedTrack, setSelectedTrack] = useState<CurriculumSectionId>('kubernetes');

  const totalLessons = useMemo(
    () => modules.reduce((sum, m) => sum + m.lessonIds.length, 0),
    [modules]
  );

  const modulesByTrack = useMemo(() => {
    const grouped: Record<CurriculumSectionId, CourseModule[]> = {
      linux: [],
      networking: [],
      kubernetes: [],
      security: [],
    };
    for (const m of modules) {
      grouped[m.sectionId].push(m);
    }
    return grouped;
  }, [modules]);

  const activeScenario = HERO_SCENARIOS[scenario];
  const activeTrackModules = modulesByTrack[selectedTrack];
  const activeTrackMeta = TRACK_META[selectedTrack];

  const handleSelectScenario = (next: HeroScenario) => {
    setScenario(next);
    setReplayKey((k) => k + 1);
  };

  const pillars = [
    {
      title: 'Visual Internals Curriculum',
      desc: `${modules.length} modules and ${totalLessons} interactive lessons spanning Linux syscalls, eBPF, Docker, and production Kubernetes with code blocks & deep-dive notes.`,
      cta: 'Open Curriculum',
      icon: BookOpen,
      barColor: '#F95738',
      onClick: () => onOpenLesson(activeLessonId),
    },
    {
      title: 'Live kubectl Terminal & Labs',
      desc: 'Run real kubectl commands (get, describe, logs, scale, cordon, drain) in-browser and solve 15 progressive CKA/CKS/SRE incident challenges.',
      cta: 'Launch Incident Labs',
      icon: Activity,
      barColor: '#6D28D9',
      onClick: () => onNavigate('/labs/incidents'),
    },
    {
      title: 'Runtime & Distro Comparisons',
      desc: 'Trace Docker vs Podman vs containerd, K8s vs K3s vs kind, and EKS vs AKS side by side across daemon, CNI, storage, and security internals.',
      cta: 'Compare Architectures',
      icon: GitCompare,
      barColor: '#D91E75',
      onClick: () => onNavigate('/compare/docker-vs-podman'),
    },
    {
      title: 'SRE Runbooks & Calculators',
      desc: 'Interactive symptom-to-root-cause diagnostic trees, QoS & Pod-CIDR capacity calculators, plus copy-ready Linux and kubectl commands.',
      cta: 'Open Runbooks',
      icon: FileCode2,
      barColor: '#E11D48',
      onClick: () => onNavigate('/runbooks'),
    },
  ];

  const roleQuickStarts: Array<{ label: string; filter: SidebarFilter; lessonId: string }> = [
    { label: 'Student / Foundations', filter: 'Foundations', lessonId: 'linux-kernel-syscalls' },
    { label: 'CKA / CKS Prep', filter: 'CKA', lessonId: 'etcd-raft-quorum' },
    { label: 'Interview Prep', filter: 'Interview', lessonId: 'container-namespaces-cgroups' },
    { label: 'Senior / On-Call SRE', filter: 'SRE', lessonId: 'ebpf-internals-xdp-tc' },
  ];

  return (
    <main className="view-soft-reveal max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8 sm:space-y-10">
      {/* 12-Col Above-the-Fold Interactive Hero */}
      <section className="studio-card rounded-3xl p-5 sm:p-7 lg:p-9 studio-grid-bg">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left 5 cols: Crisp Proposition + CTAs + Role Quick-Start Bar */}
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[var(--accent-coral-deep)]">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-coral)]" aria-hidden="true" />
              <span>v2.0 · {modules.length} Modules · {totalLessons} Lessons · Free & Open Source</span>
            </div>

            <h1 className="text-[clamp(2rem,3.6vw,3.1rem)] font-bold tracking-tight leading-[1.08] text-[var(--ink-primary)]">
              See How Linux, Networking & Kubernetes Actually Work.
            </h1>

            <p className="text-[15px] leading-[1.6] text-[var(--ink-body)] max-w-xl">
              An interactive visual engineering studio built for students, CKA/CKS candidates, and senior SREs debugging real production clusters.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenLesson('linux-kernel-syscalls')}
                className="studio-btn-primary inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-[13.5px] font-semibold whitespace-nowrap"
              >
                <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Start Curriculum</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/labs/incidents')}
                className="studio-btn inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-[13.5px] font-semibold whitespace-nowrap"
              >
                <Wrench className="w-4 h-4 text-[var(--accent-violet)] shrink-0" aria-hidden="true" />
                <span>Try Live Incident Lab</span>
              </button>
            </div>

            {/* 4-Pill Role Quick-Start Bar */}
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
              <div className="text-[10.5px] font-mono font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                Quick-Start Path
              </div>
              <div className="flex flex-wrap gap-1.5">
                {roleQuickStarts.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onSelectRoleFilter(item.filter, item.lessonId)}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-coral)] hover:text-[var(--accent-coral-deep)] text-[11.5px] font-semibold text-[var(--ink-body)] transition-colors"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right 7 cols: Live Interactive Isometric Mini-Stage */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="hero-trigger-apply"
                onClick={() => handleSelectScenario('apply')}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] font-semibold transition-colors ${
                  scenario === 'apply'
                    ? 'bg-[var(--ink-primary)] border-[var(--ink-primary)] text-white'
                    : 'studio-btn'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[var(--accent-coral)]" aria-hidden="true" />
                <span>Apply Deployment</span>
              </button>
              <button
                type="button"
                data-testid="hero-trigger-oomkill"
                onClick={() => handleSelectScenario('oomkill')}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] font-semibold transition-colors ${
                  scenario === 'oomkill'
                    ? 'bg-[var(--semantic-alert)] border-[var(--semantic-alert)] text-white'
                    : 'studio-btn'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Trigger OOMKill</span>
              </button>
              <button
                type="button"
                data-testid="hero-trigger-rollout"
                onClick={() => handleSelectScenario('rollout')}
                className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-[12px] font-semibold transition-colors ${
                  scenario === 'rollout'
                    ? 'bg-[var(--accent-violet)] border-[var(--accent-violet)] text-white'
                    : 'studio-btn'
                }`}
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Rolling Update v2</span>
              </button>
            </div>

            <IsometricStage
              lessonId={`hero-${scenario}`}
              nodes={activeScenario.nodes}
              edges={activeScenario.edges}
              metrics={activeScenario.metrics}
              isPaused={false}
              isAutoPlaying={false}
              replayKey={replayKey}
              onTogglePause={() => undefined}
              onToggleAutoPlay={() => undefined}
              onReplay={() => setReplayKey((k) => k + 1)}
              compact
            />

            <p className="text-[12px] font-mono text-[var(--ink-muted)] px-1">
              {activeScenario.caption} Click any node above to inspect its links.
            </p>
          </div>
        </div>
      </section>

      {/* 4 Platform Pillars with Vibrant 3px Top Accent Bars */}
      <section aria-labelledby="pillars-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="pillars-heading" className="text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
              Everything You Need Under One Roof
            </h2>
            <p className="text-sm text-[var(--ink-body)]">
              Visual mental models paired with hands-on kubectl practice, live YAML diffs, and real runbooks.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="studio-card rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div className="h-[3px] w-full" style={{ backgroundColor: pillar.barColor }} />
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
                      style={{ color: pillar.barColor }}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h3 className="text-[15.5px] font-bold text-[var(--ink-primary)] leading-snug">
                      {pillar.title}
                    </h3>
                    <p className="text-[13px] leading-[1.55] text-[var(--ink-body)]">
                      {pillar.desc}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={pillar.onClick}
                    className="studio-btn w-full h-9 inline-flex items-center justify-between px-3 rounded-lg text-[12px] font-semibold"
                  >
                    <span>{pillar.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Track Syllabus Explorer */}
      <section aria-labelledby="syllabus-heading" className="studio-card rounded-3xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[var(--accent-violet-deep)]">
              Interactive Syllabus · {modules.length} Modules · {totalLessons} Lessons
            </div>
            <h2 id="syllabus-heading" className="text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
              Explore Every Track
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Curriculum tracks"
            className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] shrink-0"
          >
            {TRACK_ORDER.map((trackId) => {
              const active = selectedTrack === trackId;
              const meta = TRACK_META[trackId];
              const count = modulesByTrack[trackId].reduce((acc, m) => acc + m.lessonIds.length, 0);
              return (
                <button
                  key={trackId}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedTrack(trackId)}
                  className={`h-9 px-3 rounded-lg text-[12px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[var(--ink-primary)] text-white shadow-sm'
                      : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {meta.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-subtle)]">
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-[var(--ink-muted)]">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: activeTrackMeta.accent }} />
                <span>{activeTrackMeta.label}</span>
                <span>·</span>
                <span>{activeTrackModules.length} modules</span>
              </div>
              <p className="text-sm text-[var(--ink-body)]">{activeTrackMeta.summary}</p>
            </div>
            {activeTrackModules[0]?.lessonIds[0] && (
              <button
                type="button"
                onClick={() => onOpenLesson(activeTrackModules[0].lessonIds[0])}
                className="studio-btn-primary inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold shrink-0 self-start md:self-center"
              >
                <span>Start Track</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {activeTrackModules.map((mod) => {
              const doneCount = mod.lessonIds.filter((id) => completedLessonIds.has(id)).length;
              const firstLessonId = mod.lessonIds[0];
              return (
                <div
                  key={mod.id}
                  className="p-4 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[var(--ink-muted)]">
                      <span className="font-bold" style={{ color: activeTrackMeta.accent }}>
                        MODULE {mod.index}
                      </span>
                      <span className="tabular-nums">
                        {doneCount}/{mod.lessonIds.length} done
                      </span>
                    </div>
                    <h3 className="text-[14.5px] font-bold text-[var(--ink-primary)] leading-snug">
                      {mod.title}
                    </h3>
                    <ul className="space-y-1">
                      {mod.lessonIds.slice(0, 4).map((lid) => {
                        const l = lessonMap[lid];
                        if (!l) return null;
                        return (
                          <li key={lid}>
                            <button
                              type="button"
                              onClick={() => onOpenLesson(lid)}
                              className="w-full text-left text-[12px] text-[var(--ink-body)] hover:text-[var(--accent-coral-deep)] truncate transition-colors"
                            >
                              · {l.title}
                            </button>
                          </li>
                        );
                      })}
                      {mod.lessonIds.length > 4 && (
                        <li className="text-[11px] font-mono text-[var(--ink-muted)]">
                          +{mod.lessonIds.length - 4} more lessons
                        </li>
                      )}
                    </ul>
                  </div>

                  {firstLessonId && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(firstLessonId)}
                      className="studio-btn w-full h-8 inline-flex items-center justify-between px-3 rounded-lg text-[11.5px] font-semibold"
                    >
                      <span>Open Module</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="pt-4 pb-8 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="https://github.com/trivediayush/built-to-orchestrate"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-coral)] transition-colors"
          >
            <GitHubIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Built to Orchestrate v2.0 on GitHub</span>
          </a>
          <span>Free, open-source engineering education by Ayush Trivedi.</span>
        </div>
        <div className="flex flex-wrap items-center gap-4 font-semibold">
          <button type="button" onClick={() => onOpenLesson(activeLessonId)} className="hover:text-[var(--ink-primary)]">
            Curriculum
          </button>
          <button type="button" onClick={() => onNavigate('/labs/incidents')} className="hover:text-[var(--ink-primary)]">
            Incident Labs
          </button>
          <button type="button" onClick={() => onNavigate('/compare/docker-vs-podman')} className="hover:text-[var(--ink-primary)]">
            Compare
          </button>
          <button type="button" onClick={() => onNavigate('/runbooks')} className="hover:text-[var(--ink-primary)]">
            Runbooks
          </button>
          <a
            href="https://devops.atrivedi.online/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--accent-coral-deep)] transition-colors"
          >
            DevOps Cheatsheets ↗
          </a>
          <a
            href="https://practice.atrivedi.online/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[var(--accent-violet-deep)] transition-colors"
          >
            DevOps Practice ↗
          </a>
        </div>
      </footer>
    </main>
  );
}
