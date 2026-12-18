import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Copy,
  Layers,
  Lightbulb,
} from 'lucide-react';
import type { Lesson, LessonStep, PlatformProfile } from '../types/course';
import { useLanguage } from '../i18n/LanguageContext';
import { STEP_CATEGORY_LABELS, UI_TEXT } from '../i18n/translations';

interface StepInspectorProps {
  lesson: Lesson;
  step: LessonStep;
  stepIndex: number;
  runtimeNote?: string;
  activePlatform: PlatformProfile;
  completedObjectives: ReadonlySet<number>;
  hasNextLesson: boolean;
  onPrevStep: () => void;
  onNextStep: () => void;
}

/** Renders **bold** and `inline code` inside explanatory paragraphs cleanly */
function renderRichInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-[var(--color-ink)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-[var(--color-cream)] border border-[var(--color-sand-strong)] text-[12.5px] font-mono text-[var(--color-ink)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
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
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [showSimpleAnalogy, setShowSimpleAnalogy] = useState(true);
  const { t, getModuleAnalogy, localizeProse } = useLanguage();

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === lesson.steps.length - 1;
  const nextStep = !isLast ? lesson.steps[stepIndex + 1] : null;
  const moduleAnalogy = getModuleAnalogy(lesson.moduleId);

  const categoryColor =
    step.category === 'Failure'
      ? 'text-[var(--color-alert)]'
      : step.category === 'Recap'
      ? 'text-[var(--color-confirm)]'
      : 'text-[var(--color-plum-deep)]';

  const handleCopySnippet = async () => {
    if (!step.codeSnippet) return;
    try {
      await navigator.clipboard.writeText(step.codeSnippet);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
    setCopiedSnippet(true);
    window.setTimeout(() => setCopiedSnippet(false), 1500);
  };

  return (
    <aside
      aria-label="Step explanation and objectives"
      className="flex flex-col gap-3.5 h-full"
    >
      {/* Simple Everyday Analogy Helper (Great for Non-Tech Explorers) */}
      {moduleAnalogy && (
        <div className="card-paper rounded-2xl px-4 py-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-tangerine)]">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              {t(UI_TEXT.learn.simpleAnalogyLabel)}
            </span>
            <button
              type="button"
              onClick={() => setShowSimpleAnalogy((v) => !v)}
              className="text-[11px] font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] underline underline-offset-2"
            >
              {showSimpleAnalogy ? t(UI_TEXT.learn.hideAnalogy) : t(UI_TEXT.learn.showAnalogy)}
            </button>
          </div>
          {showSimpleAnalogy && (
            <p className="text-[12.5px] leading-relaxed text-[var(--color-ink-body)]">
              {moduleAnalogy}
            </p>
          )}
        </div>
      )}

      {/* Main Narrative Card — Steady In-Place Updates (Zero Collapse/Jump) */}
      <div className="card-paper rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="space-y-3.5">
          {/* Header metadata */}
          <div className="flex items-center justify-between text-xs font-mono font-semibold">
            <span className="tabular-nums text-[var(--color-ink-muted)]">
              {t(UI_TEXT.learn.step)} {stepIndex + 1} / {lesson.steps.length}
            </span>
            <span className={categoryColor}>{t(STEP_CATEGORY_LABELS[step.category])}</span>
          </div>

          <h2 className="text-xl font-bold leading-snug text-[var(--color-ink)]">
            {renderRichInline(localizeProse(step.title))}
          </h2>

          <div className="space-y-2.5 text-[14.5px] leading-relaxed text-[var(--color-ink-body)]">
            {step.paragraphs.map((p, i) => (
              <p key={i}>{renderRichInline(localizeProse(p))}</p>
            ))}
          </div>

          {/* Monospace Command / Syscall / YAML Snippet with One-Click Copy */}
          {step.codeSnippet && (
            <div className="relative group rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)]">
              <button
                type="button"
                onClick={handleCopySnippet}
                aria-label="Copy code snippet"
                className={`absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                  copiedSnippet
                    ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                    : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] text-[var(--color-ink-body)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]'
                }`}
              >
                {copiedSnippet ? (
                  <>
                    <Check className="w-3 h-3" aria-hidden="true" />
                    {t(UI_TEXT.learn.copied)}
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    {t(UI_TEXT.learn.copy)}
                  </>
                )}
              </button>
              <pre className="p-3 pr-20 text-xs font-mono text-[var(--color-ink)] whitespace-pre-wrap break-words leading-relaxed">
                <code>{step.codeSnippet}</code>
              </pre>
            </div>
          )}

          {/* Key Idea Callout */}
          {step.keyIdea && (
            <div className="p-3.5 rounded-xl bg-[var(--color-plum-soft)] border border-[var(--color-plum)]/30 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-plum-deep)]">
                <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                {t(UI_TEXT.learn.keyIdea)}
              </div>
              <p className="text-[13.5px] leading-relaxed text-[var(--color-ink)]">
                {renderRichInline(localizeProse(step.keyIdea))}
              </p>
            </div>
          )}

          {/* What Changed Delta List */}
          {step.whatChanged && step.whatChanged.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[var(--color-marigold-soft)]/70 border border-[var(--color-marigold)]/40 space-y-1.5">
              <div className="text-xs font-bold text-[var(--color-marigold-deep)]">
                {t(UI_TEXT.learn.whatChanged)}
              </div>
              <ul className="space-y-1 text-[13px] text-[var(--color-ink)]">
                {step.whatChanged.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span
                      className="font-mono font-bold text-[var(--color-tangerine)]"
                      aria-hidden="true"
                    >
                      +
                    </span>
                    <span>{renderRichInline(localizeProse(item))}</span>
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
                {activePlatform.name} {t(UI_TEXT.learn.internalsNote)}
              </div>
              <p className="text-[13px] leading-relaxed text-[var(--color-ink-body)]">
                {renderRichInline(localizeProse(runtimeNote))}
              </p>
            </div>
          )}
        </div>

        {/* Navigation Controls */}
        <div className="pt-2.5 space-y-2 border-t border-[var(--color-sand)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrevStep}
              disabled={isFirst}
              className="tactile-btn inline-flex items-center justify-center gap-1.5 min-w-[84px] h-9 px-3 rounded-xl bg-[var(--color-paper)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap leading-none"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {t(UI_TEXT.learn.back)}
            </button>

            <button
              type="button"
              onClick={onNextStep}
              disabled={isLast && !hasNextLesson}
              className="tactile-btn flex-1 inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a] whitespace-nowrap leading-none min-w-0"
            >
              <span className="truncate">
                {nextStep
                  ? `${t(UI_TEXT.learn.next)}: ${nextStep.shortLabel}`
                  : hasNextLesson
                  ? t(UI_TEXT.learn.nextLesson)
                  : t(UI_TEXT.learn.courseCompleted)}
              </span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
          <p className="text-[11px] font-mono text-center text-[var(--color-ink-muted)]">
            {t(UI_TEXT.learn.shortcutsHint)}
          </p>
        </div>
      </div>

      {/* Live "You'll Learn" Objectives Checklist */}
      <div className="card-paper rounded-2xl p-4 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
          {t(UI_TEXT.learn.youWillLearn)}
        </h3>
        <ul className="space-y-2">
          {lesson.objectives.map((obj, idx) => {
            const done = completedObjectives.has(idx);
            return (
              <li key={idx} className="flex items-start gap-2.5 text-[13px] leading-snug">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors duration-200 ${
                    done
                      ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                      : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)]'
                  }`}
                >
                  {done && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
                <span
                  className={`transition-colors duration-200 ${
                    done
                      ? 'text-[var(--color-ink)] font-medium'
                      : 'text-[var(--color-ink-body)]'
                  }`}
                >
                  {localizeProse(obj)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
