import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  ServerOff,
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
import type { ClusterSimState, PlatformId, SimPod } from '../types/course';

interface ClusterLabViewProps {
  initialPlatform?: PlatformId;
}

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

export function ClusterLabView({ initialPlatform = 'k8s' }: ClusterLabViewProps) {
  const [sim, setSim] = useState<ClusterSimState>(() =>
    createInitialCluster(initialPlatform, 3)
  );

  // Automatic controller reconciliation heartbeat every 2.2s when auto-heal is enabled
  useEffect(() => {
    if (!sim.autoHealEnabled) return;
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
  }, [sim]);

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

  return (
    <main className="max-w-[1440px] mx-auto px-4 lg:px-8 py-6 space-y-5">
      {/* Header + Platform Selector */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono font-semibold text-[var(--color-plum-deep)]">
            Interactive Reconciliation &amp; Fault Sandbox
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink)]">
            Cluster &amp; Container Lab
          </h1>
          <p className="text-sm text-[var(--color-ink-body)]">
            Scale workloads, roll out v2 images, inject OOMKilled / CrashLoopBackOff alerts, or take a worker node offline to watch real reconciliation in action.
          </p>
        </div>

        {/* Platform Switcher */}
        <div
          role="group"
          aria-label="Choose runtime or Kubernetes distribution"
          className="flex items-center gap-1 p-1.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)] overflow-x-auto shrink-0"
        >
          {PLATFORMS.map((p) => {
            const active = sim.platform === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSwitchPlatform(p.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-[var(--color-marigold)] text-[var(--color-ink)] border border-[var(--color-ink)] shadow-[0_2px_0_var(--color-ink)]'
                    : 'text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:bg-[var(--color-paper)]'
                }`}
              >
                {p.shortName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Action Control Bar */}
      <div className="card-paper rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Replica Stepper */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)]">
            <span className="text-xs font-semibold text-[var(--color-ink-muted)]">
              Replicas
            </span>
            <button
              type="button"
              onClick={() => setSim((s) => scaleCluster(s, s.desiredReplicas - 1))}
              disabled={sim.desiredReplicas <= 1}
              aria-label="Scale down replicas"
              className="p-1 rounded-md bg-[var(--color-paper)] border border-[var(--color-ink)] disabled:opacity-40"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span
              data-testid="lab-desired-replicas"
              className="w-5 text-center text-sm font-mono font-bold tabular-nums"
            >
              {sim.desiredReplicas}
            </span>
            <button
              type="button"
              onClick={() => setSim((s) => scaleCluster(s, s.desiredReplicas + 1))}
              disabled={sim.desiredReplicas >= 6}
              aria-label="Scale up replicas"
              className="p-1 rounded-md bg-[var(--color-paper)] border border-[var(--color-ink)] disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSim((s) => triggerRollingUpdate(s))}
            className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-plum-soft)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[var(--color-plum-deep)]" aria-hidden="true" />
            Rollout {sim.targetVersion === 'v1' ? 'v1 → v2' : 'v2 → v1'}
          </button>

          <button
            type="button"
            onClick={() => setSim((s) => injectPodFault(s, 'OOMKilled'))}
            className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-alert-soft)] text-xs font-bold text-[var(--color-alert)] whitespace-nowrap"
          >
            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
            Inject OOMKilled
          </button>

          <button
            type="button"
            onClick={() => setSim((s) => injectPodFault(s, 'CrashLoopBackOff'))}
            className="tactile-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-alert-soft)] text-xs font-bold text-[var(--color-alert)] whitespace-nowrap"
          >
            <Zap className="w-3.5 h-3.5" aria-hidden="true" />
            Trigger CrashLoop
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--color-ink)] cursor-pointer">
            <input
              type="checkbox"
              checked={sim.autoHealEnabled}
              onChange={(e) =>
                setSim((s) => ({ ...s, autoHealEnabled: e.target.checked }))
              }
              className="accent-[var(--color-plum)] w-4 h-4"
            />
            Auto-Reconcile
          </label>

          <button
            type="button"
            onClick={() => setSim((s) => reconcileCluster(s))}
            className="tactile-btn px-3 py-1.5 rounded-lg bg-[var(--color-marigold)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap"
          >
            Step Loop
          </button>

          <button
            type="button"
            onClick={() => setSim(createInitialCluster(sim.platform, 3))}
            className="tactile-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap"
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
          {/* Live Telemetry Summary Row */}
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
                  summary.alertCount > 0 ? 'text-[var(--color-alert)]' : 'text-[var(--color-ink)]'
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
                  className={`card-paper rounded-2xl p-4 flex flex-col justify-between gap-4 transition-all ${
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
                                  <div className={`text-[11px] font-mono font-semibold ${vis.text}`}>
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
                          <ServerOff className="w-3.5 h-3.5 text-[var(--color-alert)]" aria-hidden="true" />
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
                        isWarn ? 'text-[var(--color-alert)]' : 'text-[var(--color-plum-deep)]'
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
                  <p className="text-[var(--color-ink-body)] leading-relaxed">{ev.message}</p>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </main>
  );
}
