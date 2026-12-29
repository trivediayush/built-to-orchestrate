import test from 'node:test';
import assert from 'node:assert/strict';
import { LAB_CHALLENGES, createInitialChallengeCluster } from '../data/challenges';
import { reconcileCluster, scaleCluster, triggerRollingUpdate } from './clusterSimulator';
import { validateTrafficSpikeClusterChallenge, validateYamlChallenge } from './challengeValidator';

test('every YAML challenge fails on starter manifest and passes 100% on solution manifest', () => {
  assert.equal(LAB_CHALLENGES.length, 15);
  const yamlChallenges = LAB_CHALLENGES.filter((c) => c.mode === 'yaml');
  assert.equal(yamlChallenges.length, 14);

  for (const ch of yamlChallenges) {
    assert.ok(ch.starterYaml && ch.solutionYaml, `${ch.id} must define starter & solution YAML`);
    const starterRes = validateYamlChallenge(ch.id, ch.starterYaml);
    assert.equal(starterRes.passed, false, `${ch.id} starter YAML should NOT pass`);

    const solutionRes = validateYamlChallenge(ch.id, ch.solutionYaml);
    assert.equal(
      solutionRes.passed,
      true,
      `${ch.id} solution YAML should pass: ${JSON.stringify(solutionRes.checks)}`
    );
  }
});

test('traffic spike live cluster challenge fails initially and passes after scale + zero-downtime rollout', () => {
  let state = createInitialChallengeCluster();
  assert.equal(validateTrafficSpikeClusterChallenge(state).passed, false);

  state = scaleCluster(state, 4);
  state = triggerRollingUpdate(state);
  for (let i = 0; i < 12; i++) {
    state = reconcileCluster(state);
  }

  const res = validateTrafficSpikeClusterChallenge(state);
  assert.equal(res.passed, true, `Cluster challenge should pass: ${JSON.stringify(res.checks)}`);
});
