import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCourseProgress,
  getAdjacentLesson,
  getCompletedObjectives,
  lessonHasRuntimeOverrides,
  parseCompareSlug,
  parseHashRoute,
  resolveStepForPlatform,
  searchCurriculum,
} from './courseEngine';
import { calculateK8sQos, calculatePodCidrCapacity } from '../data/runbooks';
import { validateCurriculumLinearity } from './linearScene';
import { ALL_LESSONS, COURSE_MODULES, LESSON_MAP } from '../data/courseCatalog';
import { CHEATSHEET_GROUPS, QUIZ_QUESTIONS } from '../data/cheatsheets';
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
  {
    id: 'mod-1',
    index: '01',
    title: 'Container Internals',
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
    accent: 'marigold',
    lessonIds: ['namespaces', 'cgroups'],
  },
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

test('full Built to Orchestrate v2.0 curriculum registers all 15 sequential modules and 70 mapped lessons across 4 ordered sections', () => {
  assert.equal(COURSE_MODULES.length, 15);
  assert.equal(ALL_LESSONS.length, 70);
  assert.equal(Object.keys(LESSON_MAP).length, 70);
  assert.equal(ALL_LESSONS[0].id, 'linux-kernel-syscalls');
  assert.ok(LESSON_MAP['ebpf-internals-xdp-tc']);
  assert.ok(LESSON_MAP['crds-operators-reconcile']);
  assert.ok(LESSON_MAP['gpu-scheduling-dra-ai-workloads']);

  const seenSections: string[] = [];
  for (const mod of COURSE_MODULES) {
    assert.ok(mod.sectionId);
    assert.ok(mod.sectionLabel);
    if (seenSections[seenSections.length - 1] !== mod.sectionId) {
      seenSections.push(mod.sectionId);
    }
    for (const id of mod.lessonIds) {
      assert.ok(LESSON_MAP[id], `Expected lesson "${id}" in module "${mod.id}" to exist in LESSON_MAP`);
      assert.equal(LESSON_MAP[id].moduleId, mod.id);
    }
  }
  assert.deepEqual(seenSections, ['linux', 'networking', 'kubernetes', 'security']);
});

test('all 70 lessons pass strict linear node continuity and valid edge validation', () => {
  const report = validateCurriculumLinearity(ALL_LESSONS);
  assert.equal(report.valid, true, `Linearity errors:\n${report.errors.join('\n')}`);
  assert.equal(report.errors.length, 0);
});

test('lessonHasRuntimeOverrides and parseCompareSlug behave accurately', () => {
  assert.equal(lessonHasRuntimeOverrides(sampleLesson), true);
  assert.equal(
    lessonHasRuntimeOverrides({
      ...sampleLesson,
      steps: [sampleLesson.steps[1]],
    }),
    false
  );
  const valid = new Set(['docker', 'podman', 'k8s', 'k3s']);
  assert.deepEqual(parseCompareSlug('docker-vs-podman', valid), { left: 'docker', right: 'podman' });
  assert.deepEqual(parseCompareSlug('k8s-vs-k3s', valid), { left: 'k8s', right: 'k3s' });
  assert.deepEqual(parseCompareSlug('unknown', valid), { left: 'docker', right: 'podman' });
});

test('QoS and Pod-CIDR runbook calculators compute accurate values', () => {
  assert.equal(calculateK8sQos({ reqCpu: '', reqMem: '', limCpu: '', limMem: '' }).qosClass, 'BestEffort');
  assert.equal(calculateK8sQos({ reqCpu: '500', reqMem: '512', limCpu: '500', limMem: '512' }).qosClass, 'Guaranteed');
  assert.equal(calculateK8sQos({ reqCpu: '250', reqMem: '512', limCpu: '500', limMem: '512' }).qosClass, 'Burstable');
  const slash24 = calculatePodCidrCapacity(24);
  assert.equal(slash24.totalIps, 256);
  assert.equal(slash24.usablePodIps, 254);
  assert.equal(slash24.recommendedMaxPods, 127);
  assert.equal(slash24.nodesInSlash16, 256);
});

test('pod-scaling-replicasets progresses linearly (Pod 1 -> Pod 2 -> Pod 3 -> graceful drain)', () => {
  const lesson = LESSON_MAP['pod-scaling-replicasets'];
  assert.ok(lesson);
  assert.equal(lesson.steps.length, 6);

  const ids = (idx: number) => new Set(lesson.steps[idx].nodes.map((n) => n.id));
  assert.equal(ids(0).has('pod1'), true);
  assert.equal(ids(0).has('pod2'), false);

  assert.equal(ids(1).has('pod1'), true);
  assert.equal(ids(1).has('pod2'), true);

  // Step 3 wires pod2 into svc
  assert.equal(
    lesson.steps[2].edges.some((e) => e.from === 'svc' && e.to === 'pod2'),
    true
  );

  // Step 4 adds pod3 beside pod1 & pod2
  assert.equal(ids(3).has('pod1'), true);
  assert.equal(ids(3).has('pod2'), true);
  assert.equal(ids(3).has('pod3'), true);

  // Step 6 removes drained pod3 while pod1 & pod2 remain anchored
  assert.equal(ids(5).has('pod1'), true);
  assert.equal(ids(5).has('pod2'), true);
  assert.equal(ids(5).has('pod3'), false);
});

test('cheatsheets & full-stack scenario quiz are populated and valid', () => {
  assert.ok(CHEATSHEET_GROUPS.length >= 7);
  assert.equal(QUIZ_QUESTIONS.length, 15);
  for (const q of QUIZ_QUESTIONS) {
    assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
  }
});
