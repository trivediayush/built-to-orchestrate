import type {
  IsoPrimitive,
  NodeAccent,
  ResolvedIsoVisual,
  SceneNode,
} from '../types/course';
import { renderComputeArchetype } from './iso/archetypesCompute';
import { renderInfraArchetype } from './iso/archetypesInfra';
import {
  ISO_STROKE,
  IsoBaseSlab,
  IsoBox,
  RAMP_KEYS,
  STUDIO_PALETTE,
  faceLeftMatrix,
  faceRightMatrix,
  faceTopMatrix,
  iso,
  round2,
  roundedPoly,
  type ArchetypeRenderContext,
  type Pt2,
  type RampKey,
  type StudioRamp,
} from './iso/isoMath';

export {
  ISO_STROKE,
  IsoBaseSlab,
  IsoBox,
  faceLeftMatrix,
  faceRightMatrix,
  faceTopMatrix,
  iso,
  round2,
  roundedPoly,
  type Pt2,
  type StudioRamp,
};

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

/* -------------------------------------------------------------------------- */
/*  Dispatcher across Compute & Infrastructure 3D Isometric Silhouettes       */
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
  const ctx: ArchetypeRenderContext = {
    node,
    idPrefix,
    isPaused,
    ramp: STUDIO_PALETTE[rampKey],
    topFill: `url(#${idPrefix}-${rampKey}-top)`,
    leftFill: `url(#${idPrefix}-${rampKey}-left)`,
    rightFill: `url(#${idPrefix}-${rampKey}-right)`,
    slateTop: `url(#${idPrefix}-slate-top)`,
    slateLeft: `url(#${idPrefix}-slate-left)`,
    slateRight: `url(#${idPrefix}-slate-right)`,
    softShadowFilter: `url(#${idPrefix}-soft-shadow)`,
  };

  switch (effectivePrimitive) {
    case 'iso-device':
    case 'iso-crowd':
    case 'iso-cluster':
    case 'iso-server':
    case 'iso-pod':
    case 'iso-chip':
      return renderComputeArchetype(effectivePrimitive, ctx);
    case 'iso-switch':
    case 'iso-api':
    case 'iso-vault':
    case 'iso-shield':
    case 'iso-monitor':
    case 'iso-gitops':
    case 'iso-cylinder':
    case 'iso-globe':
    case 'iso-zone':
      return renderInfraArchetype(effectivePrimitive, ctx);
  }
}
