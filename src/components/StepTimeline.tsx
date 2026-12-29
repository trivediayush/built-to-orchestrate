import { useEffect, useRef } from 'react';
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
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({
      inline: 'nearest',
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [currentStepIndex]);

  return (
    <section
      aria-label="Lesson steps"
      className="studio-card rounded-xl px-3.5 py-2.5 shrink-0"
    >
      <div className="flex items-center justify-between gap-3 mb-2">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
          Lesson Progress
        </span>
        <span className="text-[11px] font-mono font-semibold tabular-nums text-[var(--ink-body)] whitespace-nowrap shrink-0">
          Step {currentStepIndex + 1} / {steps.length}
        </span>
      </div>

      <div className="overflow-x-auto no-scrollbar -mx-1 px-1">
        <ol className="flex items-start min-w-full w-max sm:w-full">
          {steps.map((step, idx) => {
            const isCurrent = idx === currentStepIndex;
            const isCompleted = idx < currentStepIndex;
            const isFirst = idx === 0;
            const isLast = idx === steps.length - 1;

            return (
              <li
                key={step.id}
                className="relative flex-1 min-w-[68px] flex flex-col items-center"
              >
                {!isFirst && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-[12px] left-0 w-1/2 h-[2px] transition-colors duration-200 ${
                      idx <= currentStepIndex
                        ? 'bg-[var(--accent-coral)]'
                        : 'bg-[var(--border-subtle)]'
                    }`}
                  />
                )}
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-[12px] right-0 w-1/2 h-[2px] transition-colors duration-200 ${
                      idx < currentStepIndex
                        ? 'bg-[var(--accent-coral)]'
                        : 'bg-[var(--border-subtle)]'
                    }`}
                  />
                )}
                <button
                  ref={isCurrent ? activeItemRef : undefined}
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className="group relative z-10 flex flex-col items-center gap-1.5 w-full px-1 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-violet)]"
                >
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[10.5px] font-mono font-semibold tabular-nums border transition-all duration-150 ${
                      isCurrent
                        ? 'bg-[var(--accent-coral)] border-[var(--accent-coral)] text-white shadow-[0_0_0_3px_var(--accent-coral-soft)]'
                        : isCompleted
                        ? 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)]'
                        : 'bg-[var(--surface-card)] border-[var(--border-strong)] text-[var(--ink-muted)] group-hover:border-[var(--ink-primary)] group-hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <span
                    className={`text-[10.5px] leading-tight text-center max-w-[96px] sm:max-w-[120px] line-clamp-1 transition-colors ${
                      isCurrent
                        ? 'font-bold text-[var(--ink-primary)]'
                        : isCompleted
                        ? 'font-medium text-[var(--ink-body)]'
                        : 'font-medium text-[var(--ink-muted)] group-hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {step.shortLabel}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
