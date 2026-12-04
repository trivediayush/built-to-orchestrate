import { Menu, Search } from 'lucide-react';
import type { AppView } from '../types/course';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenSearch: () => void;
  onToggleMobileMenu: () => void;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'learn', label: 'Learn' },
  { id: 'compare', label: 'Compare' },
  { id: 'lab', label: 'Labs' },
  { id: 'cheatsheets', label: 'Cheatsheets' },
];

export function TopBar({
  activeView,
  onSelectView,
  onOpenSearch,
  onToggleMobileMenu,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-15 bg-[var(--color-canvas)]/95 backdrop-blur-sm border-b-[1.5px] border-[var(--color-sand-strong)]">
      <div className="h-full max-w-[1600px] mx-auto px-4 lg:px-6 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Title (single line) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle course navigation"
            className="lg:hidden p-2 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-cream)] transition-colors"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onSelectView('learn')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-md"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <polygon
                points="16,3 28,9.5 16,16 4,9.5"
                fill="#F59E0B"
                stroke="#24160F"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <polygon
                points="4,9.5 16,16 16,29 4,22.5"
                fill="#7C3AED"
                stroke="#24160F"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <polygon
                points="28,9.5 16,16 16,29 28,22.5"
                fill="#EA6A1F"
                stroke="#24160F"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-[var(--font-display)] text-[15px] sm:text-lg font-bold tracking-tight text-[var(--color-ink)] whitespace-nowrap">
              Built to Orchestrate
            </span>
          </button>
        </div>

        {/* Zone 2: 4 Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-1 sm:gap-6 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative px-2.5 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-md ${
                  isActive
                    ? 'text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-2 right-2 bottom-0.5 h-[3px] rounded-full bg-[var(--color-tangerine)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Search Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search lessons, platforms, and commands"
            className="tactile-btn flex items-center gap-2.5 px-3.5 py-1.5 rounded-lg bg-[var(--color-paper)] text-sm font-medium text-[var(--color-ink)] whitespace-nowrap shrink-0"
          >
            <Search className="w-4 h-4 text-[var(--color-tangerine)]" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[11px] font-semibold bg-[var(--color-cream)] border border-[var(--color-sand-strong)] rounded text-[var(--color-ink-body)]">
              Ctrl K
            </kbd>
          </button>
        </div>
      </div>
    </header>
  );
}
