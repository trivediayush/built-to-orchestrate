import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialLbState, toggleBackendHealth, updateBackendWeight } from './loadBalancerSimulator';
import {
  decayActiveConnections,
  generateLbConfig,
  getConsistentHashRing,
} from './lbConfigGenerator';
import { createInitialCluster } from './clusterSimulator';
import { executeTerminalCommand } from './terminalSimulator';
import { createClusterScenario } from './clusterTransport';

test('generateLbConfig outputs valid NGINX, Envoy, and HAProxy configs synced to algorithm, weights, and down states', () => {
  let state = createInitialLbState('weighted');
  state = updateBackendWeight(state, 'api-1', 4);
  state = toggleBackendHealth(state, 'api-3');

  const nginx = generateLbConfig(state, 'nginx');
  assert.ok(nginx.includes('weight=4'));
  assert.ok(nginx.includes('down;'));
  assert.ok(nginx.includes('upstream api_backend'));

  const envoy = generateLbConfig(state, 'envoy');
  assert.ok(envoy.includes('ROUND_ROBIN'));
  assert.ok(envoy.includes('load_balancing_weight: 4'));
  assert.ok(envoy.includes('UNHEALTHY'));

  const haproxy = generateLbConfig(state, 'haproxy');
  assert.ok(haproxy.includes('balance roundrobin'));
  assert.ok(haproxy.includes('weight 4'));
  assert.ok(haproxy.includes('disabled'));

  const leastState = { ...state, algorithm: 'least-conn' as const };
  assert.ok(generateLbConfig(leastState, 'nginx').includes('least_conn;'));
  assert.ok(generateLbConfig(leastState, 'envoy').includes('LEAST_REQUEST'));
  assert.ok(generateLbConfig(leastState, 'haproxy').includes('balance leastconn'));

  const hashState = { ...state, algorithm: 'consistent-hash' as const };
  assert.ok(generateLbConfig(hashState, 'nginx').includes('consistent;'));
  assert.ok(generateLbConfig(hashState, 'envoy').includes('RING_HASH'));
  assert.ok(generateLbConfig(hashState, 'haproxy').includes('hash-type consistent'));
});

test('getConsistentHashRing places virtual nodes deterministically and remaps cleanly when owner fails', () => {
  const state = createInitialLbState('consistent-hash');
  const ringA = getConsistentHashRing(state.backends, 'user-42', 6);
  assert.equal(ringA.vnodes.length, 24);
  assert.ok(ringA.owner);

  const failed = toggleBackendHealth(state, ringA.owner.id);
  const ringB = getConsistentHashRing(failed.backends, 'user-42', 6);
  assert.ok(ringB.owner);
  assert.notEqual(ringB.owner.id, ringA.owner.id);

  const decayed = decayActiveConnections(state);
  assert.ok(decayed.backends[0].activeConns < state.backends[0].activeConns);
});

test('terminal supports k alias, -o yaml, -n kube-system, deploy/svc, top nodes, rollout, apply, and | grep piping', () => {
  const base = createInitialCluster('k8s', 3);

  const yamlPods = executeTerminalCommand('k get pods -o yaml', base);
  assert.ok(yamlPods.lines.some((l) => l.text.includes('kind: Pod')));

  const kubeSys = executeTerminalCommand('k get pods -n kube-system', base);
  assert.ok(kubeSys.lines.some((l) => l.text.includes('coredns')));

  const deploy = executeTerminalCommand('kubectl get deploy', base);
  assert.ok(deploy.lines.some((l) => l.text.includes('api')));

  const svc = executeTerminalCommand('kubectl get svc', base);
  assert.ok(svc.lines.some((l) => l.text.includes('ClusterIP')));

  const topNodes = executeTerminalCommand('kubectl top nodes', base);
  assert.ok(topNodes.lines.some((l) => l.text.includes('worker-node-01')));

  const piped = executeTerminalCommand('kubectl get nodes | grep worker-node-02', base);
  assert.equal(piped.lines.length, 1);
  assert.ok(piped.lines[0].text.includes('worker-node-02'));

  const applied = executeTerminalCommand('kubectl apply -f api.yaml', base);
  assert.ok(applied.lines.some((l) => l.kind === 'confirm' && l.text.includes('configured')));

  const rolloutStatus = executeTerminalCommand('kubectl rollout status deploy/api', base);
  assert.ok(rolloutStatus.lines.some((l) => l.text.includes('api')));

  const rolloutUndo = executeTerminalCommand('kubectl rollout undo deploy/api', base);
  assert.equal(rolloutUndo.nextState.targetVersion, 'v2');

  const oomScenario = createClusterScenario('oom');
  assert.ok(oomScenario.pods.some((p) => p.phase === 'OOMKilled'));
  assert.equal(oomScenario.autoHealEnabled, false);
});
