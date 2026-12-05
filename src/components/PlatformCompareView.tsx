import { useEffect, useState } from 'react';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import { PLATFORMS, PLATFORM_MAP } from '../data/platforms';
import type { NodeAccent, PlatformId, PlatformProfile } from '../types/course';
import { AdSlot } from './AdSlot';

interface PlatformCompareViewProps {
  initialLeft?: PlatformId;
  initialRight?: PlatformId;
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
  marigold: { bg: 'var(--color-marigold-soft)', border: 'var(--color-marigold)' },
  tangerine: { bg: 'var(--color-tangerine-soft)', border: 'var(--color-tangerine)' },
  plum: { bg: 'var(--color-plum-soft)', border: 'var(--color-plum)' },
  orchid: { bg: 'var(--color-orchid-soft)', border: 'var(--color-orchid)' },
  saffron: { bg: 'var(--color-saffron-soft)', border: 'var(--color-saffron)' },
  cream: { bg: 'var(--color-cream)', border: 'var(--color-sand-strong)' },
  confirm: { bg: 'var(--color-confirm-soft)', border: 'var(--color-confirm)' },
  alert: { bg: 'var(--color-alert-soft)', border: 'var(--color-alert)' },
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
    <div className="card-paper rounded-2xl p-5 flex flex-col justify-between gap-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-mono font-semibold text-[var(--color-ink-muted)]">
              {profile.scope === 'container' ? 'Container Engine' : 'Kubernetes Distribution'}
            </div>
            <h3 className="text-xl font-bold text-[var(--color-ink)] mt-0.5">
              {profile.name}
            </h3>
            <p className="text-sm text-[var(--color-ink-body)] mt-1">{profile.tagline}</p>
          </div>
          <button
            type="button"
            onClick={() => onLaunchInLab(profile.id)}
            className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-marigold-soft)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap shrink-0"
          >
            Open in Lab
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Isometric Layered Stack Visualization */}
        <div className="p-4 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-[var(--color-ink-muted)] mb-2">
            <span>Internal Execution Stack</span>
            <span className="tabular-nums">Total Trace: {totalLatency} ms</span>
          </div>

          {profile.stackLayers.map((layer, idx) => {
            const style = LAYER_STYLES[layer.accent];
            const isHighlighted = activeTraceStep === idx;
            const trace = profile.traceSteps[idx];
            return (
              <div
                key={layer.name}
                style={{
                  backgroundColor: style.bg,
                  borderColor: isHighlighted ? 'var(--color-btn-border)' : style.border,
                }}
                className={`px-3.5 py-2.5 rounded-xl border-[1.5px] transition-all duration-200 ${
                  isHighlighted
                    ? 'translate-x-1 shadow-[0_3px_0_var(--color-btn-shadow)] ring-2 ring-[var(--color-marigold)]'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--color-ink)]">
                    {idx + 1}. {layer.name}
                  </span>
                  {trace && (
                    <span className="text-[11px] font-mono font-semibold tabular-nums text-[var(--color-ink-body)]">
                      {trace.latencyMs} ms
                    </span>
                  )}
                </div>
                <div className="text-xs text-[var(--color-ink-body)] mt-0.5">
                  {layer.detail}
                </div>
                {isHighlighted && trace && (
                  <div className="mt-1.5 pt-1.5 border-t border-[var(--color-ink)]/15 text-xs font-mono font-semibold text-[var(--color-plum-deep)]">
                    Active: {trace.action}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-[13.5px] leading-relaxed text-[var(--color-ink-body)]">
          {profile.architectureSummary}
        </p>
      </div>
    </div>
  );
}

export function PlatformCompareView({
  initialLeft = 'docker',
  initialRight = 'podman',
  onLaunchInLab,
}: PlatformCompareViewProps) {
  const [leftId, setLeftId] = useState<PlatformId>(initialLeft);
  const [rightId, setRightId] = useState<PlatformId>(initialRight);
  const [traceStep, setTraceStep] = useState<number>(-1);
  const [isTracing, setIsTracing] = useState(false);

  const left = PLATFORM_MAP[leftId];
  const right = PLATFORM_MAP[rightId];

  useEffect(() => {
    if (!isTracing) return;
    const timer = window.setInterval(() => {
      setTraceStep((prev) => {
        if (prev >= 3) {
          setIsTracing(false);
          return 3;
        }
        return prev + 1;
      });
    }, 950);
    return () => window.clearInterval(timer);
  }, [isTracing]);

  const startTrace = () => {
    setTraceStep(0);
    setIsTracing(true);
  };

  const resetTrace = () => {
    setIsTracing(false);
    setTraceStep(-1);
  };

  const rows: Array<{ label: string; leftVal: string; rightVal: string }> = [
    { label: 'Control Plane / Engine', leftVal: left.controlPlane, rightVal: right.controlPlane },
    { label: 'Backing State / Storage', leftVal: left.backingStore, rightVal: right.backingStore },
    { label: 'OCI Container Runtime', leftVal: left.containerRuntime, rightVal: right.containerRuntime },
    { label: 'Networking & CNI', leftVal: left.networking, rightVal: right.networking },
    { label: 'Memory Footprint', leftVal: left.memoryFootprint, rightVal: right.memoryFootprint },
    { label: 'Security Model', leftVal: left.securityModel, rightVal: right.securityModel },
    { label: 'Best Suited For', leftVal: left.bestFor, rightVal: right.bestFor },
    { label: 'Key Tradeoffs', leftVal: left.tradeoffs, rightVal: right.tradeoffs },
  ];

  return (
    <main className="max-w-[1380px] mx-auto px-4 lg:px-8 py-6 space-y-6">
      {/* Header & Preset Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-mono font-semibold text-[var(--color-plum-deep)]">
            Architecture Comparator · 8 Engines &amp; Distributions
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink)]">
            Compare Container Runtimes &amp; Kubernetes Distros
          </h1>
          <p className="text-sm text-[var(--color-ink-body)] max-w-2xl">
            Inspect how Docker, Podman, containerd, Kubernetes, K3s, kind, AWS EKS, and Azure AKS differ layer by layer — and trace a live workload execution side by side.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={startTrace}
            className="tactile-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a] whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            {isTracing ? 'Tracing Execution…' : 'Trace Workload Flow'}
          </button>
          <button
            type="button"
            onClick={resetTrace}
            className="tactile-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Quick Presets & Custom Pickers */}
      <div className="card-paper rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {PRESET_PAIRS.map((pair) => {
            const active = leftId === pair.left && rightId === pair.right;
            return (
              <button
                key={pair.label}
                type="button"
                onClick={() => {
                  setLeftId(pair.left);
                  setRightId(pair.right);
                  resetTrace();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#7c3aed] text-white'
                    : 'bg-[var(--color-cream)] text-[var(--color-ink-body)] hover:bg-[var(--color-sand)]'
                }`}
              >
                {pair.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--color-ink-muted)]">
            Left:
            <select
              value={leftId}
              onChange={(e) => {
                setLeftId(e.target.value as PlatformId);
                resetTrace();
              }}
              aria-label="Select left platform to compare"
              className="px-2.5 py-1.5 rounded-lg bg-[var(--color-paper)] border-[1.5px] border-[var(--color-btn-border)] text-xs font-bold text-[var(--color-ink)]"
            >
              {PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <span className="text-xs font-mono font-bold text-[var(--color-ink-muted)]">vs</span>
          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--color-ink-muted)]">
            Right:
            <select
              value={rightId}
              onChange={(e) => {
                setRightId(e.target.value as PlatformId);
                resetTrace();
              }}
              aria-label="Select right platform to compare"
              className="px-2.5 py-1.5 rounded-lg bg-[var(--color-paper)] border-[1.5px] border-[var(--color-btn-border)] text-xs font-bold text-[var(--color-ink)]"
            >
              {PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Side-by-Side Architecture Stacks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <ArchitectureStackCard
          profile={left}
          activeTraceStep={traceStep}
          onLaunchInLab={onLaunchInLab}
        />
        <ArchitectureStackCard
          profile={right}
          activeTraceStep={traceStep}
          onLaunchInLab={onLaunchInLab}
        />
      </div>

      {/* Internals Specification Table */}
      <div className="card-paper rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--color-sand)] bg-[var(--color-cream)]/60">
          <h2 className="text-base font-bold text-[var(--color-ink)]">
            Internals Matrix: {left.shortName} vs {right.shortName}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-sand-strong)] text-xs font-mono font-semibold text-[var(--color-ink-muted)] bg-[var(--color-canvas)]">
                <th className="py-3 px-5 w-1/5">Dimension</th>
                <th className="py-3 px-5 w-2/5 text-[var(--color-ink)]">{left.name}</th>
                <th className="py-3 px-5 w-2/5 text-[var(--color-ink)]">{right.name}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-sand)] text-sm">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-[var(--color-canvas)]/60 transition-colors">
                  <td className="py-3 px-5 font-semibold text-xs text-[var(--color-ink-muted)]">
                    {row.label}
                  </td>
                  <td className="py-3 px-5 text-[var(--color-ink)]">{row.leftVal}</td>
                  <td className="py-3 px-5 text-[var(--color-ink)]">{row.rightVal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AdSlot label="Sponsored · Supports Free Open-Source Hosting" />
    </main>
  );
}
