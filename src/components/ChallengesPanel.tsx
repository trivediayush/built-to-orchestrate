import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  FileDiff,
  Lightbulb,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { LAB_CHALLENGES, createInitialChallengeCluster, type LabChallenge } from '../data/challenges';
import {
  validateTrafficSpikeClusterChallenge,
  validateYamlChallenge,
} from '../logic/challengeValidator';
import {
  getClusterSummary,
  reconcileCluster,
  scaleCluster,
  triggerRollingUpdate,
} from '../logic/clusterSimulator';
import { computeYamlDiff } from '../logic/yamlDiff';
import type { ClusterSimState } from '../types/course';

const STORAGE_CHALLENGES_KEY = 'bto_completed_challenges_v1';

interface ChallengesPanelProps {
  initialChallengeId?: string | null;
  onSelectChallenge?: (id: string) => void;
  onSolvedCountChange?: (count: number) => void;
}

type DomainFilter = 'All' | LabChallenge['domain'];
type ExamFilter = 'All' | LabChallenge['examTag'];
type DifficultyFilter = 'All' | LabChallenge['difficulty'];

const DOMAINS: DomainFilter[] = ['All', 'Foundations', 'Scheduling', 'Networking', 'Security', 'Reliability'];
const EXAMS: ExamFilter[] = ['All', 'CKA', 'CKS', 'SRE'];
const DIFFICULTIES: DifficultyFilter[] = ['All', 'Starter', 'Intermediate', 'Hard'];

function loadCompleted(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_CHALLENGES_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function ChallengesPanel({
  initialChallengeId = null,
  onSelectChallenge,
  onSolvedCountChange,
}: ChallengesPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialChallengeId && LAB_CHALLENGES.some((c) => c.id === initialChallengeId)) {
      return initialChallengeId;
    }
    return LAB_CHALLENGES[0].id;
  });
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('All');
  const [examFilter, setExamFilter] = useState<ExamFilter>('All');
  const [diffFilter, setDiffFilter] = useState<DifficultyFilter>('All');

  const [yamlById, setYamlById] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      LAB_CHALLENGES.filter((c) => c.mode === 'yaml').map((c) => [c.id, c.starterYaml ?? ''])
    )
  );
  const [clusterState, setClusterState] = useState<ClusterSimState>(() =>
    createInitialChallengeCluster()
  );
  const [showHint, setShowHint] = useState(false);
  const [showDiff, setShowDiff] = useState(false);
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => loadCompleted());
  const workspaceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialChallengeId && LAB_CHALLENGES.some((c) => c.id === initialChallengeId)) {
      setSelectedId(initialChallengeId);
      setShowHint(false);
      setShowDiff(false);
    }
  }, [initialChallengeId]);

  useEffect(() => {
    onSolvedCountChange?.(completedIds.size);
  }, [completedIds.size, onSolvedCountChange]);

  const filteredChallenges = useMemo(
    () =>
      LAB_CHALLENGES.filter((c) => {
        if (domainFilter !== 'All' && c.domain !== domainFilter) return false;
        if (examFilter !== 'All' && c.examTag !== examFilter) return false;
        if (diffFilter !== 'All' && c.difficulty !== diffFilter) return false;
        return true;
      }),
    [domainFilter, examFilter, diffFilter]
  );

  const active = LAB_CHALLENGES.find((c) => c.id === selectedId) ?? LAB_CHALLENGES[0];
  const currentYaml = yamlById[active.id] ?? '';

  const validation = useMemo(() => {
    if (active.mode === 'cluster') {
      return validateTrafficSpikeClusterChallenge(clusterState);
    }
    return validateYamlChallenge(active.id, currentYaml);
  }, [active.id, active.mode, clusterState, currentYaml]);

  const diffResult = useMemo(() => {
    if (active.mode !== 'yaml') return null;
    return computeYamlDiff(active.starterYaml ?? '', currentYaml, 'Broken Starter', 'Your Fix');
  }, [active.mode, active.starterYaml, currentYaml]);

  useEffect(() => {
    if (!validation.passed) return;
    setCompletedIds((prev) => {
      if (prev.has(active.id)) return prev;
      const next = new Set(prev);
      next.add(active.id);
      try {
        window.localStorage.setItem(STORAGE_CHALLENGES_KEY, JSON.stringify([...next]));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, [validation.passed, active.id]);

  useEffect(() => {
    if (active.mode !== 'cluster') return;
    const needsWork =
      clusterState.pods.some(
        (p) =>
          p.phase === 'ContainerCreating' ||
          p.phase === 'Pending' ||
          p.phase === 'OOMKilled' ||
          p.phase === 'CrashLoopBackOff' ||
          p.version !== clusterState.targetVersion
      ) || clusterState.pods.length !== clusterState.desiredReplicas;

    if (!needsWork) return;
    const timer = window.setTimeout(() => {
      setClusterState((prev) => reconcileCluster(prev));
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [active.mode, clusterState]);

  const handleSelectChallenge = (e: React.MouseEvent<HTMLButtonElement>, id: string) => {
    e.preventDefault();
    setSelectedId(id);
    setShowHint(false);
    setShowDiff(false);
    onSelectChallenge?.(id);
    window.requestAnimationFrame(() => {
      const el = workspaceRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight - 120) {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  };

  const handleReset = () => {
    setShowHint(false);
    setShowDiff(false);
    if (active.mode === 'cluster') {
      setClusterState(createInitialChallengeCluster());
      return;
    }
    setYamlById((prev) => ({
      ...prev,
      [active.id]: active.starterYaml ?? '',
    }));
  };

  const handleApplySolution = () => {
    if (active.mode === 'cluster') {
      let next = scaleCluster(clusterState, 4);
      if (next.targetVersion !== 'v2') {
        next = triggerRollingUpdate(next);
      }
      setClusterState(next);
      return;
    }
    if (active.solutionYaml) {
      setYamlById((prev) => ({
        ...prev,
        [active.id]: active.solutionYaml!,
      }));
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const target = e.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;
    const nextValue = `${currentYaml.slice(0, start)}  ${currentYaml.slice(end)}`;
    setYamlById((prev) => ({ ...prev, [active.id]: nextValue }));
    window.requestAnimationFrame(() => {
      target.selectionStart = start + 2;
      target.selectionEnd = start + 2;
    });
  };

  const summary = getClusterSummary(clusterState);

  return (
    <div className="space-y-4">
      {/* Filter Bar + Solved Progress */}
      <div className="studio-card rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {DOMAINS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDomainFilter(d)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  domainFilter === d
                    ? 'bg-[var(--ink-primary)] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <span className="hidden sm:inline text-[var(--border-strong)]">|</span>
          <div className="flex items-center gap-1">
            {EXAMS.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setExamFilter(ex)}
                className={`px-2 py-1 rounded-lg text-[11px] font-mono font-bold transition-colors ${
                  examFilter === ex
                    ? 'bg-[var(--accent-violet)] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {ex}
              </button>
            ))}
          </div>
          <span className="hidden sm:inline text-[var(--border-strong)]">|</span>
          <div className="flex items-center gap-1">
            {DIFFICULTIES.map((df) => (
              <button
                key={df}
                type="button"
                onClick={() => setDiffFilter(df)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                  diffFilter === df
                    ? 'bg-[var(--accent-coral)] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {df}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs font-mono font-bold tabular-nums text-[var(--semantic-confirm)] shrink-0">
          {completedIds.size} / {LAB_CHALLENGES.length} Solved
        </div>
      </div>

      {/* 15 Incident Mission Selector Grid */}
      <div
        role="tablist"
        aria-label="Choose a hands-on troubleshooting challenge"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-2"
      >
        {filteredChallenges.map((ch) => {
          const isSelected = ch.id === active.id;
          const isDone = completedIds.has(ch.id);
          return (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-testid={`challenge-tab-${ch.id}`}
              onClick={(e) => handleSelectChallenge(e, ch.id)}
              className={`p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 ${
                isSelected
                  ? 'bg-[var(--accent-coral-soft)] border-[var(--accent-coral)] ring-1 ring-[var(--accent-coral)]/30 shadow-sm'
                  : 'bg-[var(--surface-card)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10px] font-mono font-bold">
                <span className="text-[var(--accent-violet-deep)] truncate">
                  {ch.examTag} · {ch.difficulty}
                </span>
                {isDone && (
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-[var(--semantic-confirm)] shrink-0"
                    aria-label="Completed"
                  />
                )}
              </div>
              <div className="text-[12px] font-bold text-[var(--ink-primary)] leading-snug line-clamp-2">
                {ch.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-Pane Mission Workspace */}
      <div ref={workspaceRef} className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Brief + Live Checkpoints */}
        <section className="xl:col-span-5 studio-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-[var(--accent-violet-deep)]">
                  <Wrench className="w-3.5 h-3.5 text-[var(--accent-coral)]" aria-hidden="true" />
                  <span>
                    {active.examTag} · {active.domain} · {active.mode === 'cluster' ? 'Live Cluster' : 'YAML Fix'}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[var(--ink-primary)] leading-snug">
                  {active.title}
                </h2>
              </div>
              <span
                data-testid="challenge-status-badge"
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold shrink-0 ${
                  validation.passed
                    ? 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)]'
                    : 'bg-[var(--semantic-alert-soft)] border-[var(--semantic-alert)] text-[var(--semantic-alert)]'
                }`}
              >
                {validation.passed ? 'PASSED' : `${validation.passedCount}/${validation.totalCount}`}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-[var(--semantic-alert-soft)] border border-[var(--semantic-alert-border)] text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-mono font-bold text-[var(--semantic-alert)] uppercase tracking-wide text-[10.5px]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Symptom</span>
              </div>
              <p className="text-[var(--ink-primary)] leading-relaxed">{active.symptom}</p>
            </div>

            <p className="text-[13.5px] leading-relaxed text-[var(--ink-body)]">{active.mission}</p>

            <div className="space-y-2">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Verification Checks ({validation.passedCount}/{validation.totalCount})
              </div>
              <ul className="space-y-2" data-testid="challenge-checkpoints">
                {validation.checks.map((chk) => (
                  <li
                    key={chk.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-start gap-2.5 transition-colors ${
                      chk.passed
                        ? 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm-border)]'
                        : 'bg-[var(--surface-canvas)] border-[var(--border-subtle)]'
                    }`}
                  >
                    {chk.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--semantic-confirm)] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-[var(--ink-muted)] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-bold text-[var(--ink-primary)]">{chk.label}</div>
                      <div className="text-[11.5px] font-mono text-[var(--ink-body)]">{chk.detail}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {showHint && (
              <div className="p-3 rounded-xl bg-[var(--accent-coral-soft)] border border-[var(--accent-coral)]/30 text-xs text-[var(--ink-primary)] leading-relaxed">
                <strong className="font-bold">Hint: </strong>
                {active.hint}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="studio-btn inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[var(--accent-coral)]" />
              <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
            </button>
            <button
              type="button"
              data-testid="challenge-solution-btn"
              onClick={handleApplySolution}
              className="studio-btn-primary inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{active.mode === 'cluster' ? 'Auto-Fix & Rollout' : 'Apply Solution'}</span>
            </button>
            <button
              type="button"
              data-testid="challenge-reset-btn"
              onClick={handleReset}
              className="studio-btn inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {/* Right: YAML Editor / Diff OR Live Cluster Controls */}
        <section className="xl:col-span-7 studio-card rounded-2xl overflow-hidden flex flex-col min-h-[420px]">
          {active.mode === 'yaml' ? (
            <>
              <div className="px-4 py-2.5 bg-[var(--surface-code)] border-b border-[#2A2A35] flex items-center justify-between gap-2 shrink-0">
                <div className="font-mono text-xs font-bold text-[#F4F4F8] truncate">
                  {active.fileName}
                </div>
                {diffResult && (
                  <button
                    type="button"
                    onClick={() => setShowDiff((d) => !d)}
                    aria-pressed={showDiff}
                    className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                      showDiff
                        ? 'bg-[var(--accent-violet)] border-[var(--accent-violet)] text-white'
                        : 'bg-[#1F1F29] border-[#343444] text-[#D4D4E0] hover:text-white'
                    }`}
                  >
                    <FileDiff className="w-3 h-3" />
                    <span>{showDiff ? 'Edit YAML' : 'View Diff'}</span>
                    {diffResult.hasChanges && (
                      <span className="font-mono text-[10px] tabular-nums">
                        +{diffResult.added}/−{diffResult.removed}
                      </span>
                    )}
                  </button>
                )}
              </div>

              {showDiff && diffResult ? (
                <div className="flex-1 overflow-auto py-2 font-mono text-[12px] leading-[1.68] bg-[var(--surface-code)] text-[#F4F4F8]">
                  {diffResult.lines.map((line, idx) => {
                    const cls =
                      line.kind === 'added'
                        ? 'bg-[#059669]/25 border-l-[3px] border-[#10B981]'
                        : line.kind === 'removed'
                        ? 'bg-[#DC2626]/25 border-l-[3px] border-[#EF4444]'
                        : 'border-l-[3px] border-transparent opacity-80';
                    return (
                      <div key={idx} className={`px-3 pl-[10px] flex items-start gap-2 ${cls}`}>
                        <span className="w-5 text-right select-none text-[10.5px] text-[#8B8BA0] shrink-0">
                          {line.oldLineNo ?? ''}
                        </span>
                        <span className="w-5 text-right select-none text-[10.5px] text-[#8B8BA0] shrink-0">
                          {line.newLineNo ?? ''}
                        </span>
                        <span className="w-3 text-center select-none font-bold shrink-0">
                          {line.kind === 'added' ? '+' : line.kind === 'removed' ? '−' : ' '}
                        </span>
                        <pre className="m-0 whitespace-pre flex-1 min-w-0">{line.text || ' '}</pre>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  aria-label={`Fix ${active.fileName}`}
                  data-testid="challenge-yaml-editor"
                  spellCheck={false}
                  value={currentYaml}
                  onChange={(e) =>
                    setYamlById((prev) => ({
                      ...prev,
                      [active.id]: e.target.value,
                    }))
                  }
                  onKeyDown={handleTextareaKeyDown}
                  className="flex-1 w-full p-4 font-mono text-[12.5px] leading-[1.58] bg-[var(--surface-code)] text-[#F4F4F8] caret-[#F95738] resize-none focus:outline-none min-h-[380px]"
                />
              )}
            </>
          ) : (
            <div className="p-5 flex-1 flex flex-col gap-4 bg-[var(--surface-card)]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <div className="inline-flex items-center gap-2 flex-wrap">
                  <div className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                    <span className="text-xs font-semibold text-[var(--ink-muted)]">Replicas</span>
                    <button
                      type="button"
                      aria-label="Decrease replicas"
                      onClick={() => setClusterState((s) => scaleCluster(s, s.desiredReplicas - 1))}
                      disabled={clusterState.desiredReplicas <= 1}
                      className="p-1 rounded bg-white border border-[var(--border-strong)] disabled:opacity-40"
                    >
                      <Minus className="w-3 h-3" aria-hidden="true" />
                    </button>
                    <span className="w-5 text-center font-mono text-sm font-bold tabular-nums">
                      {clusterState.desiredReplicas}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase replicas"
                      data-testid="challenge-scale-up"
                      onClick={() => setClusterState((s) => scaleCluster(s, s.desiredReplicas + 1))}
                      disabled={clusterState.desiredReplicas >= 6}
                      className="p-1 rounded bg-white border border-[var(--border-strong)] disabled:opacity-40"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                  <button
                    type="button"
                    data-testid="challenge-rollout-btn"
                    onClick={() => setClusterState((s) => triggerRollingUpdate(s))}
                    className="studio-btn inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[var(--accent-violet)]" />
                    <span>Rollout {clusterState.targetVersion === 'v1' ? 'v1 → v2' : 'v2 → v1'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setClusterState((s) => reconcileCluster(s))}
                  className="studio-btn-primary inline-flex items-center h-9 px-3.5 rounded-lg text-xs font-semibold"
                >
                  Step Loop
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                  <div className="text-[10.5px] font-mono uppercase text-[var(--ink-muted)]">Ready</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[var(--semantic-confirm)]">
                    {summary.readyCount}/{clusterState.desiredReplicas}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                  <div className="text-[10.5px] font-mono uppercase text-[var(--ink-muted)]">Alerts</div>
                  <div
                    className={`text-base font-mono font-bold tabular-nums ${
                      summary.alertCount > 0 ? 'text-[var(--semantic-alert)]' : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {summary.alertCount}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                  <div className="text-[10.5px] font-mono uppercase text-[var(--ink-muted)]">Target</div>
                  <div className="text-base font-mono font-bold text-[var(--accent-violet-deep)]">
                    api:{clusterState.targetVersion}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {clusterState.nodes
                  .filter((n) => n.role !== 'control-plane')
                  .map((node) => {
                    const pods = clusterState.pods.filter((p) => p.nodeId === node.id);
                    return (
                      <div
                        key={node.id}
                        className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-mono font-bold">
                          <span className="text-[var(--ink-primary)]">{node.name}</span>
                          <span className="text-[var(--semantic-confirm)]">Ready</span>
                        </div>
                        <div className="space-y-1.5">
                          {pods.map((pod) => (
                            <div
                              key={pod.id}
                              className={`px-2.5 py-2 rounded-lg border text-[11px] font-mono flex items-center justify-between gap-2 ${
                                pod.phase === 'CrashLoopBackOff' || pod.phase === 'OOMKilled'
                                  ? 'bg-[var(--semantic-alert-soft)] border-[var(--semantic-alert)] text-[var(--semantic-alert)]'
                                  : pod.ready
                                  ? 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)]'
                                  : 'bg-[var(--accent-coral-soft)] border-[var(--accent-coral)] text-[var(--accent-coral-deep)]'
                              }`}
                            >
                              <span className="truncate font-bold">{pod.name}</span>
                              <span className="shrink-0">{pod.ready ? `Ready · ${pod.version}` : pod.phase}</span>
                            </div>
                          ))}
                          {pods.length === 0 && (
                            <div className="text-[11px] text-[var(--ink-muted)] py-2 text-center">
                              No pods scheduled
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
