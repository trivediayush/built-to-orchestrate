import { ArrowLeft, ArrowRight, Check, Lightbulb, Layers } from 'lucide-react';
import type { Lesson, LessonStep, PlatformProfile } from '../types/course';

interface StepInspectorProps {
  lesson: Lesson;
  step: LessonStep;
  stepIndex: number;
  runtimeNote: string | null;
  activePlatform: PlatformProfile;
  completedObjectives: ReadonlySet<number>;
  hasNextLesson: boolean;
  onPrevStep: () => void;
  onNextStep: () => void;
}

function renderInlineCode(text: string) {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-[var(--color-cream)] border border-[var(--color-sand-strong)] text-[12.5px] font-mono font-medium text-[var(--color-ink)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export function StepInspector({
  lesson,
  step,
  stepIndex,
  runtimeNote,
  activePlatform,
  completedObjectives,
  hasNextLesson,
  onPrevStep,
  onNextStep,
}: StepInspectorProps) {
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === lesson.steps.length - 1;
  const nextStep = !isLast ? lesson.steps[stepIndex + 1] : null;

  const categoryColor =
    step.category === 'Failure'
      ? 'text-[var(--color-alert)]'
      : step.category === 'Recap'
      ? 'text-[var(--color-confirm)]'
      : 'text-[var(--color-plum-deep)]';

  return (
    <aside
      aria-label="Step explanation and objectives"
      className="flex flex-col gap-3.5 h-full"
    >
      {/* Main Narrative Card */}
      <div className="card-paper rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3.5">
          {/* Header metadata (clean unboxed text with separator) */}
          <div className="flex items-center justify-between text-xs font-mono font-semibold">
            <span className="tabular-nums text-[var(--color-ink-muted)]">
              Step {stepIndex + 1} / {lesson.steps.length}
            </span>
            <span className={categoryColor}>{step.category}</span>
          </div>

          <h2 className="text-xl font-bold leading-snug text-[var(--color-ink)]">
            {renderInlineCode(step.title)}
          </h2>

          <div className="space-y-2.5 text-[14.5px] leading-relaxed text-[var(--color-ink-body)]">
            {step.paragraphs.map((p, i) => (
              <p key={i}>{renderInlineCode(p)}</p>
            ))}
          </div>

          {/* Monospace Command / Syscall Snippet */}
          {step.codeSnippet && (
            <pre className="p-3 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)] text-xs font-mono text-[var(--color-ink)] whitespace-pre-wrap break-words leading-relaxed">
              <code>{step.codeSnippet}</code>
            </pre>
          )}

          {/* Key Idea Callout (no thick left border; clean hairline + soft plum tint) */}
          {step.keyIdea && (
            <div className="p-3.5 rounded-xl bg-[var(--color-plum-soft)] border border-[var(--color-plum)]/30 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-plum-deep)]">
                <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                Key Idea
              </div>
              <p className="text-[13.5px] leading-relaxed text-[var(--color-ink)]">
                {step.keyIdea}
              </p>
            </div>
          )}

          {/* What Changed Delta List */}
          {step.whatChanged && step.whatChanged.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[var(--color-marigold-soft)]/70 border border-[var(--color-marigold)]/40 space-y-1.5">
              <div className="text-xs font-bold text-[var(--color-marigold-deep)]">
                What Changed
              </div>
              <ul className="space-y-1 text-[13px] text-[var(--color-ink)]">
                {step.whatChanged.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono font-bold text-[var(--color-tangerine)]" aria-hidden="true">
                      +
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Dynamic Selected Runtime / Distribution Note */}
          {runtimeNote && (
            <div className="p-3.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-orchid-deep)]">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                {activePlatform.name} Internals Note
              </div>
              <p className="text-[13px] leading-relaxed text-[var(--color-ink-body)]">
                {runtimeNote}
              </p>
            </div>
          )}
        </div>

        {/* Navigation Controls */}
        <div className="pt-2 space-y-2.5 border-t border-[var(--color-sand)]">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onPrevStep}
              disabled={isFirst}
              className="tactile-btn inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--color-paper)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={onNextStep}
              disabled={isLast && !hasNextLesson}
              className="tactile-btn flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-marigold)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap"
            >
              <span className="truncate">
                {nextStep
                  ? `Next: ${nextStep.shortLabel}`
                  : hasNextLesson
                  ? 'Next Lesson'
                  : 'Course Completed'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
          <p className="text-[11px] font-mono text-center text-[var(--color-ink-muted)]">
            ← → step · R replay · Space pause
          </p>
        </div>
      </div>

      {/* Live "You'll Learn" Objectives Checklist */}
      <div className="card-paper rounded-2xl p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
          You’ll learn
        </h3>
        <ul className="space-y-2">
          {lesson.objectives.map((obj, idx) => {
            const done = completedObjectives.has(idx);
            return (
              <li key={idx} className="flex items-start gap-2.5 text-[13px] leading-snug">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                    done
                      ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                      : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)]'
                  }`}
                >
                  {done && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span className={done ? 'text-[var(--color-ink)] font-medium' : 'text-[var(--color-ink-body)]'}>
                  {obj}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
