import { useState } from 'react';
import { GitFork, Layers, Terminal, Wrench } from 'lucide-react';
import type { PlatformId } from '../types/course';
import type { YamlTemplateId } from '../logic/yamlCommandSimulator';
import { YamlCommandLab } from './YamlCommandLab';
import { ChallengesPanel } from './ChallengesPanel';
import { ClusterTerminalWorkbench } from './ClusterTerminalWorkbench';
import { LoadBalancerStudio } from './LoadBalancerStudio';

export type LabMode = 'cluster' | 'load-balancer' | 'yaml-trace' | 'challenges';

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
  const setLabMode = (next: LabMode) => {
    setInternalMode(next);
    onModeChange?.(next);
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
        data-testid="lab-tab-yaml"
        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors ${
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
        data-testid="lab-tab-cluster"
        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors ${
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
        data-testid="lab-tab-lb"
        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors ${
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
        data-testid="lab-tab-challenges"
        className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap transition-colors ${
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
    return <YamlCommandLab initialTemplateId={initialTemplateId} modeSwitcher={compactModeSwitcher} />;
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

      {labMode === 'challenges' && (
        <ChallengesPanel
          initialChallengeId={initialChallengeId}
          onSelectChallenge={onSelectChallenge}
          onSolvedCountChange={onSolvedCountChange}
        />
      )}

      {labMode === 'cluster' && <ClusterTerminalWorkbench />}

      {labMode === 'load-balancer' && <LoadBalancerStudio />}
    </main>
  );
}
