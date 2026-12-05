import { Menu, Moon, Search, Sun } from 'lucide-react';
import type { AppView } from '../types/course';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenSearch: () => void;
  onToggleMobileMenu: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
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
  theme,
  onToggleTheme,
}: TopBarProps) {
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 bg-[var(--color-canvas)]/95 backdrop-blur-sm border-b-[1.5px] border-[var(--color-sand-strong)]">
      <div className="h-14 max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-6 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Zone 1: Brand Title (single line) */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle course navigation"
            className="lg:hidden p-1.5 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-cream)] transition-colors shrink-0"
          >
            <Menu className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onSelectView('learn')}
            className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-md"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <polygon
                points="16,3 28,9.5 16,16 4,9.5"
                fill="#F59E0B"
                stroke="#1F120A"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <polygon
                points="4,9.5 16,16 16,29 4,22.5"
                fill="#7C3AED"
                stroke="#1F120A"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <polygon
                points="28,9.5 16,16 16,29 28,22.5"
                fill="#EA580C"
                stroke="#1F120A"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-[var(--font-display)] text-[14.5px] sm:text-[17px] font-bold tracking-tight text-[var(--color-ink)] whitespace-nowrap">
              Built to Orchestrate
            </span>
          </button>
        </div>

        {/* Zone 2: 4 Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-2 lg:gap-6 overflow-x-auto no-scrollbar"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-md ${
                  isActive
                    ? 'text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-2 right-2 bottom-0 h-[3px] rounded-full bg-[var(--color-tangerine)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme Toggle + Search Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="tactile-btn inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--color-paper)] text-[var(--color-ink)] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)]"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-[var(--color-marigold)]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[var(--color-plum)]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search lessons, platforms, and commands"
            className="tactile-btn flex items-center gap-2 px-2.5 sm:px-3.5 h-9 rounded-lg bg-[var(--color-paper)] text-sm font-medium text-[var(--color-ink)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)]"
          >
            <Search className="w-4 h-4 text-[var(--color-tangerine)]" aria-hidden="true" />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[11px] font-semibold bg-[var(--color-cream)] border border-[var(--color-sand-strong)] rounded text-[var(--color-ink-body)]">
              Ctrl K
            </kbd>
          </button>
        </div>
      </div>

      {/* Mobile Compact View Bar (only < md so nav never collides with brand title on 390px) */}
      <nav
        aria-label="Mobile view navigation"
        className="md:hidden flex items-center justify-around px-2 py-1 bg-[var(--color-paper)] border-b border-[var(--color-sand-strong)]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                isActive
                  ? 'text-[var(--color-ink)]'
                  : 'text-[var(--color-ink-muted)]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-1.5 right-1.5 bottom-0 h-[2.5px] rounded-full bg-[var(--color-tangerine)]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
