import { Suspense, lazy, startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Route, Switch, useLocation, useRoute } from 'wouter';
import { Check, Link2, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import { ALL_LESSONS, COURSE_MODULES, LESSON_MAP } from './data/courseCatalog';
import { CHEATSHEET_GROUPS } from './data/cheatsheets';
import { LAB_CHALLENGES } from './data/challenges';
import { DIAGNOSTIC_RUNBOOKS } from './data/runbooks';
import { PLATFORMS, PLATFORM_MAP } from './data/platforms';
import {
  getAdjacentLesson,
  getCompletedObjectives,
  lessonHasRuntimeOverrides,
  parseCompareSlug,
  parseHashRoute,
  resolveStepForPlatform,
  type SearchHit,
} from './logic/courseEngine';
import { useDocumentMeta } from './hooks/useDocumentMeta';
import { YAML_TEMPLATE_MAP, type YamlTemplateId } from './logic/yamlCommandSimulator';
import type { AppView, PlatformId } from './types/course';
import type { LabMode } from './components/ClusterLabView';
import { TopBar } from './components/TopBar';
import { CourseSidebar, type SidebarFilter } from './components/CourseSidebar';
import { SearchModal } from './components/SearchModal';
import { StepTimeline } from './components/StepTimeline';
import { StepInspector } from './components/StepInspector';
import { ErrorBoundary } from './components/ErrorBoundary';

const loadExploreView = () =>
  import('./components/ExploreView').then((m) => ({ default: m.ExploreView }));
const loadIsometricStage = () =>
  import('./components/IsometricStage').then((m) => ({ default: m.IsometricStage }));
const loadPlatformCompareView = () =>
  import('./components/PlatformCompareView').then((m) => ({ default: m.PlatformCompareView }));
const loadClusterLabView = () =>
  import('./components/ClusterLabView').then((m) => ({ default: m.ClusterLabView }));
const loadCheatsheetsView = () =>
  import('./components/CheatsheetsView').then((m) => ({ default: m.CheatsheetsView }));

const ExploreView = lazy(loadExploreView);
const IsometricStage = lazy(loadIsometricStage);
const PlatformCompareView = lazy(loadPlatformCompareView);
const ClusterLabView = lazy(loadClusterLabView);
const CheatsheetsView = lazy(loadCheatsheetsView);

const VALID_CHALLENGE_IDS = new Set(LAB_CHALLENGES.map((c) => c.id));
const VALID_RUNBOOK_IDS = new Set(DIAGNOSTIC_RUNBOOKS.map((r) => r.id));

function prefetchViewChunk(view: AppView) {
  switch (view) {
    case 'learn':
      void loadIsometricStage();
      break;
    case 'lab':
      void loadClusterLabView();
      break;
    case 'compare':
      void loadPlatformCompareView();
      break;
    case 'cheatsheets':
      void loadCheatsheetsView();
      break;
    case 'explore':
    default:
      void loadExploreView();
      break;
  }
}

function ViewChunkFallback() {
  return (
    <div aria-busy="true" className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[60vh]">
      <div className="studio-card rounded-3xl p-8 min-h-[280px] animate-pulse space-y-4">
        <div className="h-3 w-40 rounded bg-[var(--surface-subtle)]" />
        <div className="h-8 w-2/3 rounded-lg bg-[var(--surface-subtle)]" />
        <div className="h-4 w-1/2 rounded bg-[var(--surface-subtle)]" />
      </div>
    </div>
  );
}

const STORAGE_PROGRESS_KEY = 'bto_completed_lessons_v1';
const STORAGE_CHALLENGES_KEY = 'bto_completed_challenges_v1';
const VALID_PLATFORM_IDS = new Set<string>(PLATFORMS.map((p) => p.id));

function loadCompletedLessons(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_PROGRESS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function loadSolvedChallengeCount(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_CHALLENGES_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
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
  const [location, setLocation] = useLocation();

  // Route matchers
  const [isLearnStep, learnStepParams] = useRoute('/learn/:lessonId/:step');
  const [isLearnBase, learnBaseParams] = useRoute('/learn/:lessonId');
  const [isLessonStep, lessonStepParams] = useRoute('/lesson/:lessonId/:step');
  const [isLessonBase, lessonBaseParams] = useRoute('/lesson/:lessonId');
  const [isLabsYamlTpl] = useRoute('/labs/yaml/:templateId');
  const [isLabsYaml] = useRoute('/labs/yaml');
  const [isLabsCluster] = useRoute('/labs/cluster');
  const [isLabsLb] = useRoute('/labs/load-balancer');
  const [isLabsIncidentId, labsIncidentIdParams] = useRoute('/labs/incidents/:incidentId');
  const [isLabsIncidents] = useRoute('/labs/incidents');
  const [isIncidentDirect, incidentDirectParams] = useRoute('/incidents/:incidentId');
  const [isLabsTab, labsTabParams] = useRoute('/labs/:tab');
  const [isLabsBase] = useRoute('/labs');
  const [isComparePair, comparePairParams] = useRoute('/compare/:pair');
  const [isCompareBase] = useRoute('/compare');
  const [isRunbooksCat, runbooksCatParams] = useRoute('/runbooks/:category');
  const [isRunbooks] = useRoute('/runbooks');
  const [isCurriculum] = useRoute('/curriculum');

  // Legacy hash redirect (`#/:lessonId/:step` -> `/learn/:lessonId/:step`) and /curriculum alias
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.startsWith('#/') && hash.length > 2) {
      const parsed = parseHashRoute(hash, ALL_LESSONS);
      if (parsed.lessonId) {
        setLocation(`/learn/${parsed.lessonId}/${parsed.stepIndex + 1}`, { replace: true });
      }
      return;
    }
    if (isCurriculum) {
      setLocation(`/learn/${ALL_LESSONS[0].id}/1`, { replace: true });
    }
  }, [isCurriculum, setLocation]);

  const isAnyLabRoute =
    isLabsYamlTpl ||
    isLabsYaml ||
    isLabsCluster ||
    isLabsLb ||
    isLabsIncidentId ||
    isLabsIncidents ||
    isIncidentDirect ||
    isLabsTab ||
    isLabsBase;

  const isAnyLearnRoute = isLearnStep || isLearnBase || isLessonStep || isLessonBase;

  // Derived active view
  const activeView: AppView = useMemo(() => {
    if (isAnyLearnRoute || isCurriculum) return 'learn';
    if (isAnyLabRoute) return 'lab';
    if (isComparePair || isCompareBase) return 'compare';
    if (isRunbooksCat || isRunbooks) return 'cheatsheets';
    return 'explore';
  }, [
    isAnyLearnRoute,
    isCurriculum,
    isAnyLabRoute,
    isComparePair,
    isCompareBase,
    isRunbooksCat,
    isRunbooks,
  ]);

  const routeLessonId =
    (isLearnStep
      ? learnStepParams?.lessonId
      : isLearnBase
      ? learnBaseParams?.lessonId
      : isLessonStep
      ? lessonStepParams?.lessonId
      : isLessonBase
      ? lessonBaseParams?.lessonId
      : undefined) ?? ALL_LESSONS[0].id;
  const activeLesson = LESSON_MAP[routeLessonId] ?? ALL_LESSONS[0];
  const rawStepNum = isLearnStep
    ? Number.parseInt(learnStepParams?.step ?? '1', 10)
    : isLessonStep
    ? Number.parseInt(lessonStepParams?.step ?? '1', 10)
    : 1;
  const clampedStepIndex = Number.isNaN(rawStepNum)
    ? 0
    : Math.max(0, Math.min(rawStepNum - 1, activeLesson.steps.length - 1));
  const currentStep = activeLesson.steps[clampedStepIndex];
  const activeModule = COURSE_MODULES.find((m) => m.id === activeLesson.moduleId) ?? COURSE_MODULES[0];

  const labsTabSlug = isLabsTab ? labsTabParams?.tab : undefined;
  const labMode: LabMode =
    isLabsCluster || labsTabSlug === 'cluster'
      ? 'cluster'
      : isLabsLb || labsTabSlug === 'load-balancer' || labsTabSlug === 'lb'
      ? 'load-balancer'
      : isLabsIncidentId || isLabsIncidents || isIncidentDirect || labsTabSlug === 'incidents'
      ? 'challenges'
      : 'yaml-trace';

  const rawIncidentId = isLabsIncidentId
    ? labsIncidentIdParams?.incidentId ?? null
    : isIncidentDirect
    ? incidentDirectParams?.incidentId ?? null
    : null;
  const activeIncidentId =
    rawIncidentId && VALID_CHALLENGE_IDS.has(rawIncidentId) ? rawIncidentId : null;

  const comparePair = useMemo(
    () => parseCompareSlug(isComparePair ? comparePairParams?.pair : undefined, VALID_PLATFORM_IDS),
    [isComparePair, comparePairParams?.pair]
  );

  // UI state
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformId>(activeLesson.defaultPlatform);
  const [labPlatform, setLabPlatform] = useState<PlatformId>('k8s');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarFilter, setSidebarFilter] = useState<SidebarFilter>('All');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [replayKey, setReplayKey] = useState(1);
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const shareTimerRef = useRef<number | null>(null);
  const [completedLessonIds, setCompletedLessonIds] = useState<Set<string>>(() => loadCompletedLessons());
  const [solvedChallengeCount, setSolvedChallengeCount] = useState<number>(() => loadSolvedChallengeCount());

  // Idle route chunk prefetch so tab switches feel instant
  useEffect(() => {
    const warm = () => {
      void loadIsometricStage();
      void loadClusterLabView();
      void loadPlatformCompareView();
      void loadCheatsheetsView();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(warm, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const tid = window.setTimeout(warm, 1400);
    return () => window.clearTimeout(tid);
  }, []);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  const showRuntimeSwitcher = useMemo(() => lessonHasRuntimeOverrides(activeLesson), [activeLesson]);
  const effectivePlatform: PlatformId =
    showRuntimeSwitcher && activeLesson.supportedPlatforms.includes(selectedPlatform)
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

  // Sync dynamic SEO metadata for every route
  useDocumentMeta({
    view: activeView,
    labMode,
    lesson: activeLesson,
    module: activeModule,
    stepIndex: clampedStepIndex,
    pathname: location,
  });

  // Reset scroll on top-level view / lesson change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeView, activeLesson.id]);

  // Mark lesson completed on final step
  useEffect(() => {
    if (activeView !== 'learn') return;
    if (clampedStepIndex === activeLesson.steps.length - 1) {
      setCompletedLessonIds((prev) => {
        if (prev.has(activeLesson.id)) return prev;
        const next = new Set(prev);
        next.add(activeLesson.id);
        try {
          window.localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify([...next]));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, [activeView, activeLesson.id, activeLesson.steps.length, clampedStepIndex]);

  // Auto-play stepper
  useEffect(() => {
    if (!isAutoPlaying || isPaused || activeView !== 'learn') return;
    if (clampedStepIndex >= activeLesson.steps.length - 1) {
      setIsAutoPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setLocation(`/learn/${activeLesson.id}/${clampedStepIndex + 2}`);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [isAutoPlaying, isPaused, activeView, activeLesson.id, activeLesson.steps.length, clampedStepIndex, setLocation]);

  const navigate = useCallback(
    (path: string) => {
      setMobileMenuOpen(false);
      setIsAutoPlaying(false);
      startTransition(() => {
        setLocation(path);
      });
    },
    [setLocation]
  );

  const handleSelectLesson = useCallback(
    (lessonId: string, stepIdx = 0) => {
      const target = LESSON_MAP[lessonId];
      if (!target) return;
      setIsPaused(false);
      setIsAutoPlaying(false);
      setMobileMenuOpen(false);
      setSelectedPlatform((prev) => (target.supportedPlatforms.includes(prev) ? prev : target.defaultPlatform));
      setLocation(`/learn/${target.id}/${Math.max(1, stepIdx + 1)}`);
    },
    [setLocation]
  );

  const handleNextStep = useCallback(() => {
    setIsAutoPlaying(false);
    if (clampedStepIndex < activeLesson.steps.length - 1) {
      setLocation(`/learn/${activeLesson.id}/${clampedStepIndex + 2}`);
    } else if (nextLesson) {
      handleSelectLesson(nextLesson.id, 0);
    }
  }, [clampedStepIndex, activeLesson, nextLesson, setLocation, handleSelectLesson]);

  const handlePrevStep = useCallback(() => {
    setIsAutoPlaying(false);
    if (clampedStepIndex > 0) {
      setLocation(`/learn/${activeLesson.id}/${clampedStepIndex}`);
    }
  }, [clampedStepIndex, activeLesson.id, setLocation]);

  const handleReplay = useCallback(() => {
    setIsPaused(false);
    setIsAutoPlaying(false);
    setReplayKey((k) => k + 1);
    setLocation(`/learn/${activeLesson.id}/1`);
  }, [activeLesson.id, setLocation]);

  const handleToggleAutoPlay = useCallback(() => {
    setIsPaused(false);
    setIsAutoPlaying((playing) => {
      if (!playing && clampedStepIndex >= activeLesson.steps.length - 1) {
        setLocation(`/learn/${activeLesson.id}/1`);
      }
      return !playing;
    });
  }, [clampedStepIndex, activeLesson.id, activeLesson.steps.length, setLocation]);

  const handleCopyShareLink = useCallback(() => {
    const shareUrl = `${window.location.origin}/learn/${activeLesson.id}/${clampedStepIndex + 1}`;
    void navigator.clipboard?.writeText(shareUrl).catch(() => undefined);
    setShareLinkCopied(true);
    if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
    shareTimerRef.current = window.setTimeout(() => {
      setShareLinkCopied(false);
      shareTimerRef.current = null;
    }, 1500);
  }, [activeLesson.id, clampedStepIndex]);

  const handleResetProgress = useCallback(() => {
    setCompletedLessonIds(new Set());
    try {
      window.localStorage.removeItem(STORAGE_PROGRESS_KEY);
    } catch {
      // ignore
    }
  }, []);

  const handleLabModeChange = useCallback(
    (nextMode: LabMode) => {
      if (nextMode === 'cluster') navigate('/labs/cluster');
      else if (nextMode === 'load-balancer') navigate('/labs/load-balancer');
      else if (nextMode === 'challenges') navigate('/labs/incidents');
      else navigate('/labs/yaml');
    },
    [navigate]
  );

  // Global keyboard shortcuts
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
      const targetEl = e.target as HTMLElement | null;
      const tag = targetEl?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        targetEl?.isContentEditable ||
        Boolean(targetEl?.closest?.('.xterm'))
      ) {
        return;
      }
      const hasMod = e.metaKey || e.ctrlKey || e.altKey;

      if (activeView === 'learn') {
        if (e.key === 'ArrowRight' && !hasMod) {
          e.preventDefault();
          handleNextStep();
        } else if (e.key === 'ArrowLeft' && !hasMod) {
          e.preventDefault();
          handlePrevStep();
        } else if (e.key.toLowerCase() === 'r' && !hasMod) {
          e.preventDefault();
          handleReplay();
        } else if (e.key === ' ' && !hasMod && tag !== 'BUTTON' && tag !== 'A') {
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
    if ((hit.kind === 'lesson' || hit.kind === 'step') && hit.lessonId) {
      handleSelectLesson(hit.lessonId, hit.stepIndex ?? 0);
    } else if (hit.kind === 'challenge' && hit.challengeId) {
      navigate(`/labs/incidents/${hit.challengeId}`);
    } else if (hit.kind === 'runbook' && hit.symptomId) {
      navigate(`/runbooks/${hit.symptomId}`);
    } else if (hit.kind === 'platform' && hit.platformId) {
      const right = hit.platformId === 'docker' ? 'podman' : hit.platformId === 'k8s' ? 'k3s' : 'k8s';
      navigate(`/compare/${hit.platformId}-vs-${right}`);
    } else if (hit.kind === 'command') {
      navigate('/runbooks');
    }
  };

  const isFullViewportWorkbench =
    activeView === 'learn' || (activeView === 'lab' && labMode === 'yaml-trace');

  return (
    <div
      className={`min-h-screen flex flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)] ${
        isFullViewportWorkbench ? 'xl:h-dvh xl:overflow-hidden' : ''
      }`}
    >
      <TopBar
        activeView={activeView}
        onNavigate={navigate}
        onPrefetchView={prefetchViewChunk}
        onOpenSearch={() => setIsSearchOpen(true)}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        learnDefaultPath={`/learn/${activeLesson.id}/${clampedStepIndex + 1}`}
      />

      {/* Mobile Slide-Over Curriculum Drawer */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Course curriculum menu"
          className="lg:hidden fixed inset-0 z-40 flex bg-black/45 modal-backdrop-in"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-[300px] max-w-[86vw] h-full bg-[var(--surface-card)] border-r border-[var(--border-subtle)] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)]">
              <span className="font-bold text-sm">Curriculum</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close curriculum menu"
                className="p-1 rounded hover:bg-[var(--surface-subtle)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <CourseSidebar
                modules={COURSE_MODULES}
                lessonMap={LESSON_MAP}
                activeLessonId={activeLesson.id}
                completedLessonIds={completedLessonIds}
                solvedChallengeCount={solvedChallengeCount}
                totalChallengeCount={LAB_CHALLENGES.length}
                activeFilter={sidebarFilter}
                onChangeFilter={setSidebarFilter}
                onSelectLesson={(id) => handleSelectLesson(id, 0)}
                onResetProgress={handleResetProgress}
                onCloseMobile={() => setMobileMenuOpen(false)}
              />
            </div>
          </div>
        </div>
      )}

      <ErrorBoundary resetKey={location}>
      <Switch>
        {/* HOME / HERO */}
        <Route path="/">
          <Suspense fallback={<ViewChunkFallback />}>
            <ExploreView
              modules={COURSE_MODULES}
              lessonMap={LESSON_MAP}
              completedLessonIds={completedLessonIds}
              activeLessonId={activeLesson.id}
              onNavigate={navigate}
              onOpenLesson={(id) => handleSelectLesson(id, 0)}
              onSelectRoleFilter={(filter, lessonId) => {
                setSidebarFilter(filter);
                setSidebarOpen(true);
                handleSelectLesson(lessonId, 0);
              }}
            />
          </Suspense>
        </Route>

        {/* CURRICULUM ALIAS */}
        <Route path="/curriculum">
          <ViewChunkFallback />
        </Route>

        {/* 3-ZONE LEARN WORKBENCH (supports /learn/:lessonId/:step? and canonical /lesson/:lessonId/:step?) */}
        <Route path={/^\/(?:learn|lesson)\/[^/]+(?:\/[^/]+)?\/?$/}>
          <div className="flex-1 min-h-0 flex flex-col xl:flex-row xl:overflow-hidden">
            {/* Collapsible Left Rail (Desktop) */}
            {sidebarOpen && (
              <aside className="hidden lg:flex w-[272px] shrink-0 border-r border-[var(--border-subtle)] bg-[var(--surface-card)] xl:h-[calc(100dvh-56px)] flex-col overflow-hidden">
                <CourseSidebar
                  modules={COURSE_MODULES}
                  lessonMap={LESSON_MAP}
                  activeLessonId={activeLesson.id}
                  completedLessonIds={completedLessonIds}
                  solvedChallengeCount={solvedChallengeCount}
                  totalChallengeCount={LAB_CHALLENGES.length}
                  activeFilter={sidebarFilter}
                  onChangeFilter={setSidebarFilter}
                  onSelectLesson={(id) => handleSelectLesson(id, 0)}
                  onResetProgress={handleResetProgress}
                />
              </aside>
            )}

            {/* Center Dominant Visual Stage */}
            <main className="flex-1 min-w-0 min-h-0 px-4 sm:px-5 lg:px-6 py-4 flex flex-col gap-3 xl:h-[calc(100dvh-56px)] xl:overflow-y-auto">
              <header className="space-y-1.5 shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono text-[var(--ink-muted)]">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      onClick={() => setSidebarOpen((v) => !v)}
                      aria-label={sidebarOpen ? 'Hide curriculum sidebar' : 'Show curriculum sidebar'}
                      title={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
                      className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-body)] hover:text-[var(--ink-primary)] transition-colors shrink-0"
                    >
                      {sidebarOpen ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
                    </button>
                    <span className="truncate">
                      <span className="font-bold text-[var(--accent-coral)]">MOD {activeModule.index}</span>{' '}
                      · {activeModule.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline tabular-nums">
                      {activeLesson.durationMin}m · {activeLesson.level}
                      {activeLesson.examTag ? ` · ${activeLesson.examTag}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border text-[11px] font-sans font-semibold transition-colors ${
                        shareLinkCopied
                          ? 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)]'
                          : 'bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {shareLinkCopied ? <Check className="w-3 h-3" /> : <Link2 className="w-3 h-3" />}
                      <span>{shareLinkCopied ? 'Copied' : 'Share'}</span>
                    </button>
                  </div>
                </div>

                <h1 className="text-xl sm:text-[24px] font-bold tracking-tight text-[var(--ink-primary)] leading-tight">
                  {activeLesson.title}
                </h1>
                <p className="text-[13px] text-[var(--ink-body)] leading-relaxed max-w-3xl">
                  {activeLesson.subtitle}
                </p>

                {/* Honest Runtime Switcher — ONLY visible when lesson declares platform-specific overrides */}
                {showRuntimeSwitcher && activeLesson.supportedPlatforms.length > 1 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                      Inspect Runtime:
                    </span>
                    <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                      {activeLesson.supportedPlatforms.map((pid) => {
                        const active = effectivePlatform === pid;
                        return (
                          <button
                            key={pid}
                            type="button"
                            onClick={() => setSelectedPlatform(pid)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                              active
                                ? 'bg-[var(--ink-primary)] text-white'
                                : 'text-[var(--ink-body)] hover:text-[var(--ink-primary)]'
                            }`}
                          >
                            {PLATFORM_MAP[pid].shortName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </header>

              <ErrorBoundary
                compact
                resetKey={`${activeLesson.id}:${clampedStepIndex}`}
                title="Diagram could not render"
                description="Try resetting this diagram or reload the studio to continue the lesson."
              >
                <Suspense fallback={<div className="studio-card rounded-2xl flex-1 min-h-[300px]" />}>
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
                    stepCaption={`${activeLesson.title} — Step ${clampedStepIndex + 1}/${activeLesson.steps.length}: ${currentStep.shortLabel}`}
                  />
                </Suspense>
              </ErrorBoundary>

              <StepTimeline
                steps={activeLesson.steps}
                currentStepIndex={clampedStepIndex}
                onSelectStep={(idx) => {
                  setIsAutoPlaying(false);
                  setLocation(`/learn/${activeLesson.id}/${idx + 1}`);
                }}
              />
            </main>

            {/* Right Technical Inspector */}
            <StepInspector
              lesson={activeLesson}
              step={currentStep}
              stepIndex={clampedStepIndex}
              runtimeNote={resolvedScene.runtimeNote ?? undefined}
              activePlatform={activePlatformProfile}
              showRuntimeNote={showRuntimeSwitcher}
              completedObjectives={completedObjectives}
              hasNextLesson={Boolean(nextLesson)}
              isAutoPlaying={isAutoPlaying}
              onToggleAutoPlay={handleToggleAutoPlay}
              linkedYamlTemplateId={LESSON_TO_YAML_TEMPLATE[activeLesson.id] ?? null}
              onOpenYamlLab={(tpl) => navigate(`/labs/yaml/${tpl}`)}
              onPrevStep={handlePrevStep}
              onNextStep={handleNextStep}
            />
          </div>
        </Route>

        {/* LABS & INCIDENTS — explicit routes ordered most-specific first before fallback */}
        <Route path="/labs/yaml/:templateId">
          {(params) => {
            const validTemplateId =
              params.templateId && params.templateId in YAML_TEMPLATE_MAP
                ? (params.templateId as YamlTemplateId)
                : null;
            return (
              <div className="flex-1 min-h-0 flex flex-col xl:overflow-hidden">
                <Suspense fallback={<ViewChunkFallback />}>
                  <ClusterLabView
                    initialPlatform={labPlatform}
                    initialTemplateId={validTemplateId}
                    initialChallengeId={null}
                    mode="yaml-trace"
                    onModeChange={handleLabModeChange}
                    onSelectChallenge={(id) => navigate(`/labs/incidents/${id}`)}
                    onSolvedCountChange={setSolvedChallengeCount}
                  />
                </Suspense>
              </div>
            );
          }}
        </Route>

        <Route path="/labs/incidents/:incidentId">
          {(params) => {
            const validIncidentId =
              params.incidentId && VALID_CHALLENGE_IDS.has(params.incidentId)
                ? params.incidentId
                : null;
            return (
              <div>
                <Suspense fallback={<ViewChunkFallback />}>
                  <ClusterLabView
                    initialPlatform={labPlatform}
                    initialTemplateId={null}
                    initialChallengeId={validIncidentId}
                    mode="challenges"
                    onModeChange={handleLabModeChange}
                    onSelectChallenge={(id) => navigate(`/labs/incidents/${id}`)}
                    onSolvedCountChange={setSolvedChallengeCount}
                  />
                </Suspense>
              </div>
            );
          }}
        </Route>

        <Route path="/incidents/:incidentId">
          {(params) => {
            const validIncidentId =
              params.incidentId && VALID_CHALLENGE_IDS.has(params.incidentId)
                ? params.incidentId
                : null;
            return (
              <div>
                <Suspense fallback={<ViewChunkFallback />}>
                  <ClusterLabView
                    initialPlatform={labPlatform}
                    initialTemplateId={null}
                    initialChallengeId={validIncidentId}
                    mode="challenges"
                    onModeChange={handleLabModeChange}
                    onSelectChallenge={(id) => navigate(`/labs/incidents/${id}`)}
                    onSolvedCountChange={setSolvedChallengeCount}
                  />
                </Suspense>
              </div>
            );
          }}
        </Route>

        <Route path="/labs/:tab">
          <div className={labMode === 'yaml-trace' ? 'flex-1 min-h-0 flex flex-col xl:overflow-hidden' : ''}>
            <Suspense fallback={<ViewChunkFallback />}>
              <ClusterLabView
                initialPlatform={labPlatform}
                initialTemplateId={null}
                initialChallengeId={activeIncidentId}
                mode={labMode}
                onModeChange={handleLabModeChange}
                onSelectChallenge={(id) => navigate(`/labs/incidents/${id}`)}
                onSolvedCountChange={setSolvedChallengeCount}
              />
            </Suspense>
          </div>
        </Route>

        <Route path="/labs">
          <div className={labMode === 'yaml-trace' ? 'flex-1 min-h-0 flex flex-col xl:overflow-hidden' : ''}>
            <Suspense fallback={<ViewChunkFallback />}>
              <ClusterLabView
                initialPlatform={labPlatform}
                initialTemplateId={null}
                initialChallengeId={null}
                mode={labMode}
                onModeChange={handleLabModeChange}
                onSelectChallenge={(id) => navigate(`/labs/incidents/${id}`)}
                onSolvedCountChange={setSolvedChallengeCount}
              />
            </Suspense>
          </div>
        </Route>

        {/* COMPARE */}
        <Route path="/compare/:pair?">
          <Suspense fallback={<ViewChunkFallback />}>
            <PlatformCompareView
              initialLeft={comparePair.left}
              initialRight={comparePair.right}
              onPairChange={(left, right) => navigate(`/compare/${left}-vs-${right}`)}
              onLaunchInLab={(pid) => {
                setLabPlatform(pid);
                navigate('/labs/cluster');
              }}
            />
          </Suspense>
        </Route>

        {/* INTERACTIVE RUNBOOKS */}
        <Route path="/runbooks/:category?">
          <Suspense fallback={<ViewChunkFallback />}>
            <CheatsheetsView
              initialSymptomId={
                isRunbooksCat &&
                runbooksCatParams?.category &&
                VALID_RUNBOOK_IDS.has(runbooksCatParams.category)
                  ? runbooksCatParams.category
                  : null
              }
            />
          </Suspense>
        </Route>

        {/* FALLBACK */}
        <Route>
          <Suspense fallback={<ViewChunkFallback />}>
            <ExploreView
              modules={COURSE_MODULES}
              lessonMap={LESSON_MAP}
              completedLessonIds={completedLessonIds}
              activeLessonId={activeLesson.id}
              onNavigate={navigate}
              onOpenLesson={(id) => handleSelectLesson(id, 0)}
              onSelectRoleFilter={(filter, lessonId) => {
                setSidebarFilter(filter);
                setSidebarOpen(true);
                handleSelectLesson(lessonId, 0);
              }}
            />
          </Suspense>
        </Route>
      </Switch>
      </ErrorBoundary>

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        lessons={ALL_LESSONS}
        platforms={PLATFORMS}
        cheatsheets={CHEATSHEET_GROUPS}
        challenges={LAB_CHALLENGES}
        onSelectHit={handleSearchHit}
      />
    </div>
  );
}
