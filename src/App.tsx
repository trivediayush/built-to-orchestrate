import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Link2, X } from 'lucide-react';
import { ALL_LESSONS, COURSE_MODULES, LESSON_MAP } from './data/courseCatalog';
import { PLATFORM_MAP } from './data/platforms';
import {
  getAdjacentLesson,
  getCompletedObjectives,
  parseHashRoute,
  resolveStepForPlatform,
  type SearchHit,
} from './logic/courseEngine';
import { applyPageSeo, buildPageSeo } from './logic/seoManager';
import type { AppView, PlatformId } from './types/course';
import { TopBar } from './components/TopBar';
import { CourseSidebar } from './components/CourseSidebar';
import { IsometricStage } from './components/IsometricStage';
import { StepTimeline } from './components/StepTimeline';
import { StepInspector } from './components/StepInspector';
import { PlatformCompareView } from './components/PlatformCompareView';
import { ClusterLabView } from './components/ClusterLabView';
import { CheatsheetsView } from './components/CheatsheetsView';
import { SearchModal } from './components/SearchModal';

const STORAGE_PROGRESS_KEY = 'bto_completed_lessons_v1';
const STORAGE_THEME_KEY = 'bto_theme_v1';

type ThemeMode = 'light' | 'dark';

function loadInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function loadCompletedLessons(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

export default function App() {
  const initialRoute = useMemo(
    () => parseHashRoute(window.location.hash, ALL_LESSONS),
    []
  );

  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());
  const [activeView, setActiveView] = useState<AppView>('learn');
  const [activeLessonId, setActiveLessonId] = useState<string>(initialRoute.lessonId);
  const [stepIndex, setStepIndex] = useState<number>(initialRoute.stepIndex);
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(
    () => LESSON_MAP[initialRoute.lessonId]?.defaultPlatform ?? 'docker'
  );
  const [compareTarget, setCompareTarget] = useState<PlatformId>('docker');
  const [labPlatform, setLabPlatform] = useState<PlatformId>('k8s');

  const [isPaused, setIsPaused] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [replayKey, setReplayKey] = useState(1);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(() =>
    loadCompletedLessons()
  );

  // Sync dark/light theme class, localStorage, and theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#160f0b' : '#fdf6e9');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const activeLesson = LESSON_MAP[activeLessonId] ?? ALL_LESSONS[0];
  const activeModule =
    COURSE_MODULES.find((m) => m.id === activeLesson.moduleId) ?? COURSE_MODULES[0];
  const clampedStepIndex = Math.max(
    0,
    Math.min(stepIndex, activeLesson.steps.length - 1)
  );
  const currentStep = activeLesson.steps[clampedStepIndex];

  const effectivePlatform: PlatformId = activeLesson.supportedPlatforms.includes(
    selectedPlatform
  )
    ? selectedPlatform
    : activeLesson.defaultPlatform;
  const activePlatformProfile = PLATFORM_MAP[effectivePlatform];

  const resolvedScene = useMemo(
    () => resolveStepForPlatform(currentStep, effectivePlatform, activePlatformProfile),
    [currentStep, effectivePlatform, activePlatformProfile]
  );

  const completedObjectives = useMemo(
    () => getCompletedObjectives(activeLesson, clampedStepIndex),
    [activeLesson, clampedStepIndex]
  );

  const nextLesson = useMemo(
    () => getAdjacentLesson(ALL_LESSONS, activeLesson.id, 'next'),
    [activeLesson.id]
  );

  // Sync URL hash for Learn mode and update dynamic SEO metadata + JSON-LD
  useEffect(() => {
    if (activeView === 'learn') {
      const targetHash = `#/${activeLesson.id}/${clampedStepIndex + 1}`;
      if (window.location.hash !== targetHash) {
        window.history.replaceState(null, '', targetHash);
      }
    }

    const seo = buildPageSeo({
      view: activeView,
      lesson: activeLesson,
      module: activeModule,
      stepIndex: clampedStepIndex,
      origin: window.location.origin,
      pathname: window.location.pathname,
    });
    applyPageSeo(seo);
  }, [activeView, activeLesson, activeModule, clampedStepIndex]);

  // Respond to direct hash URL navigation and browser Back/Forward
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHashRoute(window.location.hash, ALL_LESSONS);
      setActiveLessonId(parsed.lessonId);
      setStepIndex(parsed.stepIndex);
      setActiveView('learn');
      setIsAutoPlaying(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Mark lesson completed when learner reaches its final step
  useEffect(() => {
    if (clampedStepIndex === activeLesson.steps.length - 1) {
      setCompletedLessonIds((prev) => {
        if (prev.has(activeLesson.id)) return prev;
        const next = new Set(prev);
        next.add(activeLesson.id);
        try {
          window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify([...next]));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
    }
  }, [activeLesson, clampedStepIndex]);

  // Linear Auto-Play stepper
  useEffect(() => {
    if (!isAutoPlaying || isPaused || activeView !== 'learn') return;
    if (clampedStepIndex >= activeLesson.steps.length - 1) {
      setIsAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((idx) => Math.min(idx + 1, activeLesson.steps.length - 1));
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [isAutoPlaying, isPaused, activeView, clampedStepIndex, activeLesson.steps.length]);

  const handleSelectLesson = useCallback((lessonId: string, targetStep = 0) => {
    const lesson = LESSON_MAP[lessonId];
    if (!lesson) return;
    setActiveLessonId(lesson.id);
    setStepIndex(Math.max(0, Math.min(targetStep, lesson.steps.length - 1)));
    setSelectedPlatform((prev) =>
      lesson.supportedPlatforms.includes(prev) ? prev : lesson.defaultPlatform
    );
    setActiveView('learn');
    setIsPaused(false);
    setIsAutoPlaying(false);
    setMobileMenuOpen(false);
  }, []);

  const handleNextStep = useCallback(() => {
    setIsAutoPlaying(false);
    if (clampedStepIndex < activeLesson.steps.length - 1) {
      setStepIndex(clampedStepIndex + 1);
    } else if (nextLesson) {
      handleSelectLesson(nextLesson.id, 0);
    }
  }, [clampedStepIndex, activeLesson.steps.length, nextLesson, handleSelectLesson]);

  const handlePrevStep = useCallback(() => {
    setIsAutoPlaying(false);
    if (clampedStepIndex > 0) {
      setStepIndex(clampedStepIndex - 1);
    }
  }, [clampedStepIndex]);

  const handleReplay = useCallback(() => {
    setIsPaused(false);
    setIsAutoPlaying(false);
    setStepIndex(0);
    setReplayKey((k) => k + 1);
  }, []);

  const handleToggleAutoPlay = useCallback(() => {
    setIsPaused(false);
    setIsAutoPlaying((playing) => {
      if (!playing && clampedStepIndex >= activeLesson.steps.length - 1) {
        setStepIndex(0);
      }
      return !playing;
    });
  }, [clampedStepIndex, activeLesson.steps.length]);

  const handleCopyShareLink = useCallback(async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#/${activeLesson.id}/${clampedStepIndex + 1}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback silently handled
    }
    setShareLinkCopied(true);
    window.setTimeout(() => setShareLinkCopied(false), 1600);
  }, [activeLesson.id, clampedStepIndex]);

  const handleResetProgress = useCallback(() => {
    setCompletedLessonIds(new Set());
    try {
      window.localStorage.removeItem(STORAGE_PROGRESS_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Global Keyboard Shortcuts (Ctrl+K, Left/Right arrows, R replay, Space pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((open) => !open);
        return;
      }

      if (isSearchOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (activeView === 'learn') {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleNextStep();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePrevStep();
        } else if (e.key.toLowerCase() === 'r') {
          e.preventDefault();
          handleReplay();
        } else if (e.key === ' ') {
          e.preventDefault();
          setIsAutoPlaying(false);
          setIsPaused((p) => !p);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeView, isSearchOpen, handleNextStep, handlePrevStep, handleReplay]);

  const handleSearchHit = (hit: SearchHit) => {
    if (hit.kind === 'lesson' || hit.kind === 'step') {
      if (hit.lessonId) {
        handleSelectLesson(hit.lessonId, hit.stepIndex ?? 0);
      }
    } else if (hit.kind === 'platform' && hit.platformId) {
      setCompareTarget(hit.platformId);
      setActiveView('compare');
    } else if (hit.kind === 'command') {
      setActiveView('cheatsheets');
    }
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-[var(--color-canvas)] text-[var(--color-ink)] ${
        activeView === 'learn' ? 'xl:h-dvh xl:overflow-hidden' : ''
      }`}
    >
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onOpenSearch={() => setIsSearchOpen(true)}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Mobile Curriculum Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Course curriculum drawer"
          className="fixed inset-0 z-40 lg:hidden flex bg-black/55"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-80 max-w-[85vw] h-full bg-[var(--color-canvas)] shadow-2xl relative flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--color-sand-strong)]">
              <span className="font-[var(--font-display)] font-bold text-sm text-[var(--color-ink)]">
                Built to Orchestrate
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close curriculum menu"
                className="p-1.5 rounded-lg hover:bg-[var(--color-cream)] text-[var(--color-ink)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <CourseSidebar
                modules={COURSE_MODULES}
                lessonMap={LESSON_MAP}
                activeLessonId={activeLesson.id}
                completedLessonIds={completedLessonIds}
                onSelectLesson={(id) => handleSelectLesson(id, 0)}
                onResetProgress={handleResetProgress}
                className="border-r-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Active View: Learn (100% Viewport-Fit Desktop Workspace) */}
      {activeView === 'learn' && (
        <div className="flex-1 min-h-0 max-w-[1600px] w-full mx-auto grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_364px] xl:overflow-hidden">
          {/* Column 1: Course Curriculum Sidebar (Desktop) */}
          <div className="hidden lg:block lg:sticky lg:top-14 lg:h-[calc(100dvh-3.5rem)] xl:static xl:h-full xl:min-h-0 xl:overflow-hidden">
            <CourseSidebar
              modules={COURSE_MODULES}
              lessonMap={LESSON_MAP}
              activeLessonId={activeLesson.id}
              completedLessonIds={completedLessonIds}
              onSelectLesson={(id) => handleSelectLesson(id, 0)}
              onResetProgress={handleResetProgress}
            />
          </div>

          {/* Column 2: Main Isometric Stage & Step Timeline (Fits cleanly within 100% screen height on xl) */}
          <main className="px-3.5 sm:px-5 py-3 flex flex-col gap-2.5 min-w-0 xl:h-full xl:min-h-0 xl:overflow-hidden">
            {/* Compact Lesson Header + Unboxed Metadata + Share Link */}
            <header className="space-y-1 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--color-ink-muted)]">
                <span className="truncate">
                  <span className="font-semibold text-[var(--color-plum-deep)]">
                    {activeModule.sectionLabel}
                  </span>{' '}
                  · {activeModule.index}. {activeModule.title} / Lesson{' '}
                  {Math.max(1, activeModule.lessonIds.indexOf(activeLesson.id) + 1)} of{' '}
                  {activeModule.lessonIds.length}
                </span>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="tabular-nums">
                    {activeLesson.durationMin} min · {activeLesson.level}
                    {activeLesson.examTag ? ` · ${activeLesson.examTag}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    aria-label="Copy shareable link to this lesson step"
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-sans text-[11px] font-semibold border transition-colors ${
                      shareLinkCopied
                        ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                        : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] text-[var(--color-ink-body)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {shareLinkCopied ? (
                      <>
                        <Check className="w-3 h-3" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3 h-3" aria-hidden="true" />
                        Share
                      </>
                    )}
                  </button>
                </div>
              </div>

              <h1 className="text-xl sm:text-[23px] font-bold tracking-tight leading-tight text-[var(--color-ink)]">
                {activeLesson.title}
              </h1>
              <p className="text-[13.5px] leading-snug text-[var(--color-ink-body)]">
                {activeLesson.subtitle}
              </p>
            </header>

            {/* Runtime / Kubernetes Distribution Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)] shrink-0">
              <span className="text-xs font-semibold text-[var(--color-ink-body)]">
                Inspect Internals On:
              </span>
              <div
                role="tablist"
                aria-label="Select container engine or Kubernetes distribution"
                className="flex flex-wrap items-center gap-1"
              >
                {activeLesson.supportedPlatforms.map((pid) => {
                  const p = PLATFORM_MAP[pid];
                  const active = effectivePlatform === pid;
                  return (
                    <button
                      key={pid}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedPlatform(pid)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                        active
                          ? 'bg-[var(--color-marigold)] text-[#1f120a] border-[1.5px] border-[var(--color-btn-border)] shadow-[0_2px_0_var(--color-btn-shadow)]'
                          : 'text-[var(--color-ink-body)] hover:bg-[var(--color-paper)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {p.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Isometric Architecture Canvas */}
            <IsometricStage
              lessonId={activeLesson.id}
              nodes={resolvedScene.nodes}
              edges={currentStep.edges}
              metrics={resolvedScene.metrics}
              isPaused={isPaused}
              isAutoPlaying={isAutoPlaying}
              replayKey={replayKey}
              onTogglePause={() => {
                setIsAutoPlaying(false);
                setIsPaused((p) => !p);
              }}
              onToggleAutoPlay={handleToggleAutoPlay}
              onReplay={handleReplay}
              onPrevStep={handlePrevStep}
              onNextStep={handleNextStep}
              canPrevStep={clampedStepIndex > 0}
              canNextStep={clampedStepIndex < activeLesson.steps.length - 1 || Boolean(nextLesson)}
              stepCaption={`${activeLesson.title} — Step ${clampedStepIndex + 1}/${activeLesson.steps.length}: ${currentStep.shortLabel}`}
            />

            {/* Bottom Numbered Step Timeline */}
            <StepTimeline
              steps={activeLesson.steps}
              currentStepIndex={clampedStepIndex}
              onSelectStep={(idx) => {
                setIsAutoPlaying(false);
                setStepIndex(idx);
              }}
            />
          </main>

          {/* Column 3: Step Explanation + You'll Learn Checklist (Independent scroll on xl) */}
          <div className="px-3.5 sm:px-5 xl:pl-4 xl:pr-4 py-3 border-t xl:border-t-0 xl:border-l-[1.5px] border-[var(--color-sand-strong)] bg-[var(--color-canvas)] lg:col-span-2 xl:col-span-1 xl:h-full xl:min-h-0 xl:overflow-y-auto">
            <StepInspector
              lesson={activeLesson}
              step={currentStep}
              stepIndex={clampedStepIndex}
              runtimeNote={resolvedScene.runtimeNote}
              activePlatform={activePlatformProfile}
              completedObjectives={completedObjectives}
              hasNextLesson={Boolean(nextLesson)}
              onPrevStep={handlePrevStep}
              onNextStep={handleNextStep}
            />
          </div>
        </div>
      )}

      {activeView === 'compare' && (
        <PlatformCompareView
          initialLeft={compareTarget}
          initialRight={
            compareTarget === 'docker'
              ? 'podman'
              : compareTarget === 'k8s'
              ? 'k3s'
              : compareTarget === 'eks'
              ? 'aks'
              : 'k8s'
          }
          onLaunchInLab={(pid) => {
            setLabPlatform(pid);
            setActiveView('lab');
          }}
        />
      )}

      {activeView === 'lab' && <ClusterLabView initialPlatform={labPlatform} />}

      {activeView === 'cheatsheets' && <CheatsheetsView />}

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectHit={handleSearchHit}
      />
    </div>
  );
}
