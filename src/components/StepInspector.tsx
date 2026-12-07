import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Copy, Lightbulb, Layers } from 'lucide-react';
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

/** Parses inline `code` and **bold** spans cleanly without raw markdown characters */
function renderRichInline(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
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
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-bold text-[var(--color-ink)]">
          {part.slice(2, -2)}
        </strong>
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
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === lesson.steps.length - 1;
  const nextStep = !isLast ? lesson.steps[stepIndex + 1] : null;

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
      {/* Main Narrative Card */}
      <div className="card-paper rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${lesson.id}-${step.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-3.5"
          >
            {/* Header metadata (clean unboxed text with separator) */}
            <div className="flex items-center justify-between text-xs font-mono font-semibold">
              <span className="tabular-nums text-[var(--color-ink-muted)]">
                Step {stepIndex + 1} / {lesson.steps.length}
              </span>
              <span className={categoryColor}>{step.category}</span>
            </div>

            <h2 className="text-xl font-bold leading-snug text-[var(--color-ink)]">
              {renderRichInline(step.title)}
            </h2>

            <div className="space-y-2.5 text-[14.5px] leading-relaxed text-[var(--color-ink-body)]">
              {step.paragraphs.map((p, i) => (
                <p key={i}>{renderRichInline(p)}</p>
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
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
                <pre className="p-3 pr-20 text-xs font-mono text-[var(--color-ink)] whitespace-pre-wrap break-words leading-relaxed">
                  <code>{step.codeSnippet}</code>
                </pre>
              </div>
            )}

            {/* Key Idea Callout (no thick left border; clean hairline + soft plum tint) */}
            {step.keyIdea && (
              <div className="p-3.5 rounded-xl bg-[var(--color-plum-soft)] border border-[var(--color-plum)]/30 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-plum-deep)]">
                  <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                  Key Idea
                </div>
                <p className="text-[13.5px] leading-relaxed text-[var(--color-ink)]">
                  {renderRichInline(step.keyIdea)}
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
                    <motion.li
                      key={idx}
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        delay: 0.05 + idx * 0.045,
                        duration: 0.22,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="flex items-start gap-2"
                    >
                      <span
                        className="font-mono font-bold text-[var(--color-tangerine)]"
                        aria-hidden="true"
                      >
                        +
                      </span>
                      <span>{renderRichInline(item)}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
            )}

            {/* Dynamic Selected Runtime / Distribution Note */}
            {runtimeNote && (
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${activePlatform.id}-${runtimeNote}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="p-3.5 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] space-y-1"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--color-orchid-deep)]">
                    <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    {activePlatform.name} Internals Note
                  </div>
                  <p className="text-[13px] leading-relaxed text-[var(--color-ink-body)]">
                    {renderRichInline(runtimeNote)}
                  </p>
                </motion.div>
              </AnimatePresence>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Controls */}
        <div className="pt-2.5 space-y-2 border-t border-[var(--color-sand)]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrevStep}
              disabled={isFirst}
              className="tactile-btn inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-paper)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={onNextStep}
              disabled={isLast && !hasNextLesson}
              className="tactile-btn flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a] whitespace-nowrap min-w-0"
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
                  className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors duration-300 ${
                    done
                      ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                      : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)]'
                  }`}
                >
                  <AnimatePresence initial={false}>
                    {done && (
                      <motion.span
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.4, opacity: 0 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                        className="inline-flex"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span
                  className={`transition-colors duration-300 ${
                    done
                      ? 'text-[var(--color-ink)] font-medium'
                      : 'text-[var(--color-ink-body)]'
                  }`}
                >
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
