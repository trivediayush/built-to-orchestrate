import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Folder,
  FileText,
  RotateCcw,
} from 'lucide-react';
import type {
  CourseModule,
  CurriculumPhaseId,
  Lesson,
  NodeAccent,
} from '../types/course';
import { computeCourseProgress } from '../logic/courseEngine';

type TrackFilter = 'All' | 'Linux' | 'LB & Net' | 'Containers' | 'K8s' | 'CKS';

const TRACK_FILTERS: TrackFilter[] = [
  'All',
  'Linux',
  'LB & Net',
  'Containers',
  'K8s',
  'CKS',
];

const PHASE_ACCENT_BAR: Record<CurriculumPhaseId, string> = {
  linux: '#F59E0B',
  'load-balancing': '#7C3AED',
  containers: '#BE1872',
  kubernetes: '#EA6A1F',
  'security-prod': '#D98200',
};

interface CourseSidebarProps {
  modules: CourseModule[];
  lessonMap: Record<string, Lesson>;
  activeLessonId: string;
  completedLessonIds: ReadonlySet<string>;
  onSelectLesson: (lessonId: string) => void;
  onResetProgress?: () => void;
  className?: string;
}

const ACCENT_DOT_COLORS: Record<NodeAccent, string> = {
  marigold: '#F59E0B',
  tangerine: '#EA6A1F',
  plum: '#7C3AED',
  orchid: '#BE1872',
  saffron: '#D98200',
  cream: '#B08968',
  confirm: '#15803D',
  alert: '#DC2626',
};

function matchesTrack(
  lesson: Lesson | undefined,
  mod: CourseModule,
  track: TrackFilter
): boolean {
  if (!lesson) return false;
  if (track === 'All') return true;
  if (track === 'Linux') return mod.phaseId === 'linux';
  if (track === 'LB & Net') {
    return (
      mod.id === 'mod-linux-net' ||
      mod.id === 'mod-load-balancing' ||
      mod.id === 'mod-06-networking' ||
      lesson.examTag === 'Load Balancing' ||
      lesson.examTag === 'Networking'
    );
  }
  if (track === 'Containers') return mod.phaseId === 'containers';
  if (track === 'K8s') {
    return (
      mod.phaseId === 'kubernetes' ||
      lesson.examTag === 'CKA' ||
      lesson.examTag === 'CKA + CKS'
    );
  }
  return lesson.examTag === 'CKS' || lesson.examTag === 'CKA + CKS';
}

export function CourseSidebar({
  modules,
  lessonMap,
  activeLessonId,
  completedLessonIds,
  onSelectLesson,
  onResetProgress,
  className = '',
}: CourseSidebarProps) {
  const activeModuleId = lessonMap[activeLessonId]?.moduleId ?? modules[0]?.id;
  const [trackFilter, setTrackFilter] = useState<TrackFilter>('All');
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const m of modules) {
      // Keep only the active module expanded on initial render so 14 modules stay clean & uncluttered
      initial[m.id] = m.id === activeModuleId;
    }
    return initial;
  });
  const [showProgressDetails, setShowProgressDetails] = useState(false);

  useEffect(() => {
    if (activeModuleId) {
      setExpandedModules((prev) =>
        prev[activeModuleId] ? prev : { ...prev, [activeModuleId]: true }
      );
    }
  }, [activeModuleId]);

  const progress = computeCourseProgress(modules, completedLessonIds);

  const filteredModules = useMemo(() => {
    return modules
      .map((mod) => ({
        ...mod,
        visibleLessonIds: mod.lessonIds.filter((id) =>
          matchesTrack(lessonMap[id], mod, trackFilter)
        ),
      }))
      .filter((mod) => mod.visibleLessonIds.length > 0);
  }, [modules, lessonMap, trackFilter]);

  const visibleLessonCount = useMemo(
    () => filteredModules.reduce((acc, m) => acc + m.visibleLessonIds.length, 0),
    [filteredModules]
  );

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  return (
    <aside
      aria-label="Course curriculum"
      className={`flex flex-col h-full bg-[var(--color-canvas)] border-r-[1.5px] border-[var(--color-sand-strong)] ${className}`}
    >
      {/* Header + 6-Track Progressive Filter */}
      <div className="px-3.5 py-3 border-b border-[var(--color-sand)] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-[var(--font-display)] text-sm font-bold text-[var(--color-ink)]">
            Learning Path
          </span>
          <span className="text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
            {visibleLessonCount} {visibleLessonCount === 1 ? 'lesson' : 'lessons'}
          </span>
        </div>

        {/* Compact 3x2 Phase/Track Filter */}
        <div
          role="group"
          aria-label="Filter curriculum by topic or exam track"
          className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[var(--color-cream)] border border-[var(--color-sand-strong)]"
        >
          {TRACK_FILTERS.map((track) => {
            const active = trackFilter === track;
            return (
              <button
                key={track}
                type="button"
                onClick={() => setTrackFilter(track)}
                aria-pressed={active}
                className={`py-1 px-1 rounded-md text-[11px] font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[var(--color-marigold)] text-[var(--color-ink)] border border-[var(--color-ink)] shadow-[0_1px_0_var(--color-ink)]'
                    : 'text-[var(--color-ink-body)] hover:text-[var(--color-ink)] hover:bg-[var(--color-paper)]'
                }`}
              >
                {track}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable 5-Phase / 14-Module Tree */}
      <nav aria-label="Modules and lessons" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {filteredModules.map((mod, idx) => {
          const prevPhase = idx > 0 ? filteredModules[idx - 1].phaseId : null;
          const showPhaseHeader = mod.phaseId !== prevPhase;
          const isOpen =
            trackFilter !== 'All' || (expandedModules[mod.id] ?? mod.id === activeModuleId);
          const modProg = progress.byModule[mod.id] ?? {
            completed: 0,
            total: mod.lessonIds.length,
          };
          const folderColor = ACCENT_DOT_COLORS[mod.accent];
          const phaseBarColor = PHASE_ACCENT_BAR[mod.phaseId];

          return (
            <div key={mod.id} className="select-none">
              {showPhaseHeader && (
                <div
                  className={`flex items-center gap-2 px-2 pb-1 ${
                    idx === 0 ? 'pt-0.5' : 'pt-3.5 mt-1.5 border-t border-[var(--color-sand)]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="w-1.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: phaseBarColor }}
                  />
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--color-ink-muted)] truncate">
                    {mod.phaseLabel}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                aria-expanded={isOpen}
                className={`w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg text-left transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-plum)] ${
                  mod.id === activeModuleId
                    ? 'bg-[var(--color-cream)]/80 hover:bg-[var(--color-cream)]'
                    : 'hover:bg-[var(--color-cream)]'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0" />
                  )}
                  <Folder
                    className="w-4 h-4 shrink-0"
                    style={{ color: folderColor, fill: folderColor, fillOpacity: 0.22 }}
                    aria-hidden="true"
                  />
                  <span className="text-[13px] font-semibold text-[var(--color-ink)] truncate">
                    {mod.index}. {mod.title}
                  </span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[var(--color-ink-muted)] shrink-0">
                  {modProg.completed}/{modProg.total}
                </span>
              </button>

              {isOpen && (
                <ul className="mt-1 ml-4 pl-2.5 border-l border-[var(--color-sand-strong)] space-y-1">
                  {mod.visibleLessonIds.map((lessonId) => {
                    const lesson = lessonMap[lessonId];
                    if (!lesson) return null;
                    const isActive = lesson.id === activeLessonId;
                    const isDone = completedLessonIds.has(lesson.id);

                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => onSelectLesson(lesson.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left text-[13px] transition-all focus-visible:outline-2 focus-visible:outline-[var(--color-plum)] ${
                            isActive
                              ? 'bg-[var(--color-marigold-soft)] text-[var(--color-ink)] font-semibold border-[1.5px] border-[var(--color-ink)] shadow-[0_2px_0_var(--color-ink)]'
                              : 'text-[var(--color-ink-body)] hover:bg-[var(--color-cream)] font-medium border-[1.5px] border-transparent'
                          }`}
                        >
                          {isDone ? (
                            <span
                              className="w-4 h-4 rounded-full bg-[var(--color-confirm-soft)] border border-[var(--color-confirm)] flex items-center justify-center shrink-0"
                              aria-label="Completed"
                            >
                              <Check className="w-2.5 h-2.5 text-[var(--color-confirm)] stroke-[3]" />
                            </span>
                          ) : (
                            <FileText
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isActive
                                  ? 'text-[var(--color-ink)]'
                                  : 'text-[var(--color-ink-muted)]'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate">{lesson.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Progress Summary */}
      <div className="p-3 border-t-[1.5px] border-[var(--color-sand-strong)] bg-[var(--color-paper)]">
        <button
          type="button"
          onClick={() => setShowProgressDetails((v) => !v)}
          aria-expanded={showProgressDetails}
          className="w-full flex items-center justify-between text-xs font-semibold text-[var(--color-ink)] py-1"
        >
          <span>Course Progress</span>
          <span className="font-mono tabular-nums text-[var(--color-ink-body)]">
            {progress.completedLessons} / {progress.totalLessons} ({progress.percent}%)
          </span>
        </button>

        {/* Progress bar — confirmation emerald fill */}
        <div className="mt-2 h-2 w-full rounded-full bg-[var(--color-cream)] border border-[var(--color-sand-strong)] overflow-hidden">
          <div
            className="h-full bg-[var(--color-confirm)] transition-all duration-300"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        {showProgressDetails && (
          <div className="mt-3 pt-2.5 border-t border-[var(--color-sand)] space-y-2.5 max-h-48 overflow-y-auto">
            <ul className="space-y-1.5">
              {modules.map((mod) => {
                const mp = progress.byModule[mod.id] ?? { completed: 0, total: 0 };
                return (
                  <li
                    key={mod.id}
                    className="flex items-center justify-between text-[11px] text-[var(--color-ink-body)]"
                  >
                    <span className="truncate pr-2">
                      {mod.index}. {mod.title}
                    </span>
                    <span className="font-mono tabular-nums shrink-0">
                      {mp.completed}/{mp.total}
                    </span>
                  </li>
                );
              })}
            </ul>
            {onResetProgress && progress.completedLessons > 0 && (
              <button
                type="button"
                onClick={onResetProgress}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-canvas)] text-[11px] font-semibold text-[var(--color-ink-body)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] transition-colors"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Reset Course Progress
              </button>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
