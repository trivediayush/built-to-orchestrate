import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Cpu, Flame, Layers, Search, ShieldAlert, Terminal, X } from 'lucide-react';
import type { CheatsheetGroup, Lesson, PlatformProfile } from '../types/course';
import type { LabChallenge } from '../data/challenges';
import { DIAGNOSTIC_RUNBOOKS } from '../data/runbooks';
import { searchCurriculum, type SearchHit } from '../logic/courseEngine';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  lessons: Lesson[];
  platforms: PlatformProfile[];
  cheatsheets: CheatsheetGroup[];
  challenges: LabChallenge[];
  onSelectHit: (hit: SearchHit) => void;
}

export function SearchModal({
  isOpen,
  onClose,
  lessons,
  platforms,
  cheatsheets,
  challenges,
  onSelectHit,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const runbookEntries = useMemo(
    () => DIAGNOSTIC_RUNBOOKS.map((r) => ({ id: r.id, symptom: r.symptom, summary: r.summary })),
    []
  );

  const hits = useMemo(
    () => searchCurriculum(query, lessons, platforms, cheatsheets, 18, challenges, runbookEntries),
    [query, lessons, platforms, cheatsheets, challenges, runbookEntries]
  );

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onGlobalKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!isOpen) return null;

  const renderIcon = (kind: SearchHit['kind']) => {
    switch (kind) {
      case 'challenge':
        return <Flame className="w-4 h-4 text-[var(--accent-crimson)] shrink-0" />;
      case 'runbook':
        return <ShieldAlert className="w-4 h-4 text-[var(--accent-magenta)] shrink-0" />;
      case 'platform':
        return <Layers className="w-4 h-4 text-[var(--accent-violet)] shrink-0" />;
      case 'command':
        return <Terminal className="w-4 h-4 text-[var(--semantic-confirm)] shrink-0" />;
      case 'step':
        return <Cpu className="w-4 h-4 text-[var(--accent-coral)] shrink-0" />;
      default:
        return <BookOpen className="w-4 h-4 text-[var(--accent-coral)] shrink-0" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette search"
      className="fixed inset-0 z-50 bg-black/45 flex items-start justify-center pt-[10vh] px-4 modal-backdrop-in"
      onClick={onClose}
    >
      <div
        className="modal-panel-in w-full max-w-2xl rounded-2xl bg-[var(--surface-card)] border border-[var(--border-strong)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border-subtle)]">
          <Search className="w-4 h-4 text-[var(--accent-coral)] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(hits.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && hits[activeIndex]) {
                e.preventDefault();
                onSelectHit(hits[activeIndex]);
                onClose();
              }
            }}
            placeholder="Search lessons, incident labs, runbook symptoms, platforms, kubectl…"
            className="flex-1 bg-transparent text-[14px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 rounded-md hover:bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ul className="max-h-[58vh] overflow-y-auto p-2 space-y-0.5">
          {hits.length === 0 ? (
            <li className="px-4 py-8 text-center text-[13px] text-[var(--ink-muted)]">
              No matching lessons, incident labs, runbooks, or commands found.
            </li>
          ) : (
            hits.map((hit, idx) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelectHit(hit);
                    onClose();
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-left transition-colors ${
                    idx === activeIndex ? 'bg-[var(--surface-subtle)]' : ''
                  }`}
                >
                  {renderIcon(hit.kind)}
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                      {hit.title}
                    </div>
                    <div className="text-[11.5px] text-[var(--ink-muted)] truncate">
                      {hit.subtitle}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[10px] font-mono uppercase text-[var(--ink-muted)] shrink-0">
                    {hit.kind}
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
