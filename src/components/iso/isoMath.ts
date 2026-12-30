import { createElement } from 'react';
import type { SceneNode } from '../../types/course';

export const ISO_STROKE = '#111116';

export interface StudioRamp {
  top: string;
  topShade: string;
  sideLeft: string;
  sideRight: string;
  accent: string;
  soft: string;
}

export type RampKey = 'coral' | 'violet' | 'magenta' | 'emerald' | 'crimson' | 'slate';

/**
 * Exact Vibrant Studio Light Palette — ZERO warm beige, brown, generic blue, gold, neon, or dark mode.
 */
export const STUDIO_PALETTE: Record<RampKey, StudioRamp> = {
  coral: {
    top: '#FFF0EC',
    topShade: '#FFE1D9',
    sideLeft: '#FBD3C8',
    sideRight: '#F5B8A8',
    accent: '#F95738',
    soft: '#FFE6DF',
  },
  violet: {
    top: '#F3EEFF',
    topShade: '#E6DCFE',
    sideLeft: '#DDD0FE',
    sideRight: '#C7B4FA',
    accent: '#6D28D9',
    soft: '#EAE2FF',
  },
  magenta: {
    top: '#FDF0F6',
    topShade: '#FADCE9',
    sideLeft: '#F8CBE0',
    sideRight: '#F0ACD0',
    accent: '#D91E75',
    soft: '#FBE0EC',
  },
  emerald: {
    top: '#ECFDF5',
    topShade: '#D1FAE5',
    sideLeft: '#B9F2DC',
    sideRight: '#8EE6C5',
    accent: '#059669',
    soft: '#D9F9EC',
  },
  crimson: {
    top: '#FFF1F2',
    topShade: '#FFE0E4',
    sideLeft: '#FECDD3',
    sideRight: '#FBA8B3',
    accent: '#E11D48',
    soft: '#FFE4E8',
  },
  slate: {
    top: '#F4F4F8',
    topShade: '#EAEAF1',
    sideLeft: '#E2E2EC',
    sideRight: '#D8D8E4',
    accent: '#4A4A5A',
    soft: '#EBEBF2',
  },
};

export const RAMP_KEYS: RampKey[] = ['coral', 'violet', 'magenta', 'emerald', 'crimson', 'slate'];

export type Pt2 = [number, number];

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Projects a 3D world point (x, y, z) into 2D screen space using a crisp 2:1 isometric projection.
 * +x -> down-right (+14, +7)
 * +y -> up-right   (+14, -7)
 * +z -> straight up (0, -1)
 */
export function iso(x: number, y: number, z = 0): Pt2 {
  return [round2(14 * (x + y)), round2(7 * (x - y) - z)];
}

/**
 * Converts a closed polygon vertex list into a rounded SVG path string.
 */
export function roundedPoly(pts: Pt2[], r = 2.2): string {
  const n = pts.length;
  if (n < 3) return '';
  const segs: string[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];

    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);

    if (len1 < 0.001 || len2 < 0.001 || r <= 0) {
      segs.push(i === 0 ? `M ${round2(curr[0])} ${round2(curr[1])}` : `L ${round2(curr[0])} ${round2(curr[1])}`);
      continue;
    }

    const cr = Math.min(r, len1 * 0.42, len2 * 0.42);
    const p1x = round2(curr[0] + (v1x / len1) * cr);
    const p1y = round2(curr[1] + (v1y / len1) * cr);
    const p2x = round2(curr[0] + (v2x / len2) * cr);
    const p2y = round2(curr[1] + (v2y / len2) * cr);

    if (i === 0) {
      segs.push(`M ${p1x} ${p1y}`);
    } else {
      segs.push(`L ${p1x} ${p1y}`);
    }
    segs.push(`Q ${round2(curr[0])} ${round2(curr[1])} ${p2x} ${p2y}`);
  }
  segs.push('Z');
  return segs.join(' ');
}

export function rawPoly(pts: Pt2[]): string {
  return (
    pts
      .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${round2(x)} ${round2(y)}`)
      .join(' ') + ' Z'
  );
}

/**
 * Affine SVG transform matrix mapping flat (u, v) coordinates onto the front-right face (constant x).
 * u moves along +y (up-right), v moves along -z (straight down).
 */
export function faceRightMatrix(x: number, y: number, z: number): string {
  const [rx, ry] = iso(x, y, z);
  return `matrix(1 -0.5 0 1 ${rx} ${ry})`;
}

/**
 * Affine SVG transform matrix mapping flat (u, v) coordinates onto the front-left face (constant y).
 * u moves along +x (down-right), v moves along -z (straight down).
 */
export function faceLeftMatrix(x: number, y: number, z: number): string {
  const [lx, ly] = iso(x, y, z);
  return `matrix(1 0.5 0 1 ${lx} ${ly})`;
}

/**
 * Affine SVG transform matrix mapping flat (u, v) coordinates onto the top face (constant z).
 * u moves along +y (up-right), v moves along +x (down-right).
 */
export function faceTopMatrix(x: number, y: number, z: number): string {
  const [tx, ty] = iso(x, y, z);
  return `matrix(1 -0.5 1 0.5 ${tx} ${ty})`;
}

export interface IsoBoxProps {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
  topFill: string;
  leftFill: string;
  rightFill: string;
  strokeWidth?: number;
  edgeOpacity?: number;
  highlightTop?: boolean;
  r?: number;
}

/**
 * Crisp 3-face 2:1 isometric box with subtle white inner edge rim and dark #111116 outer silhouette.
 */
export function IsoBox({
  x0,
  x1,
  y0,
  y1,
  z0,
  z1,
  topFill,
  leftFill,
  rightFill,
  strokeWidth = 1.5,
  edgeOpacity = 0.28,
  highlightTop = true,
  r = 1.6,
}: IsoBoxProps) {
  const leftFace: Pt2[] = [iso(x0, y0, z1), iso(x1, y0, z1), iso(x1, y0, z0), iso(x0, y0, z0)];
  const rightFace: Pt2[] = [iso(x1, y0, z1), iso(x1, y1, z1), iso(x1, y1, z0), iso(x1, y0, z0)];
  const topFace: Pt2[] = [iso(x0, y1, z1), iso(x1, y1, z1), iso(x1, y0, z1), iso(x0, y0, z1)];
  const perimeter: Pt2[] = [
    iso(x0, y1, z1),
    iso(x1, y1, z1),
    iso(x1, y1, z0),
    iso(x1, y0, z0),
    iso(x0, y0, z0),
    iso(x0, y0, z1),
  ];

  const [tlx, tly] = iso(x0, y0, z1);
  const [fcx, fcy] = iso(x1, y0, z1);
  const [rrx, rry] = iso(x1, y1, z1);
  const [fBx, fBy] = iso(x1, y0, z0);
  const [blx, bly] = iso(x0, y1, z1);

  return createElement(
    'g',
    null,
    createElement('path', { d: rawPoly(leftFace), fill: leftFill, stroke: 'none' }),
    createElement('path', { d: rawPoly(rightFace), fill: rightFill, stroke: 'none' }),
    createElement('path', { d: rawPoly(topFace), fill: topFill, stroke: 'none' }),
    createElement('path', {
      d: `M ${tlx} ${tly} L ${fcx} ${fcy} L ${rrx} ${rry} M ${fcx} ${fcy} L ${fBx} ${fBy}`,
      fill: 'none',
      stroke: ISO_STROKE,
      strokeOpacity: edgeOpacity,
      strokeWidth: 1,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
    highlightTop
      ? createElement('path', {
          d: `M ${blx} ${bly} L ${tlx} ${tly} L ${fcx} ${fcy} L ${rrx} ${rry}`,
          fill: 'none',
          stroke: '#FFFFFF',
          strokeOpacity: 0.72,
          strokeWidth: 1.15,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
        })
      : null,
    createElement('path', {
      d: roundedPoly(perimeter, r),
      fill: 'none',
      stroke: ISO_STROKE,
      strokeWidth,
      strokeLinejoin: 'round',
    })
  );
}

export interface IsoBaseSlabProps {
  hx: number;
  hy: number;
  z0: number;
  z1: number;
  topFill: string;
  leftFill: string;
  rightFill: string;
  shadowFilter?: string;
}

/**
 * Grounded architectural pedestal slab used beneath taller 3D silhouettes.
 */
export function IsoBaseSlab({
  hx,
  hy,
  z0,
  z1,
  topFill,
  leftFill,
  rightFill,
  shadowFilter,
}: IsoBaseSlabProps) {
  const shadowPoly: Pt2[] = [
    iso(-hx, hy, z0 - 2),
    iso(hx, hy, z0 - 2),
    iso(hx, -hy, z0 - 2),
    iso(-hx, -hy, z0 - 2),
  ];
  return createElement(
    'g',
    null,
    createElement('path', {
      d: roundedPoly(shadowPoly, 4),
      fill: '#111116',
      fillOpacity: shadowFilter ? 1 : 0.14,
      filter: shadowFilter,
    }),
    createElement(IsoBox, {
      x0: -hx,
      x1: hx,
      y0: -hy,
      y1: hy,
      z0,
      z1,
      topFill,
      leftFill,
      rightFill,
      strokeWidth: 1.4,
      edgeOpacity: 0.22,
      r: 2.2,
    })
  );
}

export interface ArchetypeRenderContext {
  node: SceneNode;
  idPrefix: string;
  isPaused: boolean;
  ramp: StudioRamp;
  topFill: string;
  leftFill: string;
  rightFill: string;
  slateTop: string;
  slateLeft: string;
  slateRight: string;
  softShadowFilter: string;
}

export function renderStatusDot(
  cx: number,
  cy: number,
  status: SceneNode['status'],
  isPaused: boolean
) {
  if (!status) return null;
  const isAlert = status === 'alert';
  const color = isAlert ? '#E11D48' : '#059669';
  const halo = isAlert ? '#FECDD3' : '#A7F3D0';
  const animClass = isPaused ? undefined : isAlert ? 'animate-led-alert' : 'animate-led-emerald';
  return createElement(
    'g',
    null,
    createElement('circle', { cx, cy, r: 4.8, fill: halo, fillOpacity: 0.65, className: animClass }),
    createElement('circle', {
      cx,
      cy,
      r: 2.5,
      fill: color,
      stroke: '#FFFFFF',
      strokeWidth: 0.95,
      className: animClass,
    })
  );
}
