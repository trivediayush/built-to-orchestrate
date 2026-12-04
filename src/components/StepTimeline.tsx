import { Check } from 'lucide-react';
import type { LessonStep } from '../types/course';

interface StepTimelineProps {
  steps: LessonStep[];
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}

export function StepTimeline({
  steps,
  currentStepIndex,
  onSelectStep,
}: StepTimelineProps) {
  return (
    <section
      aria-label="Lesson steps"
      className="card-paper rounded-2xl px-4 py-3.5"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
          In this lesson
        </span>
        <span className="text-xs font-mono font-semibold tabular-nums text-[var(--color-ink-body)]">
          Step {currentStepIndex + 1} of {steps.length}
        </span>
      </div>

      <ol className="relative flex items-start justify-between gap-2 overflow-x-auto pb-1">
        {steps.map((step, idx) => {
          const isCurrent = idx === currentStepIndex;
          const isCompleted = idx < currentStepIndex;

          return (
            <li key={step.id} className="relative flex-1 min-w-[78px] flex flex-col items-center">
              {/* Connecting line to next step */}
              {idx < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`hidden sm:block absolute top-4 left-[55%] right-[-45%] h-[2px] ${
                    isCompleted ? 'bg-[var(--color-confirm)]' : 'bg-[var(--color-sand-strong)]'
                  }`}
                />
              )}

              <button
                type="button"
                onClick={() => onSelectStep(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                className="group relative z-10 flex flex-col items-center gap-1.5 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-lg p-0.5"
              >
                <span
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all ${
                    isCurrent
                      ? 'bg-[var(--color-marigold)] text-[var(--color-ink)] border-2 border-[var(--color-ink)] shadow-[0_2px_0_var(--color-ink)] scale-105'
                      : isCompleted
                      ? 'bg-[var(--color-confirm-soft)] text-[var(--color-confirm)] border-[1.5px] border-[var(--color-confirm)]'
                      : 'bg-[var(--color-paper)] text-[var(--color-ink-muted)] border-[1.5px] border-[var(--color-sand-strong)] group-hover:border-[var(--color-ink)] group-hover:text-[var(--color-ink)]'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span
                  className={`text-[11px] leading-tight max-w-[92px] ${
                    isCurrent
                      ? 'font-bold text-[var(--color-ink)]'
                      : 'font-medium text-[var(--color-ink-muted)] group-hover:text-[var(--color-ink)]'
                  }`}
                >
                  {step.shortLabel}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
