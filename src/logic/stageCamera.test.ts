import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_STAGE_ASPECT,
  BASE_STAGE_WIDTH,
  applyUserCameraTransform,
  computeAutoCamera,
  getCameraZoomPercent,
  stepCameraSmooth,
} from './stageCamera';
import type { SceneEdge, SceneNode } from '../types/course';

const SINGLE_NODE: SceneNode[] = [
  {
    id: 'hw',
    label: 'Hardware (CPU/RAM/NIC)',
    sublabel: 'Physical or Cloud VM',
    x: 410,
    y: 340,
    shape: 'storage',
    accent: 'cream',
    highlighted: true,
  },
];

const FOUR_NODES: SceneNode[] = [
  { id: 'client', label: 'Client Traffic', sublabel: '300 req/s', x: 115, y: 270, shape: 'cube', accent: 'cream' },
  { id: 'svc', label: 'Service: web', sublabel: 'ClusterIP 10.96.40.10', x: 300, y: 270, shape: 'platform', accent: 'plum', status: 'confirm', statusLabel: '2 Endpoints' },
  { id: 'rs', label: 'ReplicaSet: web', sublabel: 'spec.replicas: 2', x: 300, y: 120, shape: 'hex', accent: 'tangerine' },
  { id: 'pod1', label: 'Pod 1 (web-a1)', sublabel: '42% CPU', x: 560, y: 145, shape: 'pod', accent: 'marigold', loadPercent: 42 },
  { id: 'pod2', label: 'Pod 2 (web-b2)', sublabel: '43% CPU', x: 675, y: 290, shape: 'pod', accent: 'tangerine', loadPercent: 43 },
];

const EDGES: SceneEdge[] = [
  { id: 'e1', from: 'client', to: 'svc', kind: 'data', label: '300 req/s', animated: true },
  { id: 'e2', from: 'svc', to: 'pod1', kind: 'confirm', label: '50% load', animated: true },
  { id: 'e3', from: 'svc', to: 'pod2', kind: 'confirm', label: '50% load', animated: true },
];

test('single-node scene zooms in prominently and centers on the node', () => {
  const cam = computeAutoCamera(SINGLE_NODE);
  assert.ok(cam.w < BASE_STAGE_WIDTH * 0.7, `expected zoomed-in width, got ${cam.w}`);
  assert.ok(getCameraZoomPercent(cam) >= 145, 'single node should feel hero-zoomed');

  // Center X should match node X closely
  const camCenterX = cam.x + cam.w / 2;
  assert.ok(Math.abs(camCenterX - SINGLE_NODE[0].x) < 1);
  // Aspect ratio preserved
  assert.ok(Math.abs(cam.w / cam.h - BASE_STAGE_ASPECT) < 0.01);
});

test('multi-node scene zooms out smoothly compared to single-node scene and fits all nodes', () => {
  const cam1 = computeAutoCamera(SINGLE_NODE);
  const cam5 = computeAutoCamera(FOUR_NODES, EDGES);

  assert.ok(cam5.w > cam1.w, 'adding more nodes must zoom camera out');

  for (const node of FOUR_NODES) {
    assert.ok(node.x > cam5.x && node.x < cam5.x + cam5.w, `node ${node.id} x inside viewBox`);
    assert.ok(node.y > cam5.y && node.y < cam5.y + cam5.h, `node ${node.id} y inside viewBox`);
  }
});

test('applyUserCameraTransform zooms cleanly around center and respects zoom bounds', () => {
  const base = computeAutoCamera(FOUR_NODES, EDGES);
  const zoomedIn = applyUserCameraTransform(base, 1.5, 0, 0);
  const clampedHigh = applyUserCameraTransform(base, 9.0, 0, 0);

  assert.ok(Math.abs(zoomedIn.w - base.w / 1.5) < 0.01);
  assert.ok(Math.abs(clampedHigh.w - base.w / 2.0) < 0.01);

  const baseCx = base.x + base.w / 2;
  const zoomedCx = zoomedIn.x + zoomedIn.w / 2;
  assert.ok(Math.abs(baseCx - zoomedCx) < 0.01);
});

test('stepCameraSmooth converges monotonically and marks settled near target', () => {
  const start = computeAutoCamera(SINGLE_NODE);
  const target = computeAutoCamera(FOUR_NODES, EDGES);

  let current = start;
  let settled = false;
  for (let frame = 0; frame < 120; frame++) {
    const res = stepCameraSmooth(current, target, 16.67);
    current = res.next;
    settled = res.settled;
    if (settled) break;
  }

  assert.equal(settled, true, 'camera must settle within 2 seconds at 60fps');
  assert.deepEqual(current, target);
});
