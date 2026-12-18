import { Check } from 'lucide-react';
import type { LessonStep } from '../types/course';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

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
  const { t } = useLanguage();

  return (
    <section
      aria-label="Lesson steps"
      className="card-paper rounded-2xl px-3.5 py-2.5 shrink-0"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold tracking-wide text-[var(--color-ink-muted)]">
          {t(UI_TEXT.learn.inThisLesson)}
        </span>
        <span className="text-xs font-mono font-semibold tabular-nums text-[var(--color-ink-body)]">
          {t(UI_TEXT.learn.step)} {currentStepIndex + 1} / {steps.length}
        </span>
      </div>

      <ol className="relative flex items-start justify-between gap-1 sm:gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {steps.map((step, idx) => {
          const isCurrent = idx === currentStepIndex;
          const isCompleted = idx < currentStepIndex;

          return (
            <li
              key={step.id}
              className="relative flex-1 min-w-[56px] sm:min-w-[72px] flex flex-col items-center"
            >
              {/* Connecting progress line (no layout bounce) */}
              {idx < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="hidden sm:block absolute top-3.5 left-[55%] right-[-45%] h-[2px] bg-[var(--color-sand-strong)] overflow-hidden rounded-full"
                >
                  <span
                    className="block h-full w-full bg-[var(--color-confirm)] origin-left transition-transform duration-200"
                    style={{ transform: `scaleX(${isCompleted ? 1 : 0})` }}
                  />
                </span>
              )}

              <button
                type="button"
                onClick={() => onSelectStep(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                className="group relative z-10 flex flex-col items-center gap-1 text-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-lg p-0.5"
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold border-[1.5px] transition-colors duration-150 ${
                    isCurrent
                      ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[var(--color-btn-border)] shadow-[0_2px_0_var(--color-btn-shadow)]'
                      : isCompleted
                      ? 'bg-[var(--color-confirm-soft)] text-[var(--color-confirm)] border-[var(--color-confirm)]'
                      : 'bg-[var(--color-paper)] text-[var(--color-ink-muted)] border-[var(--color-sand-strong)] group-hover:border-[var(--color-ink)] group-hover:text-[var(--color-ink)]'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </span>

                {/* Fixed h-[28px] + uniform font-semibold prevents 1-line/2-line or Devanagari reflow jumps */}
                <span
                  className={`text-[11px] font-semibold leading-[1.22] max-w-[92px] h-[28px] line-clamp-2 transition-colors duration-150 ${
                    isCurrent
                      ? 'text-[var(--color-ink)] underline decoration-[var(--color-tangerine)] decoration-2 underline-offset-2'
                      : 'text-[var(--color-ink-muted)] group-hover:text-[var(--color-ink)]'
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
