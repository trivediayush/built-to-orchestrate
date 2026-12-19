import type { ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  FileCode2,
  Layers,
  Lightbulb,
  Play,
  Square,
} from 'lucide-react';
import type { Lesson, LessonStep, PlatformProfile } from '../types/course';
import type { YamlTemplateId } from '../logic/yamlCommandSimulator';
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
  isAutoPlaying?: boolean;
  onToggleAutoPlay?: () => void;
  /** Optional Kubernetes YAML Lab template matched exclusively for K8s lessons */
  linkedYamlTemplateId?: YamlTemplateId | null;
  onOpenYamlLab?: (templateId: YamlTemplateId) => void;
  onPrevStep: () => void;
  onNextStep: () => void;
}

/** Renders **bold** and `inline code` gently inside editorial reading paragraphs */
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
          className="px-1 py-0.5 rounded bg-[var(--color-cream)] text-[12px] font-mono text-[var(--color-ink)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

/**
 * Original warm editorial StepInspector with every section openly visible (zero text dropdowns).
 * Keeps synchronized step pacing (Step badge, Auto-Play, What Changed, Key Idea, Analogy,
 * Internals Note, and You'll Learn checklist) always readable beside the animated diagram.
 */
export function StepInspector({
  lesson,
  step,
  stepIndex,
  runtimeNote,
  activePlatform,
  completedObjectives,
  hasNextLesson,
  isAutoPlaying = false,
  onToggleAutoPlay,
  linkedYamlTemplateId = null,
  onOpenYamlLab,
  onPrevStep,
  onNextStep,
}: StepInspectorProps) {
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

  return (
    <div
      aria-label="Lesson narrative and objectives"
      className="flex flex-col gap-3.5"
    >
      {/* Card 1: Open Step Narrative (Original Warm Editorial Card — Zero Hidden Dropdowns) */}
      <section className="card-paper rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="font-[var(--font-display)] text-xl font-bold tabular-nums tracking-tight text-[var(--color-ink)]">
              {String(stepIndex + 1).padStart(2, '0')}
            </span>
            <span className="text-xs font-mono font-medium text-[var(--color-ink-muted)] tabular-nums">
              / {String(lesson.steps.length).padStart(2, '0')}
            </span>
          </div>
          <span className={`text-[11px] font-mono font-bold uppercase tracking-wider ${categoryColor}`}>
            {t(STEP_CATEGORY_LABELS[step.category])}
          </span>
        </div>

        <h2 className="text-[19px] sm:text-[20px] font-bold leading-[1.28] tracking-tight text-[var(--color-ink)]">
          {renderRichInline(localizeProse(step.title))}
        </h2>

        <div className="space-y-2.5 text-[14px] leading-[1.64] text-[var(--color-ink-body)]">
          {step.paragraphs.map((p, i) => (
            <p key={i}>{renderRichInline(localizeProse(p))}</p>
          ))}
        </div>

        {/* Key Takeaway — Always Visible */}
        {step.keyIdea && (
          <div className="p-3 rounded-xl bg-[var(--color-marigold-soft)]/55 border border-[var(--color-marigold)]/55 space-y-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--color-marigold-deep)]">
              <Lightbulb className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t(UI_TEXT.learn.keyIdea)}</span>
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--color-ink)]">
              {renderRichInline(localizeProse(step.keyIdea))}
            </p>
          </div>
        )}

        {/* What Changed — Always Visible (Zero Dropdown) */}
        {step.whatChanged && step.whatChanged.length > 0 && (
          <div className="pt-2.5 border-t border-[var(--color-sand)] space-y-1.5">
            <div className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--color-plum-deep)]">
              {t(UI_TEXT.learn.whatChanged)}
            </div>
            <ul className="space-y-1 text-[13px] leading-snug text-[var(--color-ink-body)]">
              {step.whatChanged.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span
                    className="font-mono font-bold text-[var(--color-tangerine)] shrink-0"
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

        {/* In Simple Words — Always Visible (Zero Dropdown) */}
        {moduleAnalogy && (
          <div className="pt-2.5 border-t border-[var(--color-sand)] space-y-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--color-tangerine)]">
              <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t(UI_TEXT.learn.simpleAnalogyLabel)}</span>
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--color-ink-body)]">
              {moduleAnalogy}
            </p>
          </div>
        )}

        {/* Runtime / Platform Internals Note — Always Visible (Zero Dropdown) */}
        {runtimeNote && (
          <div className="pt-2.5 border-t border-[var(--color-sand)] space-y-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--color-orchid-deep)]">
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {activePlatform.shortName} {t(UI_TEXT.learn.internalsNote)}
              </span>
            </div>
            <p className="text-[13px] leading-relaxed text-[var(--color-ink-body)]">
              {renderRichInline(localizeProse(runtimeNote))}
            </p>
          </div>
        )}

        {/* Synchronized Playback & Step Controls */}
        <div className="pt-3 border-t border-[var(--color-sand)] flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevStep}
            disabled={isFirst}
            className="tactile-btn inline-flex items-center justify-center gap-1 min-w-[72px] h-9 px-3 rounded-xl bg-[var(--color-paper)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap leading-none disabled:opacity-40"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t(UI_TEXT.learn.back)}</span>
          </button>

          {onToggleAutoPlay && (
            <button
              type="button"
              onClick={onToggleAutoPlay}
              aria-label={isAutoPlaying ? 'Stop auto-play' : 'Auto-play lesson steps'}
              className={`tactile-btn inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl text-xs font-bold whitespace-nowrap leading-none ${
                isAutoPlaying
                  ? 'bg-[var(--color-alert)] text-white'
                  : 'bg-[var(--color-cream)] text-[var(--color-ink)]'
              }`}
            >
              {isAutoPlaying ? (
                <>
                  <Square className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                  <span>{t(UI_TEXT.trace.stop)}</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current shrink-0" aria-hidden="true" />
                  <span>{t(UI_TEXT.trace.run)}</span>
                </>
              )}
            </button>
          )}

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

        {/* Kubernetes-Only Bridge to Interactive YAML Studio */}
        {linkedYamlTemplateId && onOpenYamlLab && (
          <button
            type="button"
            onClick={() => onOpenYamlLab(linkedYamlTemplateId)}
            data-testid="open-yaml-lab-bridge"
            className="w-full py-2.5 px-3.5 rounded-xl bg-[var(--color-cream)]/80 hover:bg-[var(--color-marigold-soft)] border border-[var(--color-sand-strong)] flex items-center justify-between gap-2 text-xs font-bold text-[var(--color-ink)] transition-colors"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <FileCode2
                className="w-3.5 h-3.5 text-[var(--color-plum-deep)] shrink-0"
                aria-hidden="true"
              />
              <span className="truncate">{t(UI_TEXT.trace.openYamlWorkbench)}</span>
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
          </button>
        )}
      </section>

      {/* Card 2: Learning Progress Checklist (Original Warm Card) */}
      <section className="card-paper rounded-2xl p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
          <span>{t(UI_TEXT.learn.youWillLearn)}</span>
          <span className="tabular-nums text-[var(--color-ink)]">
            {completedObjectives.size} / {lesson.objectives.length}
          </span>
        </div>
        <ul className="space-y-2">
          {lesson.objectives.map((obj, idx) => {
            const done = completedObjectives.has(idx);
            return (
              <li key={idx} className="flex items-start gap-2.5 text-[13px] leading-snug">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                    done
                      ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                      : 'border-[var(--color-sand-strong)]'
                  }`}
                >
                  {done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
                <span className={done ? 'text-[var(--color-ink)] font-medium' : 'text-[var(--color-ink-muted)]'}>
                  {localizeProse(obj)}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
