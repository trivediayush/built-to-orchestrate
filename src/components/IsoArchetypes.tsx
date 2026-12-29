import type {
  IsoBlockGlyph,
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
 * Exact Vibrant Studio Light Palette — ZERO warm beige, brown, generic blue, or neon.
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
    sideRight: '#CFCFE0',
    accent: '#4A4A5A',
    soft: '#EBEBF2',
  },
};

type RampKey = keyof typeof STUDIO_PALETTE;
const RAMP_KEYS: RampKey[] = ['coral', 'violet', 'magenta', 'emerald', 'crimson', 'slate'];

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
      if (resolved.primitive === 'iso-block') {
        if (resolved.glyph === 'pod') return 'coral';
        if (resolved.glyph === 'lb' || resolved.glyph === 'api' || resolved.glyph === 'network') {
          return 'violet';
        }
        if (resolved.glyph === 'shield') return 'crimson';
      }
      return 'slate';
  }
}

export function renderAccentGradients(idPrefix: string) {
  return (
    <>
      {/* Shared soft blurred ground drop-shadow for all tactile 3D primitives */}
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
      return { cy: 28, rx: 52, ry: 12 };
    case 'iso-cylinder':
      return { cy: 33, rx: 40, ry: 12 };
    case 'iso-globe':
      return { cy: 33, rx: 36, ry: 11 };
    case 'iso-device':
      return { cy: 32, rx: 42, ry: 12 };
    case 'iso-crowd':
      return { cy: 32, rx: 46, ry: 13 };
    case 'iso-block':
    default:
      return { cy: 32, rx: 44, ry: 12.5 };
  }
}

export function getPrimitiveRadius(primitive: IsoPrimitive): number {
  switch (primitive) {
    case 'iso-zone':
      return 52;
    case 'iso-globe':
      return 38;
    case 'iso-cylinder':
      return 42;
    case 'iso-crowd':
      return 48;
    case 'iso-device':
    case 'iso-block':
    default:
      return 46;
  }
}

export function getPrimitiveLabelY(primitive: IsoPrimitive): number {
  return primitive === 'iso-zone' ? 48 : 50;
}

export function getPrimitiveTopOffset(primitive: IsoPrimitive, isLeader: boolean): number {
  if (primitive === 'iso-cylinder' && isLeader) return -42;
  if (primitive === 'iso-globe') return -38;
  return -34;
}

function renderStatusDot(cx: number, cy: number, status: SceneNode['status'], isPaused: boolean) {
  if (!status) return null;
  const isAlert = status === 'alert';
  const color = isAlert ? '#E11D48' : '#059669';
  const halo = isAlert ? '#FECDD3' : '#A7F3D0';
  const animClass = isPaused ? undefined : isAlert ? 'animate-led-alert' : 'animate-led-emerald';
  return (
    <g>
      <circle cx={cx} cy={cy} r="5.2" fill={halo} fillOpacity="0.65" className={animClass} />
      <circle cx={cx} cy={cy} r="2.8" fill={color} stroke="#FFFFFF" strokeWidth="1" className={animClass} />
    </g>
  );
}

/**
 * Crisp, minimal Lucide-style 2D icon glyphs centered directly on the top face of `iso-block`.
 */
function renderBlockGlyph(glyph: IsoBlockGlyph, accent: string) {
  const stroke = ISO_STROKE;
  switch (glyph) {
    case 'pod':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0,-9.5 L 9.5,-4.2 L 9.5,5.5 L 0,10.5 L -9.5,5.5 L -9.5,-4.2 Z" fill="#FFFFFF" fillOpacity="0.88" />
          <path d="M -9.5,-4.2 L 0,1 L 9.5,-4.2" stroke={accent} />
          <line x1="0" y1="1" x2="0" y2="10.5" stroke={accent} />
        </g>
      );

    case 'network':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {/* Clean switching ports + bidirectional arrows */}
          <line x1="-10" y1="-3" x2="10" y2="-3" stroke={accent} />
          <polyline points="6.5,-6.2 10,-3 6.5,0.2" stroke={accent} />
          <line x1="10" y1="3.5" x2="-10" y2="3.5" />
          <polyline points="-6.5,0.3 -10,3.5 -6.5,6.7" />
        </g>
      );

    case 'lb':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="-8.5" cy="0" r="2.2" fill="#FFFFFF" />
          <path d="M -6,0 L 1,0 M 1,0 L 8.5,-6 M 1,0 L 9.5,0 M 1,0 L 8.5,6" stroke={accent} />
          <circle cx="9.5" cy="-6" r="1.6" fill={accent} stroke="none" />
          <circle cx="10.5" cy="0" r="1.6" fill={accent} stroke="none" />
          <circle cx="9.5" cy="6" r="1.6" fill={accent} stroke="none" />
        </g>
      );

    case 'api':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="0,-9.5 8.5,-4.7 8.5,4.7 0,9.5 -8.5,4.7 -8.5,-4.7" fill="#FFFFFF" fillOpacity="0.88" />
          <circle cx="0" cy="0" r="3" fill={accent} stroke="none" />
          <line x1="0" y1="-9.5" x2="0" y2="-3" stroke={accent} />
          <line x1="8.2" y1="4.5" x2="2.6" y2="1.5" stroke={accent} />
          <line x1="-8.2" y1="4.5" x2="-2.6" y2="1.5" stroke={accent} />
        </g>
      );

    case 'shield':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0,-9.5 L 8.5,-6 L 7.5,2 C 6.5,6.2 3.5,8.6 0,10 C -3.5,8.6 -6.5,6.2 -7.5,2 L -8.5,-6 Z" fill="#FFFFFF" fillOpacity="0.9" />
          <path d="M -3,0.2 L -0.8,2.5 L 3.4,-2.2" stroke={accent} />
        </g>
      );

    case 'cpu':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-6.5" y="-6.5" width="13" height="13" rx="2.5" fill="#FFFFFF" fillOpacity="0.9" />
          <rect x="-2.8" y="-2.8" width="5.6" height="5.6" rx="1" fill={accent} stroke="none" />
          <line x1="-3.5" y1="-9.8" x2="-3.5" y2="-6.5" />
          <line x1="3.5" y1="-9.8" x2="3.5" y2="-6.5" />
          <line x1="-3.5" y1="6.5" x2="-3.5" y2="9.8" />
          <line x1="3.5" y1="6.5" x2="3.5" y2="9.8" />
          <line x1="-9.8" y1="-3.5" x2="-6.5" y2="-3.5" />
          <line x1="-9.8" y1="3.5" x2="-6.5" y2="3.5" />
          <line x1="6.5" y1="-3.5" x2="9.8" y2="-3.5" />
          <line x1="6.5" y1="3.5" x2="9.8" y2="3.5" />
        </g>
      );

    case 'monitor':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-10" y="-7.5" width="20" height="13" rx="2.5" fill="#FFFFFF" fillOpacity="0.9" />
          <polyline points="-6.5,-1 -3,-1 -1,-4.5 1.5,2.5 3.5,-1 6.5,-1" stroke={accent} />
          <line x1="-4.5" y1="8.5" x2="4.5" y2="8.5" />
        </g>
      );

    case 'git':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <line x1="-5" y1="-5.5" x2="-5" y2="5.5" />
          <path d="M 5,-4 C 5,1.5 -2,0.5 -5,4" stroke={accent} />
          <circle cx="-5" cy="-6" r="2.5" fill="#FFFFFF" />
          <circle cx="-5" cy="6" r="2.5" fill="#FFFFFF" />
          <circle cx="5" cy="-5.5" r="2.5" fill={accent} stroke={stroke} />
        </g>
      );

    case 'gpu':
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-9" y="-7" width="18" height="14" rx="2.5" fill="#FFFFFF" fillOpacity="0.9" />
          <rect x="-5" y="-3.5" width="4" height="3" rx="0.8" fill={accent} stroke="none" />
          <rect x="1" y="-3.5" width="4" height="3" rx="0.8" fill={accent} stroke="none" />
          <rect x="-5" y="1" width="4" height="3" rx="0.8" fill={stroke} stroke="none" />
          <rect x="1" y="1" width="4" height="3" rx="0.8" fill={accent} stroke="none" />
        </g>
      );

    case 'server':
    default:
      return (
        <g fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="-9.5" y="-7.5" width="19" height="6.5" rx="2" fill="#FFFFFF" fillOpacity="0.9" />
          <rect x="-9.5" y="1.5" width="19" height="6.5" rx="2" fill="#FFFFFF" fillOpacity="0.9" />
          <circle cx="-5.5" cy="-4.2" r="1.2" fill={accent} stroke="none" />
          <circle cx="-5.5" cy="4.8" r="1.2" fill="#059669" stroke="none" />
          <line x1="-1" y1="-4.2" x2="6" y2="-4.2" />
          <line x1="-1" y1="4.8" x2="6" y2="4.8" />
        </g>
      );
  }
}

/**
 * Crisp 2D terminal/monitor glyph (`>_` inside a rounded frame) centered on `iso-device` top face.
 */
function renderTerminalGlyph(accent: string) {
  return (
    <g fill="none" stroke={ISO_STROKE} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="-10.5" y="-7.5" width="21" height="15" rx="3" fill="#FFFFFF" fillOpacity="0.94" />
      <polyline points="-5.8,-2.4 -2.2,0.5 -5.8,3.4" stroke={accent} strokeWidth="1.9" />
      <line x1="0.8" y1="3.4" x2="6" y2="3.4" stroke={ISO_STROKE} strokeWidth="1.9" />
    </g>
  );
}

/**
 * Renders one of the 6 unified tactile Rounded Isometric Component Kit primitives.
 * Shared traits: 1.8px #111116 outline, rounded joins, soft blurred shadow, 30° isometric projection.
 */
export function renderIsoPrimitive(
  node: SceneNode,
  resolved: ResolvedIsoVisual,
  idPrefix: string,
  isPaused: boolean
) {
  const rampKey = resolveRampKey(node, resolved);
  const ramp = STUDIO_PALETTE[rampKey];
  const topFill = `url(#${idPrefix}-${rampKey}-top)`;
  const leftFill = `url(#${idPrefix}-${rampKey}-left)`;
  const rightFill = `url(#${idPrefix}-${rampKey}-right)`;
  const softShadowFilter = `url(#${idPrefix}-soft-shadow)`;

  switch (resolved.primitive) {
    /* 1. Rounded Isometric Keycap Prism (`iso-block`) */
    case 'iso-block': {
      const glyph = resolved.glyph ?? 'pod';
      return (
        <g>
          {/* Soft blurred tactile ground shadow */}
          <path
            d="M -41,-6 Q 0,-26 41,-6 Q 48,-2 41,2 Q 0,23 -41,2 Q -48,-2 -41,-6 Z"
            transform="translate(0, 21)"
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Left extruded rounded skirt */}
          <path
            d="M -46,-8 L -46,10 Q -46,15 -40,18 L -6,34 Q 0,37 0,37 L 0,16 L -46,-8 Z"
            fill={leftFill}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Right extruded rounded skirt (subtle deeper shade) */}
          <path
            d="M 46,-8 L 46,10 Q 46,15 40,18 L 6,34 Q 0,37 0,37 L 0,16 L 46,-8 Z"
            fill={rightFill}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Rounded-corner 30° isometric keycap top face */}
          <path
            d="M -41,-11 Q -47,-8 -41,-5 L -6,13 Q 0,16 6,13 L 41,-5 Q 47,-8 41,-11 L 6,-29 Q 0,-32 -6,-29 Z"
            fill={topFill}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Subtle white inner top-edge highlight */}
          <path
            d="M -36,-10 Q -40,-8 -36,-6 L -5,10 Q 0,12.5 5,10 L 36,-6 Q 40,-8 36,-10 L 5,-25.5 Q 0,-28 -5,-25.5 Z"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.78"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Centered crisp 2D glyph medallion */}
          <g transform="translate(0, -8)">
            <ellipse
              cx="0"
              cy="0"
              rx="20"
              ry="13"
              fill={ramp.soft}
              fillOpacity="0.75"
              stroke={ramp.accent}
              strokeOpacity="0.22"
              strokeWidth="1"
            />
            {renderBlockGlyph(glyph, ramp.accent)}
          </g>
          {/* Minimal crisp accent bar on front-left skirt */}
          <line
            x1="-32"
            y1="10"
            x2="-14"
            y2="19"
            stroke={ramp.accent}
            strokeOpacity="0.45"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Live breathing status dot on front-right keycap corner */}
          {renderStatusDot(30, 11, node.status, isPaused)}
        </g>
      );
    }

    /* 2. Smooth Isometric Database / Storage Cylinder (`iso-cylinder`) */
    case 'iso-cylinder': {
      const showCrown = isLeaderNode(node);
      return (
        <g>
          {/* Soft blurred shadow */}
          <ellipse
            cx="0"
            cy="24"
            rx="38"
            ry="13.5"
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Cylinder side body */}
          <path
            d="M -39,-14 L -39,14 A 39 13.5 0 0 0 39,14 L 39,-14 Z"
            fill={leftFill}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Right-side subtle tonal shadow */}
          <path
            d="M 4,-1 L 4,27 A 39 13.5 0 0 0 39,14 L 39,-14 A 39 13.5 0 0 1 4,-1 Z"
            fill={ramp.sideRight}
            fillOpacity="0.55"
            stroke="none"
          />
          {/* Vertical specular sheen stripe */}
          <path
            d="M -23,-4 L -23,19"
            stroke="#FFFFFF"
            strokeOpacity="0.52"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Middle storage seam lines (clean minimalist DB glyph on front) */}
          <path
            d="M -39,-1 A 39 13.5 0 0 0 39,-1"
            fill="none"
            stroke={ISO_STROKE}
            strokeWidth="1.35"
            strokeOpacity="0.35"
          />
          <path
            d="M -39,7 A 39 13.5 0 0 0 39,7"
            fill="none"
            stroke={ISO_STROKE}
            strokeWidth="1.35"
            strokeOpacity="0.28"
          />
          {/* Top rounded ellipse cap */}
          <ellipse
            cx="0"
            cy="-14"
            rx="39"
            ry="13.5"
            fill={topFill}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
          />
          {/* Subtle inner white rim highlight on top cap */}
          <ellipse
            cx="0"
            cy="-14"
            rx="34"
            ry="10.8"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.8"
            strokeWidth="1.3"
          />
          <path
            d="M -19,-18 A 23 8 0 0 1 16,-19.5"
            fill="none"
            stroke={ramp.accent}
            strokeOpacity="0.32"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Quorum indicator dots on front bottom band */}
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

          {/* Leader crown emblem floating cleanly above top cap */}
          {showCrown && (
            <g transform="translate(0, -32)">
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

    /* 3. Flat Dashed Isometric Floor Platform (`iso-zone`) */
    case 'iso-zone': {
      const cornerTag = getZoneCornerTag(node);
      return (
        <g>
          {/* Soft floor tile */}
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
          {/* Subtle inner accent ring */}
          <path
            d="M -33,3 Q -38,6 -33,9 L -5,22 Q 0,24.5 5,22 L 33,9 Q 38,6 33,3 L 5,-10 Q 0,-12.5 -5,-10 Z"
            fill="none"
            stroke={ramp.accent}
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />
          {/* Uppercase mono corner label badge */}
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

    /* 4. Isometric DNS / Global Edge Pedestal (`iso-globe`) */
    case 'iso-globe':
      return (
        <g>
          <ellipse cx="0" cy="27" rx="28" ry="9" fill="#111116" filter={softShadowFilter} />
          {/* Rounded base pedestal */}
          <path
            d="M -23,19 L -23,24 A 23 8 0 0 0 23,24 L 23,19 Z"
            fill={leftFill}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
          />
          <ellipse
            cx="0"
            cy="19"
            rx="23"
            ry="8"
            fill={topFill}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
          />
          <rect x="-3" y="13" width="6" height="6" fill={ramp.sideRight} stroke={ISO_STROKE} strokeWidth="1.4" />

          {/* Orbit ring back half */}
          <path
            d="M -41,-1 A 42 12.5 -16 0 1 41,-12"
            fill="none"
            stroke="#6D28D9"
            strokeWidth="1.5"
            strokeOpacity="0.4"
            strokeDasharray="4 3"
          />

          {/* Main wireframe globe */}
          <circle
            cx="0"
            cy="-7"
            r="24"
            fill={`url(#${idPrefix}-globe-body)`}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
          />
          <ellipse cx="0" cy="-7" rx="10.5" ry="24" fill="none" stroke={ISO_STROKE} strokeWidth="1.15" strokeOpacity="0.42" />
          <ellipse cx="0" cy="-7" rx="19" ry="24" fill="none" stroke={ISO_STROKE} strokeWidth="1" strokeOpacity="0.26" />
          <ellipse cx="0" cy="-7" rx="24" ry="7.2" fill="none" stroke={ISO_STROKE} strokeWidth="1.15" strokeOpacity="0.42" />
          <path d="M -20.5,-18.5 A 21 5.8 0 0 0 20.5,-18.5" fill="none" stroke={ISO_STROKE} strokeWidth="1" strokeOpacity="0.28" />
          <path d="M -20.5,4.5 A 21 5.8 0 0 0 20.5,4.5" fill="none" stroke={ISO_STROKE} strokeWidth="1" strokeOpacity="0.28" />
          <path d="M -15,-20 A 18 18 0 0 1 -4,-26.5" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeOpacity="0.85" />

          {/* Orbit ring front half */}
          <path
            d="M 41,-12 A 42 12.5 -16 0 1 -41,-1"
            fill="none"
            stroke="#6D28D9"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="-26" cy="2" r="3.2" fill="#F95738" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="24" cy="-3.5" r="2.8" fill="#059669" stroke="#FFFFFF" strokeWidth="1" />
        </g>
      );

    /* 5. Client / CLI Terminal (`iso-device`) — Unified Studio Slate Rounded Isometric Block + 2D `>_` glyph */
    case 'iso-device': {
      const slate = STUDIO_PALETTE.slate;
      const slateTop = node.status === 'alert' ? topFill : `url(#${idPrefix}-slate-top)`;
      const slateLeft = node.status === 'alert' ? leftFill : `url(#${idPrefix}-slate-left)`;
      const slateRight = node.status === 'alert' ? rightFill : `url(#${idPrefix}-slate-right)`;
      const glyphAccent = node.status === 'alert' ? '#E11D48' : slate.accent;
      const medallionFill = node.status === 'alert' ? ramp.soft : slate.soft;
      return (
        <g>
          {/* Soft blurred tactile ground shadow */}
          <path
            d="M -41,-6 Q 0,-26 41,-6 Q 48,-2 41,2 Q 0,23 -41,2 Q -48,-2 -41,-6 Z"
            transform="translate(0, 21)"
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Left extruded rounded skirt */}
          <path
            d="M -46,-8 L -46,10 Q -46,15 -40,18 L -6,34 Q 0,37 0,37 L 0,16 L -46,-8 Z"
            fill={slateLeft}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Right extruded rounded skirt */}
          <path
            d="M 46,-8 L 46,10 Q 46,15 40,18 L 6,34 Q 0,37 0,37 L 0,16 L 46,-8 Z"
            fill={slateRight}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Rounded-corner 30° isometric keycap top face */}
          <path
            d="M -41,-11 Q -47,-8 -41,-5 L -6,13 Q 0,16 6,13 L 41,-5 Q 47,-8 41,-11 L 6,-29 Q 0,-32 -6,-29 Z"
            fill={slateTop}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          {/* Inner top-edge highlight */}
          <path
            d="M -36,-10 Q -40,-8 -36,-6 L -5,10 Q 0,12.5 5,10 L 36,-6 Q 40,-8 36,-10 L 5,-25.5 Q 0,-28 -5,-25.5 Z"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Centered crisp 2D terminal frame (`>_`) medallion */}
          <g transform="translate(0, -8)">
            <ellipse
              cx="0"
              cy="0"
              rx="20"
              ry="13"
              fill={medallionFill}
              fillOpacity="0.8"
              stroke={glyphAccent}
              strokeOpacity="0.24"
              strokeWidth="1"
            />
            {renderTerminalGlyph(glyphAccent)}
          </g>
          {/* Minimal accent bar on front-left skirt */}
          <line
            x1="-32"
            y1="10"
            x2="-14"
            y2="19"
            stroke={glyphAccent}
            strokeOpacity="0.45"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {renderStatusDot(30, 11, node.status, isPaused)}
        </g>
      );
    }

    /* 6. Isometric User Platform (`iso-crowd`) */
    case 'iso-crowd': {
      const figures: Array<[number, number, string]> = [
        [-14, -10, '#6D28D9'],
        [4, -13, '#F95738'],
        [21, -7, '#059669'],
        [-22, -1, '#D91E75'],
        [-3, -2, '#4A4A5A'],
        [15, 3, '#6D28D9'],
        [-8, 9, '#F95738'],
      ];
      return (
        <g>
          <path
            d="M -42,4 Q 0,-16 42,4 Q 48,7 42,10 Q 0,30 -42,10 Q -48,7 -42,4 Z"
            transform="translate(0, 14)"
            fill="#111116"
            filter={softShadowFilter}
          />
          {/* Base rounded slab skirt */}
          <path
            d="M -44,8 L -44,14 Q -44,17 -39,20 L -5,35 Q 0,37 5,35 L 39,20 Q 44,17 44,14 L 44,8 Z"
            fill={leftFill}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M -40,4 Q -46,7 -40,10 L -6,26 Q 0,29 6,26 L 40,10 Q 46,7 40,4 L 6,-12 Q 0,-15 -6,-12 Z"
            fill={topFill}
            stroke={ISO_STROKE}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M -34,5 Q -38,7 -34,9 L -5,22.5 Q 0,24.5 5,22.5 L 34,9 Q 38,7 34,5 L 5,-8.5 Q 0,-10.5 -5,-8.5 Z"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.3"
          />
          {/* 7 neat minimal colored user silhouettes in staggered isometric rows */}
          {figures.map(([fx, fy, color], i) => (
            <g key={i} transform={`translate(${fx}, ${fy})`}>
              <ellipse cx="0" cy="7" rx="4.5" ry="2" fill="#111116" fillOpacity="0.14" />
              <path
                d="M -4.5,6.5 Q -4.5,-1 0,-1 Q 4.5,-1 4.5,6.5 Z"
                fill={color}
                stroke={ISO_STROKE}
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <circle cx="0" cy="-5" r="3.4" fill={color} stroke={ISO_STROKE} strokeWidth="1.3" />
              <circle cx="-1" cy="-6" r="0.9" fill="#FFFFFF" fillOpacity="0.65" />
            </g>
          ))}
        </g>
      );
    }
  }
}
