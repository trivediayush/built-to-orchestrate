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

test('triggerRollingUpdate progressively updates pods from v1 to v2', () => {
  let state = createInitialCluster('kind', 2);
  state = triggerRollingUpdate(state);
  assert.equal(state.targetVersion, 'v2');

  // Advance enough reconciliation ticks for all pods to become v2 Running
  for (let i = 0; i < 6; i++) {
    state = reconcileCluster(state);
  }
  assert.equal(state.pods.every((p) => p.version === 'v2' && p.phase === 'Running'), true);
});
