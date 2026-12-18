import { Languages, Menu, Moon, Search, Sun } from 'lucide-react';
import type { AppView } from '../types/course';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onOpenSearch: () => void;
  onToggleMobileMenu: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const NAV_ORDER: AppView[] = ['explore', 'learn', 'lab', 'compare', 'cheatsheets'];

export function TopBar({
  activeView,
  onSelectView,
  onOpenSearch,
  onToggleMobileMenu,
  theme,
  onToggleTheme,
}: TopBarProps) {
  const isDark = theme === 'dark';
  const { lang, toggleLang, t } = useLanguage();

  return (
    <header className="sticky top-0 z-30 bg-[var(--color-canvas)]/95 backdrop-blur-sm border-b-[1.5px] border-[var(--color-sand-strong)]">
      <div className="h-14 max-w-[1600px] mx-auto px-2.5 sm:px-5 lg:px-6 flex items-center justify-between gap-1.5 sm:gap-2 lg:gap-6">
        {/* Zone 1: Brand Title (Fixed slot width prevents pushing center nav on language toggle) */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0 md:w-[212px]">
          {activeView === 'learn' && (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              aria-label={t(UI_TEXT.topBar.toggleNav)}
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-cream)] transition-colors shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onSelectView('explore')}
            className="flex items-center gap-1.5 sm:gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-md"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 32 32"
              fill="none"
              aria-hidden="true"
              className="w-5 h-5 sm:w-6 sm:h-6 shrink-0"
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
            <span className="font-[var(--font-display)] text-[13px] min-[400px]:text-[14.5px] sm:text-[17px] font-bold tracking-tight text-[var(--color-ink)] whitespace-nowrap leading-none">
              {t(UI_TEXT.brand)}
            </span>
          </button>
        </div>

        {/* Zone 2: 5 Clean Fixed-Slot Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:grid md:grid-cols-5 items-center w-[460px] lg:w-[530px] shrink-0"
        >
          {NAV_ORDER.map((viewId) => {
            const isActive = activeView === viewId;
            return (
              <button
                key={viewId}
                type="button"
                onClick={() => onSelectView(viewId)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-9 px-2 inline-flex items-center justify-center text-sm font-semibold whitespace-nowrap leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-md ${
                  isActive
                    ? 'text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                <span>{t(UI_TEXT.nav[viewId])}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-3 right-3 bottom-0 h-[3px] rounded-full bg-[var(--color-tangerine)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Toggle (EN <-> Hindi), Theme Toggle & Search (Locked dimensions) */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 md:w-[274px]">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t(UI_TEXT.topBar.switchLangAria)}
            title={t(UI_TEXT.topBar.switchLangAria)}
            data-testid="language-toggle"
            className="tactile-btn inline-flex items-center justify-center gap-1 sm:gap-1.5 w-[74px] sm:w-[94px] h-8 sm:h-9 px-1.5 sm:px-2 rounded-lg bg-[var(--color-marigold-soft)] text-[11px] sm:text-xs font-bold text-[var(--color-ink)] whitespace-nowrap leading-none shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)]"
          >
            <Languages className="w-3.5 h-3.5 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
            <span>{lang === 'en' ? 'हिन्दी' : 'English'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? t(UI_TEXT.topBar.lightMode) : t(UI_TEXT.topBar.darkMode)}
            title={isDark ? t(UI_TEXT.topBar.lightMode) : t(UI_TEXT.topBar.darkMode)}
            className="tactile-btn inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[var(--color-paper)] text-[var(--color-ink)] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)]"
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
            aria-label={t(UI_TEXT.topBar.search)}
            className="tactile-btn inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-[134px] sm:h-9 px-2 sm:px-2.5 rounded-lg bg-[var(--color-paper)] text-sm font-medium text-[var(--color-ink)] whitespace-nowrap leading-none shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)]"
          >
            <Search className="w-4 h-4 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t(UI_TEXT.topBar.search)}</span>
            <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-semibold bg-[var(--color-cream)] border border-[var(--color-sand-strong)] rounded text-[var(--color-ink-body)] shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>
      </div>

      {/* Mobile Compact View Bar (< md) */}
      <nav
        aria-label="Mobile view navigation"
        className="md:hidden flex items-center justify-between h-9 px-2 sm:px-3 bg-[var(--color-paper)] border-t border-[var(--color-sand-strong)]"
      >
        {NAV_ORDER.map((viewId) => {
          const isActive = activeView === viewId;
          return (
            <button
              key={viewId}
              type="button"
              onClick={() => onSelectView(viewId)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative h-full inline-flex items-center justify-center px-1 text-[11px] font-bold whitespace-nowrap leading-none transition-colors ${
                isActive ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)]'
              }`}
            >
              <span>{t(UI_TEXT.nav[viewId])}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0.5 right-0.5 bottom-0 h-[2.5px] rounded-full bg-[var(--color-tangerine)]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
