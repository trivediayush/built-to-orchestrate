import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

const BOOT_DURATION_MS = 420;
const FADE_OUT_MS = 180;

export function Preloader() {
  const { t } = useLanguage();
  const [phase, setPhase] = useState<'booting' | 'fading' | 'done'>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'done';
    }
    return 'booting';
  });
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (phase === 'done') return;

    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = Math.min(BOOT_DURATION_MS, Math.round(now - start));
      setElapsedMs(elapsed);

      if (elapsed < BOOT_DURATION_MS) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setPhase('fading');
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (phase !== 'fading') return;
    const timer = window.setTimeout(() => setPhase('done'), FADE_OUT_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (phase === 'done') return null;

  const progress = Math.min(1, elapsedMs / BOOT_DURATION_MS);
  const formattedMs = String(elapsedMs).padStart(3, '0');

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t(UI_TEXT.preloader.booting)}
      data-testid="millisecond-preloader"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--color-canvas)] transition-opacity duration-180 ${
        phase === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="card-paper rounded-2xl px-6 py-5 w-[min(320px,calc(100vw-2rem))] flex flex-col items-center gap-4">
        {/* Stylized Isometric Container Emblem */}
        <div className="relative flex items-center justify-center">
          <svg
            width="44"
            height="44"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="doodle-float"
          >
            <polygon
              points="16,3 28,9.5 16,16 4,9.5"
              fill="#F59E0B"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points="4,9.5 16,16 16,29 4,22.5"
              fill="#7C3AED"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <polygon
              points="28,9.5 16,16 16,29 28,22.5"
              fill="#EA580C"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <div className="w-full space-y-2 text-center">
          <div className="flex items-center justify-between text-xs font-mono font-bold">
            <span className="text-[var(--color-ink)]">Built to Orchestrate</span>
            <span className="tabular-nums text-[var(--color-tangerine)]">
              {formattedMs}ms
            </span>
          </div>

          {/* Smooth GPU-only ScaleX Progress Bar */}
          <div className="h-2 w-full rounded-full bg-[var(--color-cream)] border border-[var(--color-sand-strong)] overflow-hidden">
            <div
              className="h-full w-full bg-[var(--color-marigold)] origin-left"
              style={{ transform: `scaleX(${Math.max(0.08, progress)})` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[var(--color-ink-muted)]">
            <span>
              {progress >= 1
                ? t(UI_TEXT.preloader.ready)
                : t(UI_TEXT.preloader.booting)}
            </span>
            <button
              type="button"
              onClick={() => setPhase('done')}
              className="underline underline-offset-2 hover:text-[var(--color-ink)] font-semibold"
            >
              {t(UI_TEXT.preloader.skip)}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
