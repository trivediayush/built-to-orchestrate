import { Menu, Search, Star } from 'lucide-react';
import type { AppView } from '../types/course';
import { GitHubIcon } from './GitHubIcon';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
  onToggleMobileMenu: () => void;
  learnDefaultPath: string;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; path?: string }> = [
  { id: 'learn', label: 'Curriculum' },
  { id: 'lab', label: 'Labs & Incidents', path: '/labs/yaml' },
  { id: 'compare', label: 'Compare', path: '/compare/docker-vs-podman' },
  { id: 'cheatsheets', label: 'Runbooks', path: '/runbooks' },
];

export function TopBar({
  activeView,
  onNavigate,
  onOpenSearch,
  onToggleMobileMenu,
  learnDefaultPath,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[var(--surface-card)]/95 backdrop-blur-sm border-b border-[var(--border-subtle)]">
      <div className="h-14 max-w-[1680px] mx-auto px-4 lg:px-6 flex items-center justify-between gap-3">
        {/* Left: Isometric Brand Logo */}
        <div className="flex items-center gap-2 shrink-0 min-w-0">
          {activeView === 'learn' && (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              aria-label="Toggle curriculum menu"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-violet)] rounded-lg"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="w-6 h-6 shrink-0"
            >
              <polygon
                points="16,3 28,9.5 16,16 4,9.5"
                fill="#F95738"
                stroke="#111116"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <polygon
                points="4,9.5 16,16 16,29 4,22.5"
                fill="#6D28D9"
                stroke="#111116"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              <polygon
                points="28,9.5 16,16 16,29 28,22.5"
                fill="#D91E75"
                stroke="#111116"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-[var(--font-display)] text-[15px] sm:text-[16.5px] font-bold tracking-tight text-[var(--ink-primary)] leading-none">
              Built to Orchestrate
            </span>
          </button>
        </div>

        {/* Center: 4 Focused Studio Tabs */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center justify-center gap-1 lg:gap-2 min-w-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            const targetPath = item.path ?? learnDefaultPath;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(targetPath)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-9 px-3 inline-flex items-center justify-center text-[13.5px] font-semibold whitespace-nowrap leading-none rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-violet)] ${
                  isActive
                    ? 'text-[var(--ink-primary)] bg-[var(--surface-subtle)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]/60'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 right-3 -bottom-[10px] h-[2.5px] rounded-full bg-[var(--accent-coral)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Command Palette & Direct GitHub Repo Star Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search curriculum, incidents, and runbooks"
            className="studio-btn inline-flex items-center justify-between gap-2 w-8 h-8 sm:w-44 sm:h-9 px-2 sm:px-3 rounded-lg text-[13px] font-medium text-[var(--ink-muted)] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-violet)]"
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 text-[var(--accent-coral)] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline truncate">Search…</span>
            </span>
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-[var(--surface-subtle)] border border-[var(--border-subtle)] rounded text-[var(--ink-body)] leading-none shrink-0">
              ⌘K
            </kbd>
          </button>

          <a
            href="https://github.com/trivediayush/built-to-orchestrate"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Star Built to Orchestrate on GitHub"
            data-testid="github-star-link"
            className="studio-btn-dark inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg text-[12.5px] font-semibold whitespace-nowrap leading-none shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-violet)]"
          >
            <GitHubIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">Star on GitHub</span>
            <Star className="w-3 h-3 text-[#F95738] fill-[#F95738] shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Compact Mobile Navigation Row (< md) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center justify-around h-10 px-2 bg-[var(--surface-card)] border-t border-[var(--border-subtle)]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          const targetPath = item.path ?? learnDefaultPath;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(targetPath)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative h-full px-2 inline-flex items-center justify-center text-[11.5px] font-semibold whitespace-nowrap leading-none transition-colors ${
                isActive ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              <span>{item.label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-1.5 right-1.5 bottom-0 h-[2.5px] rounded-full bg-[var(--accent-coral)]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
