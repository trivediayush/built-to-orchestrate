import type { IsoPrimitive, SceneEdge, SceneNode } from '../../types/course';
import { isLeaderNode, resolveNodePrimitive } from '../../logic/isoArchetypeResolver';
import {
  getPrimitiveLabelY,
  getPrimitiveRadius,
  getPrimitiveTopOffset,
} from '../IsoArchetypes';

export interface EdgeStyleSpec {
  stroke: string;
  dot: string;
  border: string;
  dash: string;
}

export function getEdgeStyle(kind: SceneEdge['kind']): EdgeStyleSpec {
  switch (kind) {
    case 'confirm':
      return { stroke: '#059669', dot: '#059669', border: '#6EE7B7', dash: '' };
    case 'alert':
      return { stroke: '#DC2626', dot: '#DC2626', border: '#FCA5A5', dash: '5 4' };
    case 'control':
      return { stroke: '#6D28D9', dot: '#6D28D9', border: '#C4B5FD', dash: '' };
    case 'dashed':
      return { stroke: '#646478', dot: '#646478', border: '#C8C8D4', dash: '4 5' };
    case 'data':
    default:
      return { stroke: '#F95738', dot: '#F95738', border: '#FDBA74', dash: '' };
  }
}

export interface NodeCollisionBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export function getNodeBadgeOffsets(
  primitive: IsoPrimitive,
  hasCrown: boolean,
  hasLoadBar: boolean
): { topOffset: number; calloutY: number; loadBarY: number } {
  const topOffset = getPrimitiveTopOffset(primitive, hasCrown);
  const calloutY = hasLoadBar ? topOffset - 26 : topOffset - 16;
  const loadBarY = topOffset - 11;
  return { topOffset, calloutY, loadBarY };
}

export function getNodeTextBox(node: SceneNode): NodeCollisionBox {
  const resolved = resolveNodePrimitive(node);
  const halfLabel = Math.max(48, Math.min(110, node.label.length * 4.0 + 12));
  const halfSub = node.sublabel ? Math.min(118, node.sublabel.length * 3.6 + 12) : 0;
  const halfStatus = node.statusLabel ? Math.min(108, node.statusLabel.length * 3.6 + 20) : 0;
  const rx = Math.max(halfLabel, halfSub, halfStatus);
  const labelY = getPrimitiveLabelY(resolved.primitive);
  const shapeTop = getPrimitiveTopOffset(resolved.primitive, isLeaderNode(node));
  const bottom = node.status && node.statusLabel ? labelY + 42 : node.sublabel ? labelY + 24 : labelY + 12;
  return {
    minX: node.x - rx,
    maxX: node.x + rx,
    minY: node.y + shapeTop,
    maxY: node.y + bottom,
  };
}

export function pointOnCubic(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number
): { x: number; y: number; tx: number; ty: number } {
  const mt = 1 - t;
  const x =
    mt * mt * mt * p0[0] +
    3 * mt * mt * t * p1[0] +
    3 * mt * t * t * p2[0] +
    t * t * t * p3[0];
  const y =
    mt * mt * mt * p0[1] +
    3 * mt * mt * t * p1[1] +
    3 * mt * t * t * p2[1] +
    t * t * t * p3[1];
  const tx =
    3 * mt * mt * (p1[0] - p0[0]) +
    6 * mt * t * (p2[0] - p1[0]) +
    3 * t * t * (p3[0] - p2[0]);
  const ty =
    3 * mt * mt * (p1[1] - p0[1]) +
    6 * mt * t * (p2[1] - p1[1]) +
    3 * t * t * (p3[1] - p2[1]);
  return { x, y, tx, ty };
}

export function boxOverlapsRect(
  b: NodeCollisionBox,
  cx: number,
  cy: number,
  hw: number,
  hh: number
): boolean {
  return cx + hw > b.minX && cx - hw < b.maxX && cy + hh > b.minY && cy - hh < b.maxY;
}

/**
 * Smart cubic Bezier edge router that:
 * - Exits from side shoulders (±28..44px) instead of straight down through source node text labels
 * - Routes steep vertical edges cleanly around bottom label/status stacks
 * - Offsets edge label pills perpendicular to curve normal and nudges away from every node bbox
 */
export function computeSmartEdge(
  from: SceneNode,
  to: SceneNode,
  edge: SceneEdge,
  idx: number,
  allNodes: SceneNode[],
  pairOffsetIndex: number,
  placedLabelBoxes: NodeCollisionBox[]
) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;
  const fromPrim = resolveNodePrimitive(from);
  const toPrim = resolveNodePrimitive(to);
  const fromR = getPrimitiveRadius(fromPrim.primitive);
  const toR = getPrimitiveRadius(toPrim.primitive);

  let p0: [number, number];
  let p1: [number, number];
  let p2: [number, number];
  let p3: [number, number];
  let normalSign = 1;

  const isSteepDown = dy > 30 && Math.abs(dx) < 120;
  const isSteepUp = dy < -30 && Math.abs(dx) < 120;

  if (isSteepDown) {
    // Route smoothly outside the source's normalized 3D edge and bottom text stack
    const side = pairOffsetIndex % 2 === 1 ? -1 : dx >= 0 ? 1 : -1;
    normalSign = side;
    const xStart = from.x + side * Math.min(fromR - 6, 40);
    const yStart = from.y + 16;
    const xEnd = to.x + side * Math.min(toR - 10, 32);
    const yEnd = to.y - 24;
    const bow = side * (86 + Math.abs(pairOffsetIndex) * 18);
    p0 = [xStart, yStart];
    p1 = [from.x + bow, from.y + Math.max(46, dy * 0.34)];
    p2 = [to.x + bow * 0.88, to.y - Math.max(42, dy * 0.32)];
    p3 = [xEnd, yEnd];
  } else if (isSteepUp) {
    const side = pairOffsetIndex % 2 === 1 ? 1 : dx >= 0 ? -1 : 1;
    normalSign = side;
    const xStart = from.x + side * Math.min(fromR - 8, 36);
    const yStart = from.y - 22;
    const xEnd = to.x + side * Math.min(toR - 6, 40);
    const yEnd = to.y + 16;
    const bow = side * (86 + Math.abs(pairOffsetIndex) * 18);
    p0 = [xStart, yStart];
    p1 = [from.x + bow * 0.88, from.y - Math.max(42, Math.abs(dy) * 0.32)];
    p2 = [to.x + bow, to.y + Math.max(46, Math.abs(dy) * 0.34)];
    p3 = [xEnd, yEnd];
  } else if (dy > 30) {
    // Isometric 30°-aligned diagonal downward curve
    const dirX = dx >= 0 ? 1 : -1;
    const xStart = from.x + dirX * Math.min(fromR, 44);
    const yStart = from.y + 4;
    const xEnd = to.x - dirX * Math.min(toR * 0.72, 34);
    const yEnd = to.y - 24;
    const span = Math.min(76, Math.abs(dx) * 0.38);
    p0 = [xStart, yStart];
    p1 = [xStart + dirX * span, yStart + span * 0.5];
    p2 = [xEnd - dirX * span * 0.75, yEnd - span * 0.42];
    p3 = [xEnd, yEnd];
    normalSign = -1;
  } else if (dy < -30) {
    // Isometric 30°-aligned diagonal upward curve
    const dirX = dx >= 0 ? 1 : -1;
    const xStart = from.x + dirX * Math.min(fromR * 0.78, 36);
    const yStart = from.y - 22;
    const xEnd = to.x - dirX * Math.min(toR, 44);
    const yEnd = to.y + 4;
    const span = Math.min(74, Math.abs(dx) * 0.36);
    p0 = [xStart, yStart];
    p1 = [xStart + dirX * span * 0.78, yStart - span * 0.42];
    p2 = [xEnd - dirX * span, yEnd + span * 0.5];
    p3 = [xEnd, yEnd];
    normalSign = -1;
  } else {
    // Horizontal / gentle arc
    const dirX = dx >= 0 ? 1 : -1;
    const arch = (pairOffsetIndex % 2 === 1 ? 1 : -1) * (24 + Math.abs(pairOffsetIndex) * 14);
    const sx = from.x + dirX * Math.min(fromR, dist * 0.26);
    const sy = from.y - 6;
    const ex = to.x - dirX * Math.min(toR + 4, dist * 0.28);
    const ey = to.y - 6;
    p0 = [sx, sy];
    p1 = [sx + (ex - sx) * 0.33, sy + arch];
    p2 = [sx + (ex - sx) * 0.67, ey + arch];
    p3 = [ex, ey];
    normalSign = arch <= 0 ? -1 : 1;
  }

  const pathD = `M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} C ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}, ${p3[0].toFixed(1)} ${p3[1].toFixed(1)}`;

  // Edge label placement offset perpendicular to curve normal, nudged clear of all node boxes
  const mid = pointOnCubic(p0, p1, p2, p3, isSteepDown ? 0.56 : 0.5);
  const tLen = Math.hypot(mid.tx, mid.ty) || 1;
  const nx = (-mid.ty / tLen) * normalSign;
  const ny = (mid.tx / tLen) * normalSign;

  let labelX = mid.x + (isSteepDown || isSteepUp ? normalSign * 34 : nx * 16);
  let labelY = mid.y + (isSteepDown || isSteepUp ? 2 : ny * 16);

  if (edge.label) {
    const hw = edge.label.length * 3.6 + 19;
    const hh = 13.5;
    const boxes = allNodes.map(getNodeTextBox).concat(placedLabelBoxes);
    const overlapArea = (cx: number, cy: number) => {
      let total = 0;
      for (const b of boxes) {
        const ox = Math.min(cx + hw, b.maxX) - Math.max(cx - hw, b.minX);
        const oy = Math.min(cy + hh, b.maxY) - Math.max(cy - hh, b.minY);
        if (ox > 0 && oy > 0) total += ox * oy;
      }
      return total;
    };
    const collides = (cx: number, cy: number) =>
      boxes.some((b) => boxOverlapsRect(b, cx, cy, hw, hh));

    if (collides(labelX, labelY)) {
      const pLate1 = pointOnCubic(p0, p1, p2, p3, 0.62);
      const pLate2 = pointOnCubic(p0, p1, p2, p3, 0.72);
      const pEarly1 = pointOnCubic(p0, p1, p2, p3, 0.36);
      const pEarly2 = pointOnCubic(p0, p1, p2, p3, 0.28);
      const candidates: Array<[number, number]> = [
        [mid.x, mid.y + 26],
        [mid.x, mid.y - 26],
        [mid.x + nx * 28, mid.y + ny * 28],
        [mid.x - nx * 26, mid.y - ny * 26],
        [pLate1.x, pLate1.y + 18],
        [pLate1.x, pLate1.y - 18],
        [pLate2.x, pLate2.y + 22],
        [pLate2.x - 16, pLate2.y + 12],
        [pEarly1.x, pEarly1.y - 22],
        [pEarly1.x, pEarly1.y + 22],
        [pEarly2.x, pEarly2.y - 18],
        [mid.x + normalSign * 56, mid.y],
        [mid.x - normalSign * 56, mid.y],
        [mid.x + normalSign * 84, mid.y + 8],
        [labelX, labelY - 26],
        [labelX, labelY + 26],
        [labelX, labelY + 46],
        [labelX, labelY - 46],
        [mid.x + 68, mid.y - 20],
        [mid.x - 68, mid.y - 20],
        [mid.x + 48, mid.y + 42],
        [mid.x - 48, mid.y + 42],
        [mid.x, mid.y + 52],
        [mid.x, mid.y - 52],
      ];
      let best: [number, number] = [labelX, labelY];
      let bestScore = overlapArea(labelX, labelY);
      for (const [cx, cy] of candidates) {
        const area = overlapArea(cx, cy);
        if (area === 0) {
          best = [cx, cy];
          bestScore = 0;
          break;
        }
        const distPenalty = Math.hypot(cx - labelX, cy - labelY) * 0.2;
        const score = area + distPenalty;
        if (score < bestScore) {
          bestScore = score;
          best = [cx, cy];
        }
      }
      labelX = best[0];
      labelY = best[1];
    }

    placedLabelBoxes.push({
      minX: labelX - hw,
      maxX: labelX + hw,
      minY: labelY - hh,
      maxY: labelY + hh,
    });
  }

  return {
    pathD,
    labelX,
    labelY,
    seqHint: edge.sequenceOrder ?? idx + 1,
  };
}
