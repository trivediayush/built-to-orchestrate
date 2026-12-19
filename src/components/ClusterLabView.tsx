import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  GitFork,
  Layers,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ServerOff,
  Terminal,
  Wrench,
  Zap,
} from 'lucide-react';
import { PLATFORMS, PLATFORM_MAP } from '../data/platforms';
import {
  createInitialCluster,
  getClusterSummary,
  injectPodFault,
  reconcileCluster,
  scaleCluster,
  toggleNodeFailure,
  triggerRollingUpdate,
} from '../logic/clusterSimulator';
import {
  LB_ALGORITHM_META,
  createInitialLbState,
  dispatchLbBurst,
  dispatchLbRequest,
  drainActiveConnections,
  setLbAlgorithm,
  toggleBackendHealth,
  updateBackendWeight,
  type LbAlgorithm,
  type LbSimState,
} from '../logic/loadBalancerSimulator';
import type { ClusterSimState, PlatformId, SimPod } from '../types/course';
import type { YamlTemplateId } from '../logic/yamlCommandSimulator';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';
import { YamlCommandLab } from './YamlCommandLab';
import { ChallengesPanel } from './ChallengesPanel';

export type LabMode = 'cluster' | 'load-balancer' | 'yaml-trace' | 'challenges';

interface ClusterLabViewProps {
  initialPlatform?: PlatformId;
  initialMode?: LabMode;
  initialTemplateId?: YamlTemplateId | null;
  mode?: LabMode;
  onModeChange?: (mode: LabMode) => void;
}

const LB_ALGORITHMS: LbAlgorithm[] = [
  'round-robin',
  'weighted',
  'least-conn',
  'consistent-hash',
];

function getPodVisual(pod: SimPod) {
  if (pod.phase === 'OOMKilled' || pod.phase === 'CrashLoopBackOff') {
    return {
      bg: 'bg-[var(--color-alert-soft)]',
      border: 'border-[var(--color-alert)]',
      text: 'text-[var(--color-alert)]',
      label: pod.phase,
    };
  }
  if (pod.phase === 'Running' && pod.ready) {
    return {
      bg: 'bg-[var(--color-confirm-soft)]',
      border: 'border-[var(--color-confirm)]',
      text: 'text-[var(--color-confirm)]',
      label: `Ready · ${pod.version}`,
    };
  }
  return {
    bg: 'bg-[var(--color-marigold-soft)]',
    border: 'border-[var(--color-marigold-deep)]',
    text: 'text-[var(--color-marigold-deep)]',
    label: `${pod.phase} · ${pod.version}`,
  };
}

export function ClusterLabView({
  initialPlatform = 'k8s',
  initialMode = 'yaml-trace',
  initialTemplateId = null,
  mode,
  onModeChange,
}: ClusterLabViewProps) {
  const { t } = useLanguage();
  const [internalMode, setInternalMode] = useState<LabMode>(initialMode);
  const labMode = mode ?? internalMode;
  const setLabMode = (next: LabMode) => {
    setInternalMode(next);
    onModeChange?.(next);
  };

  // --- Cluster Orchestrator State ---
  const [sim, setSim] = useState<ClusterSimState>(() =>
    createInitialCluster(initialPlatform, 3)
  );

  // --- Load Balancer Simulator State ---
  const [lb, setLb] = useState<LbSimState>(() => createInitialLbState('round-robin'));
  const [hashKeyInput, setHashKeyInput] = useState('user-42');

  // Automatic controller reconciliation heartbeat every 1.8s when auto-heal is enabled
  useEffect(() => {
    if (labMode !== 'cluster' || !sim.autoHealEnabled) return;
    const needsWork =
      sim.pods.some(
        (p) =>
          p.phase === 'ContainerCreating' ||
          p.phase === 'Pending' ||
          p.phase === 'OOMKilled' ||
          p.phase === 'CrashLoopBackOff' ||
          p.version !== sim.targetVersion
      ) || sim.pods.length !== sim.desiredReplicas;

    if (!needsWork) return;

    const timer = window.setTimeout(() => {
      setSim((prev) => reconcileCluster(prev));
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [labMode, sim]);

  const profile = PLATFORM_MAP[sim.platform];
  const summary = getClusterSummary(sim);
  const pendingPods = sim.pods.filter((p) => !p.nodeId);

  const handleSwitchPlatform = (platform: PlatformId) => {
    setSim(createInitialCluster(platform, 3));
  };

  const generatedCommand =
    profile.scope === 'container'
      ? `${sim.platform === 'podman' ? 'podman' : sim.platform === 'containerd' ? 'nerdctl' : 'docker'} run -d --memory=512m --cpus=0.5 api:${sim.targetVersion}  # ×${sim.desiredReplicas} instances`
      : `kubectl scale deployment/api --replicas=${sim.desiredReplicas} && kubectl set image deploy/api app=api:${sim.targetVersion}`;

  const healthyBackends = lb.backends.filter((b) => b.healthy).length;
  const maxHandled = Math.max(1, ...lb.backends.map((b) => b.totalHandled));
  const algoMeta = LB_ALGORITHM_META[lb.algorithm];

  const compactModeSwitcher = (
    <div
      role="tablist"
      aria-label="Choose interactive lab"
      className="inline-flex items-center gap-1 p-1 rounded-lg bg-[var(--color-cream)] border border-[var(--color-sand-strong)] shrink-0"
    >
      <button
        type="button"
        role="tab"
        aria-selected={labMode === 'yaml-trace'}
        onClick={() => setLabMode('yaml-trace')}
        data-testid="lab-tab-yaml"
        className={`inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-bold leading-none border whitespace-nowrap transition-colors ${
          labMode === 'yaml-trace'
            ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[var(--color-btn-border)]'
            : 'bg-transparent text-[var(--color-ink-body)] border-transparent hover:text-[var(--color-ink)]'
        }`}
      >
        <Terminal className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{t(UI_TEXT.lab.yamlTab)}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={labMode === 'cluster'}
        onClick={() => setLabMode('cluster')}
        className={`inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-bold leading-none border whitespace-nowrap transition-colors ${
          labMode === 'cluster'
            ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[var(--color-btn-border)]'
            : 'bg-transparent text-[var(--color-ink-body)] border-transparent hover:text-[var(--color-ink)]'
        }`}
      >
        <Layers className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{t(UI_TEXT.lab.clusterTab)}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={labMode === 'load-balancer'}
        onClick={() => setLabMode('load-balancer')}
        className={`inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-bold leading-none border whitespace-nowrap transition-colors ${
          labMode === 'load-balancer'
            ? 'bg-[#7c3aed] text-white border-[var(--color-btn-border)]'
            : 'bg-transparent text-[var(--color-ink-body)] border-transparent hover:text-[var(--color-ink)]'
        }`}
      >
        <GitFork className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{t(UI_TEXT.lab.lbTab)}</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={labMode === 'challenges'}
        onClick={() => setLabMode('challenges')}
        data-testid="lab-tab-challenges"
        className={`inline-flex items-center gap-1 h-7 px-2 rounded-md text-[11px] font-bold leading-none border whitespace-nowrap transition-colors ${
          labMode === 'challenges'
            ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[var(--color-btn-border)]'
            : 'bg-transparent text-[var(--color-ink-body)] border-transparent hover:text-[var(--color-ink)]'
        }`}
      >
        <Wrench className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{t(UI_TEXT.lab.challengesTab)}</span>
      </button>
    </div>
  );

  // Full-Viewport 2-Pane Kubernetes YAML Studio
  if (labMode === 'yaml-trace') {
    return (
      <YamlCommandLab
        initialTemplateId={initialTemplateId}
        modeSwitcher={compactModeSwitcher}
      />
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-3.5 sm:px-4 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-5">
      {/* Header + 3-Lab Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3.5 sm:gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono font-semibold text-[var(--color-plum-deep)]">
            {labMode === 'cluster'
              ? t(UI_TEXT.lab.kickerCluster)
              : labMode === 'challenges'
              ? t(UI_TEXT.lab.kickerChallenges)
              : t(UI_TEXT.lab.kickerLb)}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink)]">
            {labMode === 'cluster'
              ? t(UI_TEXT.lab.titleCluster)
              : labMode === 'challenges'
              ? t(UI_TEXT.lab.titleChallenges)
              : t(UI_TEXT.lab.titleLb)}
          </h1>
          <p className="text-sm text-[var(--color-ink-body)] max-w-3xl">
            {labMode === 'cluster'
              ? t(UI_TEXT.lab.subtitleCluster)
              : labMode === 'challenges'
              ? t(UI_TEXT.lab.subtitleChallenges)
              : t(UI_TEXT.lab.subtitleLb)}
          </p>
        </div>

        <div className="shrink-0 xl:self-end overflow-x-auto no-scrollbar max-w-full">{compactModeSwitcher}</div>
      </div>

      {/* ================================================================= */}
      {/* LAB 0: FIX THE BROKEN CLUSTER & YAML CHALLENGES                   */}
      {/* ================================================================= */}
      {labMode === 'challenges' && <ChallengesPanel />}

      {/* ================================================================= */}
      {/* LAB 1: CLUSTER ORCHESTRATOR SANDBOX                               */}
      {/* ================================================================= */}
      {labMode === 'cluster' && (
        <>
          {/* Platform Switcher */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2 sm:gap-3">
            <span className="text-xs font-semibold text-[var(--color-ink-body)]">
              Target Runtime / Distribution:
            </span>
            <div
              role="group"
              aria-label="Choose runtime or Kubernetes distribution"
              className="grid grid-cols-4 sm:flex sm:items-center gap-1 p-1.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)] w-full sm:w-auto"
            >
              {PLATFORMS.map((p) => {
                const active = sim.platform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSwitchPlatform(p.id)}
                    className={`h-8 sm:h-auto px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold border whitespace-nowrap text-center transition-colors ${
                      active
                        ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[var(--color-btn-border)] shadow-[0_2px_0_var(--color-btn-shadow)]'
                        : 'bg-transparent text-[var(--color-ink-body)] border-transparent hover:text-[var(--color-ink)] hover:bg-[var(--color-paper)]'
                    }`}
                  >
                    {p.shortName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Control Bar */}
          <div className="card-paper rounded-2xl p-3.5 sm:p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5">
              {/* Replica Stepper */}
              <div className="inline-flex items-center justify-between sm:justify-start gap-2 h-9 px-3 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)]">
                <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
                  Replicas
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSim((s) => scaleCluster(s, s.desiredReplicas - 1))}
                    disabled={sim.desiredReplicas <= 1}
                    aria-label="Scale down replicas"
                    className="p-1 rounded-md bg-[var(--color-paper)] border border-[var(--color-btn-border)] text-[var(--color-ink)] disabled:opacity-40"
                  >
                    <Minus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </button>
                  <span
                    data-testid="lab-desired-replicas"
                    className="w-4 sm:w-5 text-center text-sm font-mono font-bold tabular-nums"
                  >
                    {sim.desiredReplicas}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSim((s) => scaleCluster(s, s.desiredReplicas + 1))}
                    disabled={sim.desiredReplicas >= 6}
                    aria-label="Scale up replicas"
                    className="p-1 rounded-md bg-[var(--color-paper)] border border-[var(--color-btn-border)] text-[var(--color-ink)] disabled:opacity-40"
                  >
                    <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSim((s) => triggerRollingUpdate(s))}
                className="tactile-btn inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-xl bg-[var(--color-plum-soft)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap"
              >
                <RefreshCw
                  className="w-3.5 h-3.5 text-[var(--color-plum-deep)] shrink-0"
                  aria-hidden="true"
                />
                <span>Rollout {sim.targetVersion === 'v1' ? 'v1 → v2' : 'v2 → v1'}</span>
              </button>

              <button
                type="button"
                onClick={() => setSim((s) => injectPodFault(s, 'OOMKilled'))}
                className="tactile-btn inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-xl bg-[var(--color-alert-soft)] text-xs font-bold text-[var(--color-alert)] whitespace-nowrap"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Inject OOMKilled</span>
              </button>

              <button
                type="button"
                onClick={() => setSim((s) => injectPodFault(s, 'CrashLoopBackOff'))}
                className="tactile-btn inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-xl bg-[var(--color-alert-soft)] text-xs font-bold text-[var(--color-alert)] whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Trigger CrashLoop</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 sm:gap-2.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--color-sand)]">
              <label className="col-span-2 sm:col-span-1 inline-flex items-center justify-between sm:justify-start gap-2 h-9 sm:h-auto px-3 sm:px-0 rounded-xl sm:rounded-none bg-[var(--color-canvas)] sm:bg-transparent border sm:border-0 border-[var(--color-sand-strong)] text-xs font-semibold text-[var(--color-ink)] cursor-pointer">
                <span>Auto-Reconcile</span>
                <input
                  type="checkbox"
                  checked={sim.autoHealEnabled}
                  onChange={(e) =>
                    setSim((s) => ({ ...s, autoHealEnabled: e.target.checked }))
                  }
                  className="accent-[var(--color-plum)] w-4 h-4"
                />
              </label>

              <button
                type="button"
                onClick={() => setSim((s) => reconcileCluster(s))}
                className="tactile-btn inline-flex items-center justify-center h-9 sm:h-auto px-3 py-1.5 rounded-xl sm:rounded-lg bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a] whitespace-nowrap"
              >
                Step Loop
              </button>

              <button
                type="button"
                onClick={() => setSim(createInitialCluster(sim.platform, 3))}
                className="tactile-btn inline-flex items-center justify-center gap-1 h-9 sm:h-auto px-3 py-1.5 rounded-xl sm:rounded-lg bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset
              </button>
            </div>
          </div>

          {/* Main Split: Interactive Node/Pod Topology + Live Events */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left 8 Cols: Live Cluster Topology */}
            <div className="xl:col-span-8 space-y-4">
              {/* Live Summary Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="card-paper rounded-xl p-3">
                  <div className="text-[11px] font-semibold uppercase text-[var(--color-ink-muted)]">
                    Ready Workloads
                  </div>
                  <div
                    data-testid="lab-ready-count"
                    className="text-lg font-mono font-bold tabular-nums text-[var(--color-confirm)] mt-0.5"
                  >
                    {summary.readyCount} / {sim.desiredReplicas}
                  </div>
                </div>
                <div className="card-paper rounded-xl p-3">
                  <div className="text-[11px] font-semibold uppercase text-[var(--color-ink-muted)]">
                    Pod Alerts
                  </div>
                  <div
                    data-testid="lab-alert-count"
                    className={`text-lg font-mono font-bold tabular-nums mt-0.5 ${
                      summary.alertCount > 0
                        ? 'text-[var(--color-alert)]'
                        : 'text-[var(--color-ink)]'
                    }`}
                  >
                    {summary.alertCount}
                  </div>
                </div>
                <div className="card-paper rounded-xl p-3">
                  <div className="text-[11px] font-semibold uppercase text-[var(--color-ink-muted)]">
                    Active Release
                  </div>
                  <div className="text-lg font-mono font-bold tabular-nums text-[var(--color-plum-deep)] mt-0.5">
                    api:{sim.targetVersion}
                  </div>
                </div>
                <div className="card-paper rounded-xl p-3">
                  <div className="text-[11px] font-semibold uppercase text-[var(--color-ink-muted)]">
                    Cluster Memory
                  </div>
                  <div className="text-lg font-mono font-bold tabular-nums text-[var(--color-ink)] mt-0.5">
                    {summary.totalMemoryMi} MiB
                  </div>
                </div>
              </div>

              {/* Pending Queue if any pods are unscheduled */}
              {pendingPods.length > 0 && (
                <div className="p-3.5 rounded-xl bg-[var(--color-marigold-soft)] border-[1.5px] border-[var(--color-marigold-deep)] flex flex-wrap items-center gap-3">
                  <span className="text-xs font-bold text-[var(--color-ink)]">
                    Scheduling Queue (Pending):
                  </span>
                  {pendingPods.map((pod) => (
                    <span
                      key={pod.id}
                      className="px-2.5 py-1 rounded-lg bg-[var(--color-paper)] border border-[var(--color-ink)] text-xs font-mono font-semibold"
                    >
                      {pod.name}
                    </span>
                  ))}
                </div>
              )}

              {/* Nodes & Pods Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sim.nodes.map((node) => {
                  const hostedPods = sim.pods.filter((p) => p.nodeId === node.id);
                  const isControlPlane = node.role === 'control-plane';

                  return (
                    <div
                      key={node.id}
                      className={`card-paper rounded-2xl p-4 flex flex-col justify-between gap-4 transition-[background-color,border-color,box-shadow] duration-150 ${
                        !node.healthy
                          ? 'bg-[var(--color-alert-soft)]/50 border-[var(--color-alert)]'
                          : isControlPlane
                          ? 'bg-[var(--color-plum-soft)]/50 border-[var(--color-plum)]'
                          : ''
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] font-mono font-semibold text-[var(--color-ink-muted)]">
                              {node.role.toUpperCase()} · {node.zone}
                            </div>
                            <h3 className="text-base font-bold text-[var(--color-ink)] mt-0.5">
                              {node.name}
                            </h3>
                          </div>
                          <span
                            className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                              node.healthy
                                ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                                : 'bg-[var(--color-alert-soft)] border-[var(--color-alert)] text-[var(--color-alert)]'
                            }`}
                          >
                            {node.healthy ? 'Ready' : 'NotReady'}
                          </span>
                        </div>

                        {isControlPlane ? (
                          <div className="space-y-1.5 text-xs text-[var(--color-ink-body)] bg-[var(--color-paper)] p-3 rounded-xl border border-[var(--color-sand-strong)]">
                            <div>
                              <span className="font-semibold text-[var(--color-ink)]">Control:</span>{' '}
                              {profile.controlPlane}
                            </div>
                            <div>
                              <span className="font-semibold text-[var(--color-ink)]">Store:</span>{' '}
                              {profile.backingStore}
                            </div>
                            <div>
                              <span className="font-semibold text-[var(--color-ink)]">CNI:</span>{' '}
                              {profile.networking}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {hostedPods.length === 0 ? (
                              <div className="p-3 rounded-xl border border-dashed border-[var(--color-sand-strong)] text-xs text-center text-[var(--color-ink-muted)]">
                                {node.healthy ? 'No active pods scheduled' : 'All pods evicted'}
                              </div>
                            ) : (
                              hostedPods.map((pod) => {
                                const vis = getPodVisual(pod);
                                return (
                                  <div
                                    key={pod.id}
                                    className={`p-2.5 rounded-xl border-[1.5px] ${vis.bg} ${vis.border} flex items-center justify-between gap-2`}
                                  >
                                    <div className="min-w-0">
                                      <div className="text-xs font-mono font-bold text-[var(--color-ink)] truncate">
                                        {pod.name}
                                      </div>
                                      <div
                                        className={`text-[11px] font-mono font-semibold ${vis.text}`}
                                      >
                                        {vis.label}
                                        {pod.restarts > 0 ? ` · ↻${pod.restarts}` : ''}
                                      </div>
                                    </div>
                                    <div className="text-[11px] font-mono tabular-nums text-[var(--color-ink-body)] shrink-0">
                                      {pod.memoryMi}Mi
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        )}
                      </div>

                      {!isControlPlane && (
                        <button
                          type="button"
                          onClick={() => setSim((s) => toggleNodeFailure(s, node.id))}
                          className={`tactile-btn w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                            node.healthy
                              ? 'bg-[var(--color-paper)] text-[var(--color-ink)]'
                              : 'bg-[var(--color-confirm-soft)] text-[var(--color-confirm)]'
                          }`}
                        >
                          {node.healthy ? (
                            <>
                              <ServerOff
                                className="w-3.5 h-3.5 text-[var(--color-alert)]"
                                aria-hidden="true"
                              />
                              Simulate Node Failure
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Restore Node Online
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Equivalent CLI Command */}
              <div className="card-paper rounded-2xl p-4 space-y-1.5">
                <div className="text-xs font-semibold text-[var(--color-ink-muted)]">
                  Equivalent {profile.name} Command
                </div>
                <pre className="p-3 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)] text-xs font-mono text-[var(--color-ink)] overflow-x-auto">
                  <code>{generatedCommand}</code>
                </pre>
              </div>
            </div>

            {/* Right 4 Cols: Live Reconciliation Event Stream */}
            <aside
              aria-label="Cluster reconciliation events"
              className="xl:col-span-4 card-paper rounded-2xl p-4 flex flex-col max-h-[600px]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[var(--color-sand)]">
                <h2 className="text-sm font-bold text-[var(--color-ink)]">
                  Live Event Stream
                </h2>
                <span className="text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
                  {sim.events.length} events
                </span>
              </div>

              <ul className="mt-3 space-y-2.5 overflow-y-auto pr-1 flex-1">
                {sim.events.map((ev) => {
                  const isWarn = ev.type === 'Warning';
                  return (
                    <li
                      key={ev.id}
                      className={`p-3 rounded-xl border text-xs space-y-1 ${
                        isWarn
                          ? 'bg-[var(--color-alert-soft)]/70 border-[var(--color-alert-border)]'
                          : 'bg-[var(--color-canvas)] border-[var(--color-sand-strong)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono">
                        <span
                          className={`font-bold ${
                            isWarn
                              ? 'text-[var(--color-alert)]'
                              : 'text-[var(--color-plum-deep)]'
                          }`}
                        >
                          {ev.reason}
                        </span>
                        <span className="text-[10px] tabular-nums text-[var(--color-ink-muted)]">
                          {ev.timestamp}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] font-semibold text-[var(--color-ink)]">
                        {ev.object}
                      </div>
                      <p className="text-[var(--color-ink-body)] leading-relaxed">
                        {ev.message}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </aside>
          </div>
        </>
      )}

      {/* ================================================================= */}
      {/* LAB 2: INTERACTIVE LOAD BALANCER SIMULATOR                        */}
      {/* ================================================================= */}
      {labMode === 'load-balancer' && (
        <>
          {/* Algorithm Picker + Dispatch Bar */}
          <div className="card-paper rounded-2xl p-3.5 sm:p-4 space-y-3.5 sm:space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Algorithm Radio Group */}
              <div
                role="group"
                aria-label="Choose load balancing algorithm"
                className="grid grid-cols-2 sm:inline-flex sm:flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)]"
              >
                {LB_ALGORITHMS.map((alg) => {
                  const active = lb.algorithm === alg;
                  return (
                    <button
                      key={alg}
                      type="button"
                      onClick={() => setLb((prev) => setLbAlgorithm(prev, alg))}
                      aria-pressed={active}
                      className={`h-8 sm:h-auto px-2 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-[background-color,border-color,color,box-shadow] duration-150 ${
                        active
                          ? 'bg-[var(--color-marigold)] text-[#1f120a] border border-[var(--color-btn-border)] shadow-[0_2px_0_var(--color-btn-shadow)]'
                          : 'text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:bg-[var(--color-paper)]'
                      }`}
                    >
                      {LB_ALGORITHM_META[alg].label}
                    </button>
                  );
                })}
              </div>

              {/* Dispatch Controls */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                {lb.algorithm === 'consistent-hash' && (
                  <label className="col-span-2 sm:col-span-1 inline-flex items-center justify-between sm:justify-start gap-2 text-xs font-semibold text-[var(--color-ink)]">
                    <span>Key:</span>
                    <input
                      type="text"
                      value={hashKeyInput}
                      onChange={(e) => setHashKeyInput(e.target.value)}
                      placeholder="user-42"
                      className="flex-1 sm:flex-initial sm:w-28 px-2.5 py-1.5 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] text-xs font-mono font-semibold text-[var(--color-ink)] focus:outline-2 focus:outline-[var(--color-plum)]"
                    />
                  </label>
                )}

                <button
                  type="button"
                  data-testid="lb-send-one"
                  onClick={() =>
                    setLb((prev) =>
                      dispatchLbRequest(
                        prev,
                        prev.algorithm === 'consistent-hash' ? hashKeyInput : undefined
                      )
                    )
                  }
                  className="tactile-btn inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a] whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Send +1 Request</span>
                </button>

                <button
                  type="button"
                  data-testid="lb-send-burst"
                  onClick={() =>
                    setLb((prev) =>
                      dispatchLbBurst(
                        prev,
                        10,
                        prev.algorithm === 'consistent-hash' ? undefined : undefined
                      )
                    )
                  }
                  className="tactile-btn inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--color-plum-soft)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap"
                >
                  <Activity className="w-3.5 h-3.5 text-[var(--color-plum-deep)] shrink-0" aria-hidden="true" />
                  <span>Send +10 Burst</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLb((prev) => drainActiveConnections(prev))}
                  className="tactile-btn inline-flex items-center justify-center h-9 px-3 rounded-xl bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap"
                >
                  Drain Active Conns
                </button>

                <button
                  type="button"
                  onClick={() => setLb(createInitialLbState(lb.algorithm))}
                  className="tactile-btn inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Active Algorithm Explanation Strip */}
            <div className="p-3 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-bold text-[var(--color-plum-deep)]">
                  {algoMeta.label}:
                </span>{' '}
                <span className="text-[var(--color-ink)]">{algoMeta.summary}</span>
              </div>
              <div className="text-[var(--color-ink-muted)] shrink-0">
                <span className="font-semibold text-[var(--color-ink)]">Best for:</span>{' '}
                {algoMeta.bestFor}
              </div>
            </div>
          </div>

          {/* Main Split: Backend Server Pool + Live Dispatch Trace */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-8 space-y-4">
              {/* KPI Summary Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="card-paper rounded-xl p-3">
                  <div className="text-[11px] font-semibold uppercase text-[var(--color-ink-muted)]">
                    Healthy Pool
                  </div>
                  <div
                    data-testid="lb-healthy-pool"
                    className={`text-lg font-mono font-bold tabular-nums mt-0.5 ${
                      healthyBackends > 0
                        ? 'text-[var(--color-confirm)]'
                        : 'text-[var(--color-alert)]'
                    }`}
                  >
                    {healthyBackends} / {lb.backends.length}
                  </div>
                </div>
                <div className="card-paper rounded-xl p-3">
                  <div className="text-[11px] font-semibold uppercase text-[var(--color-ink-muted)]">
                    Total Dispatched
                  </div>
                  <div
                    data-testid="lb-total-dispatched"
                    className="text-lg font-mono font-bold tabular-nums text-[var(--color-ink)] mt-0.5"
                  >
                    {lb.totalDispatched}
                  </div>
                </div>
                <div className="card-paper rounded-xl p-3">
                  <div className="text-[11px] font-semibold uppercase text-[var(--color-ink-muted)]">
                    503 Failover Errors
                  </div>
                  <div
                    className={`text-lg font-mono font-bold tabular-nums mt-0.5 ${
                      lb.totalErrors > 0
                        ? 'text-[var(--color-alert)]'
                        : 'text-[var(--color-ink)]'
                    }`}
                  >
                    {lb.totalErrors}
                  </div>
                </div>
                <div className="card-paper rounded-xl p-3">
                  <div className="text-[11px] font-semibold uppercase text-[var(--color-ink-muted)]">
                    Last Routed To
                  </div>
                  <div className="text-lg font-mono font-bold tabular-nums text-[var(--color-tangerine)] mt-0.5 truncate">
                    {lb.lastSelectedId ?? '—'}
                  </div>
                </div>
              </div>

              {/* Backend Server Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {lb.backends.map((backend) => {
                  const isLastHit = lb.lastSelectedId === backend.id;
                  const sharePct =
                    lb.totalDispatched > 0
                      ? Math.round((backend.totalHandled / lb.totalDispatched) * 100)
                      : 0;
                  const barWidth =
                    lb.totalDispatched > 0
                      ? Math.max(4, Math.round((backend.totalHandled / maxHandled) * 100))
                      : 0;

                  return (
                    <div
                      key={backend.id}
                      data-testid={`lb-backend-${backend.id}`}
                      className={`card-paper rounded-2xl p-4 space-y-3.5 transition-[background-color,border-color,box-shadow] duration-150 ${
                        !backend.healthy
                          ? 'bg-[var(--color-alert-soft)]/55 border-[var(--color-alert)]'
                          : isLastHit
                          ? 'bg-[var(--color-marigold-soft)]/55 border-[var(--color-btn-border)] shadow-[0_3px_0_var(--color-btn-shadow)]'
                          : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-[11px] font-mono font-semibold text-[var(--color-ink-muted)]">
                            BACKEND · {backend.zone} · ~{backend.baseLatencyMs}ms
                          </div>
                          <h3 className="text-base font-bold text-[var(--color-ink)] mt-0.5 flex items-center gap-2">
                            {backend.name}
                            {isLastHit && backend.healthy && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--color-marigold)] border border-[var(--color-btn-border)] text-[#1f120a]">
                                LAST HIT
                              </span>
                            )}
                          </h3>
                        </div>
                        <span
                          className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
                            backend.healthy
                              ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                              : 'bg-[var(--color-alert-soft)] border-[var(--color-alert)] text-[var(--color-alert)]'
                          }`}
                        >
                          {backend.healthy ? 'Healthy' : 'Unhealthy'}
                        </span>
                      </div>

                      {/* Live Distribution Bar */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span className="text-[var(--color-ink-body)]">
                            Handled:{' '}
                            <strong className="text-[var(--color-ink)]">
                              {backend.totalHandled}
                            </strong>{' '}
                            ({sharePct}%)
                          </span>
                          <span className="text-[var(--color-plum-deep)] font-semibold">
                            Active Conns: {backend.activeConns}
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-[var(--color-cream)] border border-[var(--color-sand-strong)] overflow-hidden">
                          <div
                            className="h-full transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] rounded-full"
                            style={{
                              width: `${barWidth}%`,
                              backgroundColor: backend.healthy
                                ? 'var(--color-tangerine)'
                                : 'var(--color-alert)',
                            }}
                          />
                        </div>
                      </div>

                      {/* Weight Stepper + Health Failover Toggle */}
                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-sand-strong)]">
                          <span className="text-[11px] font-semibold text-[var(--color-ink-muted)]">
                            Weight
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setLb((prev) =>
                                updateBackendWeight(prev, backend.id, backend.weight - 1)
                              )
                            }
                            disabled={backend.weight <= 1}
                            aria-label={`Decrease weight for ${backend.name}`}
                            className="p-0.5 rounded bg-[var(--color-paper)] border border-[var(--color-btn-border)] text-[var(--color-ink)] disabled:opacity-35"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-4 text-center text-xs font-mono font-bold tabular-nums">
                            {backend.weight}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setLb((prev) =>
                                updateBackendWeight(prev, backend.id, backend.weight + 1)
                              )
                            }
                            disabled={backend.weight >= 5}
                            aria-label={`Increase weight for ${backend.name}`}
                            className="p-0.5 rounded bg-[var(--color-paper)] border border-[var(--color-btn-border)] text-[var(--color-ink)] disabled:opacity-35"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setLb((prev) => toggleBackendHealth(prev, backend.id))
                          }
                          className={`tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                            backend.healthy
                              ? 'bg-[var(--color-paper)] text-[var(--color-ink)]'
                              : 'bg-[var(--color-confirm-soft)] text-[var(--color-confirm)]'
                          }`}
                        >
                          {backend.healthy ? (
                            <>
                              <ServerOff
                                className="w-3.5 h-3.5 text-[var(--color-alert)]"
                                aria-hidden="true"
                              />
                              Fail Probe
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              Restore
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right 4 Cols: Live Load Balancer Dispatch Log */}
            <aside
              aria-label="Load balancer dispatch trace"
              className="xl:col-span-4 card-paper rounded-2xl p-4 flex flex-col max-h-[580px]"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[var(--color-sand)]">
                <h2 className="text-sm font-bold text-[var(--color-ink)]">
                  Live Dispatch Trace
                </h2>
                <span className="text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
                  {lb.events.length} traces
                </span>
              </div>

              {lb.events.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-center p-6 text-xs text-[var(--color-ink-muted)]">
                  Click &ldquo;Send +1 Request&rdquo; or &ldquo;Send +10 Burst&rdquo; to watch the load balancer route traffic in real time.
                </div>
              ) : (
                <ul className="mt-3 space-y-2 overflow-y-auto pr-1 flex-1">
                  {lb.events.map((ev) => {
                    const isErr = ev.status === 503;
                    return (
                      <li
                        key={ev.id}
                        className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                          isErr
                            ? 'bg-[var(--color-alert-soft)]/70 border-[var(--color-alert-border)]'
                            : 'bg-[var(--color-canvas)] border-[var(--color-sand-strong)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono">
                          <span
                            className={`font-bold ${
                              isErr
                                ? 'text-[var(--color-alert)]'
                                : 'text-[var(--color-confirm)]'
                            }`}
                          >
                            HTTP {ev.status} · #{ev.seq}
                          </span>
                          <span className="text-[11px] font-semibold text-[var(--color-plum-deep)]">
                            {ev.key}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--color-ink-body)]">
                          {ev.reason}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>
          </div>
        </>
      )}
    </main>
  );
}
