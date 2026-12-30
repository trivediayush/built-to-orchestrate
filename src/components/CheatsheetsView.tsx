import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Calculator,
  Check,
  Copy,
  ExternalLink,
  FileCode2,
  GitBranch,
  HelpCircle,
} from 'lucide-react';
import { CHEATSHEET_GROUPS, QUIZ_QUESTIONS } from '../data/cheatsheets';
import {
  DIAGNOSTIC_RUNBOOKS,
  calculateK8sQos,
  calculatePodCidrCapacity,
} from '../data/runbooks';
import type { CheatsheetGroup } from '../types/course';

type RunbookTab = 'trees' | 'calculators' | 'commands';
type CategoryFilter = 'All' | CheatsheetGroup['category'];

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Linux & Networking',
  'Load Balancing',
  'Docker & Podman',
  'Kubernetes',
  'Distros & Cloud',
  'Debugging',
];

interface CheatsheetsViewProps {
  initialSymptomId?: string | null;
}

export function CheatsheetsView({ initialSymptomId = null }: CheatsheetsViewProps) {
  const [activeTab, setActiveTab] = useState<RunbookTab>('trees');
  const [selectedSymptomId, setSelectedSymptomId] = useState<string>(
    initialSymptomId ?? DIAGNOSTIC_RUNBOOKS[0].id
  );
  const [category, setCategory] = useState<CategoryFilter>('All');

  useEffect(() => {
    if (!initialSymptomId) return;
    if (DIAGNOSTIC_RUNBOOKS.some((r) => r.id === initialSymptomId)) {
      setSelectedSymptomId(initialSymptomId);
      setActiveTab('trees');
    }
  }, [initialSymptomId]);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // QoS Calculator state
  const [reqCpu, setReqCpu] = useState('250');
  const [reqMem, setReqMem] = useState('512');
  const [limCpu, setLimCpu] = useState('500');
  const [limMem, setLimMem] = useState('512');

  // Pod-CIDR Calculator state
  const [cidr, setCidr] = useState(24);

  const qosResult = useMemo(
    () => calculateK8sQos({ reqCpu, reqMem, limCpu, limMem }),
    [reqCpu, reqMem, limCpu, limMem]
  );

  const cidrResult = useMemo(() => calculatePodCidrCapacity(cidr), [cidr]);

  const activeSymptom =
    DIAGNOSTIC_RUNBOOKS.find((r) => r.id === selectedSymptomId) ?? DIAGNOSTIC_RUNBOOKS[0];

  const visibleGroups =
    category === 'All'
      ? CHEATSHEET_GROUPS
      : CHEATSHEET_GROUPS.filter((g) => g.category === category);

  const handleCopy = (cmd: string) => {
    void navigator.clipboard?.writeText(cmd).catch(() => undefined);
    setCopiedCmd(cmd);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedCmd((cur) => (cur === cmd ? null : cur));
      copyTimerRef.current = null;
    }, 1400);
  };

  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ_QUESTIONS.filter((q) => answers[q.id] === q.correctIndex).length;

  return (
    <main className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header + 3-Tab Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[var(--accent-crimson-deep)]">
            Interactive SRE Runbooks
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--ink-primary)]">
            Diagnostic Trees, Calculators & Cheatsheets
          </h1>
          <p className="text-sm text-[var(--ink-body)] max-w-2xl">
            Click a production symptom to walk the exact triage commands, size Pod QoS & CIDR subnets, or copy daily Linux/kubectl snippets.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Runbook sections"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] shrink-0 overflow-x-auto max-w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'trees'}
            data-testid="runbooks-tab-trees"
            onClick={() => setActiveTab('trees')}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'trees'
                ? 'bg-[var(--ink-primary)] text-white'
                : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Diagnostic Trees</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'calculators'}
            data-testid="runbooks-tab-calculators"
            onClick={() => setActiveTab('calculators')}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'calculators'
                ? 'bg-[var(--ink-primary)] text-white'
                : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Calculators</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'commands'}
            data-testid="runbooks-tab-commands"
            onClick={() => setActiveTab('commands')}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
              activeTab === 'commands'
                ? 'bg-[var(--ink-primary)] text-white'
                : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Cheatsheets</span>
          </button>
        </div>
      </div>

      {/* TAB 1: SYMPTOM -> ROOT CAUSE DIAGNOSTIC TREES */}
      {activeTab === 'trees' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-2">
            {DIAGNOSTIC_RUNBOOKS.map((item) => {
              const active = item.id === activeSymptom.id;
              const sevColor =
                item.severity === 'critical'
                  ? 'text-[var(--semantic-alert)] bg-[var(--semantic-alert-soft)] border-[var(--semantic-alert-border)]'
                  : item.severity === 'high'
                  ? 'text-[var(--accent-coral-deep)] bg-[var(--accent-coral-soft)] border-[var(--accent-coral)]/25'
                  : 'text-[var(--accent-violet-deep)] bg-[var(--accent-violet-soft)] border-[var(--accent-violet)]/25';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedSymptomId(item.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                    active
                      ? 'bg-[var(--surface-card)] border-[var(--accent-coral)] shadow-sm ring-1 ring-[var(--accent-coral)]/30'
                      : 'bg-[var(--surface-card)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-bold text-[var(--ink-primary)]">
                      {item.symptom}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase ${sevColor}`}>
                      {item.severity}
                    </span>
                  </div>
                  <p className="text-[12px] text-[var(--ink-muted)] mt-1 line-clamp-2">
                    {item.summary}
                  </p>
                </button>
              );
            })}
          </div>

          <section className="lg:col-span-8 studio-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1.5 pb-4 border-b border-[var(--border-subtle)]">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--semantic-alert)]">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Symptom Playbook · {activeSymptom.severity}</span>
              </div>
              <h2 className="text-xl font-bold text-[var(--ink-primary)]">{activeSymptom.symptom}</h2>
              <p className="text-sm text-[var(--ink-body)]">{activeSymptom.summary}</p>
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Step 1 · Run First Triage Command
              </div>
              <div className="rounded-xl bg-[var(--surface-code)] border border-[#2A2A35] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <code className="text-xs font-mono text-[#F4F4F8] overflow-x-auto whitespace-pre">
                  $ {activeSymptom.firstCommand}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopy(activeSymptom.firstCommand)}
                  className="shrink-0 px-2 py-1 rounded text-[11px] font-mono text-[#D4D4E0] hover:bg-[#2A2A35] hover:text-white inline-flex items-center gap-1"
                >
                  {copiedCmd === activeSymptom.firstCommand ? (
                    <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedCmd === activeSymptom.firstCommand ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                Step 2 · Root Cause Branches
              </div>
              <div className="space-y-3">
                {activeSymptom.branches.map((branch, idx) => (
                  <div
                    key={branch.id}
                    className="p-4 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[var(--accent-violet)] text-white text-[11px] font-mono font-bold inline-flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <h3 className="text-[14px] font-bold text-[var(--ink-primary)]">{branch.check}</h3>
                    </div>

                    <div className="rounded-lg bg-[var(--surface-code)] px-3 py-2 flex items-center justify-between gap-2">
                      <code className="text-[11.5px] font-mono text-[#6EE7B7] overflow-x-auto whitespace-pre">
                        {branch.command}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleCopy(branch.command)}
                        className="shrink-0 p-1 rounded text-[#D4D4E0] hover:bg-[#2A2A35] hover:text-white"
                        aria-label={`Copy command for ${branch.check}`}
                      >
                        {copiedCmd === branch.command ? (
                          <Check className="w-3.5 h-3.5 text-[#6EE7B7]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12.5px]">
                      <div className="p-2.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-subtle)]">
                        <div className="text-[10px] font-mono font-bold uppercase text-[var(--ink-muted)]">
                          If Found
                        </div>
                        <p className="text-[var(--ink-body)] mt-0.5 leading-snug">{branch.ifFound}</p>
                      </div>
                      <div className="p-2.5 rounded-lg bg-[var(--semantic-confirm-soft)] border border-[var(--semantic-confirm-border)]">
                        <div className="text-[10px] font-mono font-bold uppercase text-[var(--semantic-confirm)]">
                          Recommended Fix
                        </div>
                        <p className="text-[var(--ink-primary)] mt-0.5 leading-snug">{branch.fix}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: INLINE SRE MICRO-CALCULATORS */}
      {activeTab === 'calculators' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* QoS Class Calculator */}
          <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--accent-violet-deep)]">
                <Activity className="w-3.5 h-3.5" />
                <span>Kubernetes Scheduler & OOM</span>
              </div>
              <h2 className="text-xl font-bold text-[var(--ink-primary)]">Pod QoS Class Calculator</h2>
              <p className="text-xs text-[var(--ink-body)]">
                Leave fields blank to omit them. Values compare equality across CPU (millicores) and memory (MiB).
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-semibold text-[var(--ink-body)]">
                <span>requests.cpu (m)</span>
                <input
                  type="number"
                  min={0}
                  value={reqCpu}
                  onChange={(e) => setReqCpu(e.target.value)}
                  placeholder="e.g. 250"
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] font-mono text-sm text-[var(--ink-primary)]"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-[var(--ink-body)]">
                <span>requests.memory (Mi)</span>
                <input
                  type="number"
                  min={0}
                  value={reqMem}
                  onChange={(e) => setReqMem(e.target.value)}
                  placeholder="e.g. 512"
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] font-mono text-sm text-[var(--ink-primary)]"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-[var(--ink-body)]">
                <span>limits.cpu (m)</span>
                <input
                  type="number"
                  min={0}
                  value={limCpu}
                  onChange={(e) => setLimCpu(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] font-mono text-sm text-[var(--ink-primary)]"
                />
              </label>
              <label className="space-y-1 text-xs font-semibold text-[var(--ink-body)]">
                <span>limits.memory (Mi)</span>
                <input
                  type="number"
                  min={0}
                  value={limMem}
                  onChange={(e) => setLimMem(e.target.value)}
                  placeholder="e.g. 512"
                  className="w-full h-9 px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-card)] font-mono text-sm text-[var(--ink-primary)]"
                />
              </label>
            </div>

            <div className="p-4 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-[var(--ink-muted)]">Computed QoS Class</span>
                <span
                  data-testid="qos-result-class"
                  className={`px-2.5 py-1 rounded-full font-mono text-xs font-bold border ${
                    qosResult.qosClass === 'Guaranteed'
                      ? 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)]'
                      : qosResult.qosClass === 'BestEffort'
                      ? 'bg-[var(--semantic-alert-soft)] border-[var(--semantic-alert)] text-[var(--semantic-alert)]'
                      : 'bg-[var(--accent-coral-soft)] border-[var(--accent-coral)] text-[var(--accent-coral-deep)]'
                  }`}
                >
                  {qosResult.qosClass}
                </span>
              </div>
              <p className="text-xs text-[var(--ink-primary)] leading-relaxed">{qosResult.summary}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs font-mono">
                <div>
                  <span className="text-[var(--ink-muted)] block text-[10px]">EVICTION ORDER</span>
                  <span className="text-[var(--ink-primary)] font-semibold">{qosResult.evictionPriority}</span>
                </div>
                <div>
                  <span className="text-[var(--ink-muted)] block text-[10px]">oom_score_adj</span>
                  <span className="text-[var(--accent-violet-deep)] font-semibold">{qosResult.oomScoreAdj}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Pod-CIDR Capacity Calculator */}
          <section className="studio-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--accent-coral-deep)]">
                <Calculator className="w-3.5 h-3.5" />
                <span>VPC & CNI IP Planning</span>
              </div>
              <h2 className="text-xl font-bold text-[var(--ink-primary)]">Pod-CIDR Capacity Planner</h2>
              <p className="text-xs text-[var(--ink-body)]">
                Size per-node Pod CIDR masks to avoid IP exhaustion during surge rolling updates.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--ink-muted)]">Per-node CIDR mask</span>
                <span data-testid="cidr-value" className="text-lg font-bold text-[var(--ink-primary)]">
                  /{cidrResult.cidr}
                </span>
              </div>
              <input
                type="range"
                min={20}
                max={28}
                step={1}
                value={cidr}
                onChange={(e) => setCidr(Number(e.target.value))}
                aria-label="Per-node Pod CIDR prefix length"
                className="w-full accent-[#F95738] cursor-pointer"
              />
              <div className="flex justify-between text-[10.5px] font-mono text-[var(--ink-muted)]">
                <span>/20 (Large)</span>
                <span>/24 (K8s Default)</span>
                <span>/28 (Compact)</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Total Addresses</div>
                <div className="text-xl font-mono font-bold tabular-nums text-[var(--ink-primary)] mt-1">
                  {cidrResult.totalIps.toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Usable Pod IPs</div>
                <div className="text-xl font-mono font-bold tabular-nums text-[var(--accent-coral-deep)] mt-1">
                  {cidrResult.usablePodIps.toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Recommended Max Pods</div>
                <div className="text-xl font-mono font-bold tabular-nums text-[var(--semantic-confirm)] mt-1">
                  {cidrResult.recommendedMaxPods.toLocaleString()}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)]">
                <div className="text-[10px] font-mono uppercase text-[var(--ink-muted)]">Nodes per /16 VPC</div>
                <div className="text-xl font-mono font-bold tabular-nums text-[var(--accent-violet-deep)] mt-1">
                  {cidrResult.nodesInSlash16.toLocaleString()}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: COPY-READY CHEATSHEETS + QUIZ */}
      {activeTab === 'commands' && (
        <div className="space-y-8">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] w-fit max-w-full">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[var(--ink-primary)] text-white'
                      : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {visibleGroups.map((group) => (
              <section key={group.id} className="studio-card rounded-2xl p-5 space-y-4 min-w-0">
                <div>
                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--accent-magenta-deep)]">
                    {group.category}
                  </div>
                  <h2 className="text-lg font-bold text-[var(--ink-primary)] mt-0.5">{group.title}</h2>
                  <p className="text-xs text-[var(--ink-body)] mt-1">{group.description}</p>
                </div>

                <ul className="space-y-2.5">
                  {group.commands.map((item, cmdIdx) => {
                    const isCopied = copiedCmd === item.cmd;
                    return (
                      <li
                        key={`${group.id}-${cmdIdx}`}
                        className="p-3 rounded-xl bg-[var(--surface-canvas)] border border-[var(--border-subtle)] space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-[var(--ink-primary)] leading-snug">
                            {item.purpose}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleCopy(item.cmd)}
                            className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                              isCopied
                                ? 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)]'
                                : 'bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--ink-body)] hover:border-[var(--ink-primary)]'
                            }`}
                          >
                            {isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{isCopied ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <div className="rounded-lg bg-[var(--surface-code)] px-3 py-2">
                          <code className="text-[11.5px] font-mono text-[#F4F4F8] whitespace-pre-wrap break-words leading-relaxed">
                            {item.cmd}
                          </code>
                        </div>
                        {item.note && (
                          <p className="text-[11px] font-medium text-[var(--accent-violet-deep)]">
                            Note: {item.note}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>

          {/* Internals Knowledge Check */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-[var(--accent-violet)]" aria-hidden="true" />
                <h2 className="text-xl font-bold text-[var(--ink-primary)]">
                  Internals Knowledge Check
                </h2>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="tabular-nums text-[var(--ink-body)]">
                  Score: {correctCount} / {QUIZ_QUESTIONS.length} ({answeredCount} answered)
                </span>
                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setAnswers({})}
                    className="studio-btn px-2.5 py-1 rounded-lg font-sans font-semibold"
                  >
                    Reset Quiz
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {QUIZ_QUESTIONS.map((q, qIdx) => {
                const selected = answers[q.id];
                const hasAnswered = selected !== undefined;

                return (
                  <div key={q.id} className="studio-card rounded-2xl p-5 space-y-3.5">
                    <div className="flex items-center justify-between text-xs font-mono text-[var(--ink-muted)]">
                      <span>Question {qIdx + 1}</span>
                      <span className="font-semibold text-[var(--accent-coral-deep)]">{q.topic}</span>
                    </div>
                    <h3 className="text-[15px] font-bold text-[var(--ink-primary)] leading-snug">
                      {q.question}
                    </h3>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = selected === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        let cls =
                          'bg-[var(--surface-canvas)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--ink-primary)]';
                        if (hasAnswered && isCorrect) {
                          cls =
                            'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)] font-semibold';
                        } else if (hasAnswered && isPicked && !isCorrect) {
                          cls =
                            'bg-[var(--semantic-alert-soft)] border-[var(--semantic-alert)] text-[var(--semantic-alert)] font-semibold';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-[13px] transition-colors ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {hasAnswered && (
                      <p className="p-3 rounded-xl bg-[var(--accent-violet-soft)] border border-[var(--accent-violet)]/20 text-xs leading-relaxed text-[var(--ink-primary)]">
                        <strong className="font-bold">
                          {selected === q.correctIndex ? 'Correct: ' : 'Why: '}
                        </strong>
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Companion DevOps Resources */}
      <footer className="pt-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
        <span>Need quick command references or extra hands-on drills?</span>
        <div className="flex flex-wrap items-center gap-4 font-semibold">
          <a
            href="https://devops.atrivedi.online/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--ink-body)] hover:text-[var(--accent-coral-deep)] transition-colors"
          >
            <span>DevOps Cheatsheets</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
          <a
            href="https://practice.atrivedi.online/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--ink-body)] hover:text-[var(--accent-violet-deep)] transition-colors"
          >
            <span>DevOps Practice</span>
            <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>
      </footer>
    </main>
  );
}
