import { Check } from 'lucide-react';
import { motion } from 'motion/react';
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
      className="card-paper rounded-2xl px-3.5 py-2.5 shrink-0"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold tracking-wide text-[var(--color-ink-muted)]">
          In this lesson
        </span>
        <span className="text-xs font-mono font-semibold tabular-nums text-[var(--color-ink-body)]">
          Step {currentStepIndex + 1} of {steps.length}
        </span>
      </div>

      <ol className="relative flex items-start justify-between gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {steps.map((step, idx) => {
          const isCurrent = idx === currentStepIndex;
          const isCompleted = idx < currentStepIndex;

          return (
            <li key={step.id} className="relative flex-1 min-w-[52px] sm:min-w-[68px] flex flex-col items-center">
              {/* Smoothly animated connecting line to next step */}
              {idx < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute top-3.5 left-[55%] right-[-45%] h-[2px] bg-[var(--color-sand-strong)] overflow-hidden rounded-full"
                >
                  <motion.span
                    className="block h-full w-full bg-[var(--color-confirm)] origin-left"
                    initial={false}
                    animate={{ scaleX: isCompleted ? 1 : 0 }}
                    transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                  />
                </span>
              )}

              <button
                type="button"
                onClick={() => onSelectStep(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                className="group relative z-10 flex flex-col items-center gap-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-lg p-0.5"
              >
                <motion.span
                  animate={{ scale: isCurrent ? 1.08 : 1 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-colors duration-250 ${
                    isCurrent
                      ? 'bg-[var(--color-marigold)] text-[#1f120a] border-2 border-[var(--color-btn-border)] shadow-[0_2px_0_var(--color-btn-shadow)]'
                      : isCompleted
                      ? 'bg-[var(--color-confirm-soft)] text-[var(--color-confirm)] border-[1.5px] border-[var(--color-confirm)]'
                      : 'bg-[var(--color-paper)] text-[var(--color-ink-muted)] border-[1.5px] border-[var(--color-sand-strong)] group-hover:border-[var(--color-ink)] group-hover:text-[var(--color-ink)]'
                  }`}
                >
                  {isCompleted ? (
                    <motion.span
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                      className="inline-flex"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                    </motion.span>
                  ) : (
                    idx + 1
                  )}
                </motion.span>
                <span
                  className={`text-[11px] leading-tight max-w-[92px] line-clamp-2 transition-colors duration-200 ${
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
