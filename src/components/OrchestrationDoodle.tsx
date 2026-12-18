import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, RotateCcw, Send, Zap } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

interface DoodlePod {
  id: string;
  dock: 'A' | 'B';
  slotX: number;
  slotY: number;
  accent: string;
  topAccent: string;
  status: 'healthy' | 'crashed' | 'healing';
}

interface PacketPulse {
  id: number;
  targetX: number;
  targetY: number;
  dock: 'A' | 'B';
}

const POD_SLOTS: Array<Pick<DoodlePod, 'id' | 'dock' | 'slotX' | 'slotY' | 'accent' | 'topAccent'>> = [
  { id: 'app-1', dock: 'A', slotX: 190, slotY: 168, accent: '#F59E0B', topAccent: '#FFE08A' },
  { id: 'app-2', dock: 'B', slotX: 190, slotY: 266, accent: '#EA580C', topAccent: '#FFBE94' },
  { id: 'app-3', dock: 'A', slotX: 294, slotY: 168, accent: '#7C3AED', topAccent: '#DEC4FF' },
  { id: 'app-4', dock: 'B', slotX: 294, slotY: 266, accent: '#C01874', topAccent: '#FBB6D9' },
];

export function OrchestrationDoodle() {
  const { t } = useLanguage();
  const [podCount, setPodCount] = useState(3);
  const [crashedId, setCrashedId] = useState<string | null>(null);
  const [healingId, setHealingId] = useState<string | null>(null);
  const [servedCount, setServedCount] = useState(12);
  const [statusKey, setStatusKey] = useState<
    'statusReady' | 'statusTraffic' | 'statusScaled' | 'statusCrash' | 'statusHealed'
  >('statusReady');
  const [pulses, setPulses] = useState<PacketPulse[]>([]);
  const [blink, setBlink] = useState(false);

  const rrCursorRef = useRef(0);
  const pulseIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
    };
  }, []);

  // Gentle playful eye blink every few seconds (GPU transform only)
  useEffect(() => {
    const interval = window.setInterval(() => {
      setBlink(true);
      scheduleTimer(() => setBlink(false), 140);
    }, 3600);
    return () => window.clearInterval(interval);
  }, [scheduleTimer]);

  const pods: DoodlePod[] = POD_SLOTS.slice(0, podCount).map((slot) => ({
    ...slot,
    status:
      crashedId === slot.id
        ? 'crashed'
        : healingId === slot.id
        ? 'healing'
        : 'healthy',
  }));

  const triggerPacket = useCallback(() => {
    const healthy = pods.filter((p) => p.status === 'healthy');
    const pool = healthy.length > 0 ? healthy : pods;
    const chosen = pool[rrCursorRef.current % pool.length];
    rrCursorRef.current += 1;

    const pid = pulseIdRef.current++;
    setPulses((prev) => [
      ...prev.slice(-3),
      { id: pid, targetX: chosen.slotX, targetY: chosen.slotY, dock: chosen.dock },
    ]);
    setServedCount((n) => n + 1);
    setStatusKey('statusTraffic');

    scheduleTimer(() => {
      setPulses((prev) => prev.filter((p) => p.id !== pid));
    }, 780);
  }, [pods, scheduleTimer]);

  const triggerAddApp = useCallback(() => {
    setPodCount((prev) => {
      const next = prev < POD_SLOTS.length ? prev + 1 : 2;
      return next;
    });
    setStatusKey('statusScaled');
  }, []);

  const triggerCrash = useCallback(
    (specificId?: string) => {
      if (crashedId || healingId) return;
      const target =
        specificId ??
        pods.find((p) => p.status === 'healthy')?.id ??
        pods[0]?.id;
      if (!target) return;

      setCrashedId(target);
      setStatusKey('statusCrash');

      scheduleTimer(() => {
        setCrashedId(null);
        setHealingId(target);
        setStatusKey('statusHealed');

        scheduleTimer(() => {
          setHealingId(null);
        }, 650);
      }, 900);
    },
    [crashedId, healingId, pods, scheduleTimer]
  );

  const handleReset = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    setPodCount(3);
    setCrashedId(null);
    setHealingId(null);
    setServedCount(12);
    setPulses([]);
    setStatusKey('statusReady');
  }, []);

  return (
    <div
      data-testid="orchestration-doodle"
      className="flex-1 rounded-2xl overflow-hidden border-[1.5px] border-[var(--color-sand-strong)] bg-[var(--color-canvas)] flex flex-col justify-between"
    >
      {/* Top Bar Inside Doodle Frame */}
      <div className="px-2.5 sm:px-3.5 py-2 border-b border-[var(--color-sand)] bg-[var(--color-paper)] flex items-center justify-between gap-2 h-9">
        <span className="text-[10.5px] sm:text-[11px] font-mono font-bold text-[var(--color-plum-deep)] truncate">
          {t(UI_TEXT.doodle.badge)}
        </span>
        <span className="text-[10.5px] sm:text-[11px] font-mono font-bold tabular-nums text-[var(--color-confirm)] whitespace-nowrap shrink-0">
          {t(UI_TEXT.doodle.requestsServed)}: {servedCount}
        </span>
      </div>

      {/* Playful Animated Interactive SVG Harbor */}
      <div className="relative flex-1 min-h-[205px] sm:min-h-[260px] bg-[var(--color-cream)] select-none overflow-hidden">
        <svg
          viewBox="0 0 540 330"
          className="w-full h-full block"
          role="img"
          aria-label="Interactive harbor doodle demonstrating containers, traffic routing boats, crane scaling, and lighthouse auto-healing"
        >
          <defs>
            <linearGradient id="doodleSea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-cream)" />
              <stop offset="100%" stopColor="var(--color-sand)" stopOpacity="0.65" />
            </linearGradient>
            <linearGradient id="doodleBeam" x1="1" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Warm Paper Sky & Water */}
          <rect x="0" y="0" width="540" height="330" fill="url(#doodleSea)" />

          {/* Subtle Stylized Sea Waves */}
          <g className="doodle-wave" stroke="var(--color-sand-strong)" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.65">
            <path d="M 18 115 Q 34 109 50 115 T 82 115" />
            <path d="M 30 278 Q 48 272 66 278 T 102 278" />
            <path d="M 365 292 Q 384 286 403 292 T 441 292" />
            <path d="M 110 74 Q 126 68 142 74 T 174 74" />
          </g>

          {/* Lighthouse Sweeping Light Beam */}
          <polygon
            points="456,88 220,38 200,126"
            fill="url(#doodleBeam)"
            className="doodle-beacon"
          />

          {/* Harbor Piers (Dock A & Dock B) */}
          <g>
            {/* Dock A Platform */}
            <rect
              x="148"
              y="124"
              width="206"
              height="74"
              rx="14"
              fill="var(--color-paper)"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2.2"
            />
            <text
              x="162"
              y="142"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="var(--color-ink-muted)"
            >
              {t(UI_TEXT.doodle.dockA)}
            </text>

            {/* Dock B Platform */}
            <rect
              x="148"
              y="222"
              width="206"
              height="74"
              rx="14"
              fill="var(--color-paper)"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2.2"
            />
            <text
              x="162"
              y="240"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="var(--color-ink-muted)"
            >
              {t(UI_TEXT.doodle.dockB)}
            </text>
          </g>

          {/* Shipping Route Sea Lanes */}
          <path
            d="M 96 196 Q 126 164 156 164"
            fill="none"
            stroke="var(--color-tangerine)"
            strokeWidth="2.2"
            strokeDasharray="5 5"
            className="animate-dash-flow"
          />
          <path
            d="M 96 196 Q 126 258 156 258"
            fill="none"
            stroke="var(--color-tangerine)"
            strokeWidth="2.2"
            strokeDasharray="5 5"
            className="animate-dash-flow"
          />

          {/* Self-Healing Rescue Beam from Control Tower when crashing/healing */}
          {(crashedId || healingId) && (
            <motion.line
              x1="456"
              y1="96"
              x2={
                pods.find((p) => p.id === (crashedId || healingId))?.slotX ?? 240
              }
              y2={
                pods.find((p) => p.id === (crashedId || healingId))?.slotY ?? 180
              }
              stroke="#7C3AED"
              strokeWidth="4"
              strokeDasharray="6 4"
              initial={{ opacity: 0.3 }}
              animate={{ opacity: [0.35, 0.95, 0.35] }}
              transition={{ duration: 0.55, repeat: Infinity }}
            />
          )}

          {/* Animated Visitor Traffic Pulses */}
          {pulses.map((p) => (
            <motion.g
              key={p.id}
              initial={{ x: 84, y: 196, opacity: 0.9, scale: 0.9 }}
              animate={{ x: p.targetX, y: p.targetY, opacity: 1, scale: 1.05 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            >
              <circle r="8" fill="#F59E0B" fillOpacity="0.3" />
              <circle r="4.5" fill="#EA580C" stroke="var(--iso-node-stroke)" strokeWidth="1.6" />
            </motion.g>
          ))}

          {/* Interactive Harbor Crane (Top Center) — Click to Scale */}
          <g
            onClick={triggerAddApp}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Harbor crane: click to scale app container"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerAddApp();
              }
            }}
          >
            <path
              d="M 244 26 L 244 82 M 204 54 L 314 54 M 244 26 L 306 54"
              stroke="var(--iso-node-stroke)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <line x1="294" y1="54" x2="294" y2="96" stroke="var(--iso-node-stroke)" strokeWidth="2" strokeDasharray="3 2" />
            <circle cx="294" cy="98" r="5" fill="#F59E0B" stroke="var(--iso-node-stroke)" strokeWidth="2" />
            <rect
              x="218"
              y="18"
              width="52"
              height="18"
              rx="6"
              fill="#F59E0B"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
            />
            <text x="244" y="30" textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono, monospace" fill="#1F120A">
              CRANE
            </text>
          </g>

          {/* Interactive Visitor Boat (Left) — Click to Dispatch Request */}
          <g
            onClick={triggerPacket}
            className="cursor-pointer doodle-float"
            role="button"
            tabIndex={0}
            aria-label="Visitor boat: click to send traffic packet"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerPacket();
              }
            }}
          >
            <path
              d="M 28 196 L 96 196 L 84 216 L 38 216 Z"
              fill="#7C3AED"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <rect
              x="48"
              y="178"
              width="28"
              height="18"
              rx="4"
              fill="#FFDFD0"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
            />
            {/* Playful Little Boat Window Eyes */}
            <circle cx="57" cy="187" r="2.2" fill="#1F120A" />
            <circle cx="67" cy="187" r="2.2" fill="#1F120A" />
            <text
              x="62"
              y="233"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="var(--color-ink)"
            >
              TRAFFIC
            </text>
          </g>

          {/* Cute Animated Container Characters on Docks */}
          {pods.map((pod, idx) => {
            const isCrashed = pod.status === 'crashed';
            const isHealing = pod.status === 'healing';
            const bodyColor = isCrashed ? '#EF4444' : isHealing ? '#22C55E' : pod.accent;
            const lidColor = isCrashed ? '#FECACA' : isHealing ? '#BBF7D0' : pod.topAccent;

            return (
              <motion.g
                key={pod.id}
                onClick={() => triggerCrash(pod.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${pod.id} container: click to test self-healing`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerCrash(pod.id);
                  }
                }}
                initial={{ opacity: 0, y: -14 }}
                animate={{
                  opacity: 1,
                  y: 0,
                  rotate: isCrashed ? [-3, 3, -2, 0] : 0,
                }}
                transition={{
                  duration: isCrashed ? 0.35 : 0.28,
                  delay: idx * 0.04,
                }}
                style={{ transformOrigin: `${pod.slotX}px ${pod.slotY}px` }}
              >
                {/* Pod Shadow */}
                <ellipse
                  cx={pod.slotX}
                  cy={pod.slotY + 21}
                  rx="24"
                  ry="6"
                  fill="var(--iso-shadow-color)"
                  fillOpacity="0.16"
                />

                {/* Crate Body */}
                <rect
                  x={pod.slotX - 24}
                  y={pod.slotY - 14}
                  width="48"
                  height="32"
                  rx="7"
                  fill={bodyColor}
                  stroke="var(--iso-node-stroke)"
                  strokeWidth="2.2"
                />

                {/* Crate Lid Highlight */}
                <rect
                  x={pod.slotX - 24}
                  y={pod.slotY - 18}
                  width="48"
                  height="10"
                  rx="4"
                  fill={lidColor}
                  stroke="var(--iso-node-stroke)"
                  strokeWidth="2"
                />

                {/* Cute Container Character Face */}
                {isCrashed ? (
                  <g stroke="#1F120A" strokeWidth="2" strokeLinecap="round">
                    <line x1={pod.slotX - 11} y1={pod.slotY - 2} x2={pod.slotX - 6} y2={pod.slotY + 3} />
                    <line x1={pod.slotX - 6} y1={pod.slotY - 2} x2={pod.slotX - 11} y2={pod.slotY + 3} />
                    <line x1={pod.slotX + 6} y1={pod.slotY - 2} x2={pod.slotX + 11} y2={pod.slotY + 3} />
                    <line x1={pod.slotX + 11} y1={pod.slotY - 2} x2={pod.slotX + 6} y2={pod.slotY + 3} />
                    <path d={`M ${pod.slotX - 5} ${pod.slotY + 10} Q ${pod.slotX} ${pod.slotY + 6} ${pod.slotX + 5} ${pod.slotY + 10}`} fill="none" />
                  </g>
                ) : (
                  <g>
                    <ellipse
                      cx={pod.slotX - 8}
                      cy={pod.slotY}
                      rx="2.6"
                      ry={blink ? '0.6' : '3'}
                      fill="#1F120A"
                    />
                    <ellipse
                      cx={pod.slotX + 8}
                      cy={pod.slotY}
                      rx="2.6"
                      ry={blink ? '0.6' : '3'}
                      fill="#1F120A"
                    />
                    <path
                      d={`M ${pod.slotX - 5} ${pod.slotY + 7} Q ${pod.slotX} ${pod.slotY + 12} ${pod.slotX + 5} ${pod.slotY + 7}`}
                      fill="none"
                      stroke="#1F120A"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                  </g>
                )}

                {/* Tiny Check / Alert Corner Dot */}
                <circle
                  cx={pod.slotX + 19}
                  cy={pod.slotY - 12}
                  r="4.5"
                  fill={isCrashed ? '#FEE2E2' : '#DCFCE7'}
                  stroke="var(--iso-node-stroke)"
                  strokeWidth="1.4"
                />
              </motion.g>
            );
          })}

          {/* Control Tower Lighthouse (Right Pier) */}
          <g>
            <rect
              x="408"
              y="220"
              width="98"
              height="68"
              rx="12"
              fill="var(--color-paper)"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2.2"
            />
            {/* Tower Shaft */}
            <polygon
              points="438,108 476,108 486,226 428,226"
              fill="#FFFFFF"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Red/Marigold Maritime Stripes */}
            <polygon
              points="435,142 479,142 482,164 432,164"
              fill="#EA580C"
              stroke="var(--iso-node-stroke)"
              strokeWidth="1.8"
            />
            <polygon
              points="431,184 483,184 485,206 429,206"
              fill="#7C3AED"
              stroke="var(--iso-node-stroke)"
              strokeWidth="1.8"
            />
            {/* Lantern Cabin */}
            <rect
              x="434"
              y="76"
              width="46"
              height="32"
              rx="6"
              fill="#F59E0B"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2.2"
            />
            {/* Playful Tower Eyes */}
            <circle cx="449" cy="91" r="3" fill="#1F120A" />
            <circle cx="465" cy="91" r="3" fill="#1F120A" />
            <path d="M 452 99 Q 457 103 462 99" fill="none" stroke="#1F120A" strokeWidth="1.8" strokeLinecap="round" />
            {/* Tower Roof */}
            <polygon
              points="430,76 457,54 484,76"
              fill="#1F120A"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <text
              x="457"
              y="260"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              fill="var(--color-ink)"
            >
              {t(UI_TEXT.doodle.towerLabel)}
            </text>
          </g>
        </svg>

        {/* Live Status Strip inside Doodle */}
        <div className="absolute bottom-2 left-3 right-3 px-2.5 py-1 rounded-lg bg-[var(--color-paper)]/92 border border-[var(--color-sand-strong)] text-[11px] font-medium text-[var(--color-ink)] truncate pointer-events-none">
          {t(UI_TEXT.doodle[statusKey])}
        </div>
      </div>

      {/* Tactile Interactive Doodle Controls */}
      <div className="px-2 sm:px-3 py-2 border-t border-[var(--color-sand)] bg-[var(--color-paper)] flex items-center justify-between gap-1 sm:gap-1.5">
        <div className="grid grid-cols-[1.25fr_0.95fr_0.85fr] sm:flex items-center gap-1 sm:gap-1.5 flex-1 sm:flex-initial min-w-0">
          <button
            type="button"
            onClick={triggerPacket}
            className="tactile-btn inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-1 sm:px-2.5 rounded-lg bg-[var(--color-marigold)] text-[10px] sm:text-[11px] font-bold text-[#1f120a] whitespace-nowrap leading-none min-w-0"
          >
            <Send className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" aria-hidden="true" />
            <span>{t(UI_TEXT.doodle.sendTraffic)}</span>
          </button>

          <button
            type="button"
            onClick={triggerAddApp}
            className="tactile-btn inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-1 sm:px-2.5 rounded-lg bg-[var(--color-paper)] text-[10px] sm:text-[11px] font-bold text-[var(--color-ink)] whitespace-nowrap leading-none min-w-0"
          >
            <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[var(--color-plum)] shrink-0" aria-hidden="true" />
            <span>{t(UI_TEXT.doodle.addApp)}</span>
          </button>

          <button
            type="button"
            onClick={() => triggerCrash()}
            disabled={Boolean(crashedId || healingId)}
            className="tactile-btn inline-flex items-center justify-center gap-1 h-8 sm:h-7 px-1 sm:px-2.5 rounded-lg bg-[var(--color-alert-soft)] text-[10px] sm:text-[11px] font-bold text-[var(--color-alert)] whitespace-nowrap leading-none min-w-0"
          >
            <Zap className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" aria-hidden="true" />
            <span>{t(UI_TEXT.doodle.crashOne)}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          aria-label={t(UI_TEXT.doodle.reset)}
          title={t(UI_TEXT.doodle.reset)}
          className="inline-flex items-center justify-center gap-1 w-8 h-8 sm:w-auto sm:h-7 sm:px-2 rounded-lg text-[11px] font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-cream)] transition-colors whitespace-nowrap leading-none shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5 sm:w-3 sm:h-3 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">{t(UI_TEXT.doodle.reset)}</span>
        </button>
      </div>
    </div>
  );
}
