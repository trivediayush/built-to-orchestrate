import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Languages, Loader2, Menu, Moon, Search, Sun } from 'lucide-react';
import type { AppView } from '../types/course';
import { useLanguage } from '../i18n/LanguageContext';
import { SUPPORTED_LANGUAGES } from '../i18n/i18n';
import { UI_TEXT } from '../i18n/translations';
import { GitHubIcon } from './GitHubIcon';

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
  const { lang, isTranslating, setLang, t } = useLanguage();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!langMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangMenuOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [langMenuOpen]);

  const currentLangMeta = SUPPORTED_LANGUAGES.find((l) => l.code === lang) ?? SUPPORTED_LANGUAGES[0];

  return (
    <header className="sticky top-0 z-30 bg-[var(--color-canvas)] border-b-[1.5px] border-[var(--color-sand-strong)]">
      <div className="h-14 max-w-[1600px] mx-auto px-2.5 sm:px-5 lg:px-6 flex items-center justify-between gap-1.5 sm:gap-2 lg:gap-4">
        {/* Zone 1: Brand Title */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0 lg:w-[205px] xl:w-[212px]">
          {activeView === 'learn' && (
            <button
              type="button"
              onClick={onToggleMobileMenu}
              aria-label={t(UI_TEXT.topBar.toggleNav)}
              className="lg:hidden inline-flex items-center justify-center w-7 h-7 min-[400px]:w-8 min-[400px]:h-8 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-paper)] text-[var(--color-ink)] hover:bg-[var(--color-cream)] transition-colors shrink-0"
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
            <span
              data-no-translate="true"
              className="font-[var(--font-display)] text-[12.5px] min-[400px]:text-[14.5px] sm:text-[17px] font-bold tracking-tight text-[var(--color-ink)] whitespace-nowrap leading-none"
            >
              {t(UI_TEXT.brand)}
            </span>
          </button>
        </div>

        {/* Zone 2: 5 Clean Single-Line Navigation Links with Flexible Multi-Language Spacing */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center justify-center gap-1 lg:gap-3 xl:gap-5 min-w-0 shrink"
        >
          {NAV_ORDER.map((viewId) => {
            const isActive = activeView === viewId;
            return (
              <button
                key={viewId}
                type="button"
                onClick={() => onSelectView(viewId)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative h-9 px-2 lg:px-2.5 inline-flex items-center justify-center text-xs lg:text-sm font-semibold whitespace-nowrap leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)] rounded-md ${
                  isActive
                    ? 'text-[var(--color-ink)]'
                    : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                }`}
              >
                <span>{t(UI_TEXT.nav[viewId])}</span>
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

        {/* Zone 3: Language Toggle, Theme Toggle, Search & Creator GitHub Profile */}
        <div className="flex items-center justify-end gap-1 min-[400px]:gap-1.5 sm:gap-2 shrink-0">
          <div ref={langMenuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setLangMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={langMenuOpen}
              aria-label={t(UI_TEXT.topBar.switchLangAria)}
              title={t(UI_TEXT.topBar.switchLangAria)}
              data-testid="language-toggle"
              className="tactile-btn inline-flex items-center justify-center gap-1 sm:gap-1.5 min-w-[54px] sm:min-w-[92px] h-7 min-[400px]:h-8 sm:h-9 px-1.5 sm:px-2.5 rounded-lg bg-[var(--color-marigold-soft)] text-[10.5px] min-[400px]:text-[11px] sm:text-xs font-bold text-[var(--color-ink)] whitespace-nowrap leading-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)]"
            >
              {isTranslating ? (
                <Loader2 className="w-3.5 h-3.5 text-[var(--color-tangerine)] animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Languages className="w-3.5 h-3.5 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
              )}
              <span data-no-translate="true" className="sm:hidden">{currentLangMeta.shortLabel}</span>
              <span data-no-translate="true" className="hidden sm:inline">{currentLangMeta.nativeLabel}</span>
              <ChevronDown className="w-3 h-3 text-[var(--color-ink-muted)] shrink-0" aria-hidden="true" />
            </button>

            {langMenuOpen && (
              <div
                role="menu"
                aria-label="Select language"
                data-testid="language-menu"
                data-no-translate="true"
                className="modal-panel-in absolute right-0 mt-1.5 w-36 rounded-xl bg-[var(--color-paper)] border-[1.5px] border-[var(--color-btn-border)] shadow-[0_6px_18px_rgba(31,18,10,0.16)] p-1 z-50"
              >
                {SUPPORTED_LANGUAGES.map((opt) => {
                  const selected = opt.code === lang;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={selected}
                      data-testid={`lang-option-${opt.code}`}
                      onClick={() => {
                        setLang(opt.code);
                        setLangMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-left transition-colors ${
                        selected
                          ? 'bg-[var(--color-marigold-soft)] text-[var(--color-ink)] font-bold'
                          : 'text-[var(--color-ink-body)] hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      <span>{opt.nativeLabel}</span>
                      {selected ? (
                        <Check className="w-3.5 h-3.5 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="text-[10px] font-mono text-[var(--color-ink-muted)]">{opt.shortLabel}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? t(UI_TEXT.topBar.lightMode) : t(UI_TEXT.topBar.darkMode)}
            title={isDark ? t(UI_TEXT.topBar.lightMode) : t(UI_TEXT.topBar.darkMode)}
            className="tactile-btn inline-flex items-center justify-center w-7 h-7 min-[400px]:w-8 min-[400px]:h-8 sm:w-9 sm:h-9 rounded-lg bg-[var(--color-paper)] text-[var(--color-ink)] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)]"
          >
            {isDark ? (
              <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--color-marigold)]" aria-hidden="true" />
            ) : (
              <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--color-plum)]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label={t(UI_TEXT.topBar.search)}
            className="tactile-btn inline-flex items-center justify-center gap-1.5 w-7 h-7 min-[400px]:w-8 min-[400px]:h-8 sm:w-[112px] lg:w-[128px] sm:h-9 px-2 sm:px-2.5 rounded-lg bg-[var(--color-paper)] text-sm font-medium text-[var(--color-ink)] whitespace-nowrap leading-none shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)]"
          >
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t(UI_TEXT.topBar.search)}</span>
            <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10px] font-semibold bg-[var(--color-cream)] border border-[var(--color-sand-strong)] rounded text-[var(--color-ink-body)] shrink-0">
              ⌘K
            </kbd>
          </button>

          <a
            href="https://github.com/trivediayush"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t(UI_TEXT.topBar.githubAria)}
            title={t(UI_TEXT.topBar.githubAria)}
            data-testid="creator-github-link"
            className="tactile-btn inline-flex items-center justify-center gap-1.5 w-7 h-7 min-[400px]:w-8 min-[400px]:h-8 sm:w-9 sm:h-9 xl:w-auto xl:px-2.5 rounded-lg bg-[var(--color-paper)] hover:bg-[var(--color-marigold-soft)] text-xs font-bold text-[var(--color-ink)] whitespace-nowrap leading-none shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-plum)]"
          >
            <GitHubIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span data-no-translate="true" className="hidden xl:inline">{t(UI_TEXT.topBar.builtByShort)}</span>
          </a>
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
