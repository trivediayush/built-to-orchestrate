import { type ReactNode, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Cpu,
  FileCode2,
  Lightbulb,
  Play,
  Square,
  Terminal,
  XCircle,
} from 'lucide-react';
import type { Lesson, LessonStep, PlatformProfile } from '../types/course';
import type { YamlTemplateId } from '../logic/yamlCommandSimulator';
import { tokenizeCodeLine, type CodeTokenKind } from '../logic/codeSyntax';

interface StepInspectorProps {
  lesson: Lesson;
  step: LessonStep;
  stepIndex: number;
  runtimeNote?: string;
  activePlatform: PlatformProfile;
  showRuntimeNote: boolean;
  completedObjectives: ReadonlySet<number>;
  hasNextLesson: boolean;
  isAutoPlaying?: boolean;
  onToggleAutoPlay?: () => void;
  linkedYamlTemplateId?: YamlTemplateId | null;
  onOpenYamlLab?: (templateId: YamlTemplateId) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

const STORAGE_DEPTH_KEY = 'bto_depth_mode_v2';
type DepthMode = 'analogy' | 'deep';

function loadDepthMode(): DepthMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_DEPTH_KEY);
    if (saved === 'analogy' || saved === 'deep') return saved;
  } catch {
    // ignore storage errors
  }
  return 'deep';
}

function renderRichInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*`[^`]+`\*\*|\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**`') && part.endsWith('`**')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[12px] font-mono font-semibold text-[var(--ink-primary)]"
        >
          {part.slice(3, -3)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[var(--ink-primary)]">
          {renderRichInline(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[12px] font-mono text-[var(--ink-primary)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function tokenColorClass(kind: CodeTokenKind): string {
  switch (kind) {
    case 'comment': return 'text-[#8B8BA0] italic';
    case 'docsep': return 'text-[#F9735B] font-bold';
    case 'string': return 'text-[#6EE7B7]';
    case 'number': return 'text-[#C4B5FD]';
    case 'bool': return 'text-[#F472B6] font-semibold';
    case 'command': return 'text-[#F472B6] font-semibold';
    case 'flag': return 'text-[#FDA4AF]';
    case 'key': return 'text-[#DDD6FE]';
    case 'operator': return 'text-[#9CA3AF]';
    case 'plain':
    default: return 'text-[#F4F4F8]';
  }
}

function detectCodeLanguage(code: string): 'yaml' | 'bash' | 'go' {
  if (/^(apiVersion:|kind:|metadata:|spec:|strategy:|resources:|lifecycle:)/m.test(code)) return 'yaml';
  if (/\b(func |SEC\(|int xdp_)\b/.test(code)) return 'go';
  return 'bash';
}

function CodeBlock({ code, label }: { code: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const lang = detectCodeLanguage(code);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    void navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1400);
  };

  const lines = code.replace(/\r\n/g, '\n').split('\n');

  return (
    <div className="rounded-xl overflow-hidden border border-[#2A2A35] bg-[var(--surface-code)]">
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#1C1C24] border-b border-[#2A2A35]">
        <span className="text-[10.5px] font-mono font-semibold uppercase tracking-wider text-[#A1A1B5]">
          {label ?? lang}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code snippet"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-mono font-medium text-[#D4D4E0] hover:text-white hover:bg-[#2A2A35] transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#6EE7B7]" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[12px] leading-[1.58] font-mono text-[var(--ink-code)] m-0">
        <code>
          {lines.map((line, i) => (
            <span key={i} className="block whitespace-pre-wrap break-words">
              {tokenizeCodeLine(line, lang === 'yaml' ? 'yaml' : 'shell').map((tok, j) => (
                <span key={j} className={tokenColorClass(tok.kind)}>
                  {tok.text}
                </span>
              ))}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

const MODULE_ANALOGIES: Record<string, string> = {
  'mod-linux-os': 'Think of the Linux kernel as an office building manager holding the keys to CPU, RAM, and disks — every app politely knocks via syscalls.',
  'mod-linux-net': 'Packets travel like sealed envelopes: each layer writes routing addresses, tracks open conversations, and passes through kernel checkpoints.',
  'mod-load-balancing': 'A Load Balancer is a smart front desk directing arriving visitors to whichever teller counter has the shortest line — and skipping closed desks.',
  'mod-01-kernel': 'Containers are not tiny VMs; they are normal Linux processes wearing tinted glasses (namespaces) and given strict budget cards (cgroups).',
  'mod-02-runtimes': 'Docker bundles convenience tools and a daemon; Podman removes the daemon for rootless security; containerd is the lean engine Kubernetes calls.',
  'mod-03-control-plane': 'etcd is the cluster’s permanent notebook, the API server is the single reception desk, and controllers constantly reconcile reality to match the notebook.',
  'mod-04-scheduling': 'kube-scheduler acts like an air-traffic dispatcher filtering out full or tainted nodes before scoring the best landing pad for every Pod.',
  'mod-05-workloads': 'Deployments keep stateless replicas healthy during rolling updates; StatefulSets give databases stable names and persistent disks.',
  'mod-06-networking': 'Every Pod gets its own IP address; Services provide one stable virtual number that forwards to whichever healthy Pods answer the phone.',
  'mod-07-storage': 'PVs are physical lockers, PVCs are claim tickets, and CSI plugins automatically provision cloud disks the moment a Pod needs storage.',
  'mod-09-troubleshooting': 'eBPF lets you inspect and steer traffic directly inside the kernel highway — replacing long manual rulebooks with instant hash lookups.',
  'mod-10-distros-cloud': 'Same Kubernetes API, different packaging: K3s for edge, kind for CI laptops, EKS/AKS for managed cloud control planes.',
  'mod-prod-sre': 'Metrics tell you *that* something broke, logs tell you *why*, and traces pinpoint *which microservice* slowed the request.',
  'mod-08-security-cks': 'Defense in depth: verify who you are (RBAC), what you can run (PSA), how it was built (SBOM/Cosign), and alert on runtime anomalies (Falco).',
  'mod-15-platform': 'Operators automate human runbooks into software loops — continuously rolling out canaries, guarding upgrades with PDBs, and slicing GPUs safely.',
};

export function StepInspector({
  lesson,
  step,
  stepIndex,
  runtimeNote,
  activePlatform,
  showRuntimeNote,
  completedObjectives,
  hasNextLesson,
  isAutoPlaying = false,
  onToggleAutoPlay,
  linkedYamlTemplateId = null,
  onOpenYamlLab,
  onPrevStep,
  onNextStep,
}: StepInspectorProps) {
  const [depthMode, setDepthMode] = useState<DepthMode>(() => loadDepthMode());
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);

  useEffect(() => {
    setSelectedQuizOption(null);
  }, [lesson.id]);

  const changeDepthMode = (next: DepthMode) => {
    setDepthMode(next);
    try {
      window.localStorage.setItem(STORAGE_DEPTH_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === lesson.steps.length - 1;
  const nextStep = !isLast ? lesson.steps[stepIndex + 1] : null;
  const analogy = MODULE_ANALOGIES[lesson.moduleId];

  const categoryColor =
    step.category === 'Failure'
      ? 'bg-[var(--semantic-alert-soft)] text-[var(--semantic-alert)] border-[var(--semantic-alert-border)]'
      : step.category === 'Recap'
      ? 'bg-[var(--semantic-confirm-soft)] text-[var(--semantic-confirm)] border-[var(--semantic-confirm-border)]'
      : 'bg-[var(--accent-violet-soft)] text-[var(--accent-violet-deep)] border-[var(--accent-violet)]/20';

  return (
    <aside
      aria-label="Lesson technical inspector"
      className="w-full xl:w-[440px] 2xl:w-[470px] shrink-0 bg-[var(--surface-card)] border-t xl:border-t-0 xl:border-l border-[var(--border-subtle)] flex flex-col xl:h-[calc(100dvh-56px)]"
    >
      {/* Independent Scrollable Narrative Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Step Index + Category + Depth Toggle */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[13px] font-bold tabular-nums text-[var(--ink-primary)]">
              {String(stepIndex + 1).padStart(2, '0')}
              <span className="text-[var(--ink-muted)] font-normal">
                {' '}/ {String(lesson.steps.length).padStart(2, '0')}
              </span>
            </span>
            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-mono font-bold uppercase tracking-wider ${categoryColor}`}>
              {step.category}
            </span>
          </div>

          <div
            role="group"
            aria-label="Explanation depth"
            className="inline-flex items-center p-0.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)]"
          >
            <button
              type="button"
              onClick={() => changeDepthMode('analogy')}
              className={`px-2 py-1 rounded-md text-[10.5px] font-semibold transition-colors ${
                depthMode === 'analogy'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Simple Analogy
            </button>
            <button
              type="button"
              onClick={() => changeDepthMode('deep')}
              className={`px-2 py-1 rounded-md text-[10.5px] font-semibold transition-colors ${
                depthMode === 'deep'
                  ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              Deep Internals
            </button>
          </div>
        </div>

        <h2 className="text-[19px] font-bold leading-[1.28] tracking-tight text-[var(--ink-primary)] break-words">
          {renderRichInline(step.title)}
        </h2>

        <div className="space-y-2.5 text-[14px] leading-[1.64] text-[var(--ink-body)]">
          {step.paragraphs.map((p, i) => (
            <p key={i}>{renderRichInline(p)}</p>
          ))}
        </div>

        {/* Rendered Code Snippet (All 183+ Existing & New Snippets!) */}
        {step.codeSnippet && <CodeBlock code={step.codeSnippet} />}

        {/* Always-Visible Production Gotcha Callout */}
        {step.productionGotcha && (
          <div className="p-3.5 rounded-xl bg-[var(--accent-crimson-soft)] border border-[var(--accent-crimson)]/25 space-y-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--accent-crimson-deep)]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Production Gotcha</span>
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--ink-primary)]">
              {renderRichInline(step.productionGotcha)}
            </p>
          </div>
        )}

        {/* Depth-Mode Specific Callout */}
        {depthMode === 'analogy' && analogy && (
          <div className="p-3.5 rounded-xl bg-[var(--accent-coral-soft)] border border-[var(--accent-coral)]/25 space-y-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--accent-coral-deep)]">
              <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>In Plain English</span>
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--ink-primary)]">{analogy}</p>
          </div>
        )}

        {depthMode === 'deep' && step.underTheHood && (
          <div className="p-3.5 rounded-xl bg-[var(--accent-violet-soft)] border border-[var(--accent-violet)]/25 space-y-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--accent-violet-deep)]">
              <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Under the Hood</span>
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--ink-primary)]">
              {renderRichInline(step.underTheHood)}
            </p>
          </div>
        )}

        {/* Key Takeaway */}
        {step.keyIdea && (
          <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-1">
            <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              Key Takeaway
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--ink-primary)]">
              {renderRichInline(step.keyIdea)}
            </p>
          </div>
        )}

        {/* Real-World Verify Command */}
        {step.verifyCommand && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--ink-muted)]">
              <Terminal className="w-3.5 h-3.5 text-[var(--accent-magenta)]" aria-hidden="true" />
              <span>Verify on a Real Host</span>
            </div>
            <CodeBlock code={step.verifyCommand} label="verify" />
          </div>
        )}

        {/* What Changed */}
        {step.whatChanged && step.whatChanged.length > 0 && (
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1.5">
            <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--accent-violet-deep)]">
              What Changed
            </div>
            <ul className="space-y-1 text-[13px] leading-snug text-[var(--ink-body)]">
              {step.whatChanged.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono font-bold text-[var(--accent-coral)] shrink-0">+</span>
                  <span>{renderRichInline(item)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Runtime-specific Note (only when lesson supports honest runtime switching) */}
        {showRuntimeNote && runtimeNote && (
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-1">
            <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--accent-magenta-deep)]">
              {activePlatform.shortName} Internals Note
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--ink-body)]">
              {renderRichInline(runtimeNote)}
            </p>
          </div>
        )}

        {/* YAML Studio Bridge */}
        {linkedYamlTemplateId && onOpenYamlLab && (
          <button
            type="button"
            onClick={() => onOpenYamlLab(linkedYamlTemplateId)}
            className="w-full py-2.5 px-3.5 rounded-xl bg-[var(--accent-violet-soft)] hover:bg-[var(--accent-violet)] hover:text-white border border-[var(--accent-violet)]/25 flex items-center justify-between gap-2 text-[12.5px] font-semibold text-[var(--accent-violet-deep)] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <FileCode2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Open matching template in YAML Studio</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        )}

        {/* Active Recall Check Question on Final Step */}
        {isLast && lesson.checkQuestion && (
          <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-strong)] space-y-3">
            <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--accent-violet-deep)]">
              Quick Check
            </div>
            <p className="text-[13.5px] font-semibold text-[var(--ink-primary)] leading-snug">
              {lesson.checkQuestion.question}
            </p>
            <div className="space-y-1.5">
              {lesson.checkQuestion.options.map((opt, idx) => {
                const picked = selectedQuizOption === idx;
                const isCorrect = idx === lesson.checkQuestion!.correctIndex;
                const answered = selectedQuizOption !== null;
                let cls = 'bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--ink-body)] hover:border-[var(--ink-primary)]';
                if (answered && isCorrect) {
                  cls = 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)] font-semibold';
                } else if (picked && !isCorrect) {
                  cls = 'bg-[var(--semantic-alert-soft)] border-[var(--semantic-alert)] text-[var(--semantic-alert)]';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedQuizOption(idx)}
                    className={`w-full text-left px-3 py-2 rounded-lg border text-[12.5px] flex items-center justify-between gap-2 transition-colors ${cls}`}
                  >
                    <span>{opt}</span>
                    {answered && isCorrect && <Check className="w-4 h-4 shrink-0" />}
                    {picked && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
            {selectedQuizOption !== null && (
              <p className="text-[12.5px] leading-relaxed text-[var(--ink-body)] pt-1 border-t border-[var(--border-subtle)]">
                {lesson.checkQuestion.explanation}
              </p>
            )}
          </div>
        )}

        {/* Learning Objectives Checklist */}
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            <span>You’ll Learn</span>
            <span className="tabular-nums text-[var(--ink-primary)]">
              {completedObjectives.size} / {lesson.objectives.length}
            </span>
          </div>
          <ul className="space-y-1.5">
            {lesson.objectives.map((obj, idx) => {
              const done = completedObjectives.has(idx);
              return (
                <li key={idx} className="flex items-start gap-2 text-[12.5px] leading-snug">
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                      done
                        ? 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)]'
                        : 'border-[var(--border-strong)]'
                    }`}
                  >
                    {done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <span className={done ? 'text-[var(--ink-primary)] font-medium' : 'text-[var(--ink-muted)]'}>
                    {renderRichInline(obj)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Sticky Bottom Step-Navigation Footer */}
      <footer className="shrink-0 px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--surface-card)] space-y-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevStep}
            disabled={isFirst}
            className="studio-btn inline-flex items-center justify-center gap-1 h-9 px-3 rounded-lg text-[12.5px] font-semibold whitespace-nowrap disabled:opacity-40"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Back</span>
          </button>

          {onToggleAutoPlay && (
            <button
              type="button"
              onClick={onToggleAutoPlay}
              className={`inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg border text-[12.5px] font-semibold whitespace-nowrap transition-colors ${
                isAutoPlaying
                  ? 'bg-[var(--semantic-alert)] border-[var(--semantic-alert)] text-white'
                  : 'studio-btn'
              }`}
            >
              {isAutoPlaying ? (
                <>
                  <Square className="w-3 h-3 fill-current shrink-0" />
                  <span>Stop</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current shrink-0" />
                  <span>Auto</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onNextStep}
            disabled={isLast && !hasNextLesson}
            className="flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-[var(--accent-coral)] text-white hover:brightness-95 border-0 shadow-sm text-[12.5px] font-semibold whitespace-nowrap min-w-0 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span className="truncate">
              {nextStep
                ? `Next: ${nextStep.shortLabel}`
                : hasNextLesson
                ? 'Next Lesson'
                : 'Curriculum Complete'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <p className="flex items-center justify-center gap-2 text-[10.5px] font-mono text-[var(--ink-muted)] select-none">
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[9.5px] text-[var(--ink-primary)] leading-none">←</kbd>
            <kbd className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[9.5px] text-[var(--ink-primary)] leading-none">→</kbd>
            <span>step</span>
          </span>
          <span className="opacity-40">·</span>
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[9.5px] text-[var(--ink-primary)] leading-none">R</kbd>
            <span>replay</span>
          </span>
          <span className="opacity-40">·</span>
          <span className="inline-flex items-center gap-1">
            <kbd className="px-1 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[9.5px] text-[var(--ink-primary)] leading-none">Space</kbd>
            <span>pause</span>
          </span>
        </p>
      </footer>
    </aside>
  );
}
