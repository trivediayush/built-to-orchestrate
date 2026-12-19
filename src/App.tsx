import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Check, Link2, X } from 'lucide-react';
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
import type { YamlTemplateId } from './logic/yamlCommandSimulator';
import type { AppView, PlatformId } from './types/course';
import type { LabMode } from './components/ClusterLabView';
import { TopBar } from './components/TopBar';
import { Preloader } from './components/Preloader';
import { CourseSidebar } from './components/CourseSidebar';
import { SearchModal } from './components/SearchModal';
import { StepTimeline } from './components/StepTimeline';
import { StepInspector } from './components/StepInspector';
import { useLanguage } from './i18n/LanguageContext';
import { SECTION_LABELS, UI_TEXT } from './i18n/translations';

const ExploreView = lazy(() =>
  import('./components/ExploreView').then((m) => ({ default: m.ExploreView }))
);
const IsometricStage = lazy(() =>
  import('./components/IsometricStage').then((m) => ({ default: m.IsometricStage }))
);
const PlatformCompareView = lazy(() =>
  import('./components/PlatformCompareView').then((m) => ({ default: m.PlatformCompareView }))
);
const ClusterLabView = lazy(() =>
  import('./components/ClusterLabView').then((m) => ({ default: m.ClusterLabView }))
);
const CheatsheetsView = lazy(() =>
  import('./components/CheatsheetsView').then((m) => ({ default: m.CheatsheetsView }))
);

function ViewChunkFallback() {
  return (
    <div
      aria-busy="true"
      className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[68vh]"
    >
      <div className="card-paper rounded-3xl p-6 sm:p-8 min-h-[340px] flex flex-col justify-between gap-4 opacity-70">
        <div className="space-y-3">
          <div className="h-3 w-48 rounded bg-[var(--color-sand)]" />
          <div className="h-8 w-3/4 rounded-lg bg-[var(--color-sand)]" />
          <div className="h-4 w-1/2 rounded bg-[var(--color-cream)]" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
          <div className="h-28 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)]" />
          <div className="h-28 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)]" />
          <div className="h-28 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand-strong)]" />
        </div>
      </div>
    </div>
  );
}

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

function detectInitialView(): AppView {
  const hash = window.location.hash;
  if (hash && hash.startsWith('#/') && hash.length > 2) {
    return 'learn';
  }
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    return 'learn';
  }
  return 'explore';
}

const LESSON_TO_YAML_TEMPLATE: Partial<Record<string, YamlTemplateId>> = {
  'kubectl-apply-anatomy': 'deployment',
  'reconciliation-loop': 'deployment',
  'worker-node-internals': 'pod',
  'pod-scaling-replicasets': 'deployment',
  'rolling-updates': 'deployment',
  'statefulsets-daemonsets-jobs': 'statefulset',
  'hpa-cluster-autoscaling': 'hpa',
  'services-kubeproxy-coredns': 'service',
  'k8s-lb-ingress-traffic': 'ingress',
  'ingress-gateway-api': 'ingress',
  'network-policies': 'networkpolicy',
  'volumes-pv-pvc-csi': 'pvc',
  'configmaps-secrets-projected': 'configmap',
  'rbac-serviceaccounts': 'rbac',
  'pod-security-admission': 'pod',
  'gitops-helm-operators': 'helm-release',
  'secrets-kms-vault-external-secrets': 'secret',
  'production-readiness-architecture': 'multi-doc',
};

export default function App() {
  const initialRoute = useMemo(
    () => parseHashRoute(window.location.hash, ALL_LESSONS),
    []
  );
  const { t, getLessonTitle, getLessonSubtitle } = useLanguage();

  const [theme, setTheme] = useState<ThemeMode>(() => loadInitialTheme());
  const [activeView, setActiveView] = useState<AppView>(() => detectInitialView());
  const [activeLessonId, setActiveLessonId] = useState<string>(initialRoute.lessonId);
  const [stepIndex, setStepIndex] = useState<number>(initialRoute.stepIndex);
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(
    () => LESSON_MAP[initialRoute.lessonId]?.defaultPlatform ?? 'docker'
  );
  const [compareTarget, setCompareTarget] = useState<PlatformId>('docker');
  const [labPlatform, setLabPlatform] = useState<PlatformId>('k8s');
  const [labMode, setLabMode] = useState<LabMode>('yaml-trace');
  const [pendingYamlTemplate, setPendingYamlTemplate] = useState<YamlTemplateId | null>(null);

  const [isPaused, setIsPaused] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [replayKey, setReplayKey] = useState(1);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(() =>
    loadCompletedLessons()
  );

  // Reset scroll to top whenever the active top-level view or lesson changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeView, activeLessonId]);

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
    } else if (window.location.hash) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`
      );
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

  // Global Keyboard Shortcuts (Ctrl+K, Escape drawer, Left/Right arrows, R replay, Space pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((open) => !open);
        return;
      }

      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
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
  }, [activeView, isSearchOpen, mobileMenuOpen, handleNextStep, handlePrevStep, handleReplay]);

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

  // Pre-warm lazy route chunks quietly right after the initial 420ms boot frame
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('./components/IsometricStage');
      void import('./components/ClusterLabView');
      void import('./components/PlatformCompareView');
      void import('./components/CheatsheetsView');
    }, 480);
    return () => window.clearTimeout(timer);
  }, []);

  // Lock background page scroll smoothly while Curriculum drawer or Search modal is open
  useEffect(() => {
    if (!mobileMenuOpen && !isSearchOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen, isSearchOpen]);

  const handleOpenLesson = useCallback(
    (id: string) => handleSelectLesson(id, 0),
    [handleSelectLesson]
  );

  const isWorkbenchFullViewport =
    activeView === 'learn' || (activeView === 'lab' && labMode === 'yaml-trace');

  return (
    <div
      className={`min-h-screen flex flex-col bg-[var(--color-canvas)] text-[var(--color-ink)] ${
        isWorkbenchFullViewport ? 'xl:h-dvh xl:overflow-hidden' : ''
      }`}
    >
      <Preloader />

      <TopBar
        activeView={activeView}
        onSelectView={(view) => {
          setActiveView(view);
          setMobileMenuOpen(false);
        }}
        onOpenSearch={() => setIsSearchOpen(true)}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {/* Dedicated Landing / Platform Explorer Page */}
      {activeView === 'explore' && (
        <Suspense fallback={<ViewChunkFallback />}>
          <ExploreView
            modules={COURSE_MODULES}
            lessonMap={LESSON_MAP}
            completedLessonIds={completedLessonIds}
            activeLessonId={activeLesson.id}
            onNavigateView={(view) => setActiveView(view)}
            onOpenLesson={handleOpenLesson}
          />
        </Suspense>
      )}

      {/* Curriculum Slide-Over Atlas Drawer — Pre-mounted GPU-composited slide for instant 60fps open/close */}
      <div
        role="dialog"
        aria-modal={mobileMenuOpen ? 'true' : undefined}
        aria-hidden={!mobileMenuOpen}
        aria-label="Course curriculum drawer"
        data-open={mobileMenuOpen ? 'true' : 'false'}
        inert={!mobileMenuOpen ? true : undefined}
        className="drawer-backdrop fixed inset-0 z-40 flex bg-black/45"
        onClick={() => setMobileMenuOpen(false)}
      >
        <div
          data-open={mobileMenuOpen ? 'true' : 'false'}
          className="drawer-panel w-[320px] max-w-[88vw] h-full bg-[var(--color-canvas)] border-r border-[var(--color-sand-strong)] shadow-2xl relative flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--color-sand)] shrink-0">
            <div>
              <span className="font-[var(--font-display)] font-bold text-sm text-[var(--color-ink)] block">
                {t(UI_TEXT.sidebar.curriculum)}
              </span>
              <span className="text-[11px] font-mono text-[var(--color-ink-muted)]">
                {COURSE_MODULES.length} modules · {ALL_LESSONS.length} lessons
              </span>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close curriculum menu"
              className="p-1.5 rounded-lg hover:bg-[var(--color-cream)] text-[var(--color-ink)] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            <CourseSidebar
              modules={COURSE_MODULES}
              lessonMap={LESSON_MAP}
              activeLessonId={activeLesson.id}
              completedLessonIds={completedLessonIds}
              onSelectLesson={handleOpenLesson}
              onResetProgress={handleResetProgress}
              hideHeader
              className="border-r-0"
            />
          </div>
        </div>
      </div>

      {/* Main Active View: Spacious 2-Zone Visual Storyboard (Zero Code Clutter, Zero Pinned Sidebar) */}
      {activeView === 'learn' && (
        <div className="view-soft-reveal flex-1 min-h-0 max-w-[1560px] w-full mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.75fr)] xl:grid-cols-[minmax(0,1.42fr)_minmax(390px,0.68fr)] xl:overflow-hidden">
          {/* Left Zone: Dominant Isometric Visual Storyboard & Airy Story Scrubber */}
          <main className="px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col gap-3 min-w-0 xl:h-full xl:min-h-0 xl:overflow-hidden">
            {/* Calm Lesson Header + Curriculum Drawer Trigger */}
            <header className="space-y-1.5 shrink-0">
              <div className="flex items-center justify-between gap-2 min-h-[28px] text-xs font-mono text-[var(--color-ink-muted)]">
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setActiveView('explore')}
                    className="inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg font-sans text-[11px] font-semibold leading-none whitespace-nowrap bg-[var(--color-paper)] border border-[var(--color-sand-strong)] text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:border-[var(--color-ink)] transition-colors shrink-0"
                  >
                    <ArrowLeft className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>{t(UI_TEXT.learn.backToOverview)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    data-testid="open-curriculum-drawer"
                    className="inline-flex items-center justify-center gap-1.5 h-7 px-2.5 rounded-lg font-sans text-[11px] font-semibold leading-none whitespace-nowrap bg-[var(--color-cream)] border border-[var(--color-sand-strong)] text-[var(--color-ink)] hover:bg-[var(--color-marigold-soft)] hover:border-[var(--color-btn-border)] transition-colors shrink-0"
                  >
                    <BookOpen className="w-3 h-3 text-[var(--color-tangerine)] shrink-0" aria-hidden="true" />
                    <span>{t(UI_TEXT.sidebar.curriculum)}</span>
                  </button>
                  <span className="truncate hidden sm:inline">
                    <span className="font-semibold text-[var(--color-plum-deep)]">
                      {t(SECTION_LABELS[activeModule.sectionId])}
                    </span>{' '}
                    · {activeModule.index} / {t(UI_TEXT.learn.lessonOf)}{' '}
                    {Math.max(1, activeModule.lessonIds.indexOf(activeLesson.id) + 1)}{' '}
                    {t(UI_TEXT.learn.of)} {activeModule.lessonIds.length}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="tabular-nums hidden md:inline whitespace-nowrap">
                    {activeLesson.durationMin} {t(UI_TEXT.learn.min)} · {activeLesson.level}
                    {activeLesson.examTag ? ` · ${activeLesson.examTag}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    aria-label="Copy shareable link to this lesson step"
                    className={`inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg font-sans text-[11px] font-semibold leading-none whitespace-nowrap border transition-colors ${
                      shareLinkCopied
                        ? 'bg-[var(--color-confirm-soft)] border-[var(--color-confirm)] text-[var(--color-confirm)]'
                        : 'bg-[var(--color-paper)] border-[var(--color-sand-strong)] text-[var(--color-ink-body)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]'
                    }`}
                  >
                    {shareLinkCopied ? (
                      <>
                        <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{t(UI_TEXT.learn.copied)}</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{t(UI_TEXT.learn.share)}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <h1 className="text-xl sm:text-[26px] font-bold tracking-tight leading-[1.2] text-[var(--color-ink)]">
                {getLessonTitle(activeLesson)}
              </h1>
              <p className="text-[13.5px] sm:text-[14px] leading-relaxed text-[var(--color-ink-body)] max-w-3xl">
                {getLessonSubtitle(activeLesson)}
              </p>
            </header>

            {/* Quiet Runtime / Distribution Switcher */}
            {activeLesson.supportedPlatforms.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 shrink-0 pt-0.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--color-ink-muted)] whitespace-nowrap">
                  {t(UI_TEXT.learn.inspectOn)}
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
                        className={`h-7 px-2.5 rounded-lg text-[11.5px] font-semibold leading-none inline-flex items-center justify-center whitespace-nowrap transition-colors ${
                          active
                            ? 'bg-[var(--color-ink)] text-[var(--color-canvas)] font-bold'
                            : 'text-[var(--color-ink-body)] hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)]'
                        }`}
                      >
                        {p.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Dominant Interactive Isometric Canvas */}
            <Suspense fallback={<div className="card-paper rounded-2xl flex-1 min-h-[340px]" />}>
              <IsometricStage
                lessonId={activeLesson.id}
                nodes={resolvedScene.nodes}
                edges={currentStep.edges}
                metrics={resolvedScene.metrics}
                isPaused={isPaused || mobileMenuOpen || isSearchOpen}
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
                stepCaption={`${getLessonTitle(activeLesson)} — ${t(UI_TEXT.learn.step)} ${clampedStepIndex + 1}/${activeLesson.steps.length}: ${currentStep.shortLabel}`}
              />
            </Suspense>

            {/* Borderless Story Chapter Scrubber */}
            <StepTimeline
              steps={activeLesson.steps}
              currentStepIndex={clampedStepIndex}
              onSelectStep={(idx) => {
                setIsAutoPlaying(false);
                setStepIndex(idx);
              }}
            />
          </main>

          {/* Right Zone: Original Warm Editorial Cards (All text openly visible, zero dropdowns) */}
          <aside
            aria-label="Lesson narrative and concepts"
            className="px-4 sm:px-6 lg:pl-4 lg:pr-6 py-4 sm:py-5 border-t lg:border-t-0 lg:border-l border-[var(--color-sand)] bg-[var(--color-canvas)] xl:h-full xl:min-h-0 xl:overflow-y-auto stable-scroll"
          >
            <StepInspector
              lesson={activeLesson}
              step={currentStep}
              stepIndex={clampedStepIndex}
              runtimeNote={resolvedScene.runtimeNote ?? undefined}
              activePlatform={activePlatformProfile}
              completedObjectives={completedObjectives}
              hasNextLesson={Boolean(nextLesson)}
              isAutoPlaying={isAutoPlaying}
              onToggleAutoPlay={handleToggleAutoPlay}
              linkedYamlTemplateId={LESSON_TO_YAML_TEMPLATE[activeLesson.id] ?? null}
              onOpenYamlLab={(tpl) => {
                setPendingYamlTemplate(tpl);
                setLabMode('yaml-trace');
                setActiveView('lab');
              }}
              onPrevStep={handlePrevStep}
              onNextStep={handleNextStep}
            />
          </aside>
        </div>
      )}

      {activeView === 'compare' && (
        <div className="view-soft-reveal">
          <Suspense fallback={<ViewChunkFallback />}>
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
                setLabMode('cluster');
                setActiveView('lab');
              }}
            />
          </Suspense>
        </div>
      )}

      {activeView === 'lab' && (
        <div
          className={`view-soft-reveal ${
            labMode === 'yaml-trace' ? 'flex-1 min-h-0 flex flex-col xl:overflow-hidden' : ''
          }`}
        >
          <Suspense fallback={<ViewChunkFallback />}>
            <ClusterLabView
              initialPlatform={labPlatform}
              initialTemplateId={pendingYamlTemplate}
              mode={labMode}
              onModeChange={setLabMode}
            />
          </Suspense>
        </div>
      )}

      {activeView === 'cheatsheets' && (
        <div className="view-soft-reveal">
          <Suspense fallback={<ViewChunkFallback />}>
            <CheatsheetsView />
          </Suspense>
        </div>
      )}

      {isSearchOpen && (
        <SearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onSelectHit={handleSearchHit}
        />
      )}
    </div>
  );
}
