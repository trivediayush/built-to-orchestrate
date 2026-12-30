import { Suspense, lazy, startTransition, useEffect, useState } from 'react';
import { GitFork, Layers, Terminal, Wrench } from 'lucide-react';
import type { PlatformId } from '../types/course';
import type { YamlTemplateId } from '../logic/yamlCommandSimulator';
import { ErrorBoundary } from './ErrorBoundary';

const loadYamlCommandLab = () =>
  import('./YamlCommandLab').then((m) => ({ default: m.YamlCommandLab }));
const loadChallengesPanel = () =>
  import('./ChallengesPanel').then((m) => ({ default: m.ChallengesPanel }));
const loadClusterTerminalWorkbench = () =>
  import('./ClusterTerminalWorkbench').then((m) => ({ default: m.ClusterTerminalWorkbench }));
const loadLoadBalancerStudio = () =>
  import('./LoadBalancerStudio').then((m) => ({ default: m.LoadBalancerStudio }));

const YamlCommandLab = lazy(loadYamlCommandLab);
const ChallengesPanel = lazy(loadChallengesPanel);
const ClusterTerminalWorkbench = lazy(loadClusterTerminalWorkbench);
const LoadBalancerStudio = lazy(loadLoadBalancerStudio);

export type LabMode = 'cluster' | 'load-balancer' | 'yaml-trace' | 'challenges';

function prefetchLabMode(mode: LabMode) {
  switch (mode) {
    case 'cluster':
      void loadClusterTerminalWorkbench();
      break;
    case 'load-balancer':
      void loadLoadBalancerStudio();
      break;
    case 'challenges':
      void loadChallengesPanel();
      break;
    case 'yaml-trace':
    default:
      void loadYamlCommandLab();
      break;
  }
}

function LabToolFallback() {
  return (
    <div aria-busy="true" className="studio-card rounded-2xl p-6 min-h-[380px] animate-pulse space-y-4">
      <div className="h-3 w-36 rounded bg-[var(--surface-subtle)]" />
      <div className="h-7 w-1/2 rounded-lg bg-[var(--surface-subtle)]" />
      <div className="h-56 w-full rounded-xl bg-[var(--surface-subtle)]" />
    </div>
  );
}

interface ClusterLabViewProps {
  initialPlatform?: PlatformId;
  initialMode?: LabMode;
  initialTemplateId?: YamlTemplateId | null;
  initialChallengeId?: string | null;
  mode?: LabMode;
  onModeChange?: (mode: LabMode) => void;
  onSelectChallenge?: (id: string) => void;
  onSolvedCountChange?: (count: number) => void;
}

export function ClusterLabView({
  initialMode = 'yaml-trace',
  initialTemplateId = null,
  initialChallengeId = null,
  mode,
  onModeChange,
  onSelectChallenge,
  onSolvedCountChange,
}: ClusterLabViewProps) {
  const [internalMode, setInternalMode] = useState<LabMode>(initialMode);
  const labMode = mode ?? internalMode;

  useEffect(() => {
    const warm = () => {
      void loadChallengesPanel();
      void loadLoadBalancerStudio();
      void loadClusterTerminalWorkbench();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(warm, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const tid = window.setTimeout(warm, 1500);
    return () => window.clearTimeout(tid);
  }, []);

  const setLabMode = (next: LabMode) => {
    startTransition(() => {
      setInternalMode(next);
      onModeChange?.(next);
    });
  };

  const compactModeSwitcher = (
    <div
      role="tablist"
      aria-label="Choose interactive lab"
      className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] shrink-0"
    >
      <button
        type="button"
        role="tab"
        aria-selected={labMode === 'yaml-trace'}
        onClick={() => setLabMode('yaml-trace')}
        onMouseEnter={() => prefetchLabMode('yaml-trace')}
        onFocus={() => prefetchLabMode('yaml-trace')}
        data-testid="lab-tab-yaml"
        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-violet)] ${
          labMode === 'yaml-trace'
            ? 'bg-[var(--ink-primary)] text-white'
            : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
        }`}
      >
        <Terminal className="w-3.5 h-3.5 shrink-0" />
        <span>YAML Studio</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={labMode === 'cluster'}
        onClick={() => setLabMode('cluster')}
        onMouseEnter={() => prefetchLabMode('cluster')}
        onFocus={() => prefetchLabMode('cluster')}
        data-testid="lab-tab-cluster"
        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-violet)] ${
          labMode === 'cluster'
            ? 'bg-[var(--ink-primary)] text-white'
            : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
        }`}
      >
        <Layers className="w-3.5 h-3.5 shrink-0" />
        <span>Cluster & Terminal</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={labMode === 'load-balancer'}
        onClick={() => setLabMode('load-balancer')}
        onMouseEnter={() => prefetchLabMode('load-balancer')}
        onFocus={() => prefetchLabMode('load-balancer')}
        data-testid="lab-tab-lb"
        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-violet)] ${
          labMode === 'load-balancer'
            ? 'bg-[var(--accent-violet)] text-white'
            : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
        }`}
      >
        <GitFork className="w-3.5 h-3.5 shrink-0" />
        <span>Load Balancer</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={labMode === 'challenges'}
        onClick={() => setLabMode('challenges')}
        onMouseEnter={() => prefetchLabMode('challenges')}
        onFocus={() => prefetchLabMode('challenges')}
        data-testid="lab-tab-challenges"
        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-violet)] ${
          labMode === 'challenges'
            ? 'bg-[var(--accent-coral)] text-white'
            : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
        }`}
      >
        <Wrench className="w-3.5 h-3.5 shrink-0" />
        <span>15 Incidents</span>
      </button>
    </div>
  );

  if (labMode === 'yaml-trace') {
    return (
      <ErrorBoundary compact resetKey="yaml-trace">
        <Suspense fallback={<div className="p-4 sm:p-6"><LabToolFallback /></div>}>
          <YamlCommandLab initialTemplateId={initialTemplateId} modeSwitcher={compactModeSwitcher} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-4">
      {/* Compact Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-[10.5px] font-mono font-bold uppercase tracking-[0.08em] text-[var(--accent-violet-deep)]">
            {labMode === 'cluster'
              ? 'Interactive kubectl Workbench'
              : labMode === 'challenges'
              ? '15 Progressive CKA / CKS / SRE Labs'
              : 'Live Traffic & Config Studio'}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--ink-primary)]">
            {labMode === 'cluster'
              ? 'Cluster & Terminal'
              : labMode === 'challenges'
              ? 'Fix Broken Kubernetes Clusters'
              : 'Load Balancer Studio'}
          </h1>
        </div>
        <div className="shrink-0 overflow-x-auto max-w-full">{compactModeSwitcher}</div>
      </div>

      <ErrorBoundary compact resetKey={labMode}>
        <Suspense fallback={<LabToolFallback />}>
          {labMode === 'challenges' && (
            <ChallengesPanel
              initialChallengeId={initialChallengeId}
              onSelectChallenge={onSelectChallenge}
              onSolvedCountChange={onSolvedCountChange}
            />
          )}

          {labMode === 'cluster' && <ClusterTerminalWorkbench />}

          {labMode === 'load-balancer' && <LoadBalancerStudio />}
        </Suspense>
      </ErrorBoundary>
    </main>
  );
}
