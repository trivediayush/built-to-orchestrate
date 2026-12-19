import { useState } from 'react';
import { Check, Copy, HelpCircle } from 'lucide-react';
import { CHEATSHEET_GROUPS, QUIZ_QUESTIONS } from '../data/cheatsheets';
import type { CheatsheetGroup } from '../types/course';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

type CategoryFilter = 'All' | CheatsheetGroup['category'];

const CATEGORIES: CategoryFilter[] = [
  'All',
  'Linux & Networking',
  'Load Balancing',
  'Docker & Podman',
  'Kubernetes',
  'Distros & Cloud',
  'Debugging',
];

export function CheatsheetsView() {
  const { t, localizeProse } = useLanguage();
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const visibleGroups =
    category === 'All'
      ? CHEATSHEET_GROUPS
      : CHEATSHEET_GROUPS.filter((g) => g.category === category);

  const handleCopy = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
    } catch {
      // Clipboard fallback silently handled
    }
    setCopiedCmd(cmd);
    window.setTimeout(() => {
      setCopiedCmd((cur) => (cur === cmd ? null : cur));
    }, 1500);
  };

  const answeredCount = Object.keys(answers).length;
  const correctCount = QUIZ_QUESTIONS.filter(
    (q) => answers[q.id] === q.correctIndex
  ).length;

  return (
    <main className="max-w-[1380px] mx-auto px-3.5 sm:px-4 lg:px-8 py-4 sm:py-6 space-y-6 sm:space-y-8">
      {/* Header & Category Filter */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-3.5 sm:gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono font-semibold text-[var(--color-plum-deep)]">
            {t(UI_TEXT.cheatsheets.kicker)}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-ink)]">
            {t(UI_TEXT.cheatsheets.title)}
          </h1>
          <p className="text-sm text-[var(--color-ink-body)] max-w-xl">
            {t(UI_TEXT.cheatsheets.subtitle)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)] max-w-full shrink-0">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold border whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[var(--color-btn-border)]'
                    : 'bg-transparent text-[var(--color-ink-body)] border-transparent hover:text-[var(--color-ink)]'
                }`}
              >
                {cat === 'All' ? t(UI_TEXT.cheatsheets.all) : cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cheatsheet Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {visibleGroups.map((group) => (
          <section key={group.id} className="card-paper rounded-2xl p-4 sm:p-5 space-y-3.5 sm:space-y-4 min-w-0">
            <div>
              <div className="text-xs font-mono font-semibold text-[var(--color-orchid-deep)]">
                {group.category}
              </div>
              <h2 className="text-lg font-bold text-[var(--color-ink)] mt-0.5">
                {localizeProse(group.title)}
              </h2>
              <p className="text-xs text-[var(--color-ink-body)] mt-1">
                {localizeProse(group.description)}
              </p>
            </div>

            <ul className="space-y-2.5">
              {group.commands.map((item) => {
                const isCopied = copiedCmd === item.cmd;
                return (
                  <li
                    key={item.cmd}
                    className="p-3 rounded-xl bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] space-y-2 min-w-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[var(--color-ink)] leading-snug">
                        {localizeProse(item.purpose)}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopy(item.cmd)}
                        aria-label={`Copy command: ${item.purpose}`}
                        className={`shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                          isCopied
                            ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                            : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] text-[var(--color-ink-body)] hover:border-[var(--color-ink)]'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3" aria-hidden="true" />
                            {t(UI_TEXT.cheatsheets.copied)}
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" aria-hidden="true" />
                            {t(UI_TEXT.cheatsheets.copy)}
                          </>
                        )}
                      </button>
                    </div>
                    <div className="rounded-lg bg-[var(--color-cream)] border border-[var(--color-sand)] px-2.5 py-2">
                      <code className="text-[11.5px] sm:text-xs font-mono font-semibold text-[var(--color-ink)] whitespace-pre-wrap break-words leading-relaxed">
                        {item.cmd}
                      </code>
                    </div>
                    {item.note && (
                      <p className="text-[11px] font-medium text-[var(--color-plum-deep)]">
                        {t(UI_TEXT.cheatsheets.note)} {localizeProse(item.note)}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      {/* Interactive Internals Knowledge Check */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[var(--color-plum)]" aria-hidden="true" />
            <h2 className="text-xl font-bold text-[var(--color-ink)]">
              {t(UI_TEXT.cheatsheets.practiceTitle)}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-semibold tabular-nums text-[var(--color-ink-body)]">
              {t(UI_TEXT.cheatsheets.score)} {correctCount} / {QUIZ_QUESTIONS.length} ({answeredCount}{' '}
              {t(UI_TEXT.cheatsheets.answered)})
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setAnswers({})}
                className="px-2.5 py-1 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink-body)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] transition-colors"
              >
                {t(UI_TEXT.cheatsheets.resetQuiz)}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {QUIZ_QUESTIONS.map((q, qIdx) => {
            const selected = answers[q.id];
            const hasAnswered = selected !== undefined;

            return (
              <div key={q.id} className="card-paper rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--color-ink-muted)]">
                  <span>
                    {t(UI_TEXT.cheatsheets.question)} {qIdx + 1}
                  </span>
                  <span className="font-semibold text-[var(--color-tangerine)]">{q.topic}</span>
                </div>
                <h3 className="text-base font-bold text-[var(--color-ink)] leading-snug">
                  {localizeProse(q.question)}
                </h3>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = selected === optIdx;
                    const isCorrect = optIdx === q.correctIndex;
                    let btnStyle =
                      'bg-[var(--color-canvas)] border-[var(--color-sand-strong)] text-[var(--color-ink)] hover:border-[var(--color-ink)]';

                    if (hasAnswered) {
                      if (isCorrect) {
                        btnStyle =
                          'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)] font-semibold';
                      } else if (isPicked && !isCorrect) {
                        btnStyle =
                          'bg-[var(--color-alert-soft)] border-[var(--color-alert)] text-[var(--color-alert)] font-semibold';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border-[1.5px] text-xs sm:text-[13px] transition-colors ${btnStyle}`}
                      >
                        {localizeProse(opt)}
                      </button>
                    );
                  })}
                </div>

                {hasAnswered && (
                  <p className="p-3 rounded-xl bg-[var(--color-plum-soft)]/70 border border-[var(--color-plum)]/30 text-xs leading-relaxed text-[var(--color-ink)]">
                    <span className="font-bold">
                      {selected === q.correctIndex
                        ? t(UI_TEXT.cheatsheets.confirmed)
                        : t(UI_TEXT.cheatsheets.why)}
                    </span>
                    {localizeProse(q.explanation)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
