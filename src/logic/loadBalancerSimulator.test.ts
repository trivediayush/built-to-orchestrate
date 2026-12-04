import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialLbState,
  dispatchLbBurst,
  dispatchLbRequest,
  drainActiveConnections,
  setLbAlgorithm,
  toggleBackendHealth,
  updateBackendWeight,
} from './loadBalancerSimulator';

test('round-robin distributes requests evenly across all healthy backends', () => {
  let state = createInitialLbState('round-robin');
  state = dispatchLbBurst(state, 8);
  assert.equal(state.totalDispatched, 8);
  assert.equal(state.totalErrors, 0);
  for (const b of state.backends) {
    assert.equal(b.totalHandled, 2);
  }
});

test('smooth weighted round-robin matches exact configured weight ratios (3:2:1:2)', () => {
  let state = createInitialLbState('weighted');
  // Sum of weights = 3 + 2 + 1 + 2 = 8
  state = dispatchLbBurst(state, 8);
  const handled = state.backends.map((b) => b.totalHandled);
  assert.deepEqual(handled, [3, 2, 1, 2]);
});

test('least-connections routes every request to the healthy backend with fewest open connections', () => {
  let state = createInitialLbState('least-conn');
  // Initial activeConns: api-1 (2), api-2 (5), api-3 (1), api-4 (4)
  state = dispatchLbRequest(state);
  assert.equal(state.lastSelectedId, 'api-3'); // had 1 active conn -> now 2

  state = dispatchLbRequest(state);
  // api-1 has 2 (weight 3), api-3 has 2 (weight 1) -> tie breaks to higher weight api-1
  assert.equal(state.lastSelectedId, 'api-1');
});

test('consistent-hash pins identical keys to the exact same healthy backend', () => {
  let state = createInitialLbState('consistent-hash');
  state = dispatchLbRequest(state, 'user-42');
  const firstTarget = state.lastSelectedId;
  assert.ok(firstTarget);

  for (let i = 0; i < 5; i++) {
    state = dispatchLbRequest(state, 'user-42');
    assert.equal(state.lastSelectedId, firstTarget);
  }
});

test('failover skips unhealthy backends and returns 503 only when all backends are offline', () => {
  let state = createInitialLbState('round-robin');
  state = toggleBackendHealth(state, 'api-2');
  state = dispatchLbBurst(state, 6);

  const api2 = state.backends.find((b) => b.id === 'api-2');
  assert.equal(api2?.healthy, false);
  assert.equal(api2?.totalHandled, 0);

  // Take remaining backends offline -> next dispatch returns 503
  state = toggleBackendHealth(state, 'api-1');
  state = toggleBackendHealth(state, 'api-3');
  state = toggleBackendHealth(state, 'api-4');
  state = dispatchLbRequest(state);
  assert.equal(state.totalErrors, 1);
  assert.equal(state.events[0]?.status, 503);
});

test('drainActiveConnections, updateBackendWeight, and setLbAlgorithm preserve valid bounds', () => {
  let state = createInitialLbState('round-robin');
  state = updateBackendWeight(state, 'api-3', 99);
  assert.equal(state.backends.find((b) => b.id === 'api-3')?.weight, 5);

  state = drainActiveConnections(state);
  assert.equal(state.backends.every((b) => b.activeConns >= 0), true);

  state = setLbAlgorithm(state, 'least-conn');
  assert.equal(state.algorithm, 'least-conn');
});
