import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Download, RotateCcw, Share2, X } from 'lucide-react';
import type { CourseModule, Lesson } from '../types/course';
import { computeCourseProgress } from '../logic/courseEngine';

export type SidebarFilter = 'All' | 'Foundations' | 'CKA' | 'CKS' | 'Interview' | 'SRE';

interface CourseSidebarProps {
  modules: CourseModule[];
  lessonMap: Record<string, Lesson>;
  activeLessonId: string;
  completedLessonIds: ReadonlySet<string>;
  solvedChallengeCount?: number;
  totalChallengeCount?: number;
  activeFilter: SidebarFilter;
  onChangeFilter: (filter: SidebarFilter) => void;
  onSelectLesson: (lessonId: string) => void;
  onResetProgress: () => void;
  onCloseMobile?: () => void;
}

const FILTER_OPTIONS: SidebarFilter[] = ['All', 'Foundations', 'CKA', 'CKS', 'Interview', 'SRE'];

function matchesFilter(lesson: Lesson, filter: SidebarFilter): boolean {
  switch (filter) {
    case 'Foundations':
      return lesson.level === 'Beginner';
    case 'CKA':
      return lesson.examTag === 'CKA' || lesson.examTag === 'CKA + CKS';
    case 'CKS':
      return lesson.examTag === 'CKS' || lesson.examTag === 'CKA + CKS';
    case 'Interview':
      return Boolean(lesson.interviewTag);
    case 'SRE':
      return (
        lesson.examTag === 'Prod SRE' ||
        lesson.examTag === 'Platform' ||
        lesson.moduleId === 'mod-prod-sre' ||
        lesson.moduleId === 'mod-15-platform'
      );
    case 'All':
    default:
      return true;
  }
}

function ProgressCardSvg({
  completed,
  total,
  pct,
  solvedIncidents,
  totalIncidents,
}: {
  completed: number;
  total: number;
  pct: number;
  solvedIncidents: number;
  totalIncidents: number;
}) {
  const barW = Math.round((pct / 100) * 520);
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="640" height="320" viewBox="0 0 640 320" className="w-full h-auto block">
      <rect width="640" height="320" rx="24" fill="#111116" />
      <rect x="20" y="20" width="600" height="280" rx="18" fill="#181822" stroke="#2D2D3A" />
      <text x="56" y="74" fontFamily="system-ui, sans-serif" fontSize="14" fontWeight="700" fill="#F95738" letterSpacing="2">
        BUILT TO ORCHESTRATE v2.0
      </text>
      <text x="56" y="118" fontFamily="system-ui, sans-serif" fontSize="34" fontWeight="800" fill="#FFFFFF">
        Progress Snapshot
      </text>
      <text x="56" y="160" fontFamily="monospace" fontSize="18" fill="#D4D4E0">
        {completed} / {total} lessons completed ({pct}%)
      </text>
      <rect x="56" y="178" width="520" height="14" rx="7" fill="#2A2A38" />
      <rect x="56" y="178" width={barW} height="14" rx="7" fill="#F95738" />
      <text x="56" y="232" fontFamily="monospace" fontSize="16" fill="#6EE7B7">
        {solvedIncidents} / {totalIncidents} incident labs solved
      </text>
      <text x="56" y="268" fontFamily="system-ui, sans-serif" fontSize="13" fill="#8E8EA0">
        built-to-orchestrate.vercel.app
      </text>
    </svg>
  );
}

export function CourseSidebar({
  modules,
  lessonMap,
  activeLessonId,
  completedLessonIds,
  solvedChallengeCount = 0,
  totalChallengeCount = 15,
  activeFilter,
  onChangeFilter,
  onSelectLesson,
  onResetProgress,
  onCloseMobile,
}: CourseSidebarProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const activeMod = modules.find((m) => m.lessonIds.includes(activeLessonId));
    return new Set(activeMod ? [activeMod.id] : [modules[0]?.id ?? '']);
  });
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    const activeMod = modules.find((m) => m.lessonIds.includes(activeLessonId));
    if (!activeMod) return;
    setExpandedIds((prev) => (prev.has(activeMod.id) ? prev : new Set([...prev, activeMod.id])));
  }, [activeLessonId, modules]);

  useEffect(() => {
    if (!shareOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShareOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shareOpen]);

  const progress = useMemo(
    () => computeCourseProgress(modules, completedLessonIds),
    [modules, completedLessonIds]
  );

  const filteredModules = useMemo(() => {
    return modules
      .map((mod) => ({
        mod,
        lessons: mod.lessonIds
          .map((id) => lessonMap[id])
          .filter((l): l is Lesson => Boolean(l) && matchesFilter(l, activeFilter)),
      }))
      .filter((entry) => entry.lessons.length > 0);
  }, [modules, lessonMap, activeFilter]);

  const toggleMod = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDownloadSvg = () => {
    const barW = Math.round((progress.percent / 100) * 520);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="320" viewBox="0 0 640 320">
  <rect width="640" height="320" rx="24" fill="#111116"/>
  <rect x="20" y="20" width="600" height="280" rx="18" fill="#181822" stroke="#2D2D3A"/>
  <text x="56" y="74" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#F95738" letter-spacing="2">BUILT TO ORCHESTRATE v2.0</text>
  <text x="56" y="118" font-family="system-ui, sans-serif" font-size="34" font-weight="800" fill="#FFFFFF">Progress Snapshot</text>
  <text x="56" y="160" font-family="monospace" font-size="18" fill="#D4D4E0">${progress.completedLessons} / ${progress.totalLessons} lessons completed (${progress.percent}%)</text>
  <rect x="56" y="178" width="520" height="14" rx="7" fill="#2A2A38"/>
  <rect x="56" y="178" width="${barW}" height="14" rx="7" fill="#F95738"/>
  <text x="56" y="232" font-family="monospace" font-size="16" fill="#6EE7B7">${solvedChallengeCount} / ${totalChallengeCount} incident labs solved</text>
  <text x="56" y="268" font-family="system-ui, sans-serif" font-size="13" fill="#8E8EA0">built-to-orchestrate.vercel.app</text>
</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'built-to-orchestrate-progress.svg';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="flex flex-col h-full bg-[var(--surface-card)]">
      {/* Header + Progress Bar */}
      <div className="p-3.5 border-b border-[var(--border-subtle)] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              Curriculum · {modules.length} Modules
            </div>
            <div className="text-[13px] font-bold text-[var(--ink-primary)] tabular-nums">
              {progress.completedLessons} / {progress.totalLessons} Done ({progress.percent}%)
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              aria-label="Share progress card"
              title="Share progress card"
              className="p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)] text-[var(--ink-body)] transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
            {progress.completedLessons > 0 && (
              <button
                type="button"
                onClick={onResetProgress}
                aria-label="Reset progress"
                title="Reset progress"
                className="p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)] text-[var(--ink-muted)] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close sidebar"
                className="lg:hidden p-1.5 rounded-lg border border-[var(--border-subtle)] hover:bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
          <div
            className="h-full bg-[var(--accent-coral)] rounded-full transition-[width] duration-300"
            style={{ width: `${progress.percent}%` }}
          />
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1 pt-0.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = activeFilter === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => onChangeFilter(opt)}
                className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold transition-colors border ${
                  active
                    ? 'bg-[var(--ink-primary)] text-white border-[var(--ink-primary)]'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-muted)] border-transparent hover:text-[var(--ink-primary)]'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Module Tree */}
      <nav aria-label="Course modules" className="flex-1 overflow-y-auto p-2 space-y-1">
        {filteredModules.map(({ mod, lessons }) => {
          const isOpen = activeFilter !== 'All' || expandedIds.has(mod.id);
          const stats = progress.byModule[mod.id] ?? { completed: 0, total: mod.lessonIds.length };

          return (
            <div key={mod.id} className="rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => toggleMod(mod.id)}
                className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left rounded-lg hover:bg-[var(--surface-subtle)] transition-colors"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="text-[10.5px] font-mono font-bold text-[var(--accent-coral)] shrink-0">
                    {mod.index}
                  </span>
                  <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">
                    {mod.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-mono tabular-nums text-[var(--ink-muted)]">
                    {stats.completed}/{stats.total}
                  </span>
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--ink-muted)]" />
                  )}
                </div>
              </button>

              {isOpen && (
                <ul className="pl-2 pr-1 pb-1.5 space-y-0.5">
                  {lessons.map((lesson) => {
                    const isActive = lesson.id === activeLessonId;
                    const done = completedLessonIds.has(lesson.id);
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(lesson.id);
                            onCloseMobile?.();
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left text-[12px] transition-colors ${
                            isActive
                              ? 'bg-[var(--accent-coral-soft)] text-[var(--accent-coral-deep)] font-semibold'
                              : 'text-[var(--ink-body)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
                          }`}
                        >
                          <span className="truncate">{lesson.title}</span>
                          {done && (
                            <Check className="w-3.5 h-3.5 text-[var(--semantic-confirm)] shrink-0" />
                          )}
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

      {/* Share Progress Card Modal */}
      {shareOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share progress card"
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 modal-backdrop-in"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="modal-panel-in w-full max-w-lg rounded-2xl bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--ink-primary)]">
                Share Progress Card
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label="Close share progress dialog"
                className="p-1 rounded-lg hover:bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-[var(--border-subtle)]">
              <ProgressCardSvg
                completed={progress.completedLessons}
                total={progress.totalLessons}
                pct={progress.percent}
                solvedIncidents={solvedChallengeCount}
                totalIncidents={totalChallengeCount}
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="studio-btn h-9 px-3.5 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleDownloadSvg}
                className="studio-btn-primary inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download SVG Card</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
