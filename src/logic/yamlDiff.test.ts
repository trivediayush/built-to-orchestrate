import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCommandDiffPreview, computeYamlDiff } from './yamlDiff';

test('computeYamlDiff detects identical, added, and removed lines accurately', () => {
  const same = computeYamlDiff('a: 1\nb: 2', 'a: 1\nb: 2');
  assert.equal(same.hasChanges, false);
  assert.equal(same.unchanged, 2);
  assert.equal(same.added, 0);
  assert.equal(same.removed, 0);

  const edited = computeYamlDiff(
    'apiVersion: apps/v1\nspec:\n  replicas: 2\n  port: 8080',
    'apiVersion: apps/v1\nspec:\n  replicas: 4\n  port: 8080'
  );
  assert.equal(edited.hasChanges, true);
  assert.equal(edited.added, 1);
  assert.equal(edited.removed, 1);
  assert.equal(edited.unchanged, 3);
  assert.equal(edited.lines.some((l) => l.kind === 'removed' && l.text.includes('replicas: 2')), true);
  assert.equal(edited.lines.some((l) => l.kind === 'added' && l.text.includes('replicas: 4')), true);
});

test('buildCommandDiffPreview synthesizes before/after diffs for rollback, delete, apply, and edits', () => {
  const base = `apiVersion: apps/v1\nkind: Deployment\nspec:\n  replicas: 3\n  image: ghcr.io/app/pay:v1.2.0`;

  const rollbackDiff = buildCommandDiffPreview('rollback', base, base);
  assert.equal(rollbackDiff.hasChanges, true);
  assert.equal(rollbackDiff.lines.some((l) => l.text.includes('bad-canary') && l.kind === 'removed'), true);

  const deleteDiff = buildCommandDiffPreview('delete', base, base);
  assert.equal(deleteDiff.hasChanges, true);
  assert.ok(deleteDiff.removed >= 4);

  const editedYaml = base.replace('replicas: 3', 'replicas: 6');
  const editDiff = buildCommandDiffPreview('apply', base, editedYaml);
  assert.equal(editDiff.hasChanges, true);
  assert.equal(editDiff.beforeLabel, 'Template Baseline');
  assert.equal(editDiff.afterLabel, 'Your Live Edit');
});

test('buildCommandDiffPreview synthesizes baseline diffs for HTTPRoute, PodDisruptionBudget, and ResourceQuota', () => {
  const httpRoute = `apiVersion: gateway.networking.k8s.io/v1\nkind: HTTPRoute\nspec:\n  rules:\n    - backendRefs:\n        - name: svc-v1\n          weight: 90\n        - name: svc-v2\n          weight: 10`;
  const routeDiff = buildCommandDiffPreview('apply', httpRoute, httpRoute);
  assert.equal(routeDiff.hasChanges, true);
  assert.equal(routeDiff.beforeLabel, 'Current Live Spec');
  assert.equal(routeDiff.lines.some((l) => l.kind === 'removed' && l.text.includes('weight: 100')), true);
  assert.equal(routeDiff.lines.some((l) => l.kind === 'added' && l.text.includes('weight: 10')), true);

  const pdb = `apiVersion: policy/v1\nkind: PodDisruptionBudget\nspec:\n  minAvailable: 2`;
  const pdbDiff = buildCommandDiffPreview('apply', pdb, pdb);
  assert.equal(pdbDiff.hasChanges, true);
  assert.equal(pdbDiff.lines.some((l) => l.kind === 'removed' && l.text.includes('minAvailable: 1')), true);

  const quota = `apiVersion: v1\nkind: ResourceQuota\nspec:\n  hard:\n    pods: "20"`;
  const quotaDiff = buildCommandDiffPreview('apply', quota, quota);
  assert.equal(quotaDiff.hasChanges, true);
  assert.equal(quotaDiff.lines.some((l) => l.kind === 'removed' && l.text.includes('pods: "10"')), true);
});
