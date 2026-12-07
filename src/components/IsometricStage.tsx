import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import type { NodeAccent, SceneEdge, SceneNode, StageMetric } from '../types/course';
import {
  MAX_USER_ZOOM,
  MIN_USER_ZOOM,
  applyUserCameraTransform,
  computeAutoCamera,
  stepCameraSmooth,
  type CameraBox,
} from '../logic/stageCamera';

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
}

interface PaletteRamp {
  top: string;
  left: string;
  right: string;
}

const NODE_PALETTE: Record<NodeAccent, PaletteRamp> = {
  marigold: {
    top: '#FFD77A',
    left: '#F59E0B',
    right: '#D97706',
  },
  tangerine: {
    top: '#FFBE94',
    left: '#EA580C',
    right: '#C2410C',
  },
  plum: {
    top: '#DEC4FF',
    left: '#8B5CF6',
    right: '#6D28D9',
  },
  orchid: {
    top: '#FBB6D9',
    left: '#DB2777',
    right: '#9D174D',
  },
  saffron: {
    top: '#FFE899',
    left: '#EAB308',
    right: '#B45309',
  },
  cream: {
    top: '#FFF7E8',
    left: '#E8D2B4',
    right: '#CFAF86',
  },
  confirm: {
    top: '#BBF7D0',
    left: '#22C55E',
    right: '#15803D',
  },
  alert: {
    top: '#FECACA',
    left: '#EF4444',
    right: '#B91C1C',
  },
};

function renderIsoShape(node: SceneNode) {
  const c = NODE_PALETTE[node.accent];
  const stroke = 'var(--iso-node-stroke)';

  switch (node.shape) {
    case 'hex':
      return (
        <g>
          <ellipse
            cx="0"
            cy="40"
            rx="52"
            ry="18"
            fill="var(--iso-shadow-color)"
            fillOpacity="var(--iso-shadow-opacity)"
          />
          <polygon
            points="-52,-12 0,-38 52,-12 52,16 0,42 -52,16"
            fill={c.right}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-52,-12 0,14 0,42 -52,16"
            fill={c.left}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="-52,-12 0,-38 52,-12 0,14"
            fill={c.top}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'tower':
      return (
        <g>
          <ellipse
            cx="0"
            cy="48"
            rx="48"
            ry="16"
            fill="var(--iso-shadow-color)"
            fillOpacity="var(--iso-shadow-opacity)"
          />
          <polygon
            points="-44,-28 0,-50 44,-28 0,-6"
            fill={c.top}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-44,-28 0,-6 0,46 -44,24"
            fill={c.left}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="44,-28 0,-6 0,46 44,24"
            fill={c.right}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="-34" y1="-8" x2="-10" y2="4" stroke={stroke} strokeWidth="1.6" strokeOpacity="0.55" />
          <line x1="-34" y1="6" x2="-10" y2="18" stroke={stroke} strokeWidth="1.6" strokeOpacity="0.55" />
          <line x1="10" y1="4" x2="34" y2="-8" stroke={stroke} strokeWidth="1.6" strokeOpacity="0.55" />
          <line x1="10" y1="18" x2="34" y2="6" stroke={stroke} strokeWidth="1.6" strokeOpacity="0.55" />
        </g>
      );

    case 'storage':
      return (
        <g>
          <ellipse
            cx="0"
            cy="42"
            rx="50"
            ry="17"
            fill="var(--iso-shadow-color)"
            fillOpacity="var(--iso-shadow-opacity)"
          />
          <path
            d="M -46,-14 L -46,24 A 46 18 0 0 0 46,24 L 46,-14 Z"
            fill={c.left}
            stroke={stroke}
            strokeWidth="2.2"
          />
          <path
            d="M -46,4 A 46 18 0 0 0 46,4"
            fill="none"
            stroke={stroke}
            strokeWidth="1.8"
            strokeOpacity="0.65"
          />
          <ellipse
            cx="0"
            cy="-14"
            rx="46"
            ry="18"
            fill={c.top}
            stroke={stroke}
            strokeWidth="2.2"
          />
        </g>
      );

    case 'kernel':
      return (
        <g>
          <ellipse
            cx="0"
            cy="36"
            rx="92"
            ry="26"
            fill="var(--iso-shadow-color)"
            fillOpacity="var(--iso-shadow-opacity)"
          />
          <polygon
            points="-92,-4 0,-38 92,-4 0,30"
            fill={c.top}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-92,-4 0,30 0,44 -92,10"
            fill={c.left}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="92,-4 0,30 0,44 92,10"
            fill={c.right}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'platform':
      return (
        <g>
          <ellipse
            cx="0"
            cy="38"
            rx="68"
            ry="22"
            fill="var(--iso-shadow-color)"
            fillOpacity="var(--iso-shadow-opacity)"
          />
          <polygon
            points="-68,-8 0,-36 68,-8 0,20"
            fill={c.top}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-68,-8 0,20 0,34 -68,6"
            fill={c.left}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="68,-8 0,20 0,34 68,6"
            fill={c.right}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'cloud':
      return (
        <g>
          <ellipse
            cx="0"
            cy="40"
            rx="56"
            ry="16"
            fill="var(--iso-shadow-color)"
            fillOpacity="var(--iso-shadow-opacity)"
          />
          <path
            d="M -38,20 L 38,20 C 54,20 62,6 54,-6 C 48,-16 36,-16 30,-14 C 24,-30 2,-36 -14,-26 C -24,-20 -28,-10 -28,-6 C -44,-6 -54,4 -48,14 C -46,18 -42,20 -38,20 Z"
            fill={c.top}
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'pod':
    case 'cube':
    default:
      return (
        <g>
          <ellipse
            cx="0"
            cy="40"
            rx="46"
            ry="15"
            fill="var(--iso-shadow-color)"
            fillOpacity="var(--iso-shadow-opacity)"
          />
          <polygon
            points="-44,-14 0,-36 44,-14 0,8"
            fill={c.top}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-44,-14 0,8 0,38 -44,16"
            fill={c.left}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="44,-14 0,8 0,38 44,16"
            fill={c.right}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      );
  }
}

function getEdgeStyle(kind: SceneEdge['kind']) {
  switch (kind) {
    case 'confirm':
      return { stroke: 'var(--color-confirm)', dot: 'var(--color-confirm)', dash: '' };
    case 'alert':
      return { stroke: 'var(--color-alert)', dot: 'var(--color-alert)', dash: '6 4' };
    case 'control':
      return { stroke: 'var(--color-plum)', dot: 'var(--color-plum)', dash: '' };
    case 'dashed':
      return { stroke: 'var(--color-ink-muted)', dot: 'var(--color-ink-muted)', dash: '5 5' };
    case 'data':
    default:
      return { stroke: 'var(--color-tangerine)', dot: 'var(--color-tangerine)', dash: '' };
  }
}

function formatViewBox(box: CameraBox): string {
  return `${box.x.toFixed(2)} ${box.y.toFixed(2)} ${box.w.toFixed(2)} ${box.h.toFixed(2)}`;
}

interface StageCanvasProps {
  lessonId: string;
  nodes: SceneNode[];
  edges: SceneEdge[];
  isPaused: boolean;
  replayKey: number;
  idPrefix: string;
  className?: string;
}

function StageSvgCanvas({
  lessonId,
  nodes,
  edges,
  isPaused,
  replayKey,
  idPrefix,
  className = '',
}: StageCanvasProps) {
  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  // Manual user zoom/pan offset (smoothly resets to Auto-Fit on step or lesson change)
  const [userZoom, setUserZoom] = useState(1);
  const [userPan, setUserPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const gridRectRef = useRef<SVGRectElement | null>(null);
  const fadeRectRef = useRef<SVGRectElement | null>(null);
  const dragOriginRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);

  // Build a lightweight scene geometry signature so manual pan/zoom resets smoothly on step transitions
  const sceneKey = useMemo(
    () => `${lessonId}:${nodes.map((n) => `${n.id}@${n.x},${n.y}`).join('|')}`,
    [lessonId, nodes]
  );

  useEffect(() => {
    setUserZoom(1);
    setUserPan({ x: 0, y: 0 });
  }, [sceneKey, replayKey]);

  const autoCamera = useMemo(() => computeAutoCamera(nodes, edges), [nodes, edges]);
  const targetCamera = useMemo(
    () => applyUserCameraTransform(autoCamera, userZoom, userPan.x, userPan.y),
    [autoCamera, userZoom, userPan.x, userPan.y]
  );

  const currentCameraRef = useRef<CameraBox>(targetCamera);
  const lastLessonRef = useRef<string>(lessonId);
  const lastReplayRef = useRef<number>(replayKey);

  const applyCameraToDom = useCallback((box: CameraBox) => {
    const xStr = box.x.toFixed(2);
    const yStr = box.y.toFixed(2);
    const wStr = box.w.toFixed(2);
    const hStr = box.h.toFixed(2);
    const svg = svgRef.current;
    if (svg) {
      svg.setAttribute('viewBox', `${xStr} ${yStr} ${wStr} ${hStr}`);
    }
    const grid = gridRectRef.current;
    if (grid) {
      grid.setAttribute('x', xStr);
      grid.setAttribute('y', yStr);
      grid.setAttribute('width', wStr);
      grid.setAttribute('height', hStr);
    }
    const fade = fadeRectRef.current;
    if (fade) {
      fade.setAttribute('x', xStr);
      fade.setAttribute('y', yStr);
      fade.setAttribute('width', wStr);
      fade.setAttribute('height', hStr);
    }
  }, []);

  // Silky 60fps imperative SVG viewBox glide (zero React re-renders while zooming/panning)
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const lessonSwitched = lastLessonRef.current !== lessonId;
    const replayTriggered = lastReplayRef.current !== replayKey;
    lastLessonRef.current = lessonId;
    lastReplayRef.current = replayKey;

    if (prefersReducedMotion) {
      currentCameraRef.current = { ...targetCamera };
      applyCameraToDom(targetCamera);
      return;
    }

    // Subtle cinematic zoom-in reveal when switching lessons or hitting Replay
    if (lessonSwitched || replayTriggered) {
      const introStart: CameraBox = {
        x: targetCamera.x - targetCamera.w * 0.045,
        y: targetCamera.y - targetCamera.h * 0.045,
        w: targetCamera.w * 1.09,
        h: targetCamera.h * 1.09,
      };
      currentCameraRef.current = introStart;
      applyCameraToDom(introStart);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      // Faster snappy tracking while dragging; silky cinematic glide on step/zoom transitions
      const lambda = isDragging ? 26 : 8.5;
      const { next, settled } = stepCameraSmooth(currentCameraRef.current, targetCamera, dt, lambda);
      currentCameraRef.current = next;
      applyCameraToDom(next);

      if (!settled) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [targetCamera, lessonId, replayKey, isDragging, applyCameraToDom]);

  const handleZoomIn = () => {
    setUserZoom((z) => Math.min(MAX_USER_ZOOM, Number((z + 0.22).toFixed(2))));
  };

  const handleZoomOut = () => {
    setUserZoom((z) => Math.max(MIN_USER_ZOOM, Number((z - 0.22).toFixed(2))));
  };

  const handleResetView = () => {
    setUserZoom(1);
    setUserPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    // Allow smooth drag-pan when user has zoomed or wants to inspect an area
    dragOriginRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: userPan.x,
      panY: userPan.y,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const origin = dragOriginRef.current;
    const svg = svgRef.current;
    if (!origin || !svg) return;

    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const scaleX = currentCameraRef.current.w / rect.width;
    const scaleY = currentCameraRef.current.h / rect.height;
    const dx = (e.clientX - origin.clientX) * scaleX;
    const dy = (e.clientY - origin.clientY) * scaleY;

    setUserPan({
      x: Math.max(-360, Math.min(360, origin.panX + dx)),
      y: Math.max(-260, Math.min(260, origin.panY + dy)),
    });
  };

  const handlePointerEnd = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragOriginRef.current) return;
    dragOriginRef.current = null;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    // Only intercept pinch/Ctrl+wheel zoom so normal page scrolling stays effortless
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setUserZoom((z) =>
      Math.max(MIN_USER_ZOOM, Math.min(MAX_USER_ZOOM, Number((z + delta).toFixed(2))))
    );
  };

  const isCustomCamera = Math.abs(userZoom - 1) > 0.02 || Math.abs(userPan.x) > 2 || Math.abs(userPan.y) > 2;
  const initialBox = currentCameraRef.current;

  return (
    <div className={`relative w-full h-full ${className}`}>
      <svg
        ref={svgRef}
        key={`${idPrefix}-${lessonId}-${replayKey}`}
        viewBox={formatViewBox(initialBox)}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Interactive linear isometric architecture diagram"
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
          <pattern
            id={`${idPrefix}-isoGrid`}
            width="56"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 28 0 L 56 16 L 28 32 L 0 16 Z"
              fill="none"
              stroke="var(--iso-grid)"
              strokeWidth="1"
            />
          </pattern>
          <radialGradient id={`${idPrefix}-isoFade`} cx="50%" cy="50%" r="60%">
            <stop offset="56%" stopColor="var(--color-paper)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--color-paper)" stopOpacity="1" />
          </radialGradient>
          <marker
            id={`${idPrefix}-arrow-control`}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-plum)" />
          </marker>
          <marker
            id={`${idPrefix}-arrow-data`}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-tangerine)" />
          </marker>
          <marker
            id={`${idPrefix}-arrow-confirm`}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-confirm)" />
          </marker>
          <marker
            id={`${idPrefix}-arrow-alert`}
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-alert)" />
          </marker>
        </defs>

        {/* Viewport-clipped world-space isometric grid (userSpaceOnUse pattern zooms & pans seamlessly at 60fps) */}
        <rect
          ref={gridRectRef}
          x={initialBox.x}
          y={initialBox.y}
          width={initialBox.w}
          height={initialBox.h}
          fill={`url(#${idPrefix}-isoGrid)`}
          pointerEvents="none"
        />
        <rect
          ref={fadeRectRef}
          x={initialBox.x}
          y={initialBox.y}
          width={initialBox.w}
          height={initialBox.h}
          fill={`url(#${idPrefix}-isoFade)`}
          pointerEvents="none"
        />

        {/* Edges & Animated Data Packets */}
        <g>
          <AnimatePresence initial={false}>
            {edges.map((edge, idx) => {
              const from = nodeMap.get(edge.from);
              const to = nodeMap.get(edge.to);
              if (!from || !to) return null;

              const dx = to.x - from.x;
              const dy = to.y - from.y;
              const dist = Math.hypot(dx, dy) || 1;
              const padStart = Math.min(54, dist * 0.25);
              const padEnd = Math.min(58, dist * 0.27);
              const sx = from.x + (dx / dist) * padStart;
              const sy = from.y + (dy / dist) * padStart;
              const ex = to.x - (dx / dist) * padEnd;
              const ey = to.y - (dy / dist) * padEnd;

              const mx = (sx + ex) / 2;
              const my = (sy + ey) / 2 - (Math.abs(dy) < 40 ? 22 : 0);
              const pathD = `M ${sx} ${sy} Q ${mx} ${my} ${ex} ${ey}`;
              const style = getEdgeStyle(edge.kind);
              const markerEnd =
                edge.kind === 'dashed' ? undefined : `url(#${idPrefix}-arrow-${edge.kind})`;
              const labelX = mx;
              const labelY = Math.abs(dx) < 55 && Math.abs(dy) > 90 ? my + 24 : my - 8;

              return (
                <motion.g
                  key={edge.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                >
                  <motion.path
                    id={`${idPrefix}-edge-path-${lessonId}-${replayKey}-${idx}`}
                    d={pathD}
                    fill="none"
                    stroke={style.stroke}
                    strokeWidth={edge.kind === 'dashed' ? 2 : 2.6}
                    strokeLinecap="round"
                    strokeDasharray={style.dash || undefined}
                    markerEnd={markerEnd}
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                    className={
                      edge.kind === 'dashed' && !isPaused ? 'animate-dash-flow' : undefined
                    }
                  />

                  {edge.animated && !isPaused && (
                    <g
                      className="animate-packet-flow"
                      style={{
                        offsetPath: `path("${pathD}")`,
                        offsetRotate: '0deg',
                        animationDuration: `${1.65 + (idx % 3) * 0.35}s`,
                      }}
                    >
                      <circle r="9.5" fill={style.dot} fillOpacity="0.22" />
                      <circle
                        r="5.2"
                        fill={style.dot}
                        stroke="var(--iso-node-stroke)"
                        strokeWidth="1.6"
                      />
                    </g>
                  )}

                  {edge.bidirectional && edge.animated && !isPaused && (
                    <g
                      className="animate-packet-flow-reverse"
                      style={{
                        offsetPath: `path("${pathD}")`,
                        offsetRotate: '0deg',
                        animationDuration: '2.15s',
                      }}
                    >
                      <circle r="8" fill="var(--color-marigold)" fillOpacity="0.22" />
                      <circle
                        r="4.3"
                        fill="var(--color-marigold)"
                        stroke="var(--iso-node-stroke)"
                        strokeWidth="1.5"
                      />
                    </g>
                  )}

                  {edge.label && (
                    <motion.g
                      initial={{ opacity: 0, scale: 0.86, x: labelX, y: labelY }}
                      animate={{ opacity: 1, scale: 1, x: labelX, y: labelY }}
                      transition={{
                        delay: 0.14,
                        type: 'spring',
                        stiffness: 320,
                        damping: 26,
                      }}
                    >
                      <rect
                        x={-(edge.label.length * 4 + 11)}
                        y="-11"
                        width={edge.label.length * 8 + 22}
                        height="22"
                        rx="6"
                        fill="var(--iso-edge-label-bg)"
                        stroke="var(--iso-edge-label-border)"
                        strokeWidth="1.3"
                      />
                      <text
                        x="0"
                        y="3.8"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                        fill="var(--iso-edge-label-text)"
                      >
                        {edge.label}
                      </text>
                    </motion.g>
                  )}
                </motion.g>
              );
            })}
          </AnimatePresence>
        </g>

        {/* Isometric Nodes with Silky Spring Drop-In & Position Gliding */}
        <g>
          <AnimatePresence initial={false}>
            {nodes.map((node) => {
              const opacity = node.dimmed ? 0.55 : 1;
              const loadWidth =
                typeof node.loadPercent === 'number'
                  ? Math.max(4, (72 * Math.min(100, node.loadPercent)) / 100)
                  : 0;

              return (
                <motion.g
                  key={node.id}
                  initial={{ opacity: 0, scale: 0.82, y: node.y - 16, x: node.x }}
                  animate={{ opacity, scale: 1, y: node.y, x: node.x }}
                  exit={{ opacity: 0, scale: 0.78, y: node.y - 12 }}
                  transition={{
                    type: 'spring',
                    stiffness: 250,
                    damping: 24,
                    mass: 0.9,
                  }}
                >
                  {node.highlighted && (
                    <motion.ellipse
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      cx="0"
                      cy="34"
                      rx={node.shape === 'kernel' ? 96 : 56}
                      ry={node.shape === 'kernel' ? 23 : 17}
                      fill="none"
                      stroke={node.status === 'alert' ? 'var(--color-alert)' : 'var(--color-marigold)'}
                      strokeWidth="2.4"
                      strokeDasharray="6 4"
                      className={!isPaused ? 'animate-ring-pulse' : undefined}
                    />
                  )}

                  {renderIsoShape(node)}

                  <AnimatePresence mode="wait">
                    {node.callout && (
                      <motion.g
                        key={node.callout}
                        initial={{ opacity: 0, scale: 0.84, y: -48 }}
                        animate={{ opacity: 1, scale: 1, y: -56 }}
                        exit={{ opacity: 0, scale: 0.86, y: -62 }}
                        transition={{ type: 'spring', stiffness: 340, damping: 24 }}
                      >
                        <rect
                          x={-(node.callout.length * 3.9 + 12)}
                          y="-12"
                          width={node.callout.length * 7.8 + 24}
                          height="23"
                          rx="7"
                          fill="var(--iso-callout-bg)"
                          stroke="var(--iso-callout-border)"
                          strokeWidth="1.5"
                        />
                        <text
                          x="0"
                          y="3"
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="600"
                          fontFamily="JetBrains Mono, monospace"
                          fill="var(--iso-callout-text)"
                        >
                          {node.callout}
                        </text>
                      </motion.g>
                    )}
                  </AnimatePresence>

                  {typeof node.loadPercent === 'number' && (
                    <g transform="translate(-38, -48)">
                      <rect
                        x="0"
                        y="0"
                        width="76"
                        height="12"
                        rx="6"
                        fill="var(--iso-callout-bg)"
                        stroke="var(--iso-callout-border)"
                        strokeWidth="1.4"
                      />
                      <motion.rect
                        x="2"
                        y="2"
                        height="8"
                        rx="4"
                        initial={false}
                        animate={{
                          width: loadWidth,
                          fill:
                            node.loadPercent >= 85
                              ? 'var(--color-alert)'
                              : 'var(--color-tangerine)',
                        }}
                        transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                      />
                    </g>
                  )}

                  <g
                    transform={`translate(0, ${
                      node.shape === 'tower' ? 70 : node.shape === 'kernel' ? 66 : 64
                    })`}
                  >
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      fontSize="14.5"
                      fontWeight="700"
                      fontFamily="Bricolage Grotesque, sans-serif"
                      fill="var(--color-ink)"
                      stroke="var(--iso-halo)"
                      strokeWidth="4.5"
                      paintOrder="stroke"
                    >
                      {node.label}
                    </text>
                    {node.sublabel && (
                      <text
                        x="0"
                        y="17"
                        textAnchor="middle"
                        fontSize="11.5"
                        fontWeight="500"
                        fontFamily="JetBrains Mono, monospace"
                        fill="var(--iso-label-sub)"
                        stroke="var(--iso-halo)"
                        strokeWidth="3.8"
                        paintOrder="stroke"
                      >
                        {node.sublabel}
                      </text>
                    )}

                    <AnimatePresence mode="wait">
                      {node.status && node.statusLabel && (
                        <motion.g
                          key={`${node.status}-${node.statusLabel}`}
                          initial={{ opacity: 0, scale: 0.84, y: 29 }}
                          animate={{ opacity: 1, scale: 1, y: 35 }}
                          exit={{ opacity: 0, scale: 0.86, y: 39 }}
                          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                        >
                          <rect
                            x={-(node.statusLabel.length * 3.9 + 17)}
                            y="-10.5"
                            width={node.statusLabel.length * 7.8 + 34}
                            height="20"
                            rx="5"
                            fill={
                              node.status === 'confirm'
                                ? 'var(--color-confirm-soft)'
                                : 'var(--color-alert-soft)'
                            }
                            stroke={
                              node.status === 'confirm'
                                ? 'var(--color-confirm)'
                                : 'var(--color-alert)'
                            }
                            strokeWidth="1.4"
                          />
                          <text
                            x="0"
                            y="3.2"
                            textAnchor="middle"
                            fontSize="10.5"
                            fontWeight="700"
                            fontFamily="JetBrains Mono, monospace"
                            fill={
                              node.status === 'confirm'
                                ? 'var(--color-confirm)'
                                : 'var(--color-alert)'
                            }
                          >
                            {node.status === 'confirm'
                              ? `✓ ${node.statusLabel}`
                              : `▲ ${node.statusLabel}`}
                          </text>
                        </motion.g>
                      )}
                    </AnimatePresence>
                  </g>
                </motion.g>
              );
            })}
          </AnimatePresence>
        </g>
      </svg>

      {/* Subtle Floating Camera Zoom Controls (Auto-Fit + Manual Zoom In/Out) */}
      <div
        role="group"
        aria-label="Diagram zoom controls"
        className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-0.5 p-1 rounded-xl bg-[var(--color-paper)]/95 border border-[var(--color-sand-strong)] shadow-xs"
      >
        <button
          type="button"
          onClick={handleZoomOut}
          disabled={userZoom <= MIN_USER_ZOOM}
          aria-label="Zoom out diagram"
          title="Zoom out"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--color-ink-body)] hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)] disabled:opacity-40 transition-colors"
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
              ? 'bg-[var(--color-marigold-soft)] text-[var(--color-ink)]'
              : 'text-[var(--color-ink-muted)] hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)]'
          }`}
        >
          <Scan className="w-3 h-3" aria-hidden="true" />
          <span>{isCustomCamera ? `${Math.round(userZoom * 100)}%` : 'Auto'}</span>
        </button>
        <button
          type="button"
          onClick={handleZoomIn}
          disabled={userZoom >= MAX_USER_ZOOM}
          aria-label="Zoom in diagram"
          title="Zoom in"
          className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--color-ink-body)] hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)] disabled:opacity-40 transition-colors"
        >
          <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function IsometricStage({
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
}: IsometricStageProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!isExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isExpanded]);

  return (
    <>
      <div
        data-testid="isometric-stage"
        className="card-paper rounded-2xl overflow-hidden flex flex-col xl:flex-1 xl:min-h-0"
      >
        {/* Stage Top Bar: Compact Live Metrics (Smooth Value Transitions) + Controls */}
        <div className="px-3.5 py-2.5 border-b border-[var(--color-sand)] bg-[var(--color-paper)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {metrics.map((metric) => {
              const valueColor =
                metric.tone === 'confirm'
                  ? 'text-[var(--color-confirm)]'
                  : metric.tone === 'alert'
                  ? 'text-[var(--color-alert)]'
                  : metric.tone === 'accent'
                  ? 'text-[var(--color-plum-deep)]'
                  : 'text-[var(--color-ink)]';

              return (
                <div
                  key={metric.label}
                  className="px-2.5 py-1 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] overflow-hidden"
                >
                  <div className="text-[10px] font-semibold tracking-wide text-[var(--color-ink-muted)] leading-none">
                    {metric.label}
                  </div>
                  <div className="relative mt-0.5 min-h-[15px]">
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={metric.value}
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 5 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className={`text-[11.5px] font-mono font-semibold tabular-nums leading-tight ${valueColor}`}
                      >
                        {metric.value}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleAutoPlay}
              aria-pressed={isAutoPlaying}
              className={`tactile-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                isAutoPlaying
                  ? 'bg-[var(--color-marigold)] text-[#1f120a]'
                  : 'bg-[var(--color-paper)] text-[var(--color-ink)]'
              }`}
            >
              <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAutoPlaying ? 'Playing' : 'Auto-Play'}</span>
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="tactile-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              aria-pressed={isPaused}
              className={`tactile-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
                isPaused
                  ? 'bg-[var(--color-marigold-soft)] text-[var(--color-ink)]'
                  : 'bg-[var(--color-paper)] text-[var(--color-ink)]'
              }`}
            >
              {isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Resume</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded(true)}
              aria-label="Expand diagram fullscreen"
              title="Expand diagram fullscreen"
              className="tactile-btn inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--color-paper)] text-[var(--color-ink)] shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Responsive Isometric SVG Canvas with Smooth Auto-Zooming Camera */}
        <div className="relative w-full aspect-[868/524] xl:aspect-auto xl:flex-1 xl:min-h-[240px] bg-[var(--color-paper)] overflow-hidden">
          <StageSvgCanvas
            lessonId={lessonId}
            nodes={nodes}
            edges={edges}
            isPaused={isPaused}
            replayKey={replayKey}
            idPrefix="inline"
            className="xl:absolute xl:inset-0"
          />
        </div>

        {/* Clean Legend Footer */}
        <div className="px-3.5 py-2 border-t border-[var(--color-sand)] bg-[var(--color-canvas)]/80 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-[var(--color-ink-muted)] shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-plum)] border border-[var(--color-btn-border)]" />
            Control / API
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-tangerine)] border border-[var(--color-btn-border)]" />
            Data / Packet
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-confirm)] border border-[var(--color-btn-border)]" />
            Ready / Confirmed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-alert)] border border-[var(--color-btn-border)]" />
            Pod Error / Alert
          </span>
        </div>
      </div>

      {/* Expanded Fullscreen Diagram Modal with Smooth Backdrop & Spring Scale */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Expanded architecture diagram"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-xs"
            onClick={() => setIsExpanded(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="w-full max-w-[1360px] h-[88dvh] card-paper rounded-2xl overflow-hidden flex flex-col shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3 border-b border-[var(--color-sand-strong)] bg-[var(--color-canvas)] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-sm font-bold text-[var(--color-ink)] truncate block">
                    {stepCaption ?? 'Architecture Diagram'}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {onPrevStep && (
                    <button
                      type="button"
                      onClick={onPrevStep}
                      disabled={!canPrevStep}
                      className="tactile-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--color-paper)] text-xs font-bold text-[var(--color-ink)]"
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
                      className="tactile-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-marigold)] text-xs font-bold text-[#1f120a]"
                    >
                      Next
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsExpanded(false)}
                    aria-label="Close expanded diagram"
                    className="tactile-btn inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[var(--color-paper)] text-[var(--color-ink)]"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <div className="flex-1 min-h-0 bg-[var(--color-paper)] p-2">
                <StageSvgCanvas
                  lessonId={lessonId}
                  nodes={nodes}
                  edges={edges}
                  isPaused={isPaused}
                  replayKey={replayKey}
                  idPrefix="modal"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
