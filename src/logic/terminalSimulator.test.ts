import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialCluster, injectPodFault } from './clusterSimulator';
import { autocompleteTerminalInput, executeTerminalCommand } from './terminalSimulator';

test('kubectl get pods, nodes, events, and top pods return structured output', () => {
  const cluster = createInitialCluster('k8s', 3);

  const podsRes = executeTerminalCommand('kubectl get pods -o wide', cluster);
  assert.ok(podsRes.lines.length >= 4);
  assert.ok(podsRes.lines[0].text.includes('NODE'));
  assert.ok(podsRes.lines.some((l) => l.text.includes('pod-api-v1-01')));

  const nodesRes = executeTerminalCommand('kubectl get nodes', cluster);
  assert.ok(nodesRes.lines.some((l) => l.text.includes('worker-node-01')));

  const eventsRes = executeTerminalCommand('kubectl get events', cluster);
  assert.ok(eventsRes.lines.some((l) => l.text.includes('Reconciled')));

  const topRes = executeTerminalCommand('kubectl top pods', cluster);
  assert.ok(topRes.lines.some((l) => l.text.includes('Mi')));
});

test('scale, set image, delete pod, cordon, drain mutate ClusterSimState live', () => {
  let cluster = createInitialCluster('k8s', 2);

  cluster = executeTerminalCommand('kubectl scale deployment/api --replicas=4', cluster).nextState;
  assert.equal(cluster.desiredReplicas, 4);

  const imgRes = executeTerminalCommand('kubectl set image deploy/api app=api:v2', cluster);
  assert.equal(imgRes.nextState.targetVersion, 'v2');
  cluster = imgRes.nextState;

  const firstPod = cluster.pods[0].name;
  const delRes = executeTerminalCommand(`kubectl delete pod ${firstPod}`, cluster);
  assert.ok(delRes.lines.some((l) => l.kind === 'confirm'));
  cluster = delRes.nextState;

  const cordonRes = executeTerminalCommand('kubectl cordon worker-node-01', cluster);
  assert.equal(cordonRes.nextState.nodes.find((n) => n.name === 'worker-node-01')?.cordoned, true);

  const drainRes = executeTerminalCommand('kubectl drain worker-node-01', cordonRes.nextState);
  assert.ok(drainRes.lines.some((l) => l.text.includes('drained')));
});

test('describe and logs surface OOMKilled Exit Code 137 clearly', () => {
  const cluster = injectPodFault(createInitialCluster('k8s', 2), 'OOMKilled');
  const oomPod = cluster.pods.find((p) => p.phase === 'OOMKilled');
  assert.ok(oomPod);

  const desc = executeTerminalCommand(`kubectl describe pod ${oomPod.name}`, cluster);
  assert.ok(desc.lines.some((l) => l.text.includes('OOMKilled') && l.text.includes('137')));

  const logs = executeTerminalCommand(`kubectl logs ${oomPod.name}`, cluster);
  assert.ok(logs.lines.some((l) => l.kind === 'stderr' && l.text.includes('SIGKILL')));
});

test('tab autocomplete returns matching pod and node names dynamically', () => {
  const cluster = createInitialCluster('k8s', 2);
  const podHits = autocompleteTerminalInput('kubectl logs pod-api', cluster);
  assert.ok(podHits.length >= 2);
  const nodeHits = autocompleteTerminalInput('kubectl drain worker', cluster);
  assert.ok(nodeHits.some((h) => h.includes('worker-node-01')));
});

test('clear and help work and unknown command returns stderr hint', () => {
  const cluster = createInitialCluster('k8s', 2);
  assert.equal(executeTerminalCommand('clear', cluster).clear, true);
  assert.ok(executeTerminalCommand('help', cluster).lines.length > 5);
  assert.equal(executeTerminalCommand('rm -rf /', cluster).lines[0].kind, 'stderr');
});
