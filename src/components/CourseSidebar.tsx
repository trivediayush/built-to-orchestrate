import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Folder, FileText } from 'lucide-react';
import type { CourseModule, Lesson, NodeAccent } from '../types/course';
import { computeCourseProgress } from '../logic/courseEngine';

interface CourseSidebarProps {
  modules: CourseModule[];
  lessonMap: Record<string, Lesson>;
  activeLessonId: string;
  completedLessonIds: ReadonlySet<string>;
  onSelectLesson: (lessonId: string) => void;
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

export function CourseSidebar({
  modules,
  lessonMap,
  activeLessonId,
  completedLessonIds,
  onSelectLesson,
  className = '',
}: CourseSidebarProps) {
  const activeModuleId = lessonMap[activeLessonId]?.moduleId ?? modules[0]?.id;
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const m of modules) {
      initial[m.id] = m.id === activeModuleId || m.index === '01' || m.index === '03';
    }
    return initial;
  });
  const [showProgressDetails, setShowProgressDetails] = useState(false);

  const progress = computeCourseProgress(modules, completedLessonIds);

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({ ...prev, [modId]: !prev[modId] }));
  };

  return (
    <aside
      aria-label="Course curriculum"
      className={`flex flex-col h-full bg-[var(--color-canvas)] border-r-[1.5px] border-[var(--color-sand-strong)] ${className}`}
    >
      {/* Header */}
      <div className="px-4 py-3.5 border-b border-[var(--color-sand)] flex items-center justify-between">
        <span className="font-[var(--font-display)] text-sm font-bold text-[var(--color-ink)]">
          Curriculum
        </span>
        <span className="text-xs font-mono tabular-nums text-[var(--color-ink-muted)]">
          {progress.totalLessons} lessons
        </span>
      </div>

      {/* Scrollable Module Tree */}
      <nav aria-label="Modules and lessons" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1.5">
        {modules.map((mod) => {
          const isOpen = expandedModules[mod.id] ?? mod.id === activeModuleId;
          const modProg = progress.byModule[mod.id] ?? { completed: 0, total: mod.lessonIds.length };
          const folderColor = ACCENT_DOT_COLORS[mod.accent];

          return (
            <div key={mod.id} className="select-none">
              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                aria-expanded={isOpen}
                className="w-full flex items-center justify-between gap-2 px-2 py-2 rounded-lg text-left hover:bg-[var(--color-cream)] transition-colors focus-visible:outline-2 focus-visible:outline-[var(--color-plum)]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--color-ink-muted)] shrink-0" />
                  )}
                  <Folder
                    className="w-4 h-4 shrink-0"
                    style={{ color: folderColor, fill: folderColor, fillOpacity: 0.2 }}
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
                                isActive ? 'text-[var(--color-ink)]' : 'text-[var(--color-ink-muted)]'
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
          <ul className="mt-3 pt-2.5 border-t border-[var(--color-sand)] space-y-1.5">
            {modules.map((mod) => {
              const mp = progress.byModule[mod.id] ?? { completed: 0, total: 0 };
              return (
                <li
                  key={mod.id}
                  className="flex items-center justify-between text-[11px] text-[var(--color-ink-body)]"
                >
                  <span className="truncate pr-2">{mod.title}</span>
                  <span className="font-mono tabular-nums shrink-0">
                    {mp.completed}/{mp.total}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
