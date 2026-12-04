import type {
  CheatsheetGroup,
  CourseModule,
  Lesson,
  LessonStep,
  PlatformId,
  PlatformProfile,
  SceneNode,
  StageMetric,
} from '../types/course';

export interface ResolvedStepScene {
  nodes: SceneNode[];
  metrics: StageMetric[];
  runtimeNote: string | null;
}

export interface SearchHit {
  id: string;
  kind: 'lesson' | 'step' | 'platform' | 'command';
  title: string;
  subtitle: string;
  lessonId?: string;
  stepIndex?: number;
  platformId?: PlatformId;
  cheatsheetId?: string;
}

/**
 * Applies platform-specific overrides (Docker vs Podman vs containerd, K8s vs K3s vs kind vs EKS vs AKS)
 * onto a lesson step's base isometric scene graph without mutating the source definition.
 */
export function resolveStepForPlatform(
  step: LessonStep,
  platformId: PlatformId,
  platformProfile?: PlatformProfile
): ResolvedStepScene {
  const override = step.runtimeOverrides?.[platformId];
  const nodes: SceneNode[] = step.nodes.map((node) => {
    const patch = override?.nodePatches?.[node.id];
    if (!patch) {
      return { ...node };
    }
    return {
      ...node,
      ...patch,
    };
  });

  const metrics: StageMetric[] = override?.metricsOverride
    ? override.metricsOverride.map((m) => ({ ...m }))
    : step.metrics.map((m) => ({ ...m }));

  const runtimeNote =
    override?.runtimeNote ??
    (platformProfile
      ? `${platformProfile.name}: ${platformProfile.architectureSummary}`
      : null);

  return {
    nodes,
    metrics,
    runtimeNote,
  };
}

/**
 * Computes which learning objectives are achieved up to and including the current step index.
 */
export function getCompletedObjectives(
  lesson: Lesson,
  currentStepIndex: number
): Set<number> {
  const completed = new Set<number>();
  const clamped = Math.max(0, Math.min(currentStepIndex, lesson.steps.length - 1));
  for (let i = 0; i <= clamped; i++) {
    for (const objIdx of lesson.steps[i].completedObjectives) {
      if (objIdx >= 0 && objIdx < lesson.objectives.length) {
        completed.add(objIdx);
      }
    }
  }
  return completed;
}

/**
 * Computes progress summary per module and overall across the entire course.
 */
export function computeCourseProgress(
  modules: CourseModule[],
  completedLessonIds: ReadonlySet<string>
): {
  totalLessons: number;
  completedLessons: number;
  percent: number;
  byModule: Record<string, { completed: number; total: number }>;
} {
  let totalLessons = 0;
  let completedLessons = 0;
  const byModule: Record<string, { completed: number; total: number }> = {};

  for (const mod of modules) {
    const total = mod.lessonIds.length;
    const completed = mod.lessonIds.filter((id) => completedLessonIds.has(id)).length;
    byModule[mod.id] = { completed, total };
    totalLessons += total;
    completedLessons += completed;
  }

  const percent = totalLessons === 0 ? 0 : Math.round((completedLessons / totalLessons) * 100);
  return { totalLessons, completedLessons, percent, byModule };
}

/**
 * Returns the next lesson in curriculum order, or null if on the last lesson.
 */
export function getAdjacentLesson(
  lessons: Lesson[],
  currentLessonId: string,
  direction: 'next' | 'prev'
): Lesson | null {
  const idx = lessons.findIndex((l) => l.id === currentLessonId);
  if (idx === -1) return null;
  const targetIdx = direction === 'next' ? idx + 1 : idx - 1;
  return lessons[targetIdx] ?? null;
}

/**
 * Parses URL hash routes like `#/namespaces-isolation/3` into a safe lessonId + 0-based stepIndex.
 */
export function parseHashRoute(
  hash: string,
  lessons: Lesson[]
): { lessonId: string; stepIndex: number } {
  const fallbackLesson = lessons[0];
  if (!fallbackLesson) {
    return { lessonId: '', stepIndex: 0 };
  }

  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned) {
    return { lessonId: fallbackLesson.id, stepIndex: 0 };
  }

  const [rawLessonId, rawStepNum] = cleaned.split('/');
  const matched = lessons.find((l) => l.id === rawLessonId);
  if (!matched) {
    return { lessonId: fallbackLesson.id, stepIndex: 0 };
  }

  const parsedNum = Number.parseInt(rawStepNum ?? '1', 10);
  const stepIndex = Number.isNaN(parsedNum)
    ? 0
    : Math.max(0, Math.min(parsedNum - 1, matched.steps.length - 1));

  return { lessonId: matched.id, stepIndex };
}

/**
 * Searches across lessons, steps, platforms, and cheatsheets with simple deterministic ranking.
 */
export function searchCurriculum(
  query: string,
  lessons: Lesson[],
  platforms: PlatformProfile[],
  cheatsheets: CheatsheetGroup[],
  limit = 16
): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return lessons.slice(0, 6).map((l) => ({
      id: `lesson:${l.id}`,
      kind: 'lesson',
      title: l.title,
      subtitle: l.subtitle,
      lessonId: l.id,
      stepIndex: 0,
    }));
  }

  const scored: Array<{ score: number; hit: SearchHit }> = [];

  for (const p of platforms) {
    const hay = `${p.name} ${p.shortName} ${p.tagline} ${p.controlPlane} ${p.backingStore} ${p.networking}`.toLowerCase();
    if (hay.includes(q)) {
      const score = p.name.toLowerCase().startsWith(q) || p.shortName.toLowerCase() === q ? 100 : 70;
      scored.push({
        score,
        hit: {
          id: `platform:${p.id}`,
          kind: 'platform',
          title: `${p.name} Architecture`,
          subtitle: p.tagline,
          platformId: p.id,
        },
      });
    }
  }

  for (const lesson of lessons) {
    const lessonHay = `${lesson.title} ${lesson.subtitle} ${lesson.objectives.join(' ')}`.toLowerCase();
    if (lessonHay.includes(q)) {
      const score = lesson.title.toLowerCase().includes(q) ? 95 : 65;
      scored.push({
        score,
        hit: {
          id: `lesson:${lesson.id}`,
          kind: 'lesson',
          title: lesson.title,
          subtitle: lesson.subtitle,
          lessonId: lesson.id,
          stepIndex: 0,
        },
      });
    }

    lesson.steps.forEach((step, idx) => {
      const stepHay = `${step.title} ${step.shortLabel} ${step.paragraphs.join(' ')} ${step.codeSnippet ?? ''}`.toLowerCase();
      if (stepHay.includes(q)) {
        const score = step.title.toLowerCase().includes(q) ? 80 : 50;
        scored.push({
          score,
          hit: {
            id: `step:${lesson.id}:${idx}`,
            kind: 'step',
            title: `${step.title}`,
            subtitle: `${lesson.title} · Step ${idx + 1}`,
            lessonId: lesson.id,
            stepIndex: idx,
          },
        });
      }
    });
  }

  for (const sheet of cheatsheets) {
    for (const c of sheet.commands) {
      const hay = `${c.cmd} ${c.purpose} ${sheet.title}`.toLowerCase();
      if (hay.includes(q)) {
        scored.push({
          score: 55,
          hit: {
            id: `cmd:${sheet.id}:${c.cmd}`,
            kind: 'command',
            title: c.cmd,
            subtitle: `${sheet.title} · ${c.purpose}`,
            cheatsheetId: sheet.id,
          },
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((item) => item.hit);
}
