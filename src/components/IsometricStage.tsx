import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  FastForward,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  Scan,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { SceneEdge, SceneNode, StageMetric } from '../types/course';
import {
  BASE_STAGE_HEIGHT,
  BASE_STAGE_WIDTH,
  MAX_USER_ZOOM,
  MIN_USER_ZOOM,
  applyUserCameraTransform,
  computeAutoCamera,
  stepCameraSmooth,
  type CameraBox,
} from '../logic/stageCamera';
import { isLeaderNode, resolveNodePrimitive } from '../logic/isoArchetypeResolver';
import {
  ISO_STROKE,
  getPrimitiveLabelY,
  getPrimitiveRadius,
  getPrimitiveShadowDims,
  getPrimitiveTopOffset,
  renderAccentGradients,
  renderIsoPrimitive,
} from './IsoArchetypes';

interface IsometricStageProps {
  lessonId: string;
  nodes: SceneNode[];
  edges: SceneEdge[];
  metrics: StageMetric[];
  isPaused: boolean;
  isAutoPlaying: boolean;
  replayKey: number;
  onTogglePause: () => void;
  onToggleAutoPlay: () => void;
  onReplay: () => void;
  onPrevStep?: () => void;
  onNextStep?: () => void;
  canPrevStep?: boolean;
  canNextStep?: boolean;
  stepCaption?: string;
  /** Optional external highlight (e.g. from hovering a YAML block) */
  highlightedNodeId?: string | null;
  /** Optional callback when hovering a diagram node */
  onHoverNode?: (nodeId: string | null) => void;
  /** Compact mode for hero live interactive preview */
  compact?: boolean;
}

function getEdgeStyle(kind: SceneEdge['kind']) {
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

interface NodeCollisionBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function getNodeTextBox(node: SceneNode): NodeCollisionBox {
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

function pointOnCubic(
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

function boxOverlapsRect(b: NodeCollisionBox, cx: number, cy: number, hw: number, hh: number): boolean {
  return cx + hw > b.minX && cx - hw < b.maxX && cy + hh > b.minY && cy - hh < b.maxY;
}

/**
 * Smart cubic Bezier edge router that:
 * - Exits from side shoulders (±28..44px) instead of straight down through source node text labels
 * - Routes steep vertical edges cleanly around bottom label/status stacks
 * - Offsets edge label pills perpendicular to curve normal and nudges away from every node bbox
 */
function computeSmartEdge(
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

const FIXED_VIEWBOX = `0 0 ${BASE_STAGE_WIDTH} ${BASE_STAGE_HEIGHT}`;

function computeCameraTransformCss(box: CameraBox): string {
  const safeW = Math.max(1, box.w);
  const safeH = Math.max(1, box.h);
  const scale = Math.min(BASE_STAGE_WIDTH / safeW, BASE_STAGE_HEIGHT / safeH);
  const tx = (BASE_STAGE_WIDTH - safeW * scale) / 2 - box.x * scale;
  const ty = (BASE_STAGE_HEIGHT - safeH * scale) / 2 - box.y * scale;
  return `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
}

interface StageCanvasProps {
  lessonId: string;
  nodes: SceneNode[];
  edges: SceneEdge[];
  isPaused: boolean;
  replayKey: number;
  idPrefix: string;
  className?: string;
  selectedNodeId: string | null;
  highlightedNodeId?: string | null;
  onSelectNode: (nodeId: string | null) => void;
  onHoverNode?: (nodeId: string | null) => void;
}

const StageSvgCanvas = memo(function StageSvgCanvas({
  lessonId,
  nodes,
  edges,
  isPaused,
  replayKey,
  idPrefix,
  className = '',
  selectedNodeId,
  highlightedNodeId = null,
  onSelectNode,
  onHoverNode,
}: StageCanvasProps) {
  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const [zoomUi, setZoomUi] = useState(1);
  const [isCustomCamera, setIsCustomCamera] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const worldGroupRef = useRef<SVGGElement | null>(null);
  const userZoomRef = useRef(1);
  const userPanRef = useRef({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const rafIdRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const dragOriginRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);

  const autoCamera = useMemo(() => computeAutoCamera(nodes, edges), [nodes, edges]);
  const autoCameraRef = useRef<CameraBox>(autoCamera);
  autoCameraRef.current = autoCamera;

  const targetCameraRef = useRef<CameraBox>(autoCamera);
  const currentCameraRef = useRef<CameraBox>(autoCamera);
  const lastLessonRef = useRef<string>(lessonId);
  const lastReplayRef = useRef<number>(replayKey);

  // Clicking pins a node focus; hovering softly brightens connected edges without dimming unrelated nodes harshly
  const focusNodeId = selectedNodeId ?? highlightedNodeId ?? null;
  const activeEdgeFocusId = focusNodeId ?? hoveredNodeId ?? null;

  const connectedNodeIds = useMemo(() => {
    if (!focusNodeId) return null;
    const set = new Set<string>([focusNodeId]);
    for (const e of edges) {
      if (e.from === focusNodeId) set.add(e.to);
      if (e.to === focusNodeId) set.add(e.from);
    }
    return set;
  }, [focusNodeId, edges]);

  // Compute sibling counts so parallel edges between the same unordered pair bow apart cleanly
  const edgeGeometries = useMemo(() => {
    const seenPairs = new Map<string, number>();
    const placedLabelBoxes: NodeCollisionBox[] = [];
    return edges.map((edge, idx) => {
      const from = nodeMap.get(edge.from);
      const to = nodeMap.get(edge.to);
      if (!from || !to) return null;
      const pairKey = [edge.from, edge.to].sort().join('--');
      const count = seenPairs.get(pairKey) ?? 0;
      seenPairs.set(pairKey, count + 1);
      return {
        edge,
        idx,
        geom: computeSmartEdge(from, to, edge, idx, nodes, count, placedLabelBoxes),
      };
    });
  }, [edges, nodeMap, nodes]);

  const sceneKey = useMemo(
    () => `${lessonId}:${nodes.map((n) => `${n.id}@${n.x},${n.y}`).join('|')}`,
    [lessonId, nodes]
  );

  const applyCameraToDom = useCallback((box: CameraBox) => {
    const group = worldGroupRef.current;
    if (group) {
      group.style.transform = computeCameraTransformCss(box);
    }
  }, []);

  const syncTargetAndAnimate = useCallback(
    (snapImmediate = false) => {
      const nextTarget = applyUserCameraTransform(
        autoCameraRef.current,
        userZoomRef.current,
        userPanRef.current.x,
        userPanRef.current.y
      );
      targetCameraRef.current = nextTarget;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (snapImmediate || prefersReducedMotion) {
        if (rafIdRef.current) {
          window.cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = 0;
        }
        currentCameraRef.current = { ...nextTarget };
        applyCameraToDom(nextTarget);
        return;
      }

      if (rafIdRef.current) return;

      lastFrameTimeRef.current = performance.now();
      const tick = (now: number) => {
        const dt = now - lastFrameTimeRef.current;
        lastFrameTimeRef.current = now;
        const lambda = isDraggingRef.current ? 28 : 9.5;
        const { next, settled } = stepCameraSmooth(
          currentCameraRef.current,
          targetCameraRef.current,
          dt,
          lambda
        );
        currentCameraRef.current = next;
        applyCameraToDom(next);

        if (!settled) {
          rafIdRef.current = window.requestAnimationFrame(tick);
        } else {
          rafIdRef.current = 0;
        }
      };

      rafIdRef.current = window.requestAnimationFrame(tick);
    },
    [applyCameraToDom]
  );

  useEffect(() => {
    return () => {
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
    };
  }, []);

  useEffect(() => {
    userZoomRef.current = 1;
    userPanRef.current = { x: 0, y: 0 };
    setZoomUi(1);
    setIsCustomCamera(false);

    const lessonSwitched = lastLessonRef.current !== lessonId;
    const replayTriggered = lastReplayRef.current !== replayKey;
    lastLessonRef.current = lessonId;
    lastReplayRef.current = replayKey;

    const nextTarget = applyUserCameraTransform(autoCameraRef.current, 1, 0, 0);
    targetCameraRef.current = nextTarget;

    if (lessonSwitched || replayTriggered) {
      const introStart: CameraBox = {
        x: nextTarget.x - nextTarget.w * 0.035,
        y: nextTarget.y - nextTarget.h * 0.035,
        w: nextTarget.w * 1.07,
        h: nextTarget.h * 1.07,
      };
      currentCameraRef.current = introStart;
      applyCameraToDom(introStart);
    }

    syncTargetAndAnimate(false);
  }, [sceneKey, lessonId, replayKey, applyCameraToDom, syncTargetAndAnimate]);

  useEffect(() => {
    syncTargetAndAnimate(false);
  }, [autoCamera, syncTargetAndAnimate]);

  const updateZoomBadge = useCallback(() => {
    const z = userZoomRef.current;
    const p = userPanRef.current;
    setZoomUi(z);
    setIsCustomCamera(Math.abs(z - 1) > 0.02 || Math.abs(p.x) > 2 || Math.abs(p.y) > 2);
  }, []);

  const handleZoomIn = useCallback(() => {
    userZoomRef.current = Math.min(MAX_USER_ZOOM, Number((userZoomRef.current + 0.22).toFixed(2)));
    updateZoomBadge();
    syncTargetAndAnimate(false);
  }, [updateZoomBadge, syncTargetAndAnimate]);

  const handleZoomOut = useCallback(() => {
    userZoomRef.current = Math.max(MIN_USER_ZOOM, Number((userZoomRef.current - 0.22).toFixed(2)));
    updateZoomBadge();
    syncTargetAndAnimate(false);
  }, [updateZoomBadge, syncTargetAndAnimate]);

  const handleResetView = useCallback(() => {
    userZoomRef.current = 1;
    userPanRef.current = { x: 0, y: 0 };
    updateZoomBadge();
    syncTargetAndAnimate(false);
  }, [updateZoomBadge, syncTargetAndAnimate]);

  const handlePointerDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    dragOriginRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: userPanRef.current.x,
      panY: userPanRef.current.y,
    };
    dragMovedRef.current = false;
    isDraggingRef.current = true;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const origin = dragOriginRef.current;
      const svg = svgRef.current;
      if (!origin || !svg) return;

      const distMoved = Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY);
      if (distMoved > 4) {
        dragMovedRef.current = true;
      }

      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const scaleX = currentCameraRef.current.w / rect.width;
      const scaleY = currentCameraRef.current.h / rect.height;
      const dx = (e.clientX - origin.clientX) * scaleX;
      const dy = (e.clientY - origin.clientY) * scaleY;

      userPanRef.current = {
        x: Math.max(-360, Math.min(360, origin.panX + dx)),
        y: Math.max(-260, Math.min(260, origin.panY + dy)),
      };
      syncTargetAndAnimate(false);
    },
    [syncTargetAndAnimate]
  );

  const handlePointerEnd = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (!dragOriginRef.current) return;
      const wasClick = !dragMovedRef.current;
      dragOriginRef.current = null;
      isDraggingRef.current = false;
      setIsDragging(false);
      updateZoomBadge();
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      if (wasClick && e.target === e.currentTarget) {
        onSelectNode(null);
      }
    },
    [updateZoomBadge, onSelectNode]
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent<SVGSVGElement>) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.14 : -0.14;
      userZoomRef.current = Math.max(
        MIN_USER_ZOOM,
        Math.min(MAX_USER_ZOOM, Number((userZoomRef.current + delta).toFixed(2)))
      );
      updateZoomBadge();
      syncTargetAndAnimate(false);
    },
    [updateZoomBadge, syncTargetAndAnimate]
  );

  const initialTransform = computeCameraTransformCss(currentCameraRef.current);

  const maxSeq = useMemo(
    () => edges.reduce((m, e) => Math.max(m, e.sequenceOrder ?? 0), 0),
    [edges]
  );

  return (
    <div className={`relative w-full h-full ${className}`}>
      <svg
        ref={svgRef}
        viewBox={FIXED_VIEWBOX}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Interactive isometric infrastructure architecture diagram"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onWheel={handleWheel}
        className={`w-full h-full block select-none touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <defs>
          <pattern id={`${idPrefix}-isoGrid`} width="56" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 28 0 L 56 16 L 28 32 L 0 16 Z"
              fill="none"
              stroke="#E4E4EA"
              strokeOpacity="0.85"
              strokeWidth="0.9"
            />
          </pattern>
          <radialGradient id={`${idPrefix}-gridMaskGrad`} cx="50%" cy="50%" r="58%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="58%" stopColor="#FFFFFF" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
          <mask id={`${idPrefix}-gridMask`}>
            <rect
              x="0"
              y="0"
              width={BASE_STAGE_WIDTH}
              height={BASE_STAGE_HEIGHT}
              fill={`url(#${idPrefix}-gridMaskGrad)`}
            />
          </mask>

          {renderAccentGradients(idPrefix)}

          {(['control', 'data', 'confirm', 'alert'] as const).map((kind) => {
            const color = getEdgeStyle(kind).stroke;
            return (
              <marker
                key={kind}
                id={`${idPrefix}-arrow-${kind}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 1 1.4 L 9 5 L 1 8.6 L 2.8 5 z" fill={color} />
              </marker>
            );
          })}
        </defs>

        {/* Radial-masked isometric grid canvas fading smoothly to transparent */}
        <rect
          x="0"
          y="0"
          width={BASE_STAGE_WIDTH}
          height={BASE_STAGE_HEIGHT}
          fill={`url(#${idPrefix}-isoGrid)`}
          mask={`url(#${idPrefix}-gridMask)`}
          pointerEvents="none"
        />

        {/* World group with GPU camera transform */}
        <g
          ref={worldGroupRef}
          style={{
            transform: initialTransform,
            transformOrigin: '0 0',
            transformBox: 'view-box',
            willChange: 'transform',
          }}
        >
          {/* Layer 1: Smart Curved Edges & Tapered Comet Packet Streams */}
          <g>
            <AnimatePresence initial={false}>
              {edgeGeometries.map((entry) => {
                if (!entry) return null;
                const { edge, idx, geom } = entry;
                const isConnectedToClick =
                  !focusNodeId || edge.from === focusNodeId || edge.to === focusNodeId;
                const isConnectedToHover =
                  activeEdgeFocusId !== null &&
                  (edge.from === activeEdgeFocusId || edge.to === activeEdgeFocusId);
                const edgeOpacity = isConnectedToClick ? 1 : 0.16;

                const style = getEdgeStyle(edge.kind);
                const markerEnd =
                  edge.kind === 'dashed' ? undefined : `url(#${idPrefix}-arrow-${edge.kind})`;

                const seqIndex = geom.seqHint;
                const hopCycleDur = maxSeq > 0 ? Math.max(1.9, maxSeq * 0.5 + 1.0) : 1.9 + (idx % 3) * 0.35;
                const hopDelay = maxSeq > 0 ? (seqIndex - 1) * 0.45 : idx * 0.25;

                return (
                  <motion.g
                    key={edge.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: edgeOpacity }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {/* Base solid/dashed connector */}
                    <motion.path
                      d={geom.pathD}
                      fill="none"
                      stroke={style.stroke}
                      strokeOpacity={isConnectedToHover ? 0.96 : edge.kind === 'dashed' ? 0.72 : 0.78}
                      strokeWidth={isConnectedToHover ? 2.6 : edge.kind === 'dashed' ? 1.5 : 1.9}
                      strokeLinecap="round"
                      strokeDasharray={style.dash || undefined}
                      markerEnd={markerEnd}
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.42, delay: Math.min(0.35, idx * 0.05), ease: [0.22, 1, 0.36, 1] }}
                      className={edge.kind === 'dashed' && !isPaused ? 'animate-dash-flow' : undefined}
                    />

                    {/* Subtle animated dashed flow line underneath comet stream */}
                    {edge.animated && !isPaused && isConnectedToClick && (
                      <path
                        d={geom.pathD}
                        fill="none"
                        stroke={style.stroke}
                        strokeOpacity="0.4"
                        strokeWidth="1.4"
                        strokeDasharray="4 6"
                        strokeLinecap="round"
                        className="animate-packet-dash"
                      />
                    )}

                    {/* 3-dot tapered comet stream */}
                    {edge.animated && !isPaused && isConnectedToClick && (
                      <>
                        {/* Trail 2 */}
                        <g
                          className="animate-packet-flow"
                          style={{
                            offsetPath: `path("${geom.pathD}")`,
                            offsetRotate: '0deg',
                            animationDuration: `${hopCycleDur}s`,
                            animationDelay: `${hopDelay + 0.14}s`,
                          }}
                        >
                          <circle r="2" fill={style.dot} fillOpacity="0.25" />
                        </g>
                        {/* Trail 1 */}
                        <g
                          className="animate-packet-flow"
                          style={{
                            offsetPath: `path("${geom.pathD}")`,
                            offsetRotate: '0deg',
                            animationDuration: `${hopCycleDur}s`,
                            animationDelay: `${hopDelay + 0.07}s`,
                          }}
                        >
                          <circle r="3" fill={style.dot} fillOpacity="0.55" />
                        </g>
                        {/* Lead packet */}
                        <g
                          className="animate-packet-flow"
                          style={{
                            offsetPath: `path("${geom.pathD}")`,
                            offsetRotate: '0deg',
                            animationDuration: `${hopCycleDur}s`,
                            animationDelay: `${hopDelay}s`,
                          }}
                        >
                          <circle r="7.2" fill={style.dot} fillOpacity="0.2" />
                          <circle r="4.5" fill="#FFFFFF" stroke={style.dot} strokeWidth="2.1" />
                        </g>
                      </>
                    )}

                    {/* Reverse comet pulse for bidirectional edges */}
                    {edge.bidirectional && edge.animated && !isPaused && isConnectedToClick && (
                      <>
                        <g
                          className="animate-packet-flow-reverse"
                          style={{
                            offsetPath: `path("${geom.pathD}")`,
                            offsetRotate: '0deg',
                            animationDuration: `${hopCycleDur + 0.4}s`,
                            animationDelay: `${hopDelay + 0.36}s`,
                          }}
                        >
                          <circle r="2.6" fill="#D91E75" fillOpacity="0.45" />
                        </g>
                        <g
                          className="animate-packet-flow-reverse"
                          style={{
                            offsetPath: `path("${geom.pathD}")`,
                            offsetRotate: '0deg',
                            animationDuration: `${hopCycleDur + 0.4}s`,
                            animationDelay: `${hopDelay + 0.3}s`,
                          }}
                        >
                          <circle r="3.8" fill="#FFFFFF" stroke="#D91E75" strokeWidth="1.9" />
                        </g>
                      </>
                    )}
                  </motion.g>
                );
              })}
            </AnimatePresence>
          </g>

          {/* Layer 2: Detailed Architectural Isometric Nodes */}
          <g>
            <AnimatePresence initial={false}>
              {[...nodes]
                .sort((a, b) => {
                  const aZone = resolveNodePrimitive(a).primitive === 'iso-zone' ? 0 : 1;
                  const bZone = resolveNodePrimitive(b).primitive === 'iso-zone' ? 0 : 1;
                  return aZone - bZone;
                })
                .map((node, idx) => {
                const isSelected = selectedNodeId === node.id;
                const isHoveredExternal = highlightedNodeId === node.id;
                const isHoveredLocal = hoveredNodeId === node.id;
                const isFocused = isSelected || isHoveredExternal || isHoveredLocal;
                const isDimmedByFocus =
                  connectedNodeIds !== null && !connectedNodeIds.has(node.id);
                const opacity = isDimmedByFocus ? 0.35 : node.dimmed ? 0.55 : 1;
                const loadWidth =
                  typeof node.loadPercent === 'number'
                    ? Math.max(4, (68 * Math.min(100, node.loadPercent)) / 100)
                    : 0;
                const resolved = resolveNodePrimitive(node);
                const shadow = getPrimitiveShadowDims(resolved.primitive);
                const labelY = getPrimitiveLabelY(resolved.primitive);
                const hasCrown = resolved.primitive === 'iso-cylinder' && isLeaderNode(node);
                const topOffset = getPrimitiveTopOffset(resolved.primitive, hasCrown);
                const hasLoadBar = typeof node.loadPercent === 'number';
                const calloutY = hasLoadBar ? topOffset - 26 : topOffset - 16;
                const loadBarY = topOffset - 11;

                return (
                  <motion.g
                    key={node.id}
                    data-testid={`stage-node-${node.id}`}
                    data-focused={isFocused ? 'true' : undefined}
                    initial={{ opacity: 0, x: node.x, y: node.y - 10 }}
                    animate={{ opacity, x: node.x, y: node.y }}
                    exit={{ opacity: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: Math.min(0.24, idx * 0.04),
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="iso-node-group cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!dragMovedRef.current) {
                        onSelectNode(isSelected ? null : node.id);
                      }
                    }}
                    onMouseEnter={() => {
                      setHoveredNodeId(node.id);
                      onHoverNode?.(node.id);
                    }}
                    onMouseLeave={() => {
                      setHoveredNodeId((cur) => (cur === node.id ? null : cur));
                      onHoverNode?.(null);
                    }}
                  >
                    {/* Soft Grounded Contact Shadow */}
                    <ellipse
                      cx="0"
                      cy={shadow.cy}
                      rx={shadow.rx}
                      ry={shadow.ry}
                      fill={`url(#${idPrefix}-shadow)`}
                      className="iso-ground-shadow"
                    />

                    {/* Expanding Vermilion Alert Radar Ring */}
                    {node.status === 'alert' && !isPaused && (
                      <ellipse
                        cx="0"
                        cy={shadow.cy - 8}
                        rx={shadow.rx + 8}
                        ry={shadow.ry + 3}
                        fill="none"
                        stroke="#DC2626"
                        strokeWidth="2"
                        className="animate-alert-ripple"
                      />
                    )}

                    {/* Subtle Pulsing Halo on Highlighted / Selected Nodes */}
                    {(node.highlighted || isSelected || isHoveredExternal) && (
                      <motion.ellipse
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.18 }}
                        cx="0"
                        cy={shadow.cy - 4}
                        rx={shadow.rx + 10}
                        ry={shadow.ry + 4}
                        fill="none"
                        stroke={
                          isSelected || isHoveredExternal
                            ? '#6D28D9'
                            : node.status === 'alert'
                            ? '#DC2626'
                            : '#F95738'
                        }
                        strokeWidth={isSelected || isHoveredExternal ? '2.2' : '1.6'}
                        strokeDasharray={isSelected || isHoveredExternal ? '' : '5 4'}
                        className={!isPaused ? 'animate-ring-pulse' : undefined}
                      />
                    )}

                    {/* Liftable 3D Node Body + 1-time micro-shake on alert */}
                    <g
                      key={`${node.id}-${node.status ?? 'ok'}`}
                      className={node.status === 'alert' && !isPaused ? 'animate-alert-shake' : undefined}
                    >
                      <g
                        className="iso-node-body"
                        data-primitive={resolved.primitive}
                      >
                        {renderIsoPrimitive(node, resolved, idPrefix, isPaused)}

                        {node.callout && (
                          <g transform={`translate(0, ${calloutY})`}>
                            <rect
                              x={-(node.callout.length * 3.5 + 11)}
                              y="-11"
                              width={node.callout.length * 7 + 22}
                              height="21"
                              rx="6"
                              fill="#14141C"
                              stroke="#1E1E2A"
                              strokeWidth="1"
                            />
                            <text
                              x="0"
                              y="3"
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="600"
                              fontFamily="JetBrains Mono, monospace"
                              fill="#FFFFFF"
                            >
                              {node.callout}
                            </text>
                          </g>
                        )}

                        {hasLoadBar && (
                          <g transform={`translate(-36, ${loadBarY})`}>
                            <rect x="0" y="0" width="72" height="9.5" rx="4.75" fill="#F2F2F6" stroke={ISO_STROKE} strokeWidth="1" />
                            <motion.rect
                              x="2"
                              y="2"
                              height="5.5"
                              rx="2.75"
                              initial={false}
                              animate={{
                                width: loadWidth,
                                fill: node.loadPercent! >= 85 ? '#DC2626' : '#F95738',
                              }}
                              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                            />
                          </g>
                        )}
                      </g>
                    </g>

                    {/* Compact Label Stack (+54, +68, +84) */}
                    <g transform={`translate(0, ${labelY})`}>
                      <text
                        x="0"
                        y="0"
                        textAnchor="middle"
                        fontSize="13.5"
                        fontWeight="700"
                        fontFamily="Bricolage Grotesque, sans-serif"
                        fill="#111116"
                        stroke="#FFFFFF"
                        strokeWidth="4.2"
                        paintOrder="stroke"
                      >
                        {node.label}
                      </text>
                      {node.sublabel && (
                        <text
                          x="0"
                          y="14"
                          textAnchor="middle"
                          fontSize="10.5"
                          fontWeight="500"
                          fontFamily="JetBrains Mono, monospace"
                          fill="#555568"
                          stroke="#FFFFFF"
                          strokeWidth="3.6"
                          paintOrder="stroke"
                        >
                          {node.sublabel}
                        </text>
                      )}

                      {node.status && node.statusLabel && (() => {
                        const pillW = node.statusLabel.length * 6.8 + 30;
                        const pillH = 20;
                        const pillR = pillH / 2;
                        const isConfirm = node.status === 'confirm';
                        const tone = isConfirm ? '#059669' : '#E11D48';
                        return (
                          <g transform="translate(0, 31)">
                            {/* Tactile 2px solid offset shadow */}
                            <rect
                              x={-pillW / 2}
                              y={-pillH / 2 + 2}
                              width={pillW}
                              height={pillH}
                              rx={pillR}
                              ry={pillR}
                              fill="#111116"
                              fillOpacity="0.12"
                            />
                            <rect
                              x={-pillW / 2}
                              y={-pillH / 2}
                              width={pillW}
                              height={pillH}
                              rx={pillR}
                              ry={pillR}
                              fill="#FFFFFF"
                              stroke="#111116"
                              strokeWidth="1.4"
                            />
                            <text
                              x="0"
                              y="3.3"
                              textAnchor="middle"
                              fontSize="9.5"
                              fontWeight="700"
                              fontFamily="JetBrains Mono, monospace"
                              fill={tone}
                            >
                              {isConfirm ? `✓ ${node.statusLabel}` : `▲ ${node.statusLabel}`}
                            </text>
                          </g>
                        );
                      })()}
                    </g>
                  </motion.g>
                );
              })}
            </AnimatePresence>
          </g>

          {/* Layer 3: Collision-Free Edge Label Pills (Always Above Connectors & Node Halos) */}
          <g pointerEvents="none">
            <AnimatePresence initial={false}>
              {edgeGeometries.map((entry) => {
                if (!entry) return null;
                const { edge, geom } = entry;
                const labelText = edge.label;
                if (!labelText) return null;
                const isConnectedToClick =
                  !focusNodeId || edge.from === focusNodeId || edge.to === focusNodeId;
                const style = getEdgeStyle(edge.kind);
                const w = labelText.length * 6.8 + 26;
                const h = 20;

                return (
                  <motion.g
                    key={`label-${edge.id}`}
                    initial={{ opacity: 0, x: geom.labelX, y: geom.labelY }}
                    animate={{
                      opacity: isConnectedToClick ? 1 : 0.2,
                      x: geom.labelX,
                      y: geom.labelY,
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {/* Tactile 2px solid bottom offset shadow */}
                    <rect
                      x={-w / 2}
                      y={-h / 2 + 2}
                      width={w}
                      height={h}
                      rx={h / 2}
                      ry={h / 2}
                      fill="#111116"
                      fillOpacity="0.12"
                    />
                    <rect
                      x={-w / 2}
                      y={-h / 2}
                      width={w}
                      height={h}
                      rx={h / 2}
                      ry={h / 2}
                      fill="#FFFFFF"
                      stroke="#111116"
                      strokeWidth="1.4"
                    />
                    <circle cx={-w / 2 + 9.5} cy="0" r="2.7" fill={style.stroke} />
                    <text
                      x="5"
                      y="3.4"
                      textAnchor="middle"
                      fontSize="9.8"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                      fill="#111116"
                    >
                      {edge.label}
                    </text>
                  </motion.g>
                );
              })}
            </AnimatePresence>
          </g>
        </g>
      </svg>

      {/* Subtle Floating Camera Zoom Controls */}
      <div
        role="group"
        aria-label="Diagram zoom controls"
        className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-0.5 p-1 rounded-xl bg-white/95 border border-[var(--border-subtle)] shadow-sm"
      >
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={zoomUi <= MIN_USER_ZOOM}
          aria-label="Zoom out diagram"
          title="Zoom out"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--ink-body)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-40 transition-colors"
        >
          <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={handleResetView}
          aria-label="Reset diagram zoom to auto-fit"
          title="Reset to Auto-Fit"
          className={`inline-flex items-center gap-1 px-2 h-7 rounded-lg text-[11px] font-mono font-semibold transition-colors ${
            isCustomCamera
              ? 'bg-[var(--accent-coral-soft)] text-[var(--accent-coral-deep)]'
              : 'text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <Scan className="w-3 h-3" aria-hidden="true" />
          <span>{isCustomCamera ? `${Math.round(zoomUi * 100)}%` : 'Auto'}</span>
        </button>
        <button
          type="button"
          onClick={handleZoomIn}
          disabled={zoomUi >= MAX_USER_ZOOM}
          aria-label="Zoom in diagram"
          title="Zoom in"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--ink-body)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-40 transition-colors"
        >
          <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
});

export const IsometricStage = memo(function IsometricStage({
  lessonId,
  nodes,
  edges,
  metrics,
  isPaused,
  isAutoPlaying,
  replayKey,
  onTogglePause,
  onToggleAutoPlay,
  onReplay,
  onPrevStep,
  onNextStep,
  canPrevStep,
  canNextStep,
  stepCaption,
  highlightedNodeId = null,
  onHoverNode,
  compact = false,
}: IsometricStageProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedNodeId((cur) => (cur && nodes.some((n) => n.id === cur) ? cur : null));
  }, [lessonId, nodes]);

  useEffect(() => {
    if (!isExpanded && !selectedNodeId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isExpanded) setIsExpanded(false);
        else setSelectedNodeId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isExpanded, selectedNodeId]);

  const selectedNode = useMemo(
    () => (selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) ?? null : null),
    [selectedNodeId, nodes]
  );

  const selectedLinks = useMemo(() => {
    if (!selectedNode) return { inbound: [] as SceneEdge[], outbound: [] as SceneEdge[] };
    return {
      inbound: edges.filter((e) => e.to === selectedNode.id),
      outbound: edges.filter((e) => e.from === selectedNode.id),
    };
  }, [selectedNode, edges]);

  return (
    <>
      <div
        data-testid="isometric-stage"
        className="studio-card rounded-2xl overflow-hidden flex flex-col xl:flex-1 xl:min-h-0"
      >
        {/* Top Bar: Metrics + Playback Controls */}
        <div className="px-2.5 sm:px-3.5 py-2 border-b border-[var(--border-subtle)] bg-[var(--surface-card)] flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 min-h-[48px] shrink-0">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {metrics.map((metric) => {
              const valueColor =
                metric.tone === 'confirm'
                  ? 'text-[var(--semantic-confirm)]'
                  : metric.tone === 'alert'
                  ? 'text-[var(--semantic-alert)]'
                  : metric.tone === 'accent'
                  ? 'text-[var(--accent-violet-deep)]'
                  : 'text-[var(--ink-primary)]';

              return (
                <div
                  key={metric.label}
                  className="px-2 py-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] min-w-[66px]"
                >
                  <div className="text-[9.5px] font-semibold uppercase tracking-wide text-[var(--ink-muted)] leading-none whitespace-nowrap">
                    {metric.label}
                  </div>
                  <div className={`mt-0.5 text-[11px] font-mono font-bold tabular-nums leading-tight whitespace-nowrap ${valueColor}`}>
                    {metric.value}
                  </div>
                </div>
              );
            })}
          </div>

          {!compact && (
            <div className="flex items-center gap-1.5 w-full sm:w-auto shrink-0">
              <button
                type="button"
                onClick={onToggleAutoPlay}
                aria-pressed={isAutoPlaying}
                className={`inline-flex items-center justify-center gap-1 flex-1 sm:flex-initial h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap border transition-colors ${
                  isAutoPlaying
                    ? 'bg-[var(--accent-coral)] border-[var(--accent-coral)] text-white'
                    : 'studio-btn'
                }`}
              >
                <FastForward className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isAutoPlaying ? 'Playing' : 'Auto'}</span>
              </button>
              <button
                type="button"
                onClick={onReplay}
                className="studio-btn inline-flex items-center justify-center gap-1 flex-1 sm:flex-initial h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Replay</span>
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                aria-pressed={isPaused}
                className={`inline-flex items-center justify-center gap-1 flex-1 sm:flex-initial h-8 px-2.5 rounded-lg text-[11.5px] font-semibold whitespace-nowrap border transition-colors ${
                  isPaused
                    ? 'bg-[var(--accent-violet-soft)] border-[var(--accent-violet)] text-[var(--accent-violet-deep)]'
                    : 'studio-btn'
                }`}
              >
                {isPaused ? (
                  <>
                    <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Pause</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                aria-label="Expand diagram fullscreen"
                title="Expand diagram fullscreen"
                className="studio-btn inline-flex items-center justify-center w-8 h-8 rounded-lg shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Main SVG Canvas + Clickable Node Popover */}
        <div
          className={`relative w-full ${
            compact
              ? 'aspect-[16/10] min-h-[250px]'
              : 'aspect-[4/3] sm:aspect-[868/524] xl:aspect-auto xl:flex-1 xl:min-h-[280px]'
          } bg-white overflow-hidden`}
        >
          <StageSvgCanvas
            lessonId={lessonId}
            nodes={nodes}
            edges={edges}
            isPaused={isPaused}
            replayKey={replayKey}
            idPrefix={compact ? 'hero' : 'inline'}
            className={compact ? '' : 'xl:absolute xl:inset-0'}
            selectedNodeId={selectedNodeId}
            highlightedNodeId={highlightedNodeId}
            onSelectNode={setSelectedNodeId}
            onHoverNode={onHoverNode}
          />

          {/* Floating Node Inspection Popover */}
          <AnimatePresence>
            {selectedNode && (
              <motion.div
                key={selectedNode.id}
                data-testid="stage-node-popover"
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="absolute top-3 left-3 z-20 w-[260px] max-w-[calc(100%-24px)] rounded-xl bg-white/98 border border-[var(--border-strong)] shadow-lg p-3 space-y-2 backdrop-blur-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--accent-violet-deep)]">
                      {selectedNode.shape} component
                    </div>
                    <h4 className="text-[13.5px] font-bold text-[var(--ink-primary)] truncate">
                      {selectedNode.label}
                    </h4>
                    {selectedNode.sublabel && (
                      <div className="text-[11px] font-mono text-[var(--ink-muted)] truncate">
                        {selectedNode.sublabel}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(null)}
                    aria-label="Close component inspector"
                    className="p-1 rounded-md hover:bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {selectedNode.statusLabel && (
                  <div
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-mono font-bold border ${
                      selectedNode.status === 'confirm'
                        ? 'bg-[var(--semantic-confirm-soft)] border-[var(--semantic-confirm)] text-[var(--semantic-confirm)]'
                        : 'bg-[var(--semantic-alert-soft)] border-[var(--semantic-alert)] text-[var(--semantic-alert)]'
                    }`}
                  >
                    {selectedNode.status === 'confirm' ? '✓ ' : '▲ '}
                    {selectedNode.statusLabel}
                  </div>
                )}

                {selectedNode.callout && (
                  <div className="px-2 py-1 rounded-md bg-[var(--surface-code)] text-white text-[10.5px] font-mono">
                    {selectedNode.callout}
                  </div>
                )}

                <div className="pt-1.5 border-t border-[var(--border-subtle)] text-[11px] font-mono text-[var(--ink-body)] flex items-center justify-between">
                  <span>{selectedLinks.inbound.length} inbound</span>
                  <span>{selectedLinks.outbound.length} outbound</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {!selectedNode && !compact && (
            <div className="pointer-events-none absolute bottom-2.5 left-3 hidden sm:inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/90 border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--ink-muted)]">
              Click any node to inspect links
            </div>
          )}
        </div>

        {/* Crisp Legend Footer */}
        <div className="px-3.5 py-2 border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)] flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] text-[var(--ink-muted)] shrink-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#6D28D9]" />
              Control / API
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F95738]" />
              Data / Packet
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#059669]" />
              Ready / Confirmed
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
              Alert / Fault
            </span>
          </div>
          {compact && (
            <span className="text-[10.5px] font-mono text-[var(--ink-muted)]">
              Interactive preview
            </span>
          )}
        </div>
      </div>

      {/* Expanded Fullscreen Diagram Modal */}
      {isExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={stepCaption ?? 'Expanded architecture diagram'}
          className="modal-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60"
          onClick={() => setIsExpanded(false)}
        >
          <div
            className="modal-panel-in w-full max-w-[1360px] h-[88dvh] studio-card rounded-2xl overflow-hidden flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-bold text-[var(--ink-primary)] truncate">
                {stepCaption ?? 'Architecture Diagram'}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {onPrevStep && (
                  <button
                    type="button"
                    onClick={onPrevStep}
                    disabled={!canPrevStep}
                    className="studio-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    Back
                  </button>
                )}
                {onNextStep && (
                  <button
                    type="button"
                    onClick={onNextStep}
                    disabled={!canNextStep}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent-coral)] text-white hover:brightness-95 border-0 shadow-sm text-xs font-semibold disabled:opacity-40"
                  >
                    Next
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsExpanded(false)}
                  aria-label="Close expanded diagram"
                  className="studio-btn inline-flex items-center justify-center w-8 h-8 rounded-lg"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="flex-1 min-h-0 bg-white p-2">
              <StageSvgCanvas
                lessonId={lessonId}
                nodes={nodes}
                edges={edges}
                isPaused={isPaused}
                replayKey={replayKey}
                idPrefix="modal"
                selectedNodeId={selectedNodeId}
                highlightedNodeId={highlightedNodeId}
                onSelectNode={setSelectedNodeId}
                onHoverNode={onHoverNode}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
});
