import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialCluster,
  getClusterSummary,
  injectPodFault,
  reconcileCluster,
  scaleCluster,
  toggleNodeFailure,
  triggerRollingUpdate,
} from './clusterSimulator';

test('createInitialCluster initializes 3 healthy pods across workers for EKS', () => {
  const state = createInitialCluster('eks', 3);
  assert.equal(state.nodes.length, 3);
  assert.equal(state.pods.length, 3);
  const summary = getClusterSummary(state);
  assert.equal(summary.readyCount, 3);
  assert.equal(summary.alertCount, 0);
});

test('scaleCluster adds new pods and reconcile transitions them to Running', () => {
  let state = createInitialCluster('k8s', 2);
  state = scaleCluster(state, 4);
  assert.equal(state.desiredReplicas, 4);
  assert.equal(state.pods.length, 4);

  // Next reconciliation tick brings ContainerCreating -> Running
  state = reconcileCluster(state);
  assert.equal(getClusterSummary(state).readyCount, 4);
});

test('injectPodFault sets OOMKilled alert and reconcileCluster heals it automatically', () => {
  let state = createInitialCluster('k3s', 3);
  state = injectPodFault(state, 'OOMKilled');
  assert.equal(getClusterSummary(state).alertCount, 1);
  assert.equal(state.events[0]?.type, 'Warning');
  assert.equal(state.events[0]?.reason, 'OOMKilled');

  // Tick 1: controller recreates pod -> ContainerCreating
  state = reconcileCluster(state);
  assert.equal(getClusterSummary(state).alertCount, 0);

  // Tick 2: ContainerCreating -> Running
  state = reconcileCluster(state);
  assert.equal(getClusterSummary(state).readyCount, 3);
});

test('toggleNodeFailure evicts pods and reschedules them onto remaining healthy node', () => {
  let state = createInitialCluster('aks', 4);
  const worker1 = state.nodes.find((n) => n.role === 'worker')!;
  state = toggleNodeFailure(state, worker1.id);
  assert.equal(state.pods.some((p) => p.phase === 'Pending'), true);

  state = reconcileCluster(state);
  state = reconcileCluster(state);
  assert.equal(state.pods.every((p) => p.nodeId !== worker1.id && p.phase === 'Running'), true);
});

test('triggerRollingUpdate maintains zero downtime (maxSurge=1, maxUnavailable=0) at every tick', () => {
  let state = createInitialCluster('kind', 3);
  state = triggerRollingUpdate(state);
  assert.equal(state.targetVersion, 'v2');

  // Immediately after starting rollout: surge pod v2 created while ALL 3 v1 pods stay Ready!
  assert.equal(state.pods.length, 4, 'maxSurge=1 should temporarily run 4 pods for desired=3');
  assert.ok(
    getClusterSummary(state).readyCount >= 3,
    `readyCount dropped below desiredReplicas on surge start: ${getClusterSummary(state).readyCount}`
  );
  assert.equal(state.pods.some((p) => p.version === 'v2' && p.phase === 'ContainerCreating'), true);

  let sawSurge = false;
  for (let i = 0; i < 8; i++) {
    state = reconcileCluster(state);
    const summary = getClusterSummary(state);
    assert.ok(
      summary.readyCount >= 3,
      `Tick ${i + 1}: readyCount (${summary.readyCount}) dipped below desiredReplicas (3)!`
    );
    assert.ok(
      state.pods.length <= 4,
      `Tick ${i + 1}: pod count (${state.pods.length}) exceeded desiredReplicas + maxSurge (4)!`
    );
    if (state.pods.length === 4) sawSurge = true;
  }

  assert.equal(sawSurge, true);
  assert.equal(state.pods.length, 3);
  assert.equal(state.pods.every((p) => p.version === 'v2' && p.phase === 'Running' && p.ready), true);

  // Reverse rollout v2 -> v1 also keeps zero downtime
  state = triggerRollingUpdate(state);
  assert.equal(state.targetVersion, 'v1');
  for (let i = 0; i < 8; i++) {
    state = reconcileCluster(state);
    assert.ok(getClusterSummary(state).readyCount >= 3);
  }
  assert.equal(state.pods.length, 3);
  assert.equal(state.pods.every((p) => p.version === 'v1' && p.phase === 'Running' && p.ready), true);
});

