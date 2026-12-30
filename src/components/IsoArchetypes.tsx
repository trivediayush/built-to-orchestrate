import type {
  IsoPrimitive,
  NodeAccent,
  ResolvedIsoVisual,
  SceneNode,
} from '../types/course';
import { getZoneCornerTag, isLeaderNode } from '../logic/isoArchetypeResolver';

export const ISO_STROKE = '#111116';

export interface StudioRamp {
  top: string;
  topShade: string;
  sideLeft: string;
  sideRight: string;
  accent: string;
  soft: string;
}

/**
 * Exact Vibrant Studio Light Palette — ZERO warm beige, brown, generic blue, gold, neon, or dark mode.
 */
const STUDIO_PALETTE: Record<
  'coral' | 'violet' | 'magenta' | 'emerald' | 'crimson' | 'slate',
  StudioRamp
> = {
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

type RampKey = keyof typeof STUDIO_PALETTE;
const RAMP_KEYS: RampKey[] = ['coral', 'violet', 'magenta', 'emerald', 'crimson', 'slate'];

/* -------------------------------------------------------------------------- */
/*  2:1 Isometric Projection Math Engine                                      */
/* -------------------------------------------------------------------------- */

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

function rawPoly(pts: Pt2[]): string {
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

interface IsoBoxProps {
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

  return (
    <g>
      <path d={rawPoly(leftFace)} fill={leftFill} stroke="none" />
      <path d={rawPoly(rightFace)} fill={rightFill} stroke="none" />
      <path d={rawPoly(topFace)} fill={topFill} stroke="none" />

      {/* Subtle internal crease lines */}
      <path
        d={`M ${tlx} ${tly} L ${fcx} ${fcy} L ${rrx} ${rry} M ${fcx} ${fcy} L ${fBx} ${fBy}`}
        fill="none"
        stroke={ISO_STROKE}
        strokeOpacity={edgeOpacity}
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Crisp white top specular highlight edge */}
      {highlightTop && (
        <path
          d={`M ${iso(x0, y1, z1)[0]} ${iso(x0, y1, z1)[1]} L ${tlx} ${tly} L ${fcx} ${fcy} L ${rrx} ${rry}`}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.72"
          strokeWidth="1.15"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Bold outer silhouette */}
      <path
        d={roundedPoly(perimeter, r)}
        fill="none"
        stroke={ISO_STROKE}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
    </g>
  );
}

interface IsoBaseSlabProps {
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
  return (
    <g>
      <path
        d={roundedPoly(shadowPoly, 4)}
        fill="#111116"
        fillOpacity={shadowFilter ? 1 : 0.14}
        filter={shadowFilter}
      />
      <IsoBox
        x0={-hx}
        x1={hx}
        y0={-hy}
        y1={hy}
        z0={z0}
        z1={z1}
        topFill={topFill}
        leftFill={leftFill}
        rightFill={rightFill}
        strokeWidth={1.4}
        edgeOpacity={0.22}
        r={2.2}
      />
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/*  Palette & Archetype Metric Helpers                                        */
/* -------------------------------------------------------------------------- */

function resolveRampKey(
  node: Pick<SceneNode, 'accent' | 'status'>,
  resolved: ResolvedIsoVisual
): RampKey {
  if (node.status === 'alert') return 'crimson';
  if (resolved.primitive === 'iso-cylinder') {
    if (node.accent === 'marigold' || node.accent === 'tangerine') return 'coral';
    if (node.accent === 'plum') return 'violet';
    return 'magenta';
  }
  switch (node.accent as NodeAccent) {
    case 'marigold':
    case 'tangerine':
      return 'coral';
    case 'plum':
      return 'violet';
    case 'orchid':
      return 'magenta';
    case 'confirm':
      return 'emerald';
    case 'saffron':
    case 'alert':
      return 'crimson';
    case 'cream':
    default:
      switch (resolved.primitive) {
        case 'iso-pod':
          return 'coral';
        case 'iso-switch':
        case 'iso-api':
        case 'iso-cluster':
        case 'iso-globe':
          return 'violet';
        case 'iso-shield':
        case 'iso-vault':
          return 'crimson';
        case 'iso-gitops':
        case 'iso-monitor':
          return 'emerald';
        case 'iso-device':
        case 'iso-server':
        case 'iso-chip':
        case 'iso-crowd':
        case 'iso-zone':
        case 'iso-block':
        default:
          return 'slate';
      }
  }
}

export function renderAccentGradients(idPrefix: string) {
  return (
    <>
      <filter id={`${idPrefix}-soft-shadow`} x="-40%" y="-40%" width="180%" height="200%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="4.5" />
        <feOffset dx="0" dy="3" result="offsetblur" />
        <feComponentTransfer>
          <feFuncA type="linear" slope="0.14" />
        </feComponentTransfer>
        <feMerge>
          <feMergeNode />
        </feMerge>
      </filter>

      <radialGradient id={`${idPrefix}-shadow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#111116" stopOpacity="0.14" />
        <stop offset="60%" stopColor="#111116" stopOpacity="0.06" />
        <stop offset="100%" stopColor="#111116" stopOpacity="0" />
      </radialGradient>

      <linearGradient id={`${idPrefix}-screen-dark`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#262638" />
        <stop offset="100%" stopColor="#111116" />
      </linearGradient>

      <linearGradient id={`${idPrefix}-globe-body`} x1="25%" y1="15%" x2="85%" y2="90%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#F3EEFF" />
        <stop offset="100%" stopColor="#DDD0FE" />
      </linearGradient>

      <linearGradient id={`${idPrefix}-crown-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FF866B" />
        <stop offset="55%" stopColor="#F95738" />
        <stop offset="100%" stopColor="#E11D48" />
      </linearGradient>

      {RAMP_KEYS.map((key) => {
        const r = STUDIO_PALETTE[key];
        return (
          <g key={key}>
            <linearGradient id={`${idPrefix}-${key}-top`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={r.top} />
              <stop offset="100%" stopColor={r.topShade} />
            </linearGradient>
            <linearGradient id={`${idPrefix}-${key}-left`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={r.sideLeft} />
              <stop offset="100%" stopColor={r.sideRight} />
            </linearGradient>
            <linearGradient id={`${idPrefix}-${key}-right`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={r.sideRight} />
              <stop offset="100%" stopColor={r.sideLeft} />
            </linearGradient>
          </g>
        );
      })}
    </>
  );
}

export function getPrimitiveShadowDims(primitive: IsoPrimitive): {
  cy: number;
  rx: number;
  ry: number;
} {
  switch (primitive) {
    case 'iso-zone':
      return { cy: 26, rx: 52, ry: 12 };
    case 'iso-cluster':
      return { cy: 31, rx: 48, ry: 14 };
    case 'iso-crowd':
      return { cy: 30, rx: 46, ry: 13 };
    case 'iso-switch':
      return { cy: 30, rx: 46, ry: 12.5 };
    case 'iso-chip':
      return { cy: 29, rx: 46, ry: 13 };
    case 'iso-server':
      return { cy: 31, rx: 38, ry: 12 };
    case 'iso-shield':
      return { cy: 31, rx: 36, ry: 11.5 };
    case 'iso-monitor':
      return { cy: 30, rx: 38, ry: 11.5 };
    case 'iso-vault':
      return { cy: 29, rx: 36, ry: 11.5 };
    case 'iso-api':
      return { cy: 28, rx: 40, ry: 12 };
    case 'iso-gitops':
      return { cy: 29, rx: 40, ry: 12 };
    case 'iso-pod':
      return { cy: 30, rx: 40, ry: 12 };
    case 'iso-device':
      return { cy: 30, rx: 42, ry: 12 };
    case 'iso-cylinder':
      return { cy: 32, rx: 40, ry: 12 };
    case 'iso-globe':
      return { cy: 31, rx: 34, ry: 10.5 };
    case 'iso-block':
    default:
      return { cy: 31, rx: 38, ry: 12 };
  }
}

export function getPrimitiveRadius(primitive: IsoPrimitive): number {
  switch (primitive) {
    case 'iso-zone':
      return 52;
    case 'iso-cluster':
      return 50;
    case 'iso-crowd':
      return 48;
    case 'iso-switch':
    case 'iso-chip':
      return 46;
    case 'iso-device':
    case 'iso-api':
      return 42;
    case 'iso-cylinder':
      return 40;
    case 'iso-globe':
      return 38;
    case 'iso-shield':
    case 'iso-vault':
    case 'iso-monitor':
    case 'iso-server':
    case 'iso-pod':
    case 'iso-gitops':
      return 38;
    case 'iso-block':
    default:
      return 40;
  }
}

export function getPrimitiveLabelY(primitive: IsoPrimitive): number {
  switch (primitive) {
    case 'iso-zone':
      return 46;
    case 'iso-chip':
      return 47;
    case 'iso-cluster':
    case 'iso-server':
    case 'iso-shield':
    case 'iso-monitor':
    case 'iso-cylinder':
    case 'iso-globe':
      return 51;
    default:
      return 49;
  }
}

export function getPrimitiveTopOffset(primitive: IsoPrimitive, isLeader: boolean): number {
  switch (primitive) {
    case 'iso-cylinder':
      return isLeader ? -45 : -30;
    case 'iso-cluster':
      return -44;
    case 'iso-device':
      return -43;
    case 'iso-monitor':
      return -42;
    case 'iso-shield':
      return -42;
    case 'iso-server':
    case 'iso-block':
      return -41;
    case 'iso-vault':
      return -40;
    case 'iso-globe':
      return -37;
    case 'iso-pod':
      return -35;
    case 'iso-crowd':
      return -32;
    case 'iso-gitops':
      return -32;
    case 'iso-api':
      return -30;
    case 'iso-switch':
      return -29;
    case 'iso-chip':
      return -28;
    case 'iso-zone':
      return -22;
    default:
      return -38;
  }
}

function renderStatusDot(cx: number, cy: number, status: SceneNode['status'], isPaused: boolean) {
  if (!status) return null;
  const isAlert = status === 'alert';
  const color = isAlert ? '#E11D48' : '#059669';
  const halo = isAlert ? '#FECDD3' : '#A7F3D0';
  const animClass = isPaused ? undefined : isAlert ? 'animate-led-alert' : 'animate-led-emerald';
  return (
    <g>
      <circle cx={cx} cy={cy} r="4.8" fill={halo} fillOpacity="0.65" className={animClass} />
      <circle cx={cx} cy={cy} r="2.5" fill={color} stroke="#FFFFFF" strokeWidth="0.95" className={animClass} />
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/*  15 Distinct 3D Isometric Silhouettes                                      */
/* -------------------------------------------------------------------------- */

export function renderIsoPrimitive(
  node: SceneNode,
  resolved: ResolvedIsoVisual,
  idPrefix: string,
  isPaused: boolean
) {
  const effectivePrimitive =
    resolved.primitive === 'iso-block' ? 'iso-server' : resolved.primitive;
  const rampKey = resolveRampKey(node, { primitive: effectivePrimitive });
  const ramp = STUDIO_PALETTE[rampKey];
  const topFill = `url(#${idPrefix}-${rampKey}-top)`;
  const leftFill = `url(#${idPrefix}-${rampKey}-left)`;
  const rightFill = `url(#${idPrefix}-${rampKey}-right)`;
  const slateTop = `url(#${idPrefix}-slate-top)`;
  const slateLeft = `url(#${idPrefix}-slate-left)`;
  const slateRight = `url(#${idPrefix}-slate-right)`;
  const softShadowFilter = `url(#${idPrefix}-soft-shadow)`;

  switch (effectivePrimitive) {
    /* 1. Laptop / Client Terminal (`iso-device`) */
    case 'iso-device': {
      const accent = node.status === 'alert' ? '#E11D48' : '#6D28D9';
      return (
        <g transform="translate(0, 6)">
          <path
            d={roundedPoly(
              [iso(-1.25, 1.5, -6), iso(1.25, 1.5, -6), iso(1.25, -1.5, -6), iso(-1.25, -1.5, -6)],
              4
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Laptop base keyboard deck */}
          <IsoBox
            x0={-1.18}
            x1={1.18}
            y0={-1.45}
            y1={1.45}
            z0={-4}
            z1={1.5}
            topFill={node.status === 'alert' ? topFill : slateTop}
            leftFill={node.status === 'alert' ? leftFill : slateLeft}
            rightFill={node.status === 'alert' ? rightFill : slateRight}
            strokeWidth={1.5}
            r={1.8}
          />
          {/* Keyboard rows & trackpad mapped onto top face */}
          <g transform={faceTopMatrix(-1.02, -1.25, 1.5)}>
            <rect x="2" y="4" width="31" height="17" rx="1.8" fill="#E2E2EC" stroke={ISO_STROKE} strokeOpacity="0.22" strokeWidth="0.8" />
            {[7.5, 11.5, 15.5].map((ry) => (
              <line key={ry} x1="4.5" y1={ry} x2="30.5" y2={ry} stroke="#FFFFFF" strokeWidth="2.1" strokeDasharray="3.2 1.6" strokeLinecap="round" />
            ))}
            <rect x="11.5" y="23.5" width="12" height="7" rx="1.4" fill="#FFFFFF" fillOpacity="0.7" stroke={ISO_STROKE} strokeOpacity="0.28" strokeWidth="0.8" />
          </g>
          {/* Upright hinged screen housing */}
          <IsoBox
            x0={-1.16}
            x1={-0.84}
            y0={-1.42}
            y1={1.42}
            z0={1.5}
            z1={30}
            topFill={node.status === 'alert' ? topFill : slateTop}
            leftFill={node.status === 'alert' ? leftFill : slateLeft}
            rightFill={node.status === 'alert' ? rightFill : slateRight}
            strokeWidth={1.5}
            r={1.8}
          />
          {/* Screen bezel & terminal/browser UI mapped onto front-right face */}
          <g transform={faceRightMatrix(-0.84, -1.42, 30)}>
            <rect x="2.6" y="2.6" width="34.6" height="23.2" rx="2.2" fill={`url(#${idPrefix}-screen-dark)`} stroke={ISO_STROKE} strokeWidth="0.9" />
            {/* Window traffic dots */}
            <circle cx="6.2" cy="6.2" r="1.2" fill="#F95738" />
            <circle cx="9.8" cy="6.2" r="1.2" fill="#D91E75" />
            <circle cx="13.4" cy="6.2" r="1.2" fill="#059669" />
            {/* URL / prompt bar */}
            <rect x="16.8" y="4.9" width="17.2" height="2.6" rx="1.3" fill="#3B3B54" />
            {/* 3 crisp terminal/code lines */}
            <line x1="5.6" y1="12" x2="21.5" y2="12" stroke="#FFFFFF" strokeWidth="1.6" strokeOpacity="0.85" strokeLinecap="round" />
            <line x1="5.6" y1="16.5" x2="28.5" y2="16.5" stroke={accent === '#E11D48' ? '#FDA4AF' : '#A78BFA'} strokeWidth="1.6" strokeLinecap="round" />
            <line x1="5.6" y1="21" x2="15" y2="21" stroke="#34D399" strokeWidth="1.6" strokeLinecap="round" />
            <rect x="17" y="19.8" width="2.6" height="2.6" rx="0.4" fill="#FFFFFF" fillOpacity="0.8" />
            {/* Diagonal glass glare */}
            <path d="M 27,3 L 34,3 L 22,25.5 L 17,25.5 Z" fill="#FFFFFF" fillOpacity="0.08" />
          </g>
          {renderStatusDot(...iso(1.18, 0.9, 1.5), node.status, isPaused)}
        </g>
      );
    }

    /* 2. Traffic / User Crowd Platform (`iso-crowd`) */
    case 'iso-crowd': {
      // 3x2 grid of miniature user pawns depth-sorted back-to-front by (x - y) ascending
      const pawnSpecs: Array<{ x: number; y: number; color: string }> = [
        { x: -0.68, y: 0.92, color: '#6D28D9' },
        { x: 0.56, y: 0.92, color: '#F95738' },
        { x: -0.68, y: 0.0, color: '#D91E75' },
        { x: 0.56, y: 0.0, color: '#059669' },
        { x: -0.68, y: -0.92, color: '#F95738' },
        { x: 0.56, y: -0.92, color: '#6D28D9' },
      ].sort((a, b) => a.x - a.y - (b.x - b.y));

      return (
        <g transform="translate(0, 2)">
          <IsoBaseSlab
            hx={1.5}
            hy={1.5}
            z0={-6}
            z1={0}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            shadowFilter={softShadowFilter}
          />
          {pawnSpecs.map((p, idx) => {
            const [sx, sy] = iso(p.x, p.y, 0);
            return (
              <g key={idx} transform={`translate(${sx}, ${sy})`}>
                <ellipse cx="0" cy="0.5" rx="4.6" ry="2.1" fill="#111116" fillOpacity="0.14" />
                {/* Isometric dome torso */}
                <path
                  d="M -4.6,0 Q -4.6,-8.5 0,-8.5 Q 4.6,-8.5 4.6,0 Z"
                  fill={p.color}
                  stroke={ISO_STROKE}
                  strokeWidth="1.25"
                  strokeLinejoin="round"
                />
                {/* Crisp circular head */}
                <circle cx="0" cy="-12.2" r="3.4" fill={p.color} stroke={ISO_STROKE} strokeWidth="1.25" />
                <circle cx="-1" cy="-13.2" r="0.9" fill="#FFFFFF" fillOpacity="0.68" />
              </g>
            );
          })}
          {renderStatusDot(...iso(1.15, 0.9, 0), node.status, isPaused)}
        </g>
      );
    }

    /* 3. Multi-Node Cluster / Region (`iso-cluster`) */
    case 'iso-cluster': {
      const workerTop = `url(#${idPrefix}-slate-top)`;
      const workerLeft = `url(#${idPrefix}-slate-left)`;
      const workerRight = `url(#${idPrefix}-slate-right)`;
      const ctrlTop = `url(#${idPrefix}-violet-top)`;
      const ctrlLeft = `url(#${idPrefix}-violet-left)`;
      const ctrlRight = `url(#${idPrefix}-violet-right)`;
      const dot1 = node.status === 'alert' ? '#E11D48' : '#059669';

      return (
        <g transform="translate(0, 3)">
          <IsoBaseSlab
            hx={1.55}
            hy={1.55}
            z0={-6}
            z1={0}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            shadowFilter={softShadowFilter}
          />
          {/* Corner bracket markers on deck top */}
          <g transform={faceTopMatrix(-1.42, -1.42, 0)} fill="none" stroke={ramp.accent} strokeOpacity="0.5" strokeWidth="1.5" strokeLinecap="round">
            <path d="M 1,7 L 1,1 L 7,1" />
            <path d="M 33,1 L 39,1 L 39,7" />
            <path d="M 39,33 L 39,39 L 33,39" />
            <path d="M 7,39 L 1,39 L 1,33" />
          </g>
          {/* Subtle interconnect traces between towers */}
          <g fill="none" stroke={ramp.accent} strokeWidth="1.3" strokeOpacity="0.55" strokeDasharray="3 2">
            <path d={`M ${iso(-0.6, 0.2, 0)[0]} ${iso(-0.6, 0.2, 0)[1]} L ${iso(0.05, -0.55, 0)[0]} ${iso(0.05, -0.55, 0)[1]}`} />
            <path d={`M ${iso(0.6, 0.2, 0)[0]} ${iso(0.6, 0.2, 0)[1]} L ${iso(0.05, -0.55, 0)[0]} ${iso(0.05, -0.55, 0)[1]}`} />
          </g>
          {/* Back-left worker tower (tallest) */}
          <IsoBox
            x0={-1.08}
            x1={-0.25}
            y0={0.18}
            y1={1.02}
            z0={0}
            z1={30}
            topFill={workerTop}
            leftFill={workerLeft}
            rightFill={workerRight}
            strokeWidth={1.35}
            r={1.2}
          />
          <g transform={faceRightMatrix(-0.25, 0.18, 30)}>
            <line x1="2.2" y1="7" x2="9.4" y2="7" stroke={ISO_STROKE} strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="2.2" y1="12" x2="9.4" y2="12" stroke={ISO_STROKE} strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="8" cy="21" r="1.7" fill={dot1} stroke="#FFFFFF" strokeWidth="0.6" />
          </g>
          {/* Back-right worker tower */}
          <IsoBox
            x0={0.25}
            x1={1.08}
            y0={0.18}
            y1={1.02}
            z0={0}
            z1={24}
            topFill={workerTop}
            leftFill={workerLeft}
            rightFill={workerRight}
            strokeWidth={1.35}
            r={1.2}
          />
          <g transform={faceRightMatrix(1.08, 0.18, 24)}>
            <line x1="2.2" y1="6.5" x2="9.4" y2="6.5" stroke={ISO_STROKE} strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />
            <line x1="2.2" y1="11.5" x2="9.4" y2="11.5" stroke={ISO_STROKE} strokeOpacity="0.3" strokeWidth="1.4" strokeLinecap="round" />
            <circle cx="8" cy="18" r="1.7" fill={dot1} stroke="#FFFFFF" strokeWidth="0.6" />
          </g>
          {/* Front compact control-plane cube */}
          <IsoBox
            x0={-0.46}
            x1={0.5}
            y0={-1.08}
            y1={-0.16}
            z0={0}
            z1={16}
            topFill={node.status === 'alert' ? topFill : ctrlTop}
            leftFill={node.status === 'alert' ? leftFill : ctrlLeft}
            rightFill={node.status === 'alert' ? rightFill : ctrlRight}
            strokeWidth={1.35}
            r={1.2}
          />
          <g transform={faceRightMatrix(0.5, -1.08, 16)}>
            <rect x="2.2" y="3.5" width="8.5" height="3.2" rx="0.8" fill={node.status === 'alert' ? '#E11D48' : '#6D28D9'} fillOpacity="0.8" />
            <circle cx="3.8" cy="11" r="1.6" fill="#059669" stroke="#FFFFFF" strokeWidth="0.6" />
            <circle cx="8.2" cy="11" r="1.6" fill="#F95738" stroke="#FFFFFF" strokeWidth="0.6" />
          </g>
        </g>
      );
    }

    /* 4. Tall 3U Server Rack Tower (`iso-server`) */
    case 'iso-server': {
      const ledColor = node.status === 'alert' ? '#E11D48' : '#059669';
      return (
        <g transform="translate(0, 7)">
          <IsoBaseSlab
            hx={1.2}
            hy={1.2}
            z0={-6}
            z1={-2}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            shadowFilter={softShadowFilter}
          />
          <IsoBox
            x0={-0.88}
            x1={0.88}
            y0={-1.0}
            y1={1.0}
            z0={-2}
            z1={34}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={1.8}
          />
          {/* Top exhaust grill lines */}
          <g transform={faceTopMatrix(-0.62, -0.7, 34)}>
            {[3, 8, 13].map((v) => (
              <line key={v} x1="1" y1={v} x2="18.5" y2={v} stroke={ISO_STROKE} strokeOpacity="0.26" strokeWidth="1.4" strokeLinecap="round" />
            ))}
          </g>
          {/* Side accent stripe */}
          <g transform={faceLeftMatrix(-0.88, -1.0, 34)}>
            <rect x="4" y="6" width="16.5" height="24" rx="2" fill="#FFFFFF" fillOpacity="0.25" stroke={ISO_STROKE} strokeOpacity="0.16" strokeWidth="0.9" />
            {[10, 15, 20, 25].map((vy) => (
              <line key={vy} x1="7" y1={vy} x2="17.5" y2={vy} stroke={ramp.accent} strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
            ))}
          </g>
          {/* 3U drive / blade bays on front-right face */}
          <g transform={faceRightMatrix(0.88, -1.0, 34)}>
            {[3, 13.5, 24].map((by, idx) => (
              <g key={idx}>
                <rect x="2.6" y={by} width="22.8" height="8.5" rx="1.6" fill="#FFFFFF" fillOpacity="0.72" stroke={ISO_STROKE} strokeOpacity="0.45" strokeWidth="0.9" />
                {/* Vent slits */}
                <line x1="5.2" y1={by + 3} x2="14.2" y2={by + 3} stroke={ISO_STROKE} strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
                <line x1="5.2" y1={by + 5.6} x2="14.2" y2={by + 5.6} stroke={ISO_STROKE} strokeOpacity="0.38" strokeWidth="1.2" strokeLinecap="round" />
                {/* 2 status LEDs */}
                <circle cx="19" cy={by + 4.25} r="1.4" fill={idx === 2 ? ramp.accent : ledColor} />
                <circle cx="22.6" cy={by + 4.25} r="1.2" fill={idx === 0 ? '#059669' : '#D8D8E4'} />
              </g>
            ))}
          </g>
          {renderStatusDot(...iso(0.88, 0.85, 34), node.status, isPaused)}
        </g>
      );
    }

    /* 5. Shipping Container Pod Cube (`iso-pod`) */
    case 'iso-pod': {
      return (
        <g transform="translate(0, 5)">
          <IsoBaseSlab
            hx={1.32}
            hy={1.32}
            z0={-6}
            z1={-2}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            shadowFilter={softShadowFilter}
          />
          <IsoBox
            x0={-1.02}
            x1={1.02}
            y0={-1.02}
            y1={1.02}
            z0={-2}
            z1={24}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={1.6}
          />
          {/* Top face container ribs & center hatch */}
          <g transform={faceTopMatrix(-1.02, -1.02, 24)}>
            {[5, 10, 18.5, 23.5].map((vy) => (
              <line key={vy} x1="3.2" y1={vy} x2="25.4" y2={vy} stroke={ramp.accent} strokeOpacity="0.28" strokeWidth="1.6" strokeLinecap="round" />
            ))}
            <rect x="9.8" y="9.8" width="9" height="9" rx="1.8" fill="#FFFFFF" fillOpacity="0.88" stroke={ISO_STROKE} strokeOpacity="0.5" strokeWidth="1.1" />
            <circle cx="14.3" cy="14.3" r="2.2" fill={ramp.accent} />
          </g>
          {/* Left face vertical shipping-container corrugation louvers */}
          <g transform={faceLeftMatrix(-1.02, -1.02, 24)}>
            {[4.5, 9.5, 14.5, 19.5, 24].map((ux) => (
              <line key={ux} x1={ux} y1="3.5" x2={ux} y2="22.5" stroke={ISO_STROKE} strokeOpacity="0.22" strokeWidth="1.8" strokeLinecap="round" />
            ))}
          </g>
          {/* Right face cargo double doors + latch bars + health LED */}
          <g transform={faceRightMatrix(1.02, -1.02, 24)}>
            <rect x="2.8" y="2.8" width="23" height="20.4" rx="1.6" fill="none" stroke={ISO_STROKE} strokeOpacity="0.34" strokeWidth="1" />
            <line x1="14.3" y1="2.8" x2="14.3" y2="23.2" stroke={ISO_STROKE} strokeOpacity="0.4" strokeWidth="1.1" />
            <line x1="11.4" y1="7" x2="11.4" y2="19" stroke={ramp.accent} strokeWidth="1.6" strokeLinecap="round" />
            <line x1="17.2" y1="7" x2="17.2" y2="19" stroke={ramp.accent} strokeWidth="1.6" strokeLinecap="round" />
            <rect x="4.8" y="4.8" width="4.4" height="2.4" rx="0.8" fill="#FFFFFF" fillOpacity="0.85" />
          </g>
          {renderStatusDot(...iso(1.02, 0.72, 24), node.status, isPaused)}
        </g>
      );
    }

    /* 6. Silicon IC / Kernel / CPU / GPU Chip (`iso-chip`) */
    case 'iso-chip': {
      const pinPositions = [-0.95, -0.47, 0, 0.47, 0.95];
      return (
        <g transform="translate(0, 2)">
          <path
            d={roundedPoly(
              [iso(-1.55, 1.55, -7), iso(1.55, 1.55, -7), iso(1.55, -1.55, -7), iso(-1.55, -1.55, -7)],
              5
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Protruding metallic pins along front-left (y = -1.4..-1.75) */}
          {pinPositions.map((px, i) => (
            <path
              key={`lp-${i}`}
              d={rawPoly([
                iso(px - 0.1, -1.36, -1),
                iso(px + 0.1, -1.36, -1),
                iso(px + 0.1, -1.78, -5.5),
                iso(px - 0.1, -1.78, -5.5),
              ])}
              fill="#D8D8E4"
              stroke={ISO_STROKE}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
          ))}
          {/* Protruding metallic pins along front-right (x = 1.4..1.75) */}
          {pinPositions.map((py, i) => (
            <path
              key={`rp-${i}`}
              d={rawPoly([
                iso(1.36, py - 0.1, -1),
                iso(1.36, py + 0.1, -1),
                iso(1.78, py + 0.1, -5.5),
                iso(1.78, py - 0.1, -5.5),
              ])}
              fill="#C7C7D6"
              stroke={ISO_STROKE}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
          ))}
          {/* Wide flat IC body */}
          <IsoBox
            x0={-1.38}
            x1={1.38}
            y0={-1.38}
            y1={1.38}
            z0={-6}
            z1={8}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={2}
          />
          {/* Etched silicon die & copper circuit traces */}
          <g transform={faceTopMatrix(-1.38, -1.38, 8)}>
            {/* Fine traces fanning outward */}
            <g stroke={ramp.accent} strokeOpacity="0.45" strokeWidth="1.35" strokeLinecap="round">
              <line x1="12" y1="2" x2="12" y2="10.5" />
              <line x1="19.3" y1="2" x2="19.3" y2="10.5" />
              <line x1="26.6" y1="2" x2="26.6" y2="10.5" />
              <line x1="12" y1="28.1" x2="12" y2="36.6" />
              <line x1="19.3" y1="28.1" x2="19.3" y2="36.6" />
              <line x1="26.6" y1="28.1" x2="26.6" y2="36.6" />
              <line x1="2" y1="12" x2="10.5" y2="12" />
              <line x1="2" y1="19.3" x2="10.5" y2="19.3" />
              <line x1="2" y1="26.6" x2="10.5" y2="26.6" />
              <line x1="28.1" y1="12" x2="36.6" y2="12" />
              <line x1="28.1" y1="19.3" x2="36.6" y2="19.3" />
              <line x1="28.1" y1="26.6" x2="36.6" y2="26.6" />
            </g>
            {/* Outer etched die */}
            <rect x="9.6" y="9.6" width="19.4" height="19.4" rx="2.6" fill="#FFFFFF" fillOpacity="0.92" stroke={ISO_STROKE} strokeWidth="1.25" />
            {/* Inner active core square */}
            <rect x="13.8" y="13.8" width="11" height="11" rx="1.6" fill={ramp.accent} fillOpacity="0.9" stroke={ISO_STROKE} strokeWidth="0.9" />
            <circle cx="19.3" cy="19.3" r="2.2" fill="#FFFFFF" fillOpacity="0.88" />
          </g>
          {renderStatusDot(...iso(1.15, 0.85, 8), node.status, isPaused)}
        </g>
      );
    }

    /* 7. Sleek 1U Network Switch / Load Balancer (`iso-switch`) */
    case 'iso-switch': {
      const linkColor = node.status === 'alert' ? '#E11D48' : '#059669';
      return (
        <g transform="translate(0, 4)">
          <path
            d={roundedPoly(
              [iso(-1.18, 1.88, -8), iso(1.18, 1.88, -8), iso(1.18, -1.88, -8), iso(-1.18, -1.88, -8)],
              4
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          <IsoBox
            x0={-1.15}
            x1={1.15}
            y0={-1.85}
            y1={1.85}
            z0={-6}
            z1={10}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={1.8}
          />
          {/* Bidirectional routing arrows on top face */}
          <g transform={faceTopMatrix(-1.15, -1.85, 10)} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <line x1="10" y1="11.5" x2="42" y2="11.5" stroke={ramp.accent} strokeWidth="2.4" />
            <polyline points="35.5,7.2 42,11.5 35.5,15.8" stroke={ramp.accent} strokeWidth="2.4" />
            <line x1="42" y1="21" x2="10" y2="21" stroke={ISO_STROKE} strokeWidth="2.2" />
            <polyline points="16.5,16.7 10,21 16.5,25.3" stroke={ISO_STROKE} strokeWidth="2.2" />
          </g>
          {/* 5 Ethernet / SFP ports + link LEDs on front-right face */}
          <g transform={faceRightMatrix(1.15, -1.85, 10)}>
            {[4.5, 13.5, 22.5, 31.5, 40.5].map((px, i) => (
              <g key={i}>
                <rect x={px} y="6.8" width="6.2" height="5.8" rx="1" fill="#181826" stroke={ISO_STROKE} strokeWidth="0.7" />
                <rect x={px + 1.5} y="10.8" width="3.2" height="1.2" rx="0.4" fill="#FFFFFF" fillOpacity="0.45" />
                <circle cx={px + 3.1} cy="4.2" r="1.4" fill={i === 4 ? '#F95738' : linkColor} />
              </g>
            ))}
          </g>
          {/* Front-left rack ear vents */}
          <g transform={faceLeftMatrix(-1.15, -1.85, 10)}>
            <line x1="4" y1="6.5" x2="22" y2="6.5" stroke={ISO_STROKE} strokeOpacity="0.28" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="4" y1="10.5" x2="17" y2="10.5" stroke={ramp.accent} strokeOpacity="0.5" strokeWidth="1.8" strokeLinecap="round" />
          </g>
          {renderStatusDot(...iso(1.15, 1.48, 10), node.status, isPaused)}
        </g>
      );
    }

    /* 8. Extruded Hexagonal Control Plane / API Hub (`iso-api`) */
    case 'iso-api': {
      const R = 1.56;
      const z0 = -6;
      const z1 = 16;
      const ring: Array<[number, number]> = Array.from({ length: 6 }, (_, i) => {
        const ang = (i * Math.PI) / 3 + Math.PI / 6;
        return [R * Math.cos(ang), R * Math.sin(ang)];
      });

      // Build all 6 side faces and sort back-to-front by centroid (x - y) ascending
      const sides = ring.map((a, i) => {
        const b = ring[(i + 1) % 6];
        const mx = (a[0] + b[0]) * 0.5;
        const my = (a[1] + b[1]) * 0.5;
        const depth = mx - my;
        const isRightFacing = mx + my >= 0;
        const shade = isRightFacing ? rightFill : leftFill;
        return {
          depth,
          pts: [iso(a[0], a[1], z1), iso(b[0], b[1], z1), iso(b[0], b[1], z0), iso(a[0], a[1], z0)] as Pt2[],
          fill: shade,
          mx,
          my,
        };
      });
      const visibleSides = sides.sort((a, b) => a.depth - b.depth).slice(-3);
      const topPts: Pt2[] = ring.map(([x, y]) => iso(x, y, z1));
      const shadowPts: Pt2[] = ring.map(([x, y]) => iso(x, y, z0 - 2));

      return (
        <g transform="translate(0, 4)">
          <path d={roundedPoly(shadowPts, 3)} fill="#111116" filter={softShadowFilter} />
          {/* 3 front-facing extruded hexagonal walls */}
          {visibleSides.map((s, idx) => (
            <path
              key={idx}
              d={rawPoly(s.pts)}
              fill={s.fill}
              stroke={ISO_STROKE}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
          ))}
          {/* Subtle API port pins on the two outermost front walls */}
          {[visibleSides[1], visibleSides[2]].map((s, idx) => {
            if (!s) return null;
            const [px, py] = iso(s.mx * 1.03, s.my * 1.03, (z0 + z1) * 0.5);
            return (
              <circle
                key={`pin-${idx}`}
                cx={px}
                cy={py}
                r="2.4"
                fill="#FFFFFF"
                stroke={ISO_STROKE}
                strokeWidth="1.1"
              />
            );
          })}
          {/* Flat-topped hexagonal cap */}
          <path
            d={roundedPoly(topPts, 2)}
            fill={topFill}
            stroke={ISO_STROKE}
            strokeWidth="1.55"
            strokeLinejoin="round"
          />
          {/* Subtle inner white rim */}
          <path
            d={roundedPoly(
              ring.map(([x, y]) => iso(x * 0.84, y * 0.84, z1)),
              1.6
            )}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.72"
            strokeWidth="1.15"
          />
          {/* Control-hub wheel emblem centered on top hex face */}
          <g transform={faceTopMatrix(0, 0, z1)} fill="none" strokeLinecap="round">
            <circle cx="0" cy="0" r="10.5" stroke={ramp.accent} strokeWidth="2.1" />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1={round2(Math.cos(rad) * 3.8)}
                  y1={round2(Math.sin(rad) * 3.8)}
                  x2={round2(Math.cos(rad) * 13.8)}
                  y2={round2(Math.sin(rad) * 13.8)}
                  stroke={ISO_STROKE}
                  strokeWidth="1.6"
                />
              );
            })}
            <circle cx="0" cy="0" r="4" fill={ramp.accent} stroke={ISO_STROKE} strokeWidth="1.2" />
          </g>
          {renderStatusDot(...iso(R * 0.65, R * 0.35, z1), node.status, isPaused)}
        </g>
      );
    }

    /* 9. Armored Security Vault / Safe (`iso-vault`) */
    case 'iso-vault': {
      const lockColor = node.status === 'alert' ? '#E11D48' : '#059669';
      return (
        <g transform="translate(0, 4)">
          <path
            d={roundedPoly(
              [iso(-1.22, 1.22, -8), iso(1.22, 1.22, -8), iso(1.22, -1.22, -8), iso(-1.22, -1.22, -8)],
              4
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Heavy safe body */}
          <IsoBox
            x0={-1.12}
            x1={1.12}
            y0={-1.12}
            y1={1.12}
            z0={-6}
            z1={24}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.65}
            r={2}
          />
          {/* Chamfered top armor bezel */}
          <IsoBox
            x0={-0.84}
            x1={0.84}
            y0={-0.84}
            y1={0.84}
            z0={24}
            z1={27.5}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.35}
            r={1.4}
          />
          {/* Keyhole lock mark on top bezel */}
          <g transform={faceTopMatrix(0, 0, 27.5)}>
            <circle cx="0" cy="-1.2" r="2.6" fill={ramp.accent} />
            <rect x="-1.2" y="0.5" width="2.4" height="4" rx="0.8" fill={ramp.accent} />
          </g>
          {/* Heavy recessed vault door & combination dial on front-right face */}
          <g transform={faceRightMatrix(1.12, -1.12, 24)}>
            <rect x="3.5" y="3.2" width="24.2" height="23.6" rx="2.4" fill="#FFFFFF" fillOpacity="0.6" stroke={ISO_STROKE} strokeWidth="1.25" />
            {/* 2 heavy hinges */}
            <rect x="1.8" y="6.2" width="3.2" height="5" rx="0.9" fill={ISO_STROKE} />
            <rect x="1.8" y="18.2" width="3.2" height="5" rx="0.9" fill={ISO_STROKE} />
            {/* Combination dial + 4 ticks */}
            <circle cx="16.2" cy="15.2" r="6.8" fill={ramp.soft} stroke={ISO_STROKE} strokeWidth="1.3" />
            <circle cx="16.2" cy="15.2" r="2.8" fill={ramp.accent} stroke={ISO_STROKE} strokeWidth="1" />
            <line x1="16.2" y1="9.6" x2="16.2" y2="11.6" stroke={ISO_STROKE} strokeWidth="1.3" strokeLinecap="round" />
            <line x1="16.2" y1="18.8" x2="16.2" y2="20.8" stroke={ISO_STROKE} strokeWidth="1.3" strokeLinecap="round" />
            <line x1="10.6" y1="15.2" x2="12.6" y2="15.2" stroke={ISO_STROKE} strokeWidth="1.3" strokeLinecap="round" />
            <line x1="19.8" y1="15.2" x2="21.8" y2="15.2" stroke={ISO_STROKE} strokeWidth="1.3" strokeLinecap="round" />
            {/* Locked status LED */}
            <circle cx="24" cy="6.6" r="1.9" fill={lockColor} stroke="#FFFFFF" strokeWidth="0.7" />
          </g>
          {renderStatusDot(...iso(0.84, 0.72, 27.5), node.status, isPaused)}
        </g>
      );
    }

    /* 10. Tall Narrow Firewall / Policy Shield Monolith (`iso-shield`) */
    case 'iso-shield': {
      const barColor = node.status === 'alert' ? '#E11D48' : ramp.accent;
      return (
        <g transform="translate(0, 7)">
          <IsoBaseSlab
            hx={1.2}
            hy={1.2}
            z0={-6}
            z1={-2}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            shadowFilter={softShadowFilter}
          />
          {/* Tall narrow architectural monolith */}
          <IsoBox
            x0={-0.5}
            x1={0.5}
            y0={-1.02}
            y1={1.02}
            z0={-2}
            z1={36}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.65}
            r={1.8}
          />
          {/* Top accent cap strip */}
          <g transform={faceTopMatrix(-0.34, -0.78, 36)}>
            <rect x="0" y="0" width="21.8" height="9.5" rx="2" fill={barColor} fillOpacity="0.88" />
          </g>
          {/* Embossed shield emblem + policy status bar on front-right face */}
          <g transform={faceRightMatrix(0.5, -1.02, 36)}>
            <path
              d="M 14.3,6 L 23.6,9.6 L 22.6,18.2 C 21.4,22.8 18.2,25.5 14.3,27.2 C 10.4,25.5 7.2,22.8 6,18.2 L 5,9.6 Z"
              fill="#FFFFFF"
              stroke={ISO_STROKE}
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <path
              d="M 10.6,16.5 L 13.4,19.4 L 18.4,13.6"
              fill="none"
              stroke={barColor}
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Policy status bar */}
            <rect x="5.6" y="30.8" width="17.4" height="3.2" rx="1.6" fill={barColor} />
          </g>
          {/* Side vertical security groove */}
          <g transform={faceLeftMatrix(-0.5, -1.02, 36)}>
            <line x1="7" y1="6" x2="7" y2="32" stroke={barColor} strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          {renderStatusDot(...iso(0.5, 0.82, 36), node.status, isPaused)}
        </g>
      );
    }

    /* 11. Angled Telemetry Display Monitor (`iso-monitor`) */
    case 'iso-monitor': {
      const waveColor = node.status === 'alert' ? '#FB7185' : '#34D399';
      return (
        <g transform="translate(0, 7)">
          <IsoBaseSlab
            hx={1.15}
            hy={1.15}
            z0={-6}
            z1={-2}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            shadowFilter={softShadowFilter}
          />
          {/* Slim center pedestal */}
          <IsoBox
            x0={-0.28}
            x1={0.28}
            y0={-0.32}
            y1={0.32}
            z0={-2}
            z1={7}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            strokeWidth={1.3}
            r={1}
          />
          {/* Wide telemetry monitor housing */}
          <IsoBox
            x0={-0.38}
            x1={0.38}
            y0={-1.52}
            y1={1.52}
            z0={7}
            z1={34}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.6}
            r={1.8}
          />
          {/* Dark bezel screen w/ sparkline wave & 3 mini bar columns */}
          <g transform={faceRightMatrix(0.38, -1.52, 34)}>
            <rect x="2.6" y="2.8" width="37.4" height="21.4" rx="2.2" fill={`url(#${idPrefix}-screen-dark)`} stroke={ISO_STROKE} strokeWidth="0.9" />
            {/* Grid baseline */}
            <line x1="6" y1="13" x2="36.5" y2="13" stroke="#FFFFFF" strokeOpacity="0.12" strokeWidth="0.8" />
            {/* Sparkline telemetry wave */}
            <polyline
              points="5.8,11.8 10.6,11.8 13.8,6.8 17.6,14.2 21.8,8.8 25.4,11.8 30.2,6.2 33.8,10.2 36.8,10.2"
              fill="none"
              stroke={waveColor}
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* 3 mini vertical bar columns in Emerald / Coral / Violet */}
            <rect x="7" y="17.8" width="5.2" height="4.2" rx="1" fill="#059669" />
            <rect x="14.5" y="15.8" width="5.2" height="6.2" rx="1" fill="#F95738" />
            <rect x="22" y="16.8" width="5.2" height="5.2" rx="1" fill="#8B5CF6" />
            <circle cx="33.5" cy="19.5" r="2.1" fill={waveColor} />
          </g>
          {renderStatusDot(...iso(0.38, 1.32, 34), node.status, isPaused)}
        </g>
      );
    }

    /* 12. Stacked GitOps Blueprint Cards (`iso-gitops`) */
    case 'iso-gitops': {
      return (
        <g transform="translate(0, 3)">
          <path
            d={roundedPoly(
              [iso(-1.3, 1.35, -8), iso(1.35, 1.35, -8), iso(1.35, -1.3, -8), iso(-1.3, -1.3, -8)],
              4
            )}
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Card 1 (bottom) */}
          <IsoBox
            x0={-1.18}
            x1={1.32}
            y0={-1.26}
            y1={1.24}
            z0={-6}
            z1={-1}
            topFill={slateTop}
            leftFill={slateLeft}
            rightFill={slateRight}
            strokeWidth={1.35}
            r={1.8}
          />
          {/* Card 2 (middle, slightly offset) */}
          <IsoBox
            x0={-1.32}
            x1={1.18}
            y0={-1.12}
            y1={1.38}
            z0={2}
            z1={7}
            topFill={`url(#${idPrefix}-violet-top)`}
            leftFill={`url(#${idPrefix}-violet-left)`}
            rightFill={`url(#${idPrefix}-violet-right)`}
            strokeWidth={1.4}
            r={1.8}
          />
          {/* Card 3 (top hero card) */}
          <IsoBox
            x0={-1.24}
            x1={1.24}
            y0={-1.24}
            y1={1.24}
            z0={10}
            z1={15}
            topFill={topFill}
            leftFill={leftFill}
            rightFill={rightFill}
            strokeWidth={1.55}
            r={1.8}
          />
          {/* Git branch & merge graph mapped onto top card */}
          <g transform={faceTopMatrix(-1.24, -1.24, 15)} fill="none" strokeLinecap="round">
            <line x1="11.5" y1="7.5" x2="11.5" y2="27.5" stroke={ISO_STROKE} strokeWidth="2.1" />
            <path d="M 24.5,10 C 24.5,19 16,17 11.5,24.5" stroke={ramp.accent} strokeWidth="2.2" />
            <circle cx="11.5" cy="7.5" r="3.4" fill="#FFFFFF" stroke={ISO_STROKE} strokeWidth="1.5" />
            <circle cx="11.5" cy="27.5" r="3.4" fill="#FFFFFF" stroke={ISO_STROKE} strokeWidth="1.5" />
            <circle cx="24.5" cy="9.5" r="3.4" fill={ramp.accent} stroke={ISO_STROKE} strokeWidth="1.5" />
            <circle cx="11.5" cy="17.5" r="2.2" fill="#059669" stroke={ISO_STROKE} strokeWidth="1.1" />
          </g>
          {renderStatusDot(...iso(1.12, 0.9, 15), node.status, isPaused)}
        </g>
      );
    }

    /* 13. Stacked 3D Database / Raft Cylinder (`iso-cylinder`) */
    case 'iso-cylinder': {
      const showCrown = isLeaderNode(node);
      return (
        <g>
          <ellipse cx="0" cy="24" rx="38" ry="13.5" fill="#111116" filter={softShadowFilter} />
          {/* Cylinder side body */}
          <path
            d="M -38,-14 L -38,14 A 38 13.5 0 0 0 38,14 L 38,-14 Z"
            fill={leftFill}
            stroke={ISO_STROKE}
            strokeWidth="1.65"
            strokeLinejoin="round"
          />
          {/* Right-side tonal wrap shadow */}
          <path
            d="M 4,-1 L 4,27 A 38 13.5 0 0 0 38,14 L 38,-14 A 38 13.5 0 0 1 4,-1 Z"
            fill={ramp.sideRight}
            fillOpacity="0.58"
            stroke="none"
          />
          {/* Specular sheen stripe */}
          <path
            d="M -22,-3 L -22,19"
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="4.8"
            strokeLinecap="round"
          />
          {/* Crisp mid-seam rings */}
          <path
            d="M -38,-1 A 38 13.5 0 0 0 38,-1"
            fill="none"
            stroke={ISO_STROKE}
            strokeWidth="1.4"
            strokeOpacity="0.38"
          />
          <path
            d="M -38,7.5 A 38 13.5 0 0 0 38,7.5"
            fill="none"
            stroke={ISO_STROKE}
            strokeWidth="1.2"
            strokeOpacity="0.28"
          />
          {/* Top beveled ellipse cap */}
          <ellipse cx="0" cy="-14" rx="38" ry="13.5" fill={topFill} stroke={ISO_STROKE} strokeWidth="1.65" />
          <ellipse
            cx="0"
            cy="-14"
            rx="32"
            ry="10.2"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.3"
          />
          <path
            d="M -18,-18 A 21 7 0 0 1 15,-19"
            fill="none"
            stroke={ramp.accent}
            strokeOpacity="0.36"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* 3 front status / quorum LEDs */}
          {[-11, 0, 11].map((dx, i) => (
            <circle
              key={i}
              cx={dx}
              cy={i === 1 ? 18.8 : 17.5}
              r="2.4"
              fill={node.status === 'alert' && i === 2 ? '#E11D48' : i === 0 ? ramp.accent : '#059669'}
              stroke="#FFFFFF"
              strokeWidth="0.9"
            />
          ))}
          {/* Floating Leader crown */}
          {showCrown && (
            <g transform="translate(0, -34)">
              <polygon
                points="-10,6 -12,-3 -5,1 0,-7 5,1 12,-3 10,6"
                fill={`url(#${idPrefix}-crown-grad)`}
                stroke={ISO_STROKE}
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <circle cx="0" cy="-7" r="1.7" fill="#FFFFFF" stroke={ISO_STROKE} strokeWidth="0.9" />
              <line x1="-6" y1="3.4" x2="6" y2="3.4" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          )}
        </g>
      );
    }

    /* 14. Wireframe Globe & Orbital Ring on Pedestal (`iso-globe`) */
    case 'iso-globe':
      return (
        <g>
          <g transform="translate(0, 20)">
            <IsoBaseSlab
              hx={0.96}
              hy={0.96}
              z0={-5}
              z1={0}
              topFill={topFill}
              leftFill={leftFill}
              rightFill={rightFill}
              shadowFilter={softShadowFilter}
            />
          </g>
          {/* Compact riser post */}
          <rect x="-3.2" y="13" width="6.4" height="7" rx="1" fill={ramp.sideRight} stroke={ISO_STROKE} strokeWidth="1.35" />

          {/* Orbit ring back half */}
          <path
            d="M -39,-2 A 40 12 -16 0 1 39,-12.5"
            fill="none"
            stroke="#6D28D9"
            strokeWidth="1.4"
            strokeOpacity="0.4"
            strokeDasharray="4 3"
          />

          {/* Main wireframe globe */}
          <circle
            cx="0"
            cy="-8"
            r="23"
            fill={`url(#${idPrefix}-globe-body)`}
            stroke={ISO_STROKE}
            strokeWidth="1.65"
          />
          <ellipse cx="0" cy="-8" rx="9.8" ry="23" fill="none" stroke={ISO_STROKE} strokeWidth="1.1" strokeOpacity="0.42" />
          <ellipse cx="0" cy="-8" rx="18" ry="23" fill="none" stroke={ISO_STROKE} strokeWidth="0.95" strokeOpacity="0.26" />
          <ellipse cx="0" cy="-8" rx="23" ry="7" fill="none" stroke={ISO_STROKE} strokeWidth="1.1" strokeOpacity="0.42" />
          <path d="M -19.5,-19 A 20 5.5 0 0 0 19.5,-19" fill="none" stroke={ISO_STROKE} strokeWidth="0.95" strokeOpacity="0.28" />
          <path d="M -19.5,3 A 20 5.5 0 0 0 19.5,3" fill="none" stroke={ISO_STROKE} strokeWidth="0.95" strokeOpacity="0.28" />
          <path d="M -14,-20.5 A 17 17 0 0 1 -4,-26.5" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeOpacity="0.86" />

          {/* Orbit ring front half */}
          <path
            d="M 39,-12.5 A 40 12 -16 0 1 -39,-2"
            fill="none"
            stroke="#6D28D9"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <circle cx="-25" cy="1" r="3.1" fill="#F95738" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="23" cy="-4.5" r="2.7" fill="#059669" stroke="#FFFFFF" strokeWidth="1" />
        </g>
      );

    /* 15. Passive Dashed Isometric Floor Boundary (`iso-zone`) */
    case 'iso-zone': {
      const cornerTag = getZoneCornerTag(node);
      return (
        <g>
          <path
            d="M -45,2 Q -52,6 -45,10 L -7,28 Q 0,31 7,28 L 45,10 Q 52,6 45,2 L 7,-16 Q 0,-19 -7,-16 Z"
            fill="#FFFFFF"
            fillOpacity="0.72"
            stroke="none"
          />
          <path
            d="M -45,2 Q -52,6 -45,10 L -7,28 Q 0,31 7,28 L 45,10 Q 52,6 45,2 L 7,-16 Q 0,-19 -7,-16 Z"
            fill={ramp.top}
            fillOpacity="0.65"
            stroke={ISO_STROKE}
            strokeOpacity="0.5"
            strokeWidth="1.5"
            strokeDasharray="5 3.5"
            strokeLinejoin="round"
          />
          <path
            d="M -33,3 Q -38,6 -33,9 L -5,22 Q 0,24.5 5,22 L 33,9 Q 38,6 33,3 L 5,-10 Q 0,-12.5 -5,-10 Z"
            fill="none"
            stroke={ramp.accent}
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          <g transform="translate(0, 6)">
            <rect
              x={-(cornerTag.length * 3.4 + 10)}
              y="-8.5"
              width={cornerTag.length * 6.8 + 20}
              height="17"
              rx="8.5"
              ry="8.5"
              fill="#FFFFFF"
              stroke={ISO_STROKE}
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
            <text
              x="0"
              y="3"
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="0.08em"
              fill={ramp.accent}
            >
              {cornerTag}
            </text>
          </g>
          {renderStatusDot(31, 4, node.status, isPaused)}
        </g>
      );
    }
  }
}
