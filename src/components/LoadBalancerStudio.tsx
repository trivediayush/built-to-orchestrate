import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Zap,
} from 'lucide-react';
import {
  createInitialLbState,
  dispatchLbBurst,
  dispatchLbRequest,
  setLbAlgorithm,
  toggleBackendHealth,
  updateBackendWeight,
  type LbAlgorithm,
  type LbBackend,
  type LbSimState,
} from '../logic/loadBalancerSimulator';
import {
  decayActiveConnections,
  generateLbConfig,
  getConsistentHashRing,
  type LbConfigFormat,
} from '../logic/lbConfigGenerator';

const LB_ALGORITHMS: Array<{ id: LbAlgorithm; label: string }> = [
  { id: 'round-robin', label: 'Round Robin' },
  { id: 'weighted', label: 'Weighted' },
  { id: 'least-conn', label: 'Least Conn' },
  { id: 'consistent-hash', label: 'Consistent Hash' },
];

const BACKEND_COLORS = ['#F95738', '#6D28D9', '#059669', '#D91E75'];

interface FlyingPacket {
  id: number;
  targetIdx: number;
  isError: boolean;
  startAt: number;
}

function RoundedIsoKeycap({
  x,
  y,
  w = 62,
  depth = 14,
  top,
  left,
  right,
  accent,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  depth?: number;
  top: string;
  left: string;
  right: string;
  accent: string;
  children?: React.ReactNode;
}) {
  const hw = w / 2;
  const hh = hw * 0.48;
  return (
    <g transform={`translate(${x}, ${y})`}>
      <ellipse cx="0" cy={hh + depth + 3} rx={hw * 0.88} ry={hh * 0.56} fill="#111116" fillOpacity="0.11" />
      <path
        d={`M ${-hw},0 L ${-hw},${depth} Q ${-hw},${depth + 4} ${-hw + 5},${depth + 6.5} L 0,${hh + depth} L 0,${hh} Z`}
        fill={left}
        stroke="#111116"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d={`M ${hw},0 L ${hw},${depth} Q ${hw},${depth + 4} ${hw - 5},${depth + 6.5} L 0,${hh + depth} L 0,${hh} Z`}
        fill={right}
        stroke="#111116"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d={`M ${-hw + 4},-2 Q ${-hw},0 ${-hw + 4},2 L -3,${hh - 1.5} Q 0,${hh + 0.5} 3,${hh - 1.5} L ${hw - 4},2 Q ${hw},0 ${hw - 4},-2 L 3,${-hh + 1.5} Q 0,${-hh - 0.5} -3,${-hh + 1.5} Z`}
        fill={top}
        stroke="#111116"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d={`M ${-hw + 9},-1.5 Q ${-hw + 6},0 ${-hw + 9},1.5 L -2,${hh - 4.5} Q 0,${hh - 3.2} 2,${hh - 4.5} L ${hw - 9},1.5 Q ${hw - 6},0 ${hw - 9},-1.5 L 2,${-hh + 4.5} Q 0,${-hh + 3.2} -2,${-hh + 4.5} Z`}
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.76"
        strokeWidth="1.2"
      />
      <line
        x1={-hw + 10}
        y1={depth * 0.65 + 4}
        x2={-hw + 22}
        y2={depth * 0.65 + 10}
        stroke={accent}
        strokeOpacity="0.45"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {children}
    </g>
  );
}

function SvgCapsulePill({
  x,
  y,
  text,
  tone = '#111116',
  dotColor,
}: {
  x: number;
  y: number;
  text: string;
  tone?: string;
  dotColor?: string;
}) {
  const h = 20;
  const r = h / 2;
  const w = text.length * 6.3 + (dotColor ? 26 : 18);
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect
        x={-w / 2}
        y={-h / 2 + 2}
        width={w}
        height={h}
        rx={r}
        ry={r}
        fill="#111116"
        fillOpacity="0.12"
      />
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={r}
        ry={r}
        fill="#FFFFFF"
        stroke="#111116"
        strokeWidth="1.4"
      />
      {dotColor && <circle cx={-w / 2 + 9} cy="0" r="2.6" fill={dotColor} />}
      <text
        x={dotColor ? 4.5 : 0}
        y="3.3"
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
        fill={tone}
      >
        {text}
      </text>
    </g>
  );
}

function ConsistentHashRingCanvas({
  backends,
  hashKey,
  onToggleHealth,
}: {
  backends: LbBackend[];
  hashKey: string;
  onToggleHealth: (id: string) => void;
}) {
  const ring = useMemo(
    () => getConsistentHashRing(backends, hashKey, 24),
    [backends, hashKey]
  );

  const cx = 270;
  const cy = 192;
  const radius = 122;

  const toXY = (norm: number, r = radius) => {
    const angle = norm * Math.PI * 2 - Math.PI / 2;
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
  };

  const arcPath = useMemo(() => {
    if (!ring.owner || ring.arcSpan <= 0.001) return '';
    const start = toXY(ring.keyPos, radius);
    const end = toXY(ring.ownerPos, radius);
    const largeArc = ring.arcSpan > 0.5 ? 1 : 0;
    return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
  }, [ring]);

  const ownerIdx = ring.owner ? backends.findIndex((b) => b.id === ring.owner!.id) : -1;
  const ownerColor = ownerIdx >= 0 ? BACKEND_COLORS[ownerIdx % BACKEND_COLORS.length] : '#E11D48';
  const keyPt = toXY(ring.keyPos, radius);
  const ownerPt = toXY(ring.ownerPos, radius);

  return (
    <div className="relative w-full h-full flex flex-col justify-between">
      <svg
        viewBox="0 0 540 385"
        className="w-full h-[340px] sm:h-[365px]"
        role="img"
        aria-label="Consistent hash ring visualization"
      >
        {/* Subtle cardinal hash ticks */}
        {[
          { label: '0x00000000', pos: 0, anchor: 'middle' as const, dx: 0, dy: -4, r: radius + 16 },
          { label: '0x40000000', pos: 0.25, anchor: 'start' as const, dx: 4, dy: 3, r: radius + 12 },
          { label: '0x80000000', pos: 0.5, anchor: 'middle' as const, dx: 0, dy: 10, r: radius + 16 },
          { label: '0xC0000000', pos: 0.75, anchor: 'end' as const, dx: -4, dy: 3, r: radius + 12 },
        ].map((tick) => {
          const pOuter = toXY(tick.pos, tick.r);
          const pInner = toXY(tick.pos, radius - 6);
          const pTick = toXY(tick.pos, radius + 6);
          return (
            <g key={tick.label}>
              <line x1={pInner.x} y1={pInner.y} x2={pTick.x} y2={pTick.y} stroke="#C8C8D4" strokeWidth="1.4" />
              <text
                x={pOuter.x + tick.dx}
                y={pOuter.y + tick.dy}
                textAnchor={tick.anchor}
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                fill="#666678"
              >
                {tick.label}
              </text>
            </g>
          );
        })}

        {/* Main Ring Track */}
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#E4E4EA" strokeWidth="10" />
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#111116" strokeOpacity="0.16" strokeWidth="1.2" strokeDasharray="4 4" />

        {/* Clockwise Highlight Arc from Key -> Owning Node */}
        {arcPath && (
          <path
            d={arcPath}
            fill="none"
            stroke={ownerColor}
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.92"
          />
        )}

        {/* Virtual Nodes around the Ring */}
        {ring.vnodes.map((vn) => {
          const idx = backends.findIndex((b) => b.id === vn.backendId);
          const color = BACKEND_COLORS[idx % BACKEND_COLORS.length];
          const pt = toXY(vn.pos, radius);
          const isOwnerVNode = ring.owner && vn.backendId === ring.owner.id && Math.abs(vn.pos - ring.ownerPos) < 0.0001;
          return (
            <g
              key={vn.id}
              transform={`translate(${pt.x}, ${pt.y})`}
              className="cursor-pointer"
              onClick={() => onToggleHealth(vn.backendId)}
            >
              <title>
                {vn.backendName} (vnode #{vn.vIndex}) — click to toggle health
              </title>
              {isOwnerVNode && (
                <circle r="11" fill={color} fillOpacity="0.22" className="animate-ring-pulse" />
              )}
              <circle
                r={isOwnerVNode ? 7.5 : vn.healthy ? 5.2 : 4.2}
                fill={vn.healthy ? color : '#E4E4EA'}
                stroke="#111116"
                strokeWidth={isOwnerVNode ? 2 : 1.3}
                strokeDasharray={vn.healthy ? undefined : '2 2'}
              />
            </g>
          );
        })}

        {/* Hashed Key Pointer */}
        <line x1={cx} y1={cy} x2={keyPt.x} y2={keyPt.y} stroke="#111116" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.45" />
        <g transform={`translate(${keyPt.x}, ${keyPt.y})`}>
          <circle r="8.5" fill="#111116" />
          <circle r="4.2" fill="#FFFFFF" />
        </g>
        {ring.owner && (
          <circle cx={ownerPt.x} cy={ownerPt.y} r="3" fill="#FFFFFF" />
        )}

        {/* Center Summary */}
        <text x={cx} y={cy - 18} textAnchor="middle" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#666678">
          FNV-1A RING HASH
        </text>
        <text x={cx} y={cy + 2} textAnchor="middle" fontSize="13.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#111116">
          {(() => {
            const raw = hashKey.trim() || 'user-42';
            return raw.length > 18 ? `${raw.slice(0, 17)}…` : raw;
          })()}
        </text>
        <text x={cx} y={cy + 19} textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#666678">
          {ring.keyHashHex}
        </text>
        <SvgCapsulePill
          x={cx}
          y={cy + 44}
          text={ring.owner ? `→ ${ring.owner.name}` : '503 No Healthy Nodes'}
          tone={ring.owner ? '#111116' : '#E11D48'}
          dotColor={ownerColor}
        />
      </svg>

      {/* Clickable Ring Legend to Toggle Servers Up/Down */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        {backends.map((b, idx) => {
          const color = BACKEND_COLORS[idx % BACKEND_COLORS.length];
          const isOwner = ring.owner?.id === b.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onToggleHealth(b.id)}
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border text-[11px] font-mono font-semibold transition-colors ${
                !b.healthy
                  ? 'bg-[#FFF1F2] border-[#FCA5A5] text-[#E11D48] line-through'
                  : isOwner
                  ? 'bg-white border-[#111116] text-[#111116] shadow-xs'
                  : 'bg-[#FAFAFB] border-[#E4E4EA] text-[#343440] hover:border-[#111116]'
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: b.healthy ? color : '#E11D48' }}
              />
              <span>{b.name}</span>
              <span className="text-[9.5px] opacity-75">
                {b.healthy ? 'UP' : '503'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function LoadBalancerStudio() {
  const [lb, setLb] = useState<LbSimState>(() => createInitialLbState('round-robin'));
  const [rateRps, setRateRps] = useState(6);
  const [paused, setPaused] = useState(false);
  const [hashKey, setHashKey] = useState('user-42');
  const [configFmt, setConfigFmt] = useState<LbConfigFormat>('nginx');
  const [copied, setCopied] = useState(false);
  const [packets, setPackets] = useState<FlyingPacket[]>([]);
  const packetSeqRef = useRef(1);
  const packetTimersRef = useRef<Set<number>>(new Set());
  const lbRef = useRef(lb);
  lbRef.current = lb;

  const clearPacketTimers = () => {
    for (const tid of packetTimersRef.current) {
      window.clearTimeout(tid);
    }
    packetTimersRef.current.clear();
  };

  useEffect(() => clearPacketTimers, []);

  const emitPacket = (targetBackendId: string | null, isError: boolean) => {
    if (lbRef.current.algorithm === 'consistent-hash') return;
    const idx = targetBackendId
      ? lbRef.current.backends.findIndex((b) => b.id === targetBackendId)
      : 0;
    const id = packetSeqRef.current++;
    const now = Date.now();
    setPackets((prev) => [...prev.slice(-18), { id, targetIdx: Math.max(0, idx), isError, startAt: now }]);
    const tid = window.setTimeout(() => {
      packetTimersRef.current.delete(tid);
      setPackets((prev) => prev.filter((p) => p.id !== id));
    }, 820);
    packetTimersRef.current.add(tid);
  };

  // Continuous live traffic stream (`0..40 req/s`, defaulting to 6 req/s)
  useEffect(() => {
    if (paused || rateRps <= 0) return;
    const intervalMs = Math.max(60, Math.round(1000 / Math.min(rateRps, 20)));
    const batchPerTick = rateRps > 20 ? 2 : 1;

    const timer = window.setInterval(() => {
      let next = lbRef.current;
      for (let i = 0; i < batchPerTick; i++) {
        next = dispatchLbRequest(
          next,
          next.algorithm === 'consistent-hash' ? hashKey : undefined
        );
      }
      lbRef.current = next;
      setLb(next);
      const latest = next.events[0];
      if (latest && next.algorithm !== 'consistent-hash') {
        emitPacket(latest.targetBackendId, latest.status === 503);
      }
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [paused, rateRps, hashKey]);

  // Natural active connection completion decay
  useEffect(() => {
    if (paused) return;
    const drainTimer = window.setInterval(() => {
      setLb((prev) => decayActiveConnections(prev));
    }, 950);
    return () => window.clearInterval(drainTimer);
  }, [paused]);

  const handleBurst = () => {
    const next = dispatchLbBurst(
      lbRef.current,
      20,
      lbRef.current.algorithm === 'consistent-hash' ? hashKey : undefined
    );
    lbRef.current = next;
    setLb(next);
    if (next.algorithm !== 'consistent-hash') {
      for (let i = 0; i < Math.min(4, next.events.length); i++) {
        const ev = next.events[i];
        const tid = window.setTimeout(() => {
          packetTimersRef.current.delete(tid);
          emitPacket(ev.targetBackendId, ev.status === 503);
        }, i * 90);
        packetTimersRef.current.add(tid);
      }
    }
  };

  const handleReset = () => {
    clearPacketTimers();
    setPackets([]);
    const fresh = createInitialLbState(lb.algorithm);
    lbRef.current = fresh;
    setLb(fresh);
  };

  const configCode = useMemo(
    () => generateLbConfig(lb, configFmt),
    [lb, configFmt]
  );

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(configCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in sandboxed iframe — silent fallback
    }
  };

  const totalConns = lb.backends.reduce((s, b) => s + b.activeConns, 0);
  const okCount = Math.max(0, lb.totalDispatched - lb.totalErrors);
  const activeAlgoLabel =
    LB_ALGORITHMS.find((a) => a.id === lb.algorithm)?.label ?? 'Round Robin';

  const podYPositions = [64, 152, 240, 328];
  const lbPos = { x: 220, y: 196 };
  const clientPos = { x: 64, y: 196 };
  const podX = 416;

  return (
    <section
      aria-label="Load Balancer traffic and config studio"
      className="space-y-3"
      data-testid="load-balancer-studio"
    >
      {/* Minimal Single-Row Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#E4E4EA]">
        {/* Algorithm Segmented Control */}
        <div
          role="group"
          aria-label="Load balancing algorithm"
          className="grid grid-cols-2 sm:inline-flex sm:items-center gap-0.5 p-0.5 rounded-lg bg-[#F2F2F5] border border-[#E4E4EA] w-full sm:w-auto"
        >
          {LB_ALGORITHMS.map((alg) => {
            const active = lb.algorithm === alg.id;
            return (
              <button
                key={alg.id}
                type="button"
                aria-pressed={active}
                data-testid={`lb-alg-${alg.id}`}
                onClick={() => setLb((prev) => setLbAlgorithm(prev, alg.id))}
                className={`h-7 px-2.5 rounded-md text-[11.5px] font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#6D28D9] text-white'
                    : 'text-[#343440] hover:text-[#111116]'
                }`}
              >
                {alg.label}
              </button>
            );
          })}
        </div>

        {/* Inline Hash Key (only in Consistent Hash mode) + Live Rate Slider + Burst + Pause/Reset */}
        <div className="flex flex-wrap items-center gap-2.5">
          {lb.algorithm === 'consistent-hash' && (
            <label className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#343440]">
              <span>Key:</span>
              <input
                type="text"
                value={hashKey}
                onChange={(e) => setHashKey(e.target.value)}
                data-testid="lb-hash-key-input"
                className="w-24 h-7 px-2 rounded-md border border-[#C8C8D4] bg-[#FAFAFB] font-mono text-[11.5px] text-[#111116] focus:outline-none focus:border-[#6D28D9]"
              />
            </label>
          )}

          <label className="inline-flex items-center gap-2 text-[11.5px] font-mono text-[#343440]">
            <input
              type="range"
              min={0}
              max={40}
              step={1}
              value={rateRps}
              onChange={(e) => setRateRps(Number(e.target.value))}
              aria-label="Live traffic rate requests per second"
              className="w-24 accent-[#F95738] cursor-pointer"
            />
            <span className="w-16 font-bold text-[#111116] tabular-nums">
              {paused ? 0 : rateRps} req/s
            </span>
          </label>

          <button
            type="button"
            onClick={handleBurst}
            data-testid="lb-burst-btn"
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-[#F95738] hover:bg-[#C43419] text-white text-[11.5px] font-semibold transition-colors"
          >
            <Zap className="w-3 h-3" aria-hidden="true" />
            <span>Burst +20</span>
          </button>

          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            title={paused ? 'Resume stream' : 'Pause stream'}
            aria-label={paused ? 'Resume traffic stream' : 'Pause traffic stream'}
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white border border-[#C8C8D4] hover:border-[#111116] text-[#111116]"
          >
            {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset counters"
            aria-label="Reset load balancer counters"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white border border-[#C8C8D4] hover:border-[#111116] text-[#111116]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Clean 2-Pane Layout: 65% Live Animated Canvas / 35% Stats & Config */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Left Pane (65% -> 8/12) — Live Animated Isometric Canvas or SVG Hash Ring */}
        <div className="xl:col-span-8 rounded-2xl bg-white border border-[#E4E4EA] p-3 sm:p-4 flex flex-col justify-between min-h-[420px]">
          {lb.algorithm === 'consistent-hash' ? (
            <ConsistentHashRingCanvas
              backends={lb.backends}
              hashKey={hashKey}
              onToggleHealth={(id) => setLb((prev) => toggleBackendHealth(prev, id))}
            />
          ) : (
            <div className="relative w-full">
              <div className="relative w-full overflow-x-auto">
                <svg
                  viewBox="0 0 650 392"
                  className="w-full min-w-[540px] h-[390px]"
                  role="img"
                  aria-label="Live animated isometric load balancer canvas"
                >
                  <defs>
                    <pattern id="lb-iso-grid" width="40" height="23.1" patternUnits="userSpaceOnUse">
                      <path
                        d="M 20 0 L 40 11.55 L 20 23.1 L 0 11.55 Z"
                        fill="none"
                        stroke="#E8E8F0"
                        strokeWidth="0.7"
                      />
                    </pattern>
                    <radialGradient id="lb-grid-fade" cx="50%" cy="50%" r="54%">
                      <stop offset="0%" stopColor="white" stopOpacity="1" />
                      <stop offset="72%" stopColor="white" stopOpacity="0.65" />
                      <stop offset="100%" stopColor="white" stopOpacity="0" />
                    </radialGradient>
                    <mask id="lb-grid-mask">
                      <rect width="650" height="392" fill="url(#lb-grid-fade)" />
                    </mask>
                  </defs>

                  {/* Soft radial-masked isometric background grid */}
                  <rect width="650" height="392" fill="url(#lb-iso-grid)" mask="url(#lb-grid-mask)" />

                  {/* Client -> LB Flow Line */}
                  <path
                    d={`M ${clientPos.x + 30} ${clientPos.y} C ${clientPos.x + 78} ${clientPos.y}, ${lbPos.x - 78} ${lbPos.y}, ${lbPos.x - 36} ${lbPos.y}`}
                    fill="none"
                    stroke="#F95738"
                    strokeWidth="2.2"
                    strokeDasharray={!paused && rateRps > 0 ? '6 5' : undefined}
                    className={!paused && rateRps > 0 ? 'animate-dash-flow' : undefined}
                  />

                  {/* LB -> 4 Backend Pod Connectors */}
                  {lb.backends.map((b, idx) => {
                    const py = podYPositions[idx];
                    const color = b.healthy ? BACKEND_COLORS[idx % BACKEND_COLORS.length] : '#E11D48';
                    const isLast = lb.lastSelectedId === b.id;
                    return (
                      <path
                        key={`edge-${b.id}`}
                        d={`M ${lbPos.x + 36} ${lbPos.y} C ${lbPos.x + 92} ${lbPos.y}, ${podX - 88} ${py}, ${podX - 30} ${py}`}
                        fill="none"
                        stroke={color}
                        strokeOpacity={b.healthy ? (isLast ? 0.95 : 0.42) : 0.3}
                        strokeWidth={isLast ? 2.6 : 1.7}
                        strokeDasharray={b.healthy ? undefined : '4 4'}
                      />
                    );
                  })}

                  {/* Animated Glowing Request Packets flying Client -> LB -> Pod */}
                  {packets.map((pkt) => {
                    const py = podYPositions[pkt.targetIdx] ?? podYPositions[0];
                    const color = pkt.isError ? '#E11D48' : BACKEND_COLORS[pkt.targetIdx % BACKEND_COLORS.length];
                    const pathD = pkt.isError
                      ? `M ${clientPos.x + 30} ${clientPos.y} L ${lbPos.x - 10} ${lbPos.y}`
                      : `M ${clientPos.x + 30} ${clientPos.y} L ${lbPos.x} ${lbPos.y} C ${lbPos.x + 86} ${lbPos.y}, ${podX - 82} ${py}, ${podX - 28} ${py}`;
                    return (
                      <g key={pkt.id}>
                        <circle
                          r="6.2"
                          fill={color}
                          fillOpacity="0.28"
                          style={{ offsetPath: `path("${pathD}")` }}
                          className="animate-packet-flow"
                        />
                        <circle
                          r="3.2"
                          fill={color}
                          stroke="#FFFFFF"
                          strokeWidth="1"
                          style={{
                            offsetPath: `path("${pathD}")`,
                            animationDuration: pkt.isError ? '0.45s' : '0.78s',
                          }}
                          className="animate-packet-flow"
                        />
                      </g>
                    );
                  })}

                  {/* Client Traffic Source (`iso-crowd` aesthetic) */}
                  <RoundedIsoKeycap
                    x={clientPos.x}
                    y={clientPos.y}
                    w={62}
                    depth={12}
                    top="#F4F4F8"
                    left="#E2E2EC"
                    right="#CFCFE0"
                    accent="#F95738"
                  >
                    {[
                      [-10, -4, '#6D28D9'],
                      [0, -7, '#F95738'],
                      [10, -3, '#059669'],
                      [-5, 4, '#D91E75'],
                      [6, 4, '#4A4A5A'],
                    ].map(([fx, fy, c], i) => (
                      <g key={i} transform={`translate(${fx}, ${fy})`}>
                        <path d="M -3.5,4.5 Q -3.5,-0.5 0,-0.5 Q 3.5,-0.5 3.5,4.5 Z" fill={c as string} stroke="#111116" strokeWidth="1" />
                        <circle cx="0" cy="-3.2" r="2.4" fill={c as string} stroke="#111116" strokeWidth="1" />
                      </g>
                    ))}
                  </RoundedIsoKeycap>
                  <text x={clientPos.x} y={clientPos.y + 42} textAnchor="middle" fontSize="11" fontWeight="700" fill="#111116">
                    Clients
                  </text>
                  <text x={clientPos.x} y={clientPos.y + 55} textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#666678">
                    {paused ? 0 : rateRps} req/s
                  </text>

                  {/* Center L7 Load Balancer Block */}
                  <RoundedIsoKeycap
                    x={lbPos.x}
                    y={lbPos.y}
                    w={74}
                    depth={16}
                    top="#F3EEFF"
                    left="#DDD0FE"
                    right="#C7B4FA"
                    accent="#6D28D9"
                  >
                    <g fill="none" stroke="#6D28D9" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="-9" cy="0" r="2.4" fill="#FFFFFF" stroke="#111116" />
                      <path d="M -6.5,0 L 1,0 M 1,0 L 9,-6 M 1,0 L 10,0 M 1,0 L 9,6" />
                      <circle cx="10" cy="-6" r="1.8" fill="#6D28D9" stroke="none" />
                      <circle cx="11" cy="0" r="1.8" fill="#6D28D9" stroke="none" />
                      <circle cx="10" cy="6" r="1.8" fill="#6D28D9" stroke="none" />
                    </g>
                  </RoundedIsoKeycap>
                  <text x={lbPos.x} y={lbPos.y + 48} textAnchor="middle" fontSize="12" fontWeight="700" fill="#111116">
                    L7 Load Balancer
                  </text>
                  <SvgCapsulePill
                    x={lbPos.x}
                    y={lbPos.y + 68}
                    text={activeAlgoLabel}
                    tone="#4C1D95"
                    dotColor="#6D28D9"
                  />

                  {/* 4 Rounded Isometric Backend Pod Blocks + Inline Health / Conns / Weight Controls */}
                  {lb.backends.map((b, idx) => {
                    const py = podYPositions[idx];
                    const sharePct =
                      lb.totalDispatched > 0
                        ? Math.round((b.totalHandled / lb.totalDispatched) * 100)
                        : 0;
                    const barW = Math.min(72, Math.round((b.activeConns / 10) * 72));
                    const isLast = lb.lastSelectedId === b.id;
                    const accent = BACKEND_COLORS[idx % BACKEND_COLORS.length];

                    return (
                      <g key={b.id}>
                        <RoundedIsoKeycap
                          x={podX}
                          y={py}
                          w={54}
                          depth={12}
                          top={b.healthy ? (isLast ? '#ECFDF5' : '#FFF0EC') : '#FFF1F2'}
                          left={b.healthy ? (isLast ? '#B9F2DC' : '#FBD3C8') : '#FECDD3'}
                          right={b.healthy ? (isLast ? '#8EE6C5' : '#F5B8A8') : '#FBA8B3'}
                          accent={b.healthy ? accent : '#E11D48'}
                        >
                          <path
                            d="M 0,-7.5 L 7.5,-3.2 L 7.5,4.2 L 0,8.2 L -7.5,4.2 L -7.5,-3.2 Z"
                            fill="#FFFFFF"
                            fillOpacity="0.9"
                            stroke="#111116"
                            strokeWidth="1.4"
                            strokeLinejoin="round"
                          />
                          <circle cx="0" cy="0.2" r="2.2" fill={b.healthy ? accent : '#E11D48'} />
                        </RoundedIsoKeycap>

                        {/* Pod Telemetry Inline Label + Active-Connections Bar */}
                        <g transform={`translate(${podX + 42}, ${py - 12})`}>
                          <text x="0" y="0" fontSize="11.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill="#111116">
                            {b.name}
                          </text>
                          <text x="80" y="0" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#666678">
                            {b.zone}
                          </text>
                          {/* Active connections micro-bar */}
                          <rect x="0" y="8" width="74" height="6" rx="3" ry="3" fill="#F2F2F5" />
                          <rect
                            x="0"
                            y="8"
                            width={b.healthy ? barW : 0}
                            height="6"
                            rx="3"
                            ry="3"
                            fill={b.healthy ? accent : '#E11D48'}
                          />
                          <text x="80" y="14" fontSize="9.5" fontWeight="700" fontFamily="JetBrains Mono, monospace" fill={b.healthy ? '#111116' : '#E11D48'}>
                            {b.healthy ? `${sharePct}% · ${b.activeConns}c` : '503 Down'}
                          </text>

                          {/* Click-to-toggle Health Probe switch via foreignObject */}
                          <foreignObject x="0" y="19" width="182" height="28">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                data-testid={`lb-health-${b.id}`}
                                onClick={() => setLb((prev) => toggleBackendHealth(prev, b.id))}
                                className={`inline-flex items-center gap-1 h-5 px-2 rounded-full border text-[9.5px] font-mono font-bold transition-colors ${
                                  b.healthy
                                    ? 'bg-[#ECFDF5] border-[#059669]/60 text-[#059669] hover:bg-[#FFF1F2] hover:border-[#E11D48] hover:text-[#E11D48]'
                                    : 'bg-[#FFF1F2] border-[#E11D48] text-[#E11D48] hover:bg-[#ECFDF5] hover:border-[#059669] hover:text-[#059669]'
                                }`}
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: b.healthy ? '#059669' : '#E11D48' }}
                                />
                                <span>{b.healthy ? 'Healthy' : '503 Down'}</span>
                              </button>

                              {lb.algorithm === 'weighted' && (
                                <span className="inline-flex items-center gap-0.5 h-5 px-1 rounded-full bg-[#FAFAFB] border border-[#C8C8D4] text-[9.5px] font-mono font-bold text-[#111116]">
                                  <button
                                    type="button"
                                    aria-label={`Decrease weight for ${b.name}`}
                                    onClick={() => setLb((prev) => updateBackendWeight(prev, b.id, b.weight - 1))}
                                    disabled={b.weight <= 1}
                                    className="px-0.5 disabled:opacity-30 hover:text-[#6D28D9]"
                                  >
                                    <Minus className="w-2.5 h-2.5" />
                                  </button>
                                  <span>w{b.weight}</span>
                                  <button
                                    type="button"
                                    aria-label={`Increase weight for ${b.name}`}
                                    onClick={() => setLb((prev) => updateBackendWeight(prev, b.id, b.weight + 1))}
                                    disabled={b.weight >= 5}
                                    className="px-0.5 disabled:opacity-30 hover:text-[#6D28D9]"
                                  >
                                    <Plus className="w-2.5 h-2.5" />
                                  </button>
                                </span>
                              )}
                            </div>
                          </foreignObject>
                        </g>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <div className="text-[10.5px] font-mono text-[#666678] px-1">
                Click any pod&apos;s <strong className="text-[#111116]">Healthy</strong> probe switch to simulate a failure and watch traffic reroute live.
              </div>
            </div>
          )}
        </div>

        {/* Right Pane (35% -> 4/12) — Compact Stats + Share Bar + Live Production Config */}
        <div className="xl:col-span-4 flex flex-col gap-3">
          {/* Compact 3-Stat Strip + Horizontal Distribution Bar */}
          <div className="rounded-2xl bg-white border border-[#E4E4EA] p-3.5 space-y-3">
            <div className="grid grid-cols-3 divide-x divide-[#E4E4EA] text-center">
              <div className="pr-2">
                <div className="text-[9.5px] font-mono uppercase tracking-[0.06em] text-[#666678]">
                  Throughput
                </div>
                <div className="text-[15px] font-mono font-bold tabular-nums text-[#111116]">
                  {paused ? 0 : rateRps} <span className="text-[10px] font-medium text-[#666678]">req/s</span>
                </div>
              </div>
              <div className="px-2">
                <div className="text-[9.5px] font-mono uppercase tracking-[0.06em] text-[#666678]">
                  200 / 503
                </div>
                <div className="text-[15px] font-mono font-bold tabular-nums">
                  <span className="text-[#059669]">{okCount}</span>
                  <span className="text-[#C8C8D4] mx-0.5">/</span>
                  <span className={lb.totalErrors > 0 ? 'text-[#E11D48]' : 'text-[#666678]'}>
                    {lb.totalErrors}
                  </span>
                </div>
              </div>
              <div className="pl-2">
                <div className="text-[9.5px] font-mono uppercase tracking-[0.06em] text-[#666678]">
                  Active
                </div>
                <div className="text-[15px] font-mono font-bold tabular-nums text-[#6D28D9]">
                  {totalConns}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono text-[#666678]">
                <span className="uppercase tracking-[0.06em] font-bold">Traffic Share</span>
                <span>{lb.totalDispatched} total</span>
              </div>
              <div className="h-3 w-full rounded-full overflow-hidden bg-[#F2F2F5] flex">
                {lb.backends.map((b, idx) => {
                  const pct =
                    lb.totalDispatched > 0
                      ? (b.totalHandled / lb.totalDispatched) * 100
                      : 0;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={b.id}
                      style={{
                        width: `${pct}%`,
                        backgroundColor: BACKEND_COLORS[idx % BACKEND_COLORS.length],
                      }}
                      title={`${b.name}: ${Math.round(pct)}% (${b.totalHandled})`}
                      className="h-full transition-[width] duration-200"
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[10px] font-mono text-[#343440]">
                {lb.backends.map((b, idx) => {
                  const pct =
                    lb.totalDispatched > 0
                      ? Math.round((b.totalHandled / lb.totalDispatched) * 100)
                      : 0;
                  return (
                    <span key={b.id} className="inline-flex items-center gap-1 tabular-nums">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: BACKEND_COLORS[idx % BACKEND_COLORS.length] }}
                      />
                      <span>{b.id}</span>
                      <span className="font-bold">{pct}%</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Production Config Preview (NGINX | Envoy | HAProxy) */}
          <div className="flex-1 rounded-2xl overflow-hidden border border-[#1E1E28] bg-[#14141A] flex flex-col min-h-[250px]">
            <div className="h-9 px-3 bg-[#1B1B24] border-b border-[#2A2A38] flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1" role="tablist" aria-label="Config format">
                {(['nginx', 'envoy', 'haproxy'] as LbConfigFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    role="tab"
                    aria-selected={configFmt === fmt}
                    onClick={() => setConfigFmt(fmt)}
                    className={`h-6 px-2 rounded text-[10.5px] font-mono font-bold uppercase transition-colors ${
                      configFmt === fmt
                        ? 'bg-[#6D28D9] text-white'
                        : 'text-[#8A8AA2] hover:text-white'
                    }`}
                  >
                    {fmt === 'nginx' ? 'NGINX' : fmt === 'envoy' ? 'Envoy' : 'HAProxy'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopyConfig}
                data-testid="lb-copy-config"
                className="inline-flex items-center gap-1 h-6 px-2 rounded bg-[#262632] hover:bg-[#343444] text-[10.5px] font-mono font-semibold text-[#F4F4F8] transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-[#34D399]" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre
              data-testid="lb-live-config"
              className="flex-1 p-3 m-0 overflow-auto text-[10.8px] leading-[1.52] font-mono text-[#E4E4F0]"
            >
              {configCode}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
