import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Layers, Search, Terminal, X } from 'lucide-react';
import { ALL_LESSONS } from '../data/courseCatalog';
import { PLATFORMS } from '../data/platforms';
import { CHEATSHEET_GROUPS } from '../data/cheatsheets';
import { searchCurriculum, type SearchHit } from '../logic/courseEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectHit: (hit: SearchHit) => void;
}

export function SearchModal({ isOpen, onClose, onSelectHit }: SearchModalProps) {
  const { t, localizeProse } = useLanguage();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const hits = useMemo(
    () => searchCurriculum(query, ALL_LESSONS, PLATFORMS, CHEATSHEET_GROUPS, 14),
    [query]
  );

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search Built to Orchestrate curriculum"
      className="modal-backdrop-in fixed inset-0 z-50 flex items-start justify-center pt-16 px-4 bg-black/55"
      onClick={onClose}
    >
      <div
        className="modal-panel-in w-full max-w-xl card-paper rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--color-sand-strong)] bg-[var(--color-paper)]">
          <Search className="w-4 h-4 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t(UI_TEXT.search.placeholder)}
            aria-label="Search lessons, steps, platforms, and commands"
            className="flex-1 bg-transparent text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-lg hover:bg-[var(--color-cream)] text-[var(--color-ink-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="max-h-[400px] overflow-y-auto stable-scroll p-2 space-y-1 bg-[var(--color-canvas)]">
          {hits.length === 0 ? (
            <li className="py-10 text-center text-sm text-[var(--color-ink-muted)]">
              {t(UI_TEXT.search.empty)}
            </li>
          ) : (
            hits.map((hit) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectHit(hit);
                    onClose();
                  }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left hover:bg-[var(--color-marigold-soft)] transition-colors"
                >
                  <span className="w-7 h-7 rounded-lg bg-[var(--color-paper)] border border-[var(--color-sand-strong)] flex items-center justify-center shrink-0 text-[var(--color-plum-deep)]">
                    {hit.kind === 'platform' ? (
                      <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : hit.kind === 'command' ? (
                      <Terminal className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm font-semibold text-[var(--color-ink)] truncate ${hit.kind === 'command' ? 'font-mono text-[12.5px]' : ''}`}>
                      {hit.kind === 'command' ? hit.title : localizeProse(hit.title)}
                    </div>
                    <div className="text-xs text-[var(--color-ink-muted)] truncate">
                      {localizeProse(hit.subtitle)}
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase text-[var(--color-ink-muted)] shrink-0">
                    {t(UI_TEXT.search.kinds[hit.kind])}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
