import { memo, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Folder,
  FileText,
  RotateCcw,
} from 'lucide-react';
import type {
  CourseModule,
  CurriculumSectionId,
  Lesson,
  NodeAccent,
} from '../types/course';
import { computeCourseProgress } from '../logic/courseEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { SECTION_HINTS, SECTION_LABELS, UI_TEXT } from '../i18n/translations';

const SECTION_ACCENT_BAR: Record<CurriculumSectionId, string> = {
  linux: '#F59E0B',
  networking: '#EA6A1F',
  kubernetes: '#BE1872',
  security: '#7C3AED',
};

interface CourseSidebarProps {
  modules: CourseModule[];
  lessonMap: Record<string, Lesson>;
  activeLessonId: string;
  completedLessonIds: ReadonlySet<string>;
  onSelectLesson: (lessonId: string) => void;
  onResetProgress?: () => void;
  hideHeader?: boolean;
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

export const CourseSidebar = memo(function CourseSidebar({
  modules,
  lessonMap,
  activeLessonId,
  completedLessonIds,
  onSelectLesson,
  onResetProgress,
  hideHeader = false,
  className = '',
}: CourseSidebarProps) {
  const { t, getModuleTitle, getLessonTitle } = useLanguage();
  const activeModuleId = lessonMap[activeLessonId]?.moduleId ?? modules[0]?.id;
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const m of modules) {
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

  const progress = useMemo(
    () => computeCourseProgress(modules, completedLessonIds),
    [modules, completedLessonIds]
  );

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  return (
    <aside
      aria-label="Course curriculum"
      className={`flex flex-col h-full bg-[var(--color-canvas)] border-r-[1.5px] border-[var(--color-sand-strong)] ${className}`}
    >
      {/* Clean Linear Path Header */}
      {!hideHeader && (
        <div className="px-3.5 py-3 border-b border-[var(--color-sand)] flex items-center justify-between">
          <div>
            <span className="font-[var(--font-display)] text-sm font-bold text-[var(--color-ink)] block">
              {t(UI_TEXT.sidebar.curriculum)}
            </span>
            <span className="text-[11px] text-[var(--color-ink-muted)]">
              {t(UI_TEXT.sidebar.levelSpan)}
            </span>
          </div>
          <span className="text-xs font-mono tabular-nums font-semibold text-[var(--color-ink-body)]">
            {progress.totalLessons} {t(UI_TEXT.sidebar.lessonsCount)}
          </span>
        </div>
      )}

      {/* Strictly Linear 4-Section Tree */}
      <nav
        aria-label="Modules and lessons"
        className="flex-1 overflow-y-auto overscroll-contain stable-scroll px-2.5 py-3 space-y-1"
      >
        {modules.map((mod, idx) => {
          const prevSection = idx > 0 ? modules[idx - 1].sectionId : null;
          const showSectionHeader = mod.sectionId !== prevSection;
          const isOpen = expandedModules[mod.id] ?? mod.id === activeModuleId;
          const modProg = progress.byModule[mod.id] ?? {
            completed: 0,
            total: mod.lessonIds.length,
          };
          const folderColor = ACCENT_DOT_COLORS[mod.accent];
          const sectionBarColor = SECTION_ACCENT_BAR[mod.sectionId];

          return (
            <div key={mod.id} className="select-none">
              {showSectionHeader && (
                <div
                  className={`flex items-center justify-between gap-2 px-2 pb-1 ${
                    idx === 0 ? 'pt-0.5' : 'pt-3.5 mt-1.5 border-t border-[var(--color-sand)]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: sectionBarColor }}
                    />
                    <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--color-ink)] truncate">
                      {t(SECTION_LABELS[mod.sectionId])}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-[var(--color-ink-muted)] shrink-0">
                    {t(SECTION_HINTS[mod.sectionId])}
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
                  <ChevronRight
                    className={`w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isOpen ? 'rotate-90' : 'rotate-0'
                    }`}
                  />
                  <Folder
                    className="w-4 h-4 shrink-0"
                    style={{ color: folderColor, fill: folderColor, fillOpacity: 0.22 }}
                    aria-hidden="true"
                  />
                  <span className="text-[13px] font-semibold text-[var(--color-ink)] truncate">
                    {mod.index}. {getModuleTitle(mod)}
                  </span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-[var(--color-ink-muted)] shrink-0">
                  {modProg.completed}/{modProg.total}
                </span>
              </button>

              <div className="accordion-grid" data-open={isOpen ? 'true' : 'false'}>
                <div className="accordion-inner">
                  <ul className="mt-1 ml-4 pl-2.5 border-l border-[var(--color-sand-strong)] space-y-1 pb-0.5">
                    {mod.lessonIds.map((lessonId) => {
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
                            tabIndex={isOpen ? 0 : -1}
                            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-[13px] font-semibold border-[1.5px] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-plum)] ${
                              isActive
                                ? 'bg-[var(--color-marigold-soft)] text-[var(--color-ink)] border-[var(--color-btn-border)] shadow-[0_2px_0_var(--color-btn-shadow)]'
                                : 'text-[var(--color-ink-body)] hover:bg-[var(--color-cream)] border-transparent'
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
                            <span className="truncate">{getLessonTitle(lesson)}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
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
          <span>{t(UI_TEXT.sidebar.courseProgress)}</span>
          <span className="font-mono tabular-nums text-[var(--color-ink-body)]">
            {progress.completedLessons} / {progress.totalLessons} ({progress.percent}%)
          </span>
        </button>

        <div className="mt-2 h-2 w-full rounded-full bg-[var(--color-cream)] border border-[var(--color-sand-strong)] overflow-hidden">
          <div
            className="h-full bg-[var(--color-confirm)] transition-[width] duration-300 ease-out"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        <div className="accordion-grid" data-open={showProgressDetails ? 'true' : 'false'}>
          <div className="accordion-inner">
            <div className="mt-3 pt-2.5 border-t border-[var(--color-sand)] space-y-2.5 max-h-48 overflow-y-auto overscroll-contain stable-scroll">
              <ul className="space-y-1.5">
                {modules.map((mod) => {
                  const mp = progress.byModule[mod.id] ?? { completed: 0, total: 0 };
                  return (
                    <li
                      key={mod.id}
                      className="flex items-center justify-between text-[11px] text-[var(--color-ink-body)]"
                    >
                      <span className="truncate pr-2">
                        {mod.index}. {getModuleTitle(mod)}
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
                  tabIndex={showProgressDetails ? 0 : -1}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--color-sand-strong)] bg-[var(--color-canvas)] text-[11px] font-semibold text-[var(--color-ink-body)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)] transition-colors"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  {t(UI_TEXT.sidebar.resetProgress)}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
});
