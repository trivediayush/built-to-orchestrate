import { AnimatePresence, motion } from 'motion/react';
import { FastForward, Pause, Play, RotateCcw } from 'lucide-react';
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
  stageTitle?: string;
}

interface PaletteRamp {
  top: string;
  left: string;
  right: string;
  soft: string;
  stroke: string;
}

const NODE_PALETTE: Record<NodeAccent, PaletteRamp> = {
  marigold: {
    top: '#FFD479',
    left: '#F59E0B',
    right: '#D97706',
    soft: '#FFF3D6',
    stroke: '#24160F',
  },
  tangerine: {
    top: '#FFBE94',
    left: '#EA6A1F',
    right: '#C2410C',
    soft: '#FFE8D9',
    stroke: '#24160F',
  },
  plum: {
    top: '#D8BFFF',
    left: '#8B5CF6',
    right: '#6D28D9',
    soft: '#F2EAFF',
    stroke: '#24160F',
  },
  orchid: {
    top: '#F9B8D8',
    left: '#DB2777',
    right: '#9D174D',
    soft: '#FCE4F1',
    stroke: '#24160F',
  },
  saffron: {
    top: '#FFE699',
    left: '#EAB308',
    right: '#B45309',
    soft: '#FFF7D6',
    stroke: '#24160F',
  },
  cream: {
    top: '#FFFDF8',
    left: '#F1E2CC',
    right: '#DEC5A4',
    soft: '#FAF2E4',
    stroke: '#24160F',
  },
  confirm: {
    top: '#BBF7D0',
    left: '#22C55E',
    right: '#15803D',
    soft: '#DCFCE7',
    stroke: '#24160F',
  },
  alert: {
    top: '#FECACA',
    left: '#EF4444',
    right: '#B91C1C',
    soft: '#FEE2E2',
    stroke: '#24160F',
  },
};

function renderIsoShape(node: SceneNode) {
  const c = NODE_PALETTE[node.accent];

  switch (node.shape) {
    case 'hex':
      return (
        <g>
          {/* Soft floor shadow */}
          <ellipse cx="0" cy="40" rx="52" ry="18" fill="#24160F" fillOpacity="0.1" />
          {/* 3D extruded isometric hexagon */}
          <polygon
            points="-52,-12 0,-38 52,-12 52,16 0,42 -52,16"
            fill={c.right}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-52,-12 0,14 0,42 -52,16"
            fill={c.left}
            stroke={c.stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon
            points="-52,-12 0,-38 52,-12 0,14"
            fill={c.top}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'tower':
      return (
        <g>
          <ellipse cx="0" cy="48" rx="48" ry="16" fill="#24160F" fillOpacity="0.11" />
          {/* Tall server / control plane prism */}
          <polygon
            points="-44,-28 0,-50 44,-28 0,-6"
            fill={c.top}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-44,-28 0,-6 0,46 -44,24"
            fill={c.left}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="44,-28 0,-6 0,46 44,24"
            fill={c.right}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Subtle rack lines */}
          <line x1="-34" y1="-8" x2="-10" y2="4" stroke={c.stroke} strokeWidth="1.6" strokeOpacity="0.55" />
          <line x1="-34" y1="6" x2="-10" y2="18" stroke={c.stroke} strokeWidth="1.6" strokeOpacity="0.55" />
          <line x1="10" y1="4" x2="34" y2="-8" stroke={c.stroke} strokeWidth="1.6" strokeOpacity="0.55" />
          <line x1="10" y1="18" x2="34" y2="6" stroke={c.stroke} strokeWidth="1.6" strokeOpacity="0.55" />
        </g>
      );

    case 'storage':
      return (
        <g>
          <ellipse cx="0" cy="42" rx="50" ry="17" fill="#24160F" fillOpacity="0.11" />
          {/* Stacked storage disk slabs */}
          <path
            d="M -46,-14 L -46,24 A 46 18 0 0 0 46,24 L 46,-14 Z"
            fill={c.left}
            stroke={c.stroke}
            strokeWidth="2.2"
          />
          <path
            d="M -46,4 A 46 18 0 0 0 46,4"
            fill="none"
            stroke={c.stroke}
            strokeWidth="1.8"
            strokeOpacity="0.65"
          />
          <ellipse
            cx="0"
            cy="-14"
            rx="46"
            ry="18"
            fill={c.top}
            stroke={c.stroke}
            strokeWidth="2.2"
          />
        </g>
      );

    case 'kernel':
      return (
        <g>
          <ellipse cx="0" cy="36" rx="92" ry="26" fill="#24160F" fillOpacity="0.09" />
          {/* Broad foundational kernel slab */}
          <polygon
            points="-92,-4 0,-38 92,-4 0,30"
            fill={c.top}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-92,-4 0,30 0,44 -92,10"
            fill={c.left}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="92,-4 0,30 0,44 92,10"
            fill={c.right}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'platform':
      return (
        <g>
          <ellipse cx="0" cy="38" rx="68" ry="22" fill="#24160F" fillOpacity="0.1" />
          <polygon
            points="-68,-8 0,-36 68,-8 0,20"
            fill={c.top}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-68,-8 0,20 0,34 -68,6"
            fill={c.left}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="68,-8 0,20 0,34 68,6"
            fill={c.right}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'cloud':
      return (
        <g>
          <ellipse cx="0" cy="40" rx="56" ry="16" fill="#24160F" fillOpacity="0.09" />
          <path
            d="M -38,20 L 38,20 C 54,20 62,6 54,-6 C 48,-16 36,-16 30,-14 C 24,-30 2,-36 -14,-26 C -24,-20 -28,-10 -28,-6 C -44,-6 -54,4 -48,14 C -46,18 -42,20 -38,20 Z"
            fill={c.top}
            stroke={c.stroke}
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
          <ellipse cx="0" cy="40" rx="46" ry="15" fill="#24160F" fillOpacity="0.11" />
          <polygon
            points="-44,-14 0,-36 44,-14 0,8"
            fill={c.top}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="-44,-14 0,8 0,38 -44,16"
            fill={c.left}
            stroke={c.stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <polygon
            points="44,-14 0,8 0,38 44,16"
            fill={c.right}
            stroke={c.stroke}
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
      return { stroke: '#15803D', dot: '#16A34A', dash: '' };
    case 'alert':
      return { stroke: '#DC2626', dot: '#EF4444', dash: '6 4' };
    case 'control':
      return { stroke: '#7C3AED', dot: '#7C3AED', dash: '' };
    case 'dashed':
      return { stroke: '#A48874', dot: '#A48874', dash: '5 5' };
    case 'data':
    default:
      return { stroke: '#EA6A1F', dot: '#EA6A1F', dash: '' };
  }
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
}: IsometricStageProps) {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div
      data-testid="isometric-stage"
      className="card-paper rounded-2xl overflow-hidden flex flex-col"
    >
      {/* Stage Top Bar: Live Metrics + Replay / Pause */}
      <div className="px-4 py-3 border-b border-[var(--color-sand)] bg-[var(--color-paper)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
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
                className="px-3 py-1.5 rounded-lg bg-[var(--color-canvas)] border border-[var(--color-sand-strong)] min-w-[104px]"
              >
                <div className="text-[10px] font-semibold tracking-wider uppercase text-[var(--color-ink-muted)]">
                  {metric.label}
                </div>
                <div className={`text-xs font-mono font-semibold tabular-nums mt-0.5 ${valueColor}`}>
                  {metric.value}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoPlay}
            aria-pressed={isAutoPlaying}
            className={`tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
              isAutoPlaying
                ? 'bg-[var(--color-marigold)] text-[var(--color-ink)]'
                : 'bg-[var(--color-paper)] text-[var(--color-ink)]'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" aria-hidden="true" />
            {isAutoPlaying ? 'Auto-Playing' : 'Auto-Play'}
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-ink)] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Replay
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-pressed={isPaused}
            className={`tactile-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${
              isPaused
                ? 'bg-[var(--color-marigold-soft)] text-[var(--color-ink)]'
                : 'bg-[var(--color-paper)] text-[var(--color-ink)]'
            }`}
          >
            {isPaused ? (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Resume
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                Pause
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Isometric SVG Canvas (persistent across linear steps within a lesson) */}
      <div className="relative w-full bg-[var(--color-paper)]">
        <svg
          key={`${lessonId}-${replayKey}`}
          viewBox="0 0 820 460"
          role="img"
          aria-label="Interactive linear isometric architecture diagram"
          className="w-full h-auto max-h-[445px] block select-none"
        >
          <defs>
            {/* Subtle warm isometric diamond grid */}
            <pattern
              id="isoGrid"
              width="56"
              height="32"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 28 0 L 56 16 L 28 32 L 0 16 Z"
                fill="none"
                stroke="#EBDAC2"
                strokeWidth="1"
              />
            </pattern>
            <radialGradient id="isoFade" cx="50%" cy="50%" r="58%">
              <stop offset="55%" stopColor="#FFFDF8" stopOpacity="0" />
              <stop offset="100%" stopColor="#FFFDF8" stopOpacity="1" />
            </radialGradient>
            <marker
              id="arrow-control"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#7C3AED" />
            </marker>
            <marker
              id="arrow-data"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#EA6A1F" />
            </marker>
            <marker
              id="arrow-confirm"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#15803D" />
            </marker>
            <marker
              id="arrow-alert"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#DC2626" />
            </marker>
          </defs>

          {/* Grid Background with soft edge vignette */}
          <rect width="820" height="460" fill="#FFFDF8" />
          <rect width="820" height="460" fill="url(#isoGrid)" />
          <rect width="820" height="460" fill="url(#isoFade)" />

          {/* Edges & Animated Data/Control Packets (new edges draw in smoothly!) */}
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
                  edge.kind === 'dashed' ? undefined : `url(#arrow-${edge.kind})`;

                return (
                  <motion.g
                    key={edge.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <motion.path
                      id={`edge-path-${lessonId}-${replayKey}-${idx}`}
                      d={pathD}
                      fill="none"
                      stroke={style.stroke}
                      strokeWidth={edge.kind === 'dashed' ? 1.8 : 2.4}
                      strokeDasharray={style.dash || undefined}
                      markerEnd={markerEnd}
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                      className={
                        edge.kind === 'dashed' && !isPaused ? 'animate-dash-flow' : undefined
                      }
                    />

                  {/* Animated packet orb traveling along path */}
                  {edge.animated && !isPaused && (
                    <circle
                      r="5.5"
                      fill={style.dot}
                      stroke="#24160F"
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
                      fill="#F59E0B"
                      stroke="#24160F"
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

                  {/* Edge label pill-free crisp tag */}
                  {edge.label && (
                    <g
                      transform={`translate(${mx}, ${
                        Math.abs(dx) < 55 && Math.abs(dy) > 90 ? my + 24 : my - 8
                      })`}
                    >
                      <rect
                        x={-(edge.label.length * 3.8 + 10)}
                        y="-10"
                        width={edge.label.length * 7.6 + 20}
                        height="20"
                        rx="6"
                        fill="#FFFDF8"
                        stroke="#D8BE9A"
                        strokeWidth="1.2"
                      />
                      <text
                        x="0"
                        y="3.5"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                        fill="#4D3529"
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

          {/* Isometric Nodes (keyed ONLY by node.id so existing nodes stay anchored!) */}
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
                  {/* Active highlight ring */}
                  {node.highlighted && (
                    <ellipse
                      cx="0"
                      cy="34"
                      rx={node.shape === 'kernel' ? 96 : 56}
                      ry={node.shape === 'kernel' ? 23 : 17}
                      fill="none"
                      stroke={node.status === 'alert' ? '#DC2626' : '#F59E0B'}
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                  )}

                  {/* Main 3D isometric shape */}
                  {renderIsoShape(node)}

                  {/* Optional callout label floating above */}
                  {node.callout && (
                    <g transform="translate(0, -56)">
                      <rect
                        x={-(node.callout.length * 3.7 + 12)}
                        y="-12"
                        width={node.callout.length * 7.4 + 24}
                        height="22"
                        rx="7"
                        fill="#FFFDF8"
                        stroke="#24160F"
                        strokeWidth="1.5"
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        fontFamily="JetBrains Mono, monospace"
                        fill="#24160F"
                      >
                        {node.callout}
                      </text>
                    </g>
                  )}

                  {/* Optional load gauge bar */}
                  {typeof node.loadPercent === 'number' && (
                    <g transform="translate(-38, -48)">
                      <rect
                        x="0"
                        y="0"
                        width="76"
                        height="12"
                        rx="6"
                        fill="#FFFDF8"
                        stroke="#24160F"
                        strokeWidth="1.4"
                      />
                      <rect
                        x="2"
                        y="2"
                        width={Math.max(4, (72 * Math.min(100, node.loadPercent)) / 100)}
                        height="8"
                        rx="4"
                        fill={node.loadPercent >= 85 ? '#DC2626' : '#EA6A1F'}
                      />
                    </g>
                  )}

                  {/* Primary & Sublabel cleanly below node with legible paper halo */}
                  <g transform={`translate(0, ${node.shape === 'tower' ? 70 : node.shape === 'kernel' ? 66 : 64})`}>
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      fontSize="13.5"
                      fontWeight="700"
                      fontFamily="Bricolage Grotesque, sans-serif"
                      fill="#24160F"
                      stroke="#FFFDF8"
                      strokeWidth="4"
                      paintOrder="stroke"
                    >
                      {node.label}
                    </text>
                    {node.sublabel && (
                      <text
                        x="0"
                        y="16"
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="500"
                        fontFamily="JetBrains Mono, monospace"
                        fill="#5C4336"
                        stroke="#FFFDF8"
                        strokeWidth="3.5"
                        paintOrder="stroke"
                      >
                        {node.sublabel}
                      </text>
                    )}

                    {/* Strictly Semantic Status Indicator (Confirm Green / Alert Red with explicit text) */}
                    {node.status && node.statusLabel && (
                      <g transform="translate(0, 32)">
                        <rect
                          x={-(node.statusLabel.length * 3.6 + 16)}
                          y="-10"
                          width={node.statusLabel.length * 7.2 + 32}
                          height="19"
                          rx="5"
                          fill={node.status === 'confirm' ? '#DCFCE7' : '#FEE2E2'}
                          stroke={node.status === 'confirm' ? '#15803D' : '#DC2626'}
                          strokeWidth="1.3"
                        />
                        <text
                          x="0"
                          y="3"
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fontFamily="JetBrains Mono, monospace"
                          fill={node.status === 'confirm' ? '#15803D' : '#DC2626'}
                        >
                          {node.status === 'confirm' ? `✓ ${node.statusLabel}` : `▲ ${node.statusLabel}`}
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
      </div>

      {/* Clean Legend Footer */}
      <div className="px-4 py-2.5 border-t border-[var(--color-sand)] bg-[var(--color-canvas)]/70 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[var(--color-ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-plum)] border border-[var(--color-ink)]" />
          Control / API
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-tangerine)] border border-[var(--color-ink)]" />
          Data / Packet
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-confirm)] border border-[var(--color-ink)]" />
          Ready / Confirmed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-alert)] border border-[var(--color-ink)]" />
          Pod Error / Alert
        </span>
      </div>
    </div>
  );
}
