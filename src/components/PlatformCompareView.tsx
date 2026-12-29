import { useEffect, useState } from 'react';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import { PLATFORMS, PLATFORM_MAP } from '../data/platforms';
import type { NodeAccent, PlatformId, PlatformProfile } from '../types/course';

interface PlatformCompareViewProps {
  initialLeft?: PlatformId;
  initialRight?: PlatformId;
  onPairChange?: (left: PlatformId, right: PlatformId) => void;
  onLaunchInLab: (platform: PlatformId) => void;
}

const PRESET_PAIRS: Array<{ label: string; left: PlatformId; right: PlatformId }> = [
  { label: 'Docker vs Podman', left: 'docker', right: 'podman' },
  { label: 'K8s vs K3s', left: 'k8s', right: 'k3s' },
  { label: 'K3s vs kind', left: 'k3s', right: 'kind' },
  { label: 'AWS EKS vs Azure AKS', left: 'eks', right: 'aks' },
  { label: 'Docker vs containerd', left: 'docker', right: 'containerd' },
];

const LAYER_STYLES: Record<NodeAccent, { bg: string; border: string }> = {
  marigold: { bg: '#FFF1EE', border: '#F95738' },
  tangerine: { bg: '#FFF1EE', border: '#FA684B' },
  plum: { bg: '#F3EEFF', border: '#6D28D9' },
  orchid: { bg: '#FDF2F8', border: '#D91E75' },
  saffron: { bg: '#FFF1F2', border: '#E11D48' },
  cream: { bg: '#F2F2F5', border: '#C8C8D4' },
  confirm: { bg: '#ECFDF5', border: '#059669' },
  alert: { bg: '#FEF2F2', border: '#DC2626' },
};

function ArchitectureStackCard({
  profile,
  activeTraceStep,
  onLaunchInLab,
}: {
  profile: PlatformProfile;
  activeTraceStep: number;
  onLaunchInLab: (id: PlatformId) => void;
}) {
  const totalLatency = profile.traceSteps.reduce((acc, s) => acc + s.latencyMs, 0);

  return (
    <div className="studio-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              {profile.scope === 'container' ? 'Container Engine' : 'Kubernetes Distribution'}
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[var(--ink-primary)] mt-0.5">
              {profile.name}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--ink-body)] mt-1">{profile.tagline}</p>
          </div>
          <button
            type="button"
            onClick={() => onLaunchInLab(profile.id)}
            className="studio-btn inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <span>Open in Lab</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono font-semibold text-[var(--ink-muted)] mb-1">
            <span>Execution Stack</span>
            <span className="tabular-nums">Total Trace: {totalLatency} ms</span>
          </div>

          {profile.stackLayers.map((layer, idx) => {
            const style = LAYER_STYLES[layer.accent] ?? LAYER_STYLES.cream;
            const isHighlighted = activeTraceStep === idx;
            const trace = profile.traceSteps[idx];
            return (
              <div
                key={layer.name}
                style={{
                  backgroundColor: style.bg,
                  borderColor: isHighlighted ? '#111116' : style.border,
                }}
                className={`px-3.5 py-2.5 rounded-xl border transition-all ${
                  isHighlighted ? 'ring-2 ring-[var(--accent-coral)] shadow-sm' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--ink-primary)]">
                    {idx + 1}. {layer.name}
                  </span>
                  {trace && (
                    <span className="text-[11px] font-mono font-semibold tabular-nums text-[var(--ink-body)]">
                      {trace.latencyMs} ms
                    </span>
                  )}
                </div>
                <div className="text-xs text-[var(--ink-body)] mt-0.5">{layer.detail}</div>
                {isHighlighted && trace && (
                  <div className="mt-1.5 pt-1.5 border-t border-black/10 text-xs font-mono font-semibold text-[var(--accent-violet-deep)]">
                    ▶ {trace.action}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-[13.5px] leading-relaxed text-[var(--ink-body)]">
          {profile.architectureSummary}
        </p>
      </div>
    </div>
  );
}

export function PlatformCompareView({
  initialLeft = 'docker',
  initialRight = 'podman',
  onPairChange,
  onLaunchInLab,
}: PlatformCompareViewProps) {
  const [leftId, setLeftId] = useState<PlatformId>(initialLeft);
  const [rightId, setRightId] = useState<PlatformId>(initialRight);
  const [traceStep, setTraceStep] = useState<number>(-1);
  const [isTracing, setIsTracing] = useState(false);

  useEffect(() => {
    setLeftId(initialLeft);
    setRightId(initialRight);
  }, [initialLeft, initialRight]);

  const left = PLATFORM_MAP[leftId] ?? PLATFORM_MAP.docker;
  const right = PLATFORM_MAP[rightId] ?? PLATFORM_MAP.podman;

  useEffect(() => {
    if (!isTracing) return;
    if (traceStep >= 3) {
      setIsTracing(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setTraceStep((prev) => Math.min(3, prev + 1));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [isTracing, traceStep]);

  const updatePair = (nextLeft: PlatformId, nextRight: PlatformId) => {
    setLeftId(nextLeft);
    setRightId(nextRight);
    setIsTracing(false);
    setTraceStep(-1);
    onPairChange?.(nextLeft, nextRight);
  };

  const rows: Array<{ label: string; leftVal: string; rightVal: string }> = [
    { label: 'Control Plane', leftVal: left.controlPlane, rightVal: right.controlPlane },
    { label: 'Backing Store', leftVal: left.backingStore, rightVal: right.backingStore },
    { label: 'Container Runtime', leftVal: left.containerRuntime, rightVal: right.containerRuntime },
    { label: 'Networking / CNI', leftVal: left.networking, rightVal: right.networking },
    { label: 'Memory Footprint', leftVal: left.memoryFootprint, rightVal: right.memoryFootprint },
    { label: 'Security Model', leftVal: left.securityModel, rightVal: right.securityModel },
    { label: 'Best For', leftVal: left.bestFor, rightVal: right.bestFor },
    { label: 'Trade-offs', leftVal: left.tradeoffs, rightVal: right.tradeoffs },
  ];

  return (
    <main className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[var(--accent-magenta-deep)]">
            Side-by-Side Internals
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
            Compare Runtimes & Distributions
          </h1>
          <p className="text-sm text-[var(--ink-body)] max-w-2xl">
            Step through request latency, daemon architecture, networking, and security boundaries side by side.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setTraceStep(0);
              setIsTracing(true);
            }}
            className="studio-btn-primary inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            <span>{isTracing ? 'Tracing…' : 'Trace Request Flow'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsTracing(false);
              setTraceStep(-1);
            }}
            className="studio-btn inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Presets & Selectors */}
      <div className="studio-card rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_PAIRS.map((pair) => {
            const active = leftId === pair.left && rightId === pair.right;
            return (
              <button
                key={pair.label}
                type="button"
                onClick={() => updatePair(pair.left, pair.right)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent-violet)] text-white border-[var(--accent-violet)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-body)] border-transparent hover:text-[var(--ink-primary)]'
                }`}
              >
                {pair.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:flex items-center gap-2 sm:gap-3">
          <select
            value={leftId}
            onChange={(e) => updatePair(e.target.value as PlatformId, rightId)}
            aria-label="Select left platform to compare"
            className="h-9 px-2.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--ink-primary)]"
          >
            {PLATFORMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span className="text-xs font-mono font-bold text-[var(--ink-muted)] text-center">vs</span>
          <select
            value={rightId}
            onChange={(e) => updatePair(leftId, e.target.value as PlatformId)}
            aria-label="Select right platform to compare"
            className="h-9 px-2.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--ink-primary)]"
          >
            {PLATFORMS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Stack Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <ArchitectureStackCard profile={left} activeTraceStep={traceStep} onLaunchInLab={onLaunchInLab} />
        <ArchitectureStackCard profile={right} activeTraceStep={traceStep} onLaunchInLab={onLaunchInLab} />
      </div>

      {/* Matrix Table */}
      <div className="studio-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70">
          <h2 className="text-base font-bold text-[var(--ink-primary)]">
            Internals Specification: {left.shortName} vs {right.shortName}
          </h2>
        </div>

        <div className="md:hidden divide-y divide-[var(--border-subtle)]">
          {rows.map((row) => (
            <div key={row.label} className="p-4 space-y-2">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--accent-violet-deep)]">
                {row.label}
              </div>
              <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                <div className="text-[10.5px] font-mono font-bold text-[var(--ink-muted)]">{left.shortName}</div>
                <div className="text-xs leading-relaxed text-[var(--ink-primary)] mt-0.5">{row.leftVal}</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                <div className="text-[10.5px] font-mono font-bold text-[var(--ink-muted)]">{right.shortName}</div>
                <div className="text-xs leading-relaxed text-[var(--ink-primary)] mt-0.5">{row.rightVal}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs font-mono font-semibold text-[var(--ink-muted)] bg-[var(--surface-canvas)]">
                <th className="py-3 px-5 w-1/5">Dimension</th>
                <th className="py-3 px-5 w-2/5 text-[var(--ink-primary)]">{left.name}</th>
                <th className="py-3 px-5 w-2/5 text-[var(--ink-primary)]">{right.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-[var(--surface-subtle)]/40 transition-colors">
                  <td className="py-3 px-5 font-semibold text-xs text-[var(--ink-muted)]">{row.label}</td>
                  <td className="py-3 px-5 text-[var(--ink-primary)]">{row.leftVal}</td>
                  <td className="py-3 px-5 text-[var(--ink-primary)]">{row.rightVal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
