import type { SceneEdge, SceneNode } from '../types/course';

export interface CameraBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const BASE_STAGE_WIDTH = 868;
export const BASE_STAGE_HEIGHT = 524;
export const BASE_STAGE_ASPECT = BASE_STAGE_WIDTH / BASE_STAGE_HEIGHT;
export const DEFAULT_CAMERA_BOX: CameraBox = {
  x: -24,
  y: -12,
  w: BASE_STAGE_WIDTH,
  h: BASE_STAGE_HEIGHT,
};

export const MIN_USER_ZOOM = 0.7;
export const MAX_USER_ZOOM = 2.0;

/**
 * Estimates the visual bounding box of a single isometric node in world SVG units,
 * including its 3D footprint, top callout/load bar, and bottom label/status badge.
 */
export function getNodeVisualBounds(node: SceneNode) {
  const halfWidth =
    node.shape === 'kernel'
      ? 106
      : node.shape === 'platform'
      ? 84
      : Math.max(76, Math.min(115, node.label.length * 4.2 + 24));

  const sublabelHalfWidth = node.sublabel
    ? Math.min(125, node.sublabel.length * 3.6 + 18)
    : 0;
  const calloutHalfWidth = node.callout
    ? Math.min(130, node.callout.length * 4.0 + 18)
    : 0;
  const statusHalfWidth = node.statusLabel
    ? Math.min(125, node.statusLabel.length * 4.0 + 22)
    : 0;

  const rx = Math.max(halfWidth, sublabelHalfWidth, calloutHalfWidth, statusHalfWidth);

  const topExtent = node.callout
    ? 76
    : typeof node.loadPercent === 'number'
    ? 60
    : node.shape === 'tower'
    ? 58
    : 46;

  const baseLabelY = node.shape === 'tower' ? 70 : node.shape === 'kernel' ? 66 : 64;
  const bottomExtent =
    node.status && node.statusLabel
      ? baseLabelY + 54
      : node.sublabel
      ? baseLabelY + 30
      : baseLabelY + 14;

  return {
    minX: node.x - rx,
    maxX: node.x + rx,
    minY: node.y - topExtent,
    maxY: node.y + bottomExtent,
  };
}

/**
 * Computes the ideal auto-framed SVG camera viewBox so:
 * - A 1-node intro step zooms IN warmly and prominently (like a hero spotlight)
 * - Adding 2nd, 3rd, 4th+ nodes smoothly zooms OUT and re-centers to frame all active
 *   nodes, labels, callouts, and curved edges with generous editorial breathing room.
 */
export function computeAutoCamera(
  nodes: SceneNode[],
  edges: SceneEdge[] = [],
  aspectRatio: number = BASE_STAGE_ASPECT
): CameraBox {
  if (nodes.length === 0) {
    return { ...DEFAULT_CAMERA_BOX };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const nodeMap = new Map<string, SceneNode>();

  for (const node of nodes) {
    nodeMap.set(node.id, node);
    const b = getNodeVisualBounds(node);
    if (b.minX < minX) minX = b.minX;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxY > maxY) maxY = b.maxY;
  }

  // Include curved edge midpoints and edge label pills so they never clip at viewport bounds
  for (const edge of edges) {
    const from = nodeMap.get(edge.from);
    const to = nodeMap.get(edge.to);
    if (!from || !to) continue;

    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2 - (Math.abs(dy) < 40 ? 22 : 0);
    const labelHalfW = edge.label ? edge.label.length * 4 + 16 : 16;
    const labelY = Math.abs(dx) < 55 && Math.abs(dy) > 90 ? my + 24 : my - 8;

    minX = Math.min(minX, mx - labelHalfW);
    maxX = Math.max(maxX, mx + labelHalfW);
    minY = Math.min(minY, labelY - 18);
    maxY = Math.max(maxY, labelY + 18);
  }

  // Editorial breathing room around content (tighter when zoomed in on 1-2 nodes, comfortable when full)
  const padX = nodes.length === 1 ? 68 : nodes.length === 2 ? 62 : 52;
  const padY = nodes.length === 1 ? 46 : nodes.length === 2 ? 42 : 36;

  const contentW = maxX - minX + padX * 2;
  const contentH = maxY - minY + padY * 2;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  // Enforce comfortable min/max viewBox width so single-node steps feel hero-zoomed (~1.75x)
  // without blowing up pixelation, and dense clusters never clip.
  const minW = nodes.length === 1 ? 470 : nodes.length === 2 ? 560 : 620;
  const maxW = 1040;

  let targetW = Math.max(contentW, contentH * aspectRatio);
  targetW = Math.max(minW, Math.min(maxW, targetW));
  let targetH = targetW / aspectRatio;

  // If height still clips vertically after clamping width, expand cleanly to fit height
  if (contentH > targetH) {
    targetH = contentH;
    targetW = targetH * aspectRatio;
  }

  return {
    x: cx - targetW / 2,
    y: cy - targetH / 2,
    w: targetW,
    h: targetH,
  };
}

/**
 * Applies a manual user zoom multiplier and pan offset around the center of the auto-framed box.
 */
export function applyUserCameraTransform(
  autoBox: CameraBox,
  userZoom: number,
  panX: number,
  panY: number
): CameraBox {
  const clampedZoom = Math.max(MIN_USER_ZOOM, Math.min(MAX_USER_ZOOM, userZoom));
  const w = autoBox.w / clampedZoom;
  const h = autoBox.h / clampedZoom;
  const cx = autoBox.x + autoBox.w / 2 - panX;
  const cy = autoBox.y + autoBox.h / 2 - panY;

  return {
    x: cx - w / 2,
    y: cy - h / 2,
    w,
    h,
  };
}

/**
 * Exponential smoothing step for silky 60fps camera glide that stays frame-rate independent.
 */
export function stepCameraSmooth(
  current: CameraBox,
  target: CameraBox,
  dtMs: number,
  lambda: number = 9.5
): { next: CameraBox; settled: boolean } {
  const clampedDt = Math.max(0, Math.min(dtMs, 50)) / 1000;
  const alpha = 1 - Math.exp(-lambda * clampedDt);

  const next: CameraBox = {
    x: current.x + (target.x - current.x) * alpha,
    y: current.y + (target.y - current.y) * alpha,
    w: current.w + (target.w - current.w) * alpha,
    h: current.h + (target.h - current.h) * alpha,
  };

  const maxDiff = Math.max(
    Math.abs(target.x - next.x),
    Math.abs(target.y - next.y),
    Math.abs(target.w - next.w),
    Math.abs(target.h - next.h)
  );

  if (maxDiff < 0.25) {
    return { next: { ...target }, settled: true };
  }

  return { next, settled: false };
}

/**
 * Converts current camera width into a human-friendly zoom percentage relative to the base canvas.
 */
export function getCameraZoomPercent(camera: CameraBox): number {
  return Math.round((BASE_STAGE_WIDTH / Math.max(1, camera.w)) * 100);
}
