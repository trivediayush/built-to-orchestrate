import { useEffect, useRef } from 'react';
import { Check } from 'lucide-react';
import type { LessonStep } from '../types/course';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

interface StepTimelineProps {
  steps: LessonStep[];
  currentStepIndex: number;
  onSelectStep: (index: number) => void;
}

/**
 * Clean, borderless horizontal story scrubber — Built to Orchestrate's signature pacing bar.
 * Shows smooth completion progress and lets learners jump to any chapter without boxed clutter.
 */
export function StepTimeline({
  steps,
  currentStepIndex,
  onSelectStep,
}: StepTimelineProps) {
  const { t } = useLanguage();
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({
      inline: 'nearest',
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [currentStepIndex]);

  const progressPct =
    steps.length > 1 ? Math.round((currentStepIndex / (steps.length - 1)) * 100) : 100;

  return (
    <section
      aria-label="Lesson chapters"
      className="px-1 pt-1.5 pb-0.5 shrink-0 space-y-2"
    >
      {/* Slim Continuous Story Progress Track */}
      <div className="flex items-center gap-3">
        <div
          aria-hidden="true"
          className="h-1 flex-1 rounded-full bg-[var(--color-sand)] overflow-hidden"
        >
          <div
            className="h-full bg-[var(--color-tangerine)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] rounded-full"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="text-[11px] font-mono font-semibold tabular-nums text-[var(--color-ink-muted)] whitespace-nowrap shrink-0">
          {t(UI_TEXT.learn.step)} {currentStepIndex + 1} / {steps.length}
        </span>
      </div>

      {/* Airy Clickable Chapter Stops */}
      <ol className="flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {steps.map((step, idx) => {
          const isCurrent = idx === currentStepIndex;
          const isCompleted = idx < currentStepIndex;

          return (
            <li key={step.id} className="shrink-0">
              <button
                ref={isCurrent ? activeItemRef : undefined}
                type="button"
                onClick={() => onSelectStep(idx)}
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex items-center justify-center gap-1.5 h-8 px-2.5 rounded-full text-[11.5px] font-semibold whitespace-nowrap transition-[background-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] ${
                  isCurrent
                    ? 'bg-[var(--color-ink)] text-[var(--color-canvas)] shadow-sm'
                    : isCompleted
                    ? 'bg-[var(--color-cream)] text-[var(--color-ink)] hover:bg-[var(--color-marigold-soft)]'
                    : 'bg-transparent text-[var(--color-ink-muted)] hover:bg-[var(--color-cream)]/70 hover:text-[var(--color-ink)]'
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-mono font-bold shrink-0 ${
                    isCurrent
                      ? 'bg-[var(--color-marigold)] text-[#1f120a]'
                      : isCompleted
                      ? 'text-[var(--color-confirm)]'
                      : 'text-[var(--color-ink-muted)]'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span>{step.shortLabel}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
