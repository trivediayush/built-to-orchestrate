import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCourseProgress,
  getAdjacentLesson,
  getCompletedObjectives,
  parseHashRoute,
  resolveStepForPlatform,
  searchCurriculum,
} from './courseEngine';
import type { CourseModule, Lesson, PlatformProfile } from '../types/course';

const sampleLesson: Lesson = {
  id: 'namespaces',
  moduleId: 'mod-1',
  orderInModule: 1,
  title: 'Namespaces & Isolation',
  subtitle: 'How Linux isolates processes without VMs',
  durationMin: 8,
  level: 'Beginner',
  scope: 'container',
  defaultPlatform: 'docker',
  supportedPlatforms: ['docker', 'podman'],
  objectives: ['Understand PID namespace', 'Understand NET namespace'],
  steps: [
    {
      id: 's1',
      shortLabel: 'Host Process',
      category: 'Problem',
      title: 'Shared host tree',
      paragraphs: ['All processes share one PID table.'],
      metrics: [{ label: 'Runtime', value: 'dockerd' }],
      nodes: [
        {
          id: 'daemon',
          label: 'dockerd',
          x: 200,
          y: 200,
          shape: 'hex',
          accent: 'marigold',
        },
      ],
      edges: [],
      completedObjectives: [0],
      runtimeOverrides: {
        podman: {
          nodePatches: {
            daemon: { label: 'conmon', sublabel: 'daemonless' },
          },
          metricsOverride: [{ label: 'Runtime', value: 'podman (rootless)' }],
          runtimeNote: 'Podman spawns conmon directly without a root daemon.',
        },
      },
    },
    {
      id: 's2',
      shortLabel: 'PID NS',
      category: 'Mechanism',
      title: 'Clone with CLONE_NEWPID',
      paragraphs: ['Container sees PID 1.'],
      metrics: [{ label: 'PID', value: '1' }],
      nodes: [],
      edges: [],
      completedObjectives: [1],
    },
  ],
};

const sampleModules: CourseModule[] = [
  { id: 'mod-1', index: '01', title: 'Container Internals', accent: 'marigold', lessonIds: ['namespaces', 'cgroups'] },
];

const samplePlatforms: PlatformProfile[] = [
  {
    id: 'podman',
    name: 'Podman',
    shortName: 'Podman',
    scope: 'container',
    tagline: 'Daemonless rootless OCI engine',
    accent: 'plum',
    architectureSummary: 'Fork/exec model with conmon.',
    controlPlane: 'None (daemonless)',
    backingStore: 'containers/storage',
    containerRuntime: 'crun / runc',
    networking: 'netavark',
    memoryFootprint: '~12 MB idle',
    securityModel: 'Rootless by default',
    bestFor: 'Hardened Linux hosts',
    tradeoffs: 'No native Swarm',
    stackLayers: [],
    traceSteps: [],
  },
];

test('resolveStepForPlatform patches nodes and metrics for Podman without mutating base step', () => {
  const resolved = resolveStepForPlatform(sampleLesson.steps[0], 'podman', samplePlatforms[0]);
  assert.equal(resolved.nodes[0].label, 'conmon');
  assert.equal(resolved.nodes[0].sublabel, 'daemonless');
  assert.equal(resolved.metrics[0].value, 'podman (rootless)');
  assert.match(resolved.runtimeNote ?? '', /daemonless|root daemon/i);
  // Base step remains untouched
  assert.equal(sampleLesson.steps[0].nodes[0].label, 'dockerd');
});

test('getCompletedObjectives accumulates objectives through current step', () => {
  assert.deepEqual([...getCompletedObjectives(sampleLesson, 0)], [0]);
  assert.deepEqual([...getCompletedObjectives(sampleLesson, 1)], [0, 1]);
});

test('computeCourseProgress calculates per-module and total completion accurately', () => {
  const progress = computeCourseProgress(sampleModules, new Set(['namespaces']));
  assert.equal(progress.completedLessons, 1);
  assert.equal(progress.totalLessons, 2);
  assert.equal(progress.percent, 50);
  assert.deepEqual(progress.byModule['mod-1'], { completed: 1, total: 2 });
});

test('parseHashRoute extracts lesson id and clamps 1-based step index', () => {
  assert.deepEqual(parseHashRoute('#/namespaces/2', [sampleLesson]), {
    lessonId: 'namespaces',
    stepIndex: 1,
  });
  assert.deepEqual(parseHashRoute('#/namespaces/99', [sampleLesson]), {
    lessonId: 'namespaces',
    stepIndex: 1,
  });
  assert.deepEqual(parseHashRoute('#/unknown/1', [sampleLesson]), {
    lessonId: 'namespaces',
    stepIndex: 0,
  });
});

test('searchCurriculum ranks matching platforms, lessons, and steps', () => {
  const hits = searchCurriculum('podman', [sampleLesson], samplePlatforms, []);
  assert.equal(hits[0]?.kind, 'platform');
  assert.equal(hits[0]?.platformId, 'podman');

  const stepHits = searchCurriculum('CLONE_NEWPID', [sampleLesson], samplePlatforms, []);
  assert.equal(stepHits.some((h) => h.kind === 'step' && h.stepIndex === 1), true);
});

test('getAdjacentLesson returns null at bounds', () => {
  assert.equal(getAdjacentLesson([sampleLesson], 'namespaces', 'next'), null);
  assert.equal(getAdjacentLesson([sampleLesson], 'namespaces', 'prev'), null);
});
