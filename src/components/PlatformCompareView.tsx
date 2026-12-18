import { useEffect, useState } from 'react';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import { PLATFORMS, PLATFORM_MAP } from '../data/platforms';
import type { NodeAccent, PlatformId, PlatformProfile } from '../types/course';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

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
  const { t, localizeProse } = useLanguage();
  const totalLatency = profile.traceSteps.reduce((acc, s) => acc + s.latencyMs, 0);

  return (
    <div className="card-paper rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 sm:gap-5">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2.5 sm:gap-3">
          <div className="min-w-0">
            <div className="text-xs font-mono font-semibold text-[var(--color-ink-muted)]">
              {profile.scope === 'container'
                ? t(UI_TEXT.compare.containerEngine)
                : t(UI_TEXT.compare.k8sDistro)}
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[var(--color-ink)] mt-0.5">
              {profile.name}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--color-ink-body)] mt-1">
              {localizeProse(profile.tagline)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onLaunchInLab(profile.id)}
            className="tactile-btn inline-flex items-center gap-1.5 h-8 px-2.5 sm:px-3 rounded-lg bg-[var(--color-marigold-soft)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap shrink-0"
          >
            {t(UI_TEXT.compare.openInLab)}
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {/* Isometric Layered Stack Visualization (Zero horizontal shift on highlight) */}
        <div className="p-3 sm:p-4 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px] sm:text-[11px] font-mono font-semibold text-[var(--color-ink-muted)] mb-2">
            <span>{t(UI_TEXT.compare.stackHeading)}</span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {t(UI_TEXT.compare.totalTrace)} {totalLatency} ms
            </span>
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
                className={`px-3.5 py-2.5 rounded-xl border-[1.5px] transition-colors duration-150 ${
                  isHighlighted
                    ? 'shadow-[0_2px_0_var(--color-btn-shadow)] ring-2 ring-[var(--color-marigold)]'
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
                  {localizeProse(layer.detail)}
                </div>
                {isHighlighted && trace && (
                  <div className="mt-1.5 pt-1.5 border-t border-[var(--color-ink)]/15 text-xs font-mono font-semibold text-[var(--color-plum-deep)]">
                    {t(UI_TEXT.compare.activePrefix)} {trace.action}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <p className="text-[13.5px] leading-relaxed text-[var(--color-ink-body)]">
          {localizeProse(profile.architectureSummary)}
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
  const { t, localizeProse } = useLanguage();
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
    { label: t(UI_TEXT.compare.dimensions.controlPlane), leftVal: left.controlPlane, rightVal: right.controlPlane },
    { label: t(UI_TEXT.compare.dimensions.backingStore), leftVal: left.backingStore, rightVal: right.backingStore },
    { label: t(UI_TEXT.compare.dimensions.runtime), leftVal: left.containerRuntime, rightVal: right.containerRuntime },
    { label: t(UI_TEXT.compare.dimensions.networking), leftVal: left.networking, rightVal: right.networking },
    { label: t(UI_TEXT.compare.dimensions.memory), leftVal: left.memoryFootprint, rightVal: right.memoryFootprint },
    { label: t(UI_TEXT.compare.dimensions.security), leftVal: left.securityModel, rightVal: right.securityModel },
    { label: t(UI_TEXT.compare.dimensions.bestFor), leftVal: left.bestFor, rightVal: right.bestFor },
    { label: t(UI_TEXT.compare.dimensions.tradeoffs), leftVal: left.tradeoffs, rightVal: right.tradeoffs },
  ];

  return (
    <main className="max-w-[1380px] mx-auto px-3.5 sm:px-4 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Header & Preset Selector */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-mono font-semibold text-[var(--color-plum-deep)]">
            {t(UI_TEXT.compare.kicker)}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink)]">
            {t(UI_TEXT.compare.title)}
          </h1>
          <p className="text-sm text-[var(--color-ink-body)] max-w-2xl">
            {t(UI_TEXT.compare.subtitle)}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={startTrace}
            className="tactile-btn inline-flex items-center justify-center gap-2 h-9 px-3.5 sm:px-4 rounded-xl bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a] whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isTracing ? t(UI_TEXT.compare.tracing) : t(UI_TEXT.compare.traceFlow)}</span>
          </button>
          <button
            type="button"
            onClick={resetTrace}
            className="tactile-btn inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t(UI_TEXT.compare.reset)}</span>
          </button>
        </div>
      </div>

      {/* Quick Presets & Custom Pickers */}
      <div className="card-paper rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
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
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border-[1.5px] transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#7c3aed] text-white border-[#7c3aed]'
                    : 'bg-[var(--color-cream)] text-[var(--color-ink-body)] border-transparent hover:bg-[var(--color-sand)]'
                }`}
              >
                {pair.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:flex items-center gap-2 sm:gap-3 w-full lg:w-auto">
          <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-[11px] sm:text-xs font-semibold text-[var(--color-ink-muted)] min-w-0">
            <span>{t(UI_TEXT.compare.leftLabel)}</span>
            <select
              value={leftId}
              onChange={(e) => {
                setLeftId(e.target.value as PlatformId);
                resetTrace();
              }}
              aria-label="Select left platform to compare"
              className="w-full sm:w-auto px-2 sm:px-2.5 py-1.5 rounded-lg bg-[var(--color-paper)] border-[1.5px] border-[var(--color-btn-border)] text-xs font-bold text-[var(--color-ink)] truncate"
            >
              {PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <span className="text-xs font-mono font-bold text-[var(--color-ink-muted)] self-end pb-2 sm:self-center sm:pb-0">
            vs
          </span>
          <label className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-[11px] sm:text-xs font-semibold text-[var(--color-ink-muted)] min-w-0">
            <span>{t(UI_TEXT.compare.rightLabel)}</span>
            <select
              value={rightId}
              onChange={(e) => {
                setRightId(e.target.value as PlatformId);
                resetTrace();
              }}
              aria-label="Select right platform to compare"
              className="w-full sm:w-auto px-2 sm:px-2.5 py-1.5 rounded-lg bg-[var(--color-paper)] border-[1.5px] border-[var(--color-btn-border)] text-xs font-bold text-[var(--color-ink)] truncate"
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch">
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

      {/* Internals Specification Table (Cards on Mobile, Side-by-Side Matrix on md+) */}
      <div className="card-paper rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--color-sand)] bg-[var(--color-cream)]/60">
          <h2 className="text-base font-bold text-[var(--color-ink)]">
            {t(UI_TEXT.compare.matrixHeading)} {left.shortName} vs {right.shortName}
          </h2>
        </div>

        {/* Mobile Stacked Comparison Cards (< md) */}
        <div className="md:hidden divide-y divide-[var(--color-sand)]">
          {rows.map((row) => (
            <div key={row.label} className="p-3.5 space-y-2">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wide text-[var(--color-plum-deep)]">
                {row.label}
              </div>
              <div className="grid grid-cols-1 gap-2">
                <div className="p-2.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand)]">
                  <div className="text-[10.5px] font-mono font-bold text-[var(--color-ink-muted)]">
                    {left.shortName}
                  </div>
                  <div className="text-xs leading-relaxed text-[var(--color-ink)] mt-0.5">
                    {localizeProse(row.leftVal)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand)]">
                  <div className="text-[10.5px] font-mono font-bold text-[var(--color-ink-muted)]">
                    {right.shortName}
                  </div>
                  <div className="text-xs leading-relaxed text-[var(--color-ink)] mt-0.5">
                    {localizeProse(row.rightVal)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Tablet & Desktop Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-sand-strong)] text-xs font-mono font-semibold text-[var(--color-ink-muted)] bg-[var(--color-canvas)]">
                <th className="py-3 px-5 w-1/5">{t(UI_TEXT.compare.dimension)}</th>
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
                  <td className="py-3 px-5 text-[var(--color-ink)]">{localizeProse(row.leftVal)}</td>
                  <td className="py-3 px-5 text-[var(--color-ink)]">{localizeProse(row.rightVal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
