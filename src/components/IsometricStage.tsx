import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  FastForward,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { NodeAccent, SceneEdge, SceneNode, StageMetric } from '../types/course';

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
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <svg
      key={`${idPrefix}-${lessonId}-${replayKey}`}
      viewBox="-24 -12 868 524"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Interactive linear isometric architecture diagram"
      className={`w-full h-full block select-none ${className}`}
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
          <stop offset="58%" stopColor="var(--color-paper)" stopOpacity="0" />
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

      {/* Grid Background with soft theme-matched edge vignette */}
      <rect x="-24" y="-12" width="868" height="524" fill="var(--color-paper)" />
      <rect x="-24" y="-12" width="868" height="524" fill={`url(#${idPrefix}-isoGrid)`} />
      <rect x="-24" y="-12" width="868" height="524" fill={`url(#${idPrefix}-isoFade)`} />

      {/* Edges & Animated Packets */}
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

            return (
              <motion.g
                key={edge.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              >
                <motion.path
                  id={`${idPrefix}-edge-path-${lessonId}-${replayKey}-${idx}`}
                  d={pathD}
                  fill="none"
                  stroke={style.stroke}
                  strokeWidth={edge.kind === 'dashed' ? 2 : 2.6}
                  strokeDasharray={style.dash || undefined}
                  markerEnd={markerEnd}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className={
                    edge.kind === 'dashed' && !isPaused ? 'animate-dash-flow' : undefined
                  }
                />

                {edge.animated && !isPaused && (
                  <circle
                    r="5.5"
                    fill={style.dot}
                    stroke="var(--iso-node-stroke)"
                    strokeWidth="1.6"
                  >
                    <animateMotion
                      dur={`${1.6 + (idx % 3) * 0.35}s`}
                      repeatCount="indefinite"
                      path={pathD}
                    />
                  </circle>
                )}

                {edge.bidirectional && edge.animated && !isPaused && (
                  <circle
                    r="4.5"
                    fill="var(--color-marigold)"
                    stroke="var(--iso-node-stroke)"
                    strokeWidth="1.5"
                  >
                    <animateMotion
                      dur="2.1s"
                      repeatCount="indefinite"
                      keyPoints="1;0"
                      keyTimes="0;1"
                      calcMode="linear"
                      path={pathD}
                    />
                  </circle>
                )}

                {edge.label && (
                  <g
                    transform={`translate(${mx}, ${
                      Math.abs(dx) < 55 && Math.abs(dy) > 90 ? my + 24 : my - 8
                    })`}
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
                  </g>
                )}
              </motion.g>
            );
          })}
        </AnimatePresence>
      </g>

      {/* Isometric Nodes */}
      <g>
        <AnimatePresence initial={false}>
          {nodes.map((node) => {
            const opacity = node.dimmed ? 0.55 : 1;
            return (
              <motion.g
                key={node.id}
                initial={{ opacity: 0, scale: 0.72, y: node.y + 18, x: node.x }}
                animate={{ opacity, scale: 1, y: node.y, x: node.x }}
                exit={{ opacity: 0, scale: 0.75, y: node.y - 12 }}
                transition={{
                  duration: 0.42,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {node.highlighted && (
                  <ellipse
                    cx="0"
                    cy="34"
                    rx={node.shape === 'kernel' ? 96 : 56}
                    ry={node.shape === 'kernel' ? 23 : 17}
                    fill="none"
                    stroke={node.status === 'alert' ? 'var(--color-alert)' : 'var(--color-marigold)'}
                    strokeWidth="2.4"
                    strokeDasharray="6 4"
                  />
                )}

                {renderIsoShape(node)}

                {node.callout && (
                  <g transform="translate(0, -56)">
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
                  </g>
                )}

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
                    <rect
                      x="2"
                      y="2"
                      width={Math.max(4, (72 * Math.min(100, node.loadPercent)) / 100)}
                      height="8"
                      rx="4"
                      fill={
                        node.loadPercent >= 85 ? 'var(--color-alert)' : 'var(--color-tangerine)'
                      }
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

                  {node.status && node.statusLabel && (
                    <g transform="translate(0, 35)">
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
                    </g>
                  )}
                </g>
              </motion.g>
            );
          })}
        </AnimatePresence>
      </g>
    </svg>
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
        {/* Stage Top Bar: Compact Live Metrics + Controls */}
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
                  className="px-2.5 py-1 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-sand-strong)]"
                >
                  <div className="text-[10px] font-semibold tracking-wide text-[var(--color-ink-muted)] leading-none">
                    {metric.label}
                  </div>
                  <div
                    className={`text-[11.5px] font-mono font-semibold tabular-nums mt-0.5 leading-tight ${valueColor}`}
                  >
                    {metric.value}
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

        {/* Main Responsive Isometric SVG Canvas */}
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

      {/* Expanded Fullscreen Diagram Modal for Ultra-Readable Inspection */}
      {isExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded architecture diagram"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-xs"
          onClick={() => setIsExpanded(false)}
        >
          <div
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
          </div>
        </div>
      )}
    </>
  );
}
