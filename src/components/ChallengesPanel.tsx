import { useEffect, useMemo, useState } from 'react';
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
import { LAB_CHALLENGES, createInitialChallengeCluster } from '../data/challenges';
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

export function ChallengesPanel() {
  const [selectedId, setSelectedId] = useState<string>(LAB_CHALLENGES[0].id);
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

  // Persist completed challenges in localStorage whenever a mission passes
  useEffect(() => {
    if (!validation.passed) return;
    setCompletedIds((prev) => {
      if (prev.has(active.id)) return prev;
      const next = new Set(prev);
      next.add(active.id);
      try {
        window.localStorage.setItem(STORAGE_CHALLENGES_KEY, JSON.stringify([...next]));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, [validation.passed, active.id]);

  // Auto-reconcile during the live cluster challenge when pods are booting or rolling out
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

  const handleSelectChallenge = (id: string) => {
    setSelectedId(id);
    setShowHint(false);
    setShowDiff(false);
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
      {/* Mission Selector Strip */}
      <div
        role="tablist"
        aria-label="Choose a hands-on troubleshooting challenge"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2"
      >
        {LAB_CHALLENGES.map((ch) => {
          const isSelected = ch.id === active.id;
          const isDone = completedIds.has(ch.id);
          return (
            <button
              key={ch.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              data-testid={`challenge-tab-${ch.id}`}
              onClick={() => handleSelectChallenge(ch.id)}
              className={`p-3 rounded-xl border-[1.5px] text-left transition-colors flex flex-col gap-1.5 ${
                isSelected
                  ? 'bg-[var(--color-marigold-soft)] border-[var(--color-btn-border)] shadow-[0_2px_0_var(--color-btn-shadow)]'
                  : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] hover:border-[var(--color-ink)]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 text-[10.5px] font-mono font-bold">
                <span className="text-[var(--color-plum-deep)]">
                  {ch.examTag} · {ch.difficulty}
                </span>
                {isDone && (
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-[var(--color-confirm)] shrink-0"
                    aria-label="Completed"
                  />
                )}
              </div>
              <div className="text-xs font-bold text-[var(--color-ink)] leading-snug line-clamp-2">
                {ch.title}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 2-Pane Mission Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left Pane: Brief + Live Pass/Fail Checkpoints */}
        <section className="xl:col-span-5 card-paper rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-[var(--color-plum-deep)]">
                  <Wrench className="w-3.5 h-3.5 text-[var(--color-tangerine)]" aria-hidden="true" />
                  <span>
                    {active.examTag} · {active.mode === 'cluster' ? 'Live Cluster' : 'Live YAML'}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-[var(--color-ink)] leading-snug">
                  {active.title}
                </h2>
              </div>
              <span
                data-testid="challenge-status-badge"
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold shrink-0 ${
                  validation.passed
                    ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                    : 'bg-[var(--color-alert-soft)] border-[var(--color-alert)] text-[var(--color-alert)]'
                }`}
              >
                {validation.passed ? 'PASSED' : `${validation.passedCount}/${validation.totalCount}`}
              </span>
            </div>

            {/* Symptom Box */}
            <div className="p-3 rounded-xl bg-[var(--color-alert-soft)]/60 border border-[var(--color-alert-border)] text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-mono font-bold text-[var(--color-alert)] uppercase tracking-wide text-[10.5px]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Symptom</span>
              </div>
              <p className="text-[var(--color-ink)] leading-relaxed">{active.symptom}</p>
            </div>

            <p className="text-[13.5px] leading-relaxed text-[var(--color-ink-body)]">
              {active.mission}
            </p>

            {/* Instant Live Checkpoints */}
            <div className="space-y-2">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
                Live Verification Checks ({validation.passedCount}/{validation.totalCount})
              </div>
              <ul className="space-y-2" data-testid="challenge-checkpoints">
                {validation.checks.map((chk) => (
                  <li
                    key={chk.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-start gap-2.5 transition-colors ${
                      chk.passed
                        ? 'bg-[var(--color-confirm-soft)]/65 border-[var(--color-confirm)]/60'
                        : 'bg-[var(--color-canvas)] border-[var(--color-sand-strong)]'
                    }`}
                  >
                    {chk.passed ? (
                      <CheckCircle2
                        className="w-4 h-4 text-[var(--color-confirm)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="w-4 h-4 text-[var(--color-ink-muted)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-bold text-[var(--color-ink)]">{chk.label}</div>
                      <div className="text-[11.5px] font-mono text-[var(--color-ink-body)]">
                        {chk.detail}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {showHint && (
              <div className="p-3 rounded-xl bg-[var(--color-marigold-soft)]/70 border border-[var(--color-marigold)] text-xs text-[var(--color-ink)] leading-relaxed">
                <strong className="font-bold">Hint:</strong> {active.hint}
              </div>
            )}
          </div>

          {/* Actions Row */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--color-sand)]">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="tactile-btn inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--color-paper)] text-xs font-bold text-[var(--color-ink)]"
            >
              <Lightbulb className="w-3.5 h-3.5 text-[var(--color-marigold-deep)]" aria-hidden="true" />
              <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
            </button>

            <button
              type="button"
              data-testid="challenge-solution-btn"
              onClick={handleApplySolution}
              className="tactile-btn inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--color-plum-soft)] text-xs font-bold text-[var(--color-ink)]"
            >
              <Sparkles className="w-3.5 h-3.5 text-[var(--color-plum-deep)]" aria-hidden="true" />
              <span>{active.mode === 'cluster' ? 'Auto-Fix & Rollout' : 'Apply Solution'}</span>
            </button>

            <button
              type="button"
              data-testid="challenge-reset-btn"
              onClick={handleReset}
              className="tactile-btn inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink)]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </section>

        {/* Right Pane: Editable YAML (+ Diff) OR Live Cluster Controls */}
        <section className="xl:col-span-7 card-paper rounded-2xl overflow-hidden flex flex-col min-h-[420px]">
          {active.mode === 'yaml' ? (
            <>
              <div className="px-4 py-2.5 bg-[var(--color-cream)]/70 border-b border-[var(--color-sand)] flex items-center justify-between gap-2 shrink-0">
                <div className="font-mono text-xs font-bold text-[var(--color-ink)] truncate">
                  {active.fileName}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {diffResult && (
                    <button
                      type="button"
                      onClick={() => setShowDiff((d) => !d)}
                      aria-pressed={showDiff}
                      className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 transition-colors ${
                        showDiff
                          ? 'bg-[var(--color-plum-soft)] border-[var(--color-plum)] text-[var(--color-plum-deep)]'
                          : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] text-[var(--color-ink-body)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      <FileDiff className="w-3 h-3" aria-hidden="true" />
                      <span>{showDiff ? 'Edit YAML' : 'View Diff'}</span>
                      {diffResult.hasChanges && (
                        <span className="font-mono text-[10px] tabular-nums">
                          +{diffResult.added}/−{diffResult.removed}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {showDiff && diffResult ? (
                <div className="flex-1 overflow-auto stable-scroll py-2 font-mono text-[12px] leading-[1.68] bg-[var(--color-paper)]">
                  {diffResult.lines.map((line, idx) => {
                    const cls =
                      line.kind === 'added'
                        ? 'bg-[var(--color-confirm-soft)]/75 border-l-[3px] border-[var(--color-confirm)]'
                        : line.kind === 'removed'
                        ? 'bg-[var(--color-alert-soft)]/75 border-l-[3px] border-[var(--color-alert)]'
                        : 'border-l-[3px] border-transparent opacity-80';
                    return (
                      <div key={idx} className={`px-3 pl-[10px] flex items-start gap-2 ${cls}`}>
                        <span className="w-5 text-right select-none text-[10.5px] text-[var(--color-ink-muted)] shrink-0">
                          {line.oldLineNo ?? ''}
                        </span>
                        <span className="w-5 text-right select-none text-[10.5px] text-[var(--color-ink-muted)] shrink-0">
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
                  className="flex-1 w-full p-3.5 font-mono text-[12px] leading-[1.52] bg-[var(--color-paper)] text-[var(--color-ink)] caret-[var(--color-tangerine)] resize-none focus:outline-none min-h-[380px]"
                />
              )}
            </>
          ) : (
            <div className="p-4 sm:p-5 flex-1 flex flex-col gap-4 bg-[var(--color-paper)]">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--color-sand)]">
                <div className="inline-flex items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)]">
                    <span className="text-xs font-semibold text-[var(--color-ink-muted)]">Replicas</span>
                    <button
                      type="button"
                      onClick={() => setClusterState((s) => scaleCluster(s, s.desiredReplicas - 1))}
                      disabled={clusterState.desiredReplicas <= 1}
                      aria-label="Scale down challenge replicas"
                      className="p-1 rounded bg-[var(--color-paper)] border border-[var(--color-btn-border)] disabled:opacity-40"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-5 text-center font-mono text-sm font-bold tabular-nums">
                      {clusterState.desiredReplicas}
                    </span>
                    <button
                      type="button"
                      data-testid="challenge-scale-up"
                      onClick={() => setClusterState((s) => scaleCluster(s, s.desiredReplicas + 1))}
                      disabled={clusterState.desiredReplicas >= 6}
                      aria-label="Scale up challenge replicas"
                      className="p-1 rounded bg-[var(--color-paper)] border border-[var(--color-btn-border)] disabled:opacity-40"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <button
                    type="button"
                    data-testid="challenge-rollout-btn"
                    onClick={() => setClusterState((s) => triggerRollingUpdate(s))}
                    className="tactile-btn inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[var(--color-plum-soft)] text-xs font-bold text-[var(--color-ink)]"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[var(--color-plum-deep)]" aria-hidden="true" />
                    <span>Rollout {clusterState.targetVersion === 'v1' ? 'v1 → v2' : 'v2 → v1'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setClusterState((s) => reconcileCluster(s))}
                  className="tactile-btn inline-flex items-center h-9 px-3 rounded-xl bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a]"
                >
                  Step Loop
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="p-2.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)]">
                  <div className="text-[10.5px] font-mono uppercase text-[var(--color-ink-muted)]">Ready</div>
                  <div className="text-base font-mono font-bold tabular-nums text-[var(--color-confirm)]">
                    {summary.readyCount}/{clusterState.desiredReplicas}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)]">
                  <div className="text-[10.5px] font-mono uppercase text-[var(--color-ink-muted)]">Alerts</div>
                  <div
                    className={`text-base font-mono font-bold tabular-nums ${
                      summary.alertCount > 0 ? 'text-[var(--color-alert)]' : 'text-[var(--color-ink)]'
                    }`}
                  >
                    {summary.alertCount}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)]">
                  <div className="text-[10.5px] font-mono uppercase text-[var(--color-ink-muted)]">Target</div>
                  <div className="text-base font-mono font-bold text-[var(--color-plum-deep)]">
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
                        className="p-3 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs font-mono font-bold">
                          <span className="text-[var(--color-ink)]">{node.name}</span>
                          <span className="text-[var(--color-confirm)]">Ready</span>
                        </div>
                        <div className="space-y-1.5">
                          {pods.map((pod) => (
                            <div
                              key={pod.id}
                              className={`px-2.5 py-2 rounded-lg border text-[11px] font-mono flex items-center justify-between gap-2 ${
                                pod.phase === 'CrashLoopBackOff' || pod.phase === 'OOMKilled'
                                  ? 'bg-[var(--color-alert-soft)] border-[var(--color-alert)] text-[var(--color-alert)]'
                                  : pod.ready
                                  ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                                  : 'bg-[var(--color-marigold-soft)] border-[var(--color-marigold-deep)] text-[var(--color-marigold-deep)]'
                              }`}
                            >
                              <span className="truncate font-bold">{pod.name}</span>
                              <span className="shrink-0">{pod.ready ? `Ready · ${pod.version}` : pod.phase}</span>
                            </div>
                          ))}
                          {pods.length === 0 && (
                            <div className="text-[11px] text-[var(--color-ink-muted)] py-2 text-center">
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
