import type {
  Lesson,
  LessonStep,
  PlatformId,
  RuntimeOverride,
  SceneEdge,
  SceneNode,
  StageMetric,
} from '../types/course';

export interface LinearStepDelta {
  id: string;
  shortLabel: string;
  category: LessonStep['category'];
  title: string;
  paragraphs: string[];
  codeSnippet?: string;
  keyIdea?: string;
  whatChanged?: string[];
  underTheHood?: string;
  productionGotcha?: string;
  verifyCommand?: string;
  metrics: StageMetric[];
  /** New nodes introduced in this step (previous nodes stay anchored in place!) */
  addNodes?: SceneNode[];
  /** Smooth in-place updates to existing nodes without removing or recreating them */
  updateNodes?: Record<string, Partial<SceneNode>>;
  /** Optional node IDs gracefully removed in this step (e.g. drained/evicted pods) */
  removeNodeIds?: string[];
  /** New connections drawn smoothly between existing and newly added nodes */
  addEdges?: SceneEdge[];
  /** Smooth in-place updates to existing edges */
  updateEdges?: Record<string, Partial<SceneEdge>>;
  /** Optional edge IDs removed in this step */
  removeEdgeIds?: string[];
  completedObjectives: number[];
  runtimeOverrides?: Partial<Record<PlatformId, RuntimeOverride>>;
}

/**
 * Builds a strictly linear, cumulative sequence of LessonSteps.
 * Every step preserves prior nodes and edges in place, applying only incremental
 * additions, smooth in-place status/label updates, or deliberate removals.
 */
export function buildLinearSteps(deltas: LinearStepDelta[]): LessonStep[] {
  let activeNodes: SceneNode[] = [];
  let activeEdges: SceneEdge[] = [];

  return deltas.map((delta) => {
    const removedSet = new Set(delta.removeNodeIds ?? []);
    if (removedSet.size > 0) {
      activeNodes = activeNodes.filter((n) => !removedSet.has(n.id));
      activeEdges = activeEdges.filter(
        (e) => !removedSet.has(e.from) && !removedSet.has(e.to)
      );
    }

    const updatedNodes: SceneNode[] = activeNodes.map((node) => {
      const patch = delta.updateNodes?.[node.id];
      return {
        ...node,
        highlighted: false,
        ...(patch ?? {}),
      };
    });

    const existingIds = new Set(updatedNodes.map((n) => n.id));
    for (const nextNode of delta.addNodes ?? []) {
      if (!existingIds.has(nextNode.id)) {
        updatedNodes.push({ ...nextNode });
        existingIds.add(nextNode.id);
      }
    }

    const removedEdgeSet = new Set(delta.removeEdgeIds ?? []);
    const updatedEdges = activeEdges
      .filter((e) => !removedEdgeSet.has(e.id))
      .map((edge) => {
        const patch = delta.updateEdges?.[edge.id];
        return patch ? { ...edge, ...patch } : { ...edge };
      });

    const existingEdgeIds = new Set(updatedEdges.map((e) => e.id));
    for (const nextEdge of delta.addEdges ?? []) {
      if (!existingEdgeIds.has(nextEdge.id)) {
        updatedEdges.push({ ...nextEdge });
        existingEdgeIds.add(nextEdge.id);
      }
    }

    activeNodes = updatedNodes;
    activeEdges = updatedEdges;

    return {
      id: delta.id,
      shortLabel: delta.shortLabel,
      category: delta.category,
      title: delta.title,
      paragraphs: delta.paragraphs,
      codeSnippet: delta.codeSnippet,
      keyIdea: delta.keyIdea,
      whatChanged: delta.whatChanged,
      underTheHood: delta.underTheHood,
      productionGotcha: delta.productionGotcha,
      verifyCommand: delta.verifyCommand,
      metrics: delta.metrics,
      nodes: activeNodes.map((n) => ({ ...n })),
      edges: activeEdges.map((e) => ({ ...e })),
      completedObjectives: delta.completedObjectives,
      runtimeOverrides: delta.runtimeOverrides,
    };
  });
}

export interface LinearityReport {
  valid: boolean;
  errors: string[];
}

/**
 * Validates that every lesson has linear node continuity across consecutive steps
 * and that every edge references nodes present in that step.
 */
export function validateCurriculumLinearity(lessons: Lesson[]): LinearityReport {
  const errors: string[] = [];

  for (const lesson of lessons) {
    if (lesson.steps.length < 5) {
      errors.push(`Lesson "${lesson.id}" has only ${lesson.steps.length} steps (expected >= 5).`);
    }

    for (let i = 0; i < lesson.steps.length; i++) {
      const step = lesson.steps[i];
      const nodeIds = new Set(step.nodes.map((n) => n.id));

      for (const edge of step.edges) {
        if (!nodeIds.has(edge.from) || !nodeIds.has(edge.to)) {
          errors.push(
            `Lesson "${lesson.id}" step ${i + 1} (${step.id}): edge "${edge.id}" references missing node (${edge.from} -> ${edge.to}).`
          );
        }
      }

      if (i > 0) {
        const prevIds = new Set(lesson.steps[i - 1].nodes.map((n) => n.id));
        const sharedCount = [...nodeIds].filter((id) => prevIds.has(id)).length;
        if (sharedCount === 0) {
          errors.push(
            `Lesson "${lesson.id}" step ${i + 1} (${step.id}) replaced all nodes instead of progressing linearly.`
          );
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
