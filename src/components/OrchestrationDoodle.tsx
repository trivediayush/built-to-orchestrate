import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, RotateCcw, Send, Zap } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TEXT } from '../i18n/translations';

interface DoodlePod {
  id: string;
  label: string;
  dock: 'A' | 'B';
  slotX: number;
  slotY: number;
  accent: string;
  shade: string;
  topAccent: string;
  status: 'healthy' | 'crashed' | 'healing';
}

interface PacketPulse {
  id: number;
  podId: string;
  xs: number[];
  ys: number[];
  dock: 'A' | 'B';
  color: string;
}

interface ImpactPop {
  id: number;
  x: number;
  y: number;
  kind: 'ok' | 'heal' | 'boom';
}

const POD_SLOTS: Array<Omit<DoodlePod, 'status'>> = [
  {
    id: 'app-1',
    label: 'A1',
    dock: 'A',
    slotX: 244,
    slotY: 176,
    accent: '#F59E0B',
    shade: '#D97706',
    topAccent: '#FFE49C',
  },
  {
    id: 'app-2',
    label: 'B1',
    dock: 'B',
    slotX: 244,
    slotY: 274,
    accent: '#EA580C',
    shade: '#C2410C',
    topAccent: '#FFC49E',
  },
  {
    id: 'app-3',
    label: 'A2',
    dock: 'A',
    slotX: 326,
    slotY: 176,
    accent: '#7C3AED',
    shade: '#5B21B6',
    topAccent: '#DEC4FF',
  },
  {
    id: 'app-4',
    label: 'B2',
    dock: 'B',
    slotX: 326,
    slotY: 274,
    accent: '#C01874',
    shade: '#9D174D',
    topAccent: '#FBB6D9',
  },
];

// Build curved Bezier arc waypoints from tugboat bow to container slot
function buildArcWaypoints(dock: 'A' | 'B', targetX: number, targetY: number) {
  const startX = 104;
  const startY = 212;
  const c1x = dock === 'A' ? 132 : 136;
  const c1y = dock === 'A' ? 174 : 290;
  const c2x = targetX - 48;
  const c2y = dock === 'A' ? targetY - 6 : targetY - 12;

  const xs: number[] = [];
  const ys: number[] = [];
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    const x =
      inv * inv * inv * startX +
      3 * inv * inv * t * c1x +
      3 * inv * t * t * c2x +
      t * t * t * targetX;
    const y =
      inv * inv * inv * startY +
      3 * inv * inv * t * c1y +
      3 * inv * t * t * c2y +
      t * t * t * targetY;
    xs.push(Math.round(x));
    ys.push(Math.round(y));
  }
  return { xs, ys };
}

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
  const [pops, setPops] = useState<ImpactPop[]>([]);
  const [activeLane, setActiveLane] = useState<'A' | 'B' | null>(null);
  const [happyPodId, setHappyPodId] = useState<string | null>(null);
  const [boatKick, setBoatKick] = useState(false);
  const [trolleyX, setTrolleyX] = useState(326);
  const [craneDrop, setCraneDrop] = useState(false);
  const [radarWaveKey, setRadarWaveKey] = useState(0);
  const [blink, setBlink] = useState(false);

  const rrCursorRef = useRef(0);
  const pulseIdRef = useRef(1);
  const popIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);
  const lastInteractionRef = useRef<number>(0);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((tId) => tId !== id);
      fn();
    }, ms);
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

  // Synced playful eye blink
  useEffect(() => {
    const interval = window.setInterval(() => {
      setBlink(true);
      scheduleTimer(() => setBlink(false), 145);
    }, 3500);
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

  const spawnPop = useCallback(
    (x: number, y: number, kind: ImpactPop['kind']) => {
      const id = popIdRef.current++;
      setPops((prev) => [...prev.slice(-4), { id, x, y, kind }]);
      scheduleTimer(() => {
        setPops((prev) => prev.filter((p) => p.id !== id));
      }, 920);
    },
    [scheduleTimer]
  );

  const dispatchPacket = useCallback(
    (isUserAction: boolean) => {
      const healthy = pods.filter((p) => p.status === 'healthy');
      const pool = healthy.length > 0 ? healthy : pods;
      const chosen = pool[rrCursorRef.current % pool.length];
      if (!chosen) return;
      rrCursorRef.current += 1;

      if (isUserAction) {
        lastInteractionRef.current = Date.now();
        setStatusKey('statusTraffic');
      }

      const { xs, ys } = buildArcWaypoints(chosen.dock, chosen.slotX, chosen.slotY - 4);
      const pid = pulseIdRef.current++;

      setActiveLane(chosen.dock);
      setBoatKick(true);
      scheduleTimer(() => setBoatKick(false), 260);
      scheduleTimer(() => setActiveLane((cur) => (cur === chosen.dock ? null : cur)), 620);

      setPulses((prev) => [
        ...prev.slice(-4),
        { id: pid, podId: chosen.id, xs, ys, dock: chosen.dock, color: chosen.accent },
      ]);

      scheduleTimer(() => {
        setServedCount((n) => n + 1);
        setHappyPodId(chosen.id);
        spawnPop(chosen.slotX, chosen.slotY - 26, 'ok');
        scheduleTimer(() => {
          setHappyPodId((cur) => (cur === chosen.id ? null : cur));
        }, 480);
      }, 540);

      scheduleTimer(() => {
        setPulses((prev) => prev.filter((p) => p.id !== pid));
      }, 690);
    },
    [pods, scheduleTimer, spawnPop]
  );

  const triggerPacket = useCallback(() => {
    dispatchPacket(true);
  }, [dispatchPacket]);

  // Gentle ambient harbor traffic so the diorama feels alive immediately on load
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const firstId = window.setTimeout(() => {
      if (document.visibilityState === 'visible') {
        dispatchPacket(false);
      }
    }, 1100);

    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastInteractionRef.current < 1600) return;
      dispatchPacket(false);
    }, 3400);

    return () => {
      window.clearTimeout(firstId);
      window.clearInterval(interval);
    };
  }, [dispatchPacket]);

  const triggerAddApp = useCallback(() => {
    lastInteractionRef.current = Date.now();
    const nextCount = podCount < POD_SLOTS.length ? podCount + 1 : 2;
    const targetSlot = POD_SLOTS[nextCount - 1];
    setTrolleyX(targetSlot.slotX);
    setCraneDrop(true);
    setPodCount(nextCount);
    setStatusKey('statusScaled');
    if (nextCount > podCount) {
      spawnPop(targetSlot.slotX, targetSlot.slotY - 28, 'heal');
    }
    scheduleTimer(() => setCraneDrop(false), 680);
  }, [podCount, scheduleTimer, spawnPop]);

  const triggerCrash = useCallback(
    (specificId?: string) => {
      if (crashedId || healingId) return;
      lastInteractionRef.current = Date.now();
      const target =
        specificId ??
        pods.find((p) => p.status === 'healthy')?.id ??
        pods[0]?.id;
      const targetPod = pods.find((p) => p.id === target);
      if (!target || !targetPod) return;

      setCrashedId(target);
      setStatusKey('statusCrash');
      spawnPop(targetPod.slotX, targetPod.slotY - 28, 'boom');

      scheduleTimer(() => {
        setCrashedId(null);
        setHealingId(target);
        setHappyPodId(target);
        setStatusKey('statusHealed');
        spawnPop(targetPod.slotX, targetPod.slotY - 28, 'heal');

        scheduleTimer(() => {
          setHealingId(null);
          setHappyPodId((cur) => (cur === target ? null : cur));
        }, 720);
      }, 980);
    },
    [crashedId, healingId, pods, scheduleTimer, spawnPop]
  );

  const triggerHealthSweep = useCallback(() => {
    lastInteractionRef.current = Date.now();
    setRadarWaveKey((k) => k + 1);
    if (crashedId) {
      const target = crashedId;
      const targetPod = pods.find((p) => p.id === target);
      setCrashedId(null);
      setHealingId(target);
      setHappyPodId(target);
      setStatusKey('statusHealed');
      if (targetPod) spawnPop(targetPod.slotX, targetPod.slotY - 28, 'heal');
      scheduleTimer(() => {
        setHealingId(null);
        setHappyPodId((cur) => (cur === target ? null : cur));
      }, 720);
    } else {
      setStatusKey('statusReady');
      pods.forEach((pod, idx) => {
        scheduleTimer(() => {
          setHappyPodId(pod.id);
          spawnPop(pod.slotX, pod.slotY - 26, 'heal');
          scheduleTimer(() => {
            setHappyPodId((cur) => (cur === pod.id ? null : cur));
          }, 360);
        }, idx * 90);
      });
    }
  }, [crashedId, pods, scheduleTimer, spawnPop]);

  const handleReset = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    setPodCount(3);
    setCrashedId(null);
    setHealingId(null);
    setHappyPodId(null);
    setServedCount(12);
    setPulses([]);
    setPops([]);
    setActiveLane(null);
    setTrolleyX(326);
    setCraneDrop(false);
    setStatusKey('statusReady');
  }, []);

  const rescuePod = crashedId || healingId ? pods.find((p) => p.id === (crashedId || healingId)) : null;

  return (
    <div
      data-testid="orchestration-doodle"
      className="flex-1 rounded-2xl overflow-hidden border-[1.5px] border-[var(--color-sand-strong)] bg-[var(--color-paper)] flex flex-col justify-between shadow-[0_3px_0_var(--color-card-shadow)]"
    >
      {/* Top Bar Inside Doodle Frame */}
      <div className="px-2.5 sm:px-3.5 py-2 border-b border-[var(--color-sand)] bg-[var(--color-paper)] flex items-center justify-between gap-1.5 sm:gap-2 h-9">
        <span className="text-[10.5px] sm:text-[11px] font-mono font-bold text-[var(--color-plum-deep)] truncate">
          {t(UI_TEXT.doodle.badge)}
        </span>
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 text-[10.5px] sm:text-[11px] font-mono font-bold tabular-nums">
          <span className="text-[var(--color-ink-muted)]">{podCount}/4</span>
          <span aria-hidden="true" className="text-[var(--color-sand-strong)]">·</span>
          <span className="text-[var(--color-confirm)] whitespace-nowrap">
            {t(UI_TEXT.doodle.requestsServed)}: {servedCount}
          </span>
        </div>
      </div>

      {/* Illustrated 2.5D Harbor Diorama */}
      <div className="relative flex-1 bg-[linear-gradient(to_bottom,var(--doodle-sky-top)_0%,var(--doodle-sky-horizon)_33%,var(--doodle-sea-top)_33%,var(--doodle-sea-deep)_100%)] select-none overflow-hidden flex items-center justify-center">
        <svg
          viewBox="0 0 560 336"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full max-h-[320px] block"
          role="img"
          aria-label="Interactive illustrated harbor diorama demonstrating containers, traffic routing tugboat, gantry crane scaling, and lighthouse auto-healing"
        >
          <defs>
            <linearGradient id="doodleSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--doodle-sky-top)" />
              <stop offset="62%" stopColor="var(--doodle-sky-mid)" />
              <stop offset="100%" stopColor="var(--doodle-sky-horizon)" />
            </linearGradient>

            <linearGradient id="doodleSeaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--doodle-sea-top)" />
              <stop offset="48%" stopColor="var(--doodle-sea-mid)" />
              <stop offset="100%" stopColor="var(--doodle-sea-deep)" />
            </linearGradient>

            <radialGradient id="doodleSunGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="var(--doodle-celestial-halo)" stopOpacity="0.55" />
              <stop offset="55%" stopColor="var(--doodle-celestial-halo)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--doodle-celestial-halo)" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="doodleBeamCone" x1="1" y1="0.4" x2="0" y2="0.6">
              <stop offset="0%" stopColor="var(--doodle-beam)" stopOpacity="0.55" />
              <stop offset="58%" stopColor="var(--doodle-beam)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--doodle-beam)" stopOpacity="0" />
            </linearGradient>

            <linearGradient id="doodleTowerShade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFDF8" />
              <stop offset="62%" stopColor="#F8EBDA" />
              <stop offset="100%" stopColor="#E1C6AB" />
            </linearGradient>

            <pattern id="doodleHazard" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="8" height="8" fill="#F59E0B" />
              <rect width="4" height="8" fill="#1F120A" />
            </pattern>
          </defs>

          {/* 1. Layered Sunrise / Twilight Sky */}
          <rect x="0" y="0" width="560" height="114" fill="url(#doodleSkyGrad)" />

          {/* Dark Mode Twinkling Stars */}
          <g style={{ opacity: 'var(--doodle-star-opacity)' }} fill="#FDE68A">
            <circle cx="38" cy="24" r="1.4" className="doodle-twinkle" />
            <circle cx="88" cy="18" r="1.8" className="doodle-twinkle-alt" />
            <circle cx="152" cy="30" r="1.2" className="doodle-twinkle" />
            <circle cx="294" cy="22" r="1.5" className="doodle-twinkle-alt" />
            <circle cx="352" cy="16" r="1.3" className="doodle-twinkle" />
            <circle cx="404" cy="28" r="1.7" className="doodle-twinkle-alt" />
            <circle cx="520" cy="22" r="1.5" className="doodle-twinkle" />
            <circle cx="502" cy="48" r="1.2" className="doodle-twinkle-alt" />
          </g>

          {/* Sun / Harvest Moon Halo */}
          <circle cx="104" cy="70" r="64" fill="url(#doodleSunGlow)" />
          <circle cx="104" cy="70" r="24" fill="var(--doodle-celestial)" opacity="0.95" />
          <circle cx="104" cy="70" r="29" fill="none" stroke="var(--doodle-celestial)" strokeWidth="1.4" opacity="0.35" />

          {/* Soft Drifting Paper Clouds */}
          <g className="doodle-cloud" fill="var(--doodle-cloud)" opacity="0.92">
            <path d="M 38 46 Q 42 32 56 35 Q 64 22 80 28 Q 92 27 96 40 Q 104 42 100 50 L 42 50 Q 35 49 38 46 Z" />
          </g>
          <g className="doodle-cloud-slow" fill="var(--doodle-cloud)" opacity="0.82">
            <path d="M 326 38 Q 332 27 344 30 Q 352 19 368 25 Q 379 25 381 36 Q 387 38 383 44 L 330 44 Q 323 43 326 38 Z" />
          </g>

          {/* Tiny Graceful Soaring Seagulls */}
          <g className="doodle-gull" stroke="var(--color-ink-muted)" strokeWidth="1.8" fill="none" strokeLinecap="round">
            <path d="M 140 52 Q 145 47 150 52 Q 155 47 160 52" />
          </g>
          <g className="doodle-gull-alt" stroke="var(--color-ink-muted)" strokeWidth="1.5" fill="none" strokeLinecap="round">
            <path d="M 164 38 Q 168 34 172 38 Q 176 34 180 38" />
          </g>

          {/* Distant Layered Harbor Hills */}
          <path
            d="M 0 112 L 0 88 Q 48 64 114 82 Q 170 68 238 92 Q 312 72 396 86 Q 470 70 560 88 L 560 112 Z"
            fill="var(--doodle-hill-far)"
          />
          <path
            d="M 0 112 L 0 98 Q 62 82 132 96 Q 214 84 294 102 Q 368 88 446 98 Q 512 88 560 96 L 560 112 Z"
            fill="var(--doodle-hill-near)"
          />

          {/* 2. Sunlit Harbor Sea */}
          <rect x="0" y="110" width="560" height="226" fill="url(#doodleSeaGrad)" />
          <line x1="0" y1="110" x2="560" y2="110" stroke="var(--doodle-wave-crest)" strokeWidth="2" opacity="0.7" />

          {/* Sun/Moon Water Reflection Glints */}
          <g fill="var(--doodle-glint)" opacity="0.5">
            <rect x="78" y="118" width="52" height="3" rx="1.5" className="doodle-wave" />
            <rect x="88" y="127" width="32" height="2.6" rx="1.3" className="doodle-wave-alt" />
            <rect x="96" y="136" width="20" height="2.2" rx="1.1" className="doodle-wave" />
          </g>

          {/* Parallax Wave Crests */}
          <g className="doodle-wave" stroke="var(--doodle-wave-crest)" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.72">
            <path d="M 16 148 Q 30 143 44 148 T 72 148" />
            <path d="M 380 156 Q 394 151 408 156 T 436 156" />
            <path d="M 22 292 Q 38 286 54 292 T 86 292" />
            <path d="M 386 308 Q 402 302 418 308 T 450 308" />
          </g>
          <g className="doodle-wave-alt" stroke="var(--doodle-wave-crest)" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.55">
            <path d="M 96 312 Q 112 307 128 312 T 160 312" />
            <path d="M 18 242 Q 32 238 46 242 T 74 242" />
            <path d="M 342 126 Q 358 121 374 126 T 406 126" />
          </g>

          {/* 3. Lighthouse Sweeping Volumetric Beacon */}
          <polygon
            points="468,104 198,28 164,142"
            fill="url(#doodleBeamCone)"
            className="doodle-beacon"
          />

          {/* Radar Health-Check Expanding Wave (on Lighthouse click) */}
          <AnimatePresence>
            {radarWaveKey > 0 && (
              <motion.circle
                key={radarWaveKey}
                cx="468"
                cy="104"
                fill="none"
                stroke="#22C55E"
                strokeWidth="3.5"
                initial={{ r: 16, opacity: 0.9 }}
                animate={{ r: 340, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
              />
            )}
          </AnimatePresence>

          {/* 4. Grounded Harbor Gantry Crane (Behind Dock A) — Click to Scale */}
          <g
            onClick={triggerAddApp}
            className="cursor-pointer group"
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
            {/* Concrete Footing Base Anchored on Pier */}
            <rect
              x="184"
              y="112"
              width="34"
              height="24"
              rx="4"
              fill="var(--doodle-pier-side)"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
            />
            <rect
              x="184"
              y="124"
              width="34"
              height="6"
              fill="url(#doodleHazard)"
              stroke="var(--iso-node-stroke)"
              strokeWidth="1.5"
            />

            {/* Vertical Truss Tower */}
            <g stroke="var(--iso-node-stroke)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <line x1="193" y1="36" x2="193" y2="112" />
              <line x1="209" y1="36" x2="209" y2="112" />
              {/* Diagonal X-bracing */}
              <path d="M 193 48 L 209 64 M 209 48 L 193 64 M 193 64 L 209 80 M 209 64 L 193 80 M 193 80 L 209 96 M 209 80 L 193 96 M 193 96 L 209 112 M 209 96 L 193 112" strokeWidth="1.6" />
            </g>

            {/* Apex Peak & Support Guy-Cables */}
            <polygon
              points="191,36 201,16 211,36"
              fill="#F59E0B"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <line x1="201" y1="18" x2="162" y2="42" stroke="var(--iso-node-stroke)" strokeWidth="1.5" />
            <line x1="201" y1="18" x2="352" y2="42" stroke="var(--iso-node-stroke)" strokeWidth="1.5" />
            <line x1="201" y1="18" x2="288" y2="42" stroke="var(--iso-node-stroke)" strokeWidth="1.2" opacity="0.7" />

            {/* Horizontal Jib Boom */}
            <rect
              x="156"
              y="38"
              width="206"
              height="9"
              rx="3"
              fill="#F59E0B"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
            />
            <path d="M 168 38 L 176 47 M 184 38 L 192 47 M 224 38 L 232 47 M 242 38 L 250 47 M 260 38 L 268 47 M 278 38 L 286 47 M 296 38 L 304 47 M 314 38 L 322 47 M 332 38 L 340 47" stroke="var(--iso-node-stroke)" strokeWidth="1.4" opacity="0.65" />

            {/* Counterweight Block */}
            <rect
              x="150"
              y="36"
              width="22"
              height="16"
              rx="3"
              fill="#7C3AED"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
            />

            {/* Operator Glass Cab */}
            <rect
              x="209"
              y="47"
              width="16"
              height="15"
              rx="3"
              fill="#FFE49C"
              stroke="var(--iso-node-stroke)"
              strokeWidth="1.8"
            />
            <rect x="213" y="50" width="9" height="6" rx="1.5" fill="#FFFDF8" opacity="0.85" />

            {/* Animated Sliding Trolley + Swinging Cable Hook (static translate separated from CSS rotate!) */}
            <motion.g
              initial={false}
              animate={{ x: trolleyX }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <rect
                x="-9"
                y="45"
                width="18"
                height="8"
                rx="3"
                fill="#1F120A"
                stroke="var(--iso-node-stroke)"
                strokeWidth="1.2"
              />
              <g transform="translate(0, 53)">
                <g className="doodle-hook-sway">
                  <motion.line
                    x1="0"
                    y1="0"
                    x2="0"
                    initial={false}
                    animate={{ y2: craneDrop ? 82 : 40 }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    stroke="var(--iso-node-stroke)"
                    strokeWidth="2"
                    strokeDasharray="3 2"
                  />
                  <motion.g
                    initial={false}
                    animate={{ y: craneDrop ? 82 : 40 }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <rect x="-6" y="-2" width="12" height="6" rx="2" fill="#EA580C" stroke="var(--iso-node-stroke)" strokeWidth="1.6" />
                    <path
                      d="M 0 4 L 0 9 Q 5 12 0 15 Q -4 16 -4 12"
                      fill="none"
                      stroke="var(--iso-node-stroke)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </motion.g>
                </g>
              </g>
            </motion.g>

            {/* Crisp Crane Badge */}
            <rect
              x="220"
              y="14"
              width="54"
              height="18"
              rx="6"
              fill="#F59E0B"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
            />
            <text x="247" y="26.5" textAnchor="middle" fontSize="9.5" fontWeight="800" fontFamily="JetBrains Mono, monospace" fill="#1F120A">
              + CRANE
            </text>
          </g>

          {/* 5. 2.5D Wooden & Concrete Harbor Piers (Dock A & Dock B) */}
          {[
            { id: 'A', y: 132, label: t(UI_TEXT.doodle.dockA), hasBuoy: true },
            { id: 'B', y: 230, label: t(UI_TEXT.doodle.dockB), hasBuoy: false },
          ].map((pier) => (
            <g key={pier.id}>
              {/* Pier Water Reflection Shadow */}
              <rect
                x="154"
                y={pier.y + 81}
                width="218"
                height="13"
                rx="6"
                fill="var(--iso-shadow-color)"
                opacity="0.14"
              />

              {/* Wooden Support Pilings Dipping into Ripples */}
              {[172, 224, 294, 348].map((px) => (
                <g key={px}>
                  <ellipse
                    cx={px}
                    cy={pier.y + 92}
                    rx="10"
                    ry="3"
                    fill="none"
                    stroke="var(--doodle-wave-crest)"
                    strokeWidth="1.5"
                    opacity="0.65"
                  />
                  <rect
                    x={px - 5}
                    y={pier.y + 72}
                    width="10"
                    height="20"
                    rx="2"
                    fill="var(--doodle-piling)"
                    stroke="var(--iso-node-stroke)"
                    strokeWidth="1.8"
                  />
                </g>
              ))}

              {/* 3D Pier Front Apron */}
              <rect
                x="156"
                y={pier.y + 62}
                width="214"
                height="18"
                rx="8"
                fill="var(--doodle-pier-side)"
                stroke="var(--iso-node-stroke)"
                strokeWidth="2.2"
              />

              {/* Pier Top Wooden Deck */}
              <rect
                x="156"
                y={pier.y}
                width="214"
                height="72"
                rx="13"
                fill="var(--doodle-pier-deck)"
                stroke="var(--iso-node-stroke)"
                strokeWidth="2.2"
              />

              {/* Subtle Deck Plank Lines */}
              <g stroke="var(--doodle-pier-plank)" strokeWidth="1.2" opacity="0.85">
                <line x1="168" y1={pier.y + 18} x2="358" y2={pier.y + 18} />
                <line x1="168" y1={pier.y + 36} x2="358" y2={pier.y + 36} />
                <line x1="168" y1={pier.y + 54} x2="358" y2={pier.y + 54} />
                <line x1="204" y1={pier.y + 2} x2="204" y2={pier.y + 70} strokeDasharray="6 6" opacity="0.45" />
                <line x1="286" y1={pier.y + 2} x2="286" y2={pier.y + 70} strokeDasharray="6 6" opacity="0.45" />
              </g>

              {/* Corner Mooring Bollards */}
              <circle cx="166" cy={pier.y + 62} r="4.5" fill="#F59E0B" stroke="var(--iso-node-stroke)" strokeWidth="1.8" />
              <circle cx="358" cy={pier.y + 62} r="4.5" fill="#F59E0B" stroke="var(--iso-node-stroke)" strokeWidth="1.8" />

              {/* Life Buoy on Dock A apron / Coiled Rope on Dock B */}
              {pier.hasBuoy ? (
                <g transform={`translate(262, ${pier.y + 70})`}>
                  <circle r="7.5" fill="#FFFDF8" stroke="var(--iso-node-stroke)" strokeWidth="1.6" />
                  <path d="M -5 -5 L -2 -2 M 5 -5 L 2 -2 M -5 5 L -2 2 M 5 5 L 2 2" stroke="#DC2626" strokeWidth="3.2" />
                  <circle r="3" fill="var(--doodle-pier-side)" stroke="var(--iso-node-stroke)" strokeWidth="1.3" />
                </g>
              ) : (
                <g transform={`translate(194, ${pier.y + 55})`}>
                  <ellipse cx="0" cy="0" rx="8" ry="4.5" fill="#D4A373" stroke="var(--iso-node-stroke)" strokeWidth="1.5" />
                  <ellipse cx="0" cy="0" rx="4.5" ry="2.2" fill="none" stroke="var(--iso-node-stroke)" strokeWidth="1.2" />
                </g>
              )}

              {/* Clean Pier Signboard (clear of shipping lane & pods) */}
              <rect
                x="166"
                y={pier.y + 7}
                width="44"
                height="16"
                rx="4"
                fill="var(--doodle-sign-bg)"
                stroke="var(--color-sand-strong)"
                strokeWidth="1.3"
              />
              <text
                x="188"
                y={pier.y + 18}
                textAnchor="middle"
                fontSize="8.8"
                fontWeight="800"
                fontFamily="JetBrains Mono, monospace"
                fill="var(--color-ink-muted)"
              >
                {pier.label}
              </text>
            </g>
          ))}

          {/* 6. Curved Shipping Lanes (sweeping cleanly below Dock A sign) */}
          <path
            d="M 104 212 C 132 174, 174 172, 212 176"
            fill="none"
            stroke={activeLane === 'A' ? '#F59E0B' : 'var(--color-tangerine)'}
            strokeWidth={activeLane === 'A' ? '3.4' : '2.2'}
            strokeDasharray="6 6"
            opacity={activeLane === 'A' ? 1 : 0.72}
            className="animate-dash-flow"
          />
          <path
            d="M 104 212 C 136 290, 172 280, 212 272"
            fill="none"
            stroke={activeLane === 'B' ? '#F59E0B' : 'var(--color-tangerine)'}
            strokeWidth={activeLane === 'B' ? '3.4' : '2.2'}
            strokeDasharray="6 6"
            opacity={activeLane === 'B' ? 1 : 0.72}
            className="animate-dash-flow"
          />

          {/* 7. Self-Healing Tractor Beam from Lighthouse Lantern */}
          {rescuePod && (
            <g>
              <motion.line
                x1="468"
                y1="108"
                x2={rescuePod.slotX}
                y2={rescuePod.slotY - 6}
                stroke={crashedId ? '#7C3AED' : '#22C55E'}
                strokeWidth="12"
                strokeOpacity="0.24"
                strokeLinecap="round"
                initial={{ opacity: 0 }}
                animate={{ opacity: [0.25, 0.75, 0.25] }}
                transition={{ duration: 0.45, repeat: Infinity }}
              />
              <motion.line
                x1="468"
                y1="108"
                x2={rescuePod.slotX}
                y2={rescuePod.slotY - 6}
                stroke={crashedId ? '#7C3AED' : '#22C55E'}
                strokeWidth="3.5"
                strokeDasharray="6 5"
                strokeLinecap="round"
                initial={{ opacity: 0.4 }}
                animate={{ opacity: [0.55, 1, 0.55] }}
                transition={{ duration: 0.35, repeat: Infinity }}
              />
            </g>
          )}

          {/* 8. Express Traffic Tugboat (Left) — Click to Dispatch Request */}
          <g
            onClick={triggerPacket}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Traffic tugboat: click to send a request packet"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerPacket();
              }
            }}
          >
            {/* Water Wake Ripple */}
            <ellipse
              cx="66"
              cy="236"
              rx="48"
              ry="8"
              fill="none"
              stroke="var(--doodle-wave-crest)"
              strokeWidth="2"
              opacity="0.7"
            />
            <path d="M 10 232 Q 22 228 30 234" fill="none" stroke="var(--doodle-wave-crest)" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />

            <motion.g
              initial={false}
              animate={{ x: boatKick ? -5 : 0, rotate: boatKick ? -4 : 0 }}
              transition={{ type: 'spring', stiffness: 460, damping: 20 }}
              style={{ transformOrigin: '66px 214px' }}
            >
              <g className="doodle-float">
                {/* Rising Smokestack Puffs */}
                <circle cx="52" cy="176" r="5" fill="var(--doodle-smoke)" stroke="var(--iso-node-stroke)" strokeWidth="1" strokeOpacity="0.25" className="doodle-smoke-1" />
                <circle cx="52" cy="176" r="6" fill="var(--doodle-smoke)" stroke="var(--iso-node-stroke)" strokeWidth="1" strokeOpacity="0.2" className="doodle-smoke-2" />
                <circle cx="52" cy="176" r="4.5" fill="var(--doodle-smoke)" stroke="var(--iso-node-stroke)" strokeWidth="1" strokeOpacity="0.2" className="doodle-smoke-3" />

                {/* Fluttering Rear Flag */}
                <line x1="36" y1="184" x2="36" y2="210" stroke="var(--iso-node-stroke)" strokeWidth="2" strokeLinecap="round" />
                <polygon points="36,184 20,189 36,195" fill="#F59E0B" stroke="var(--iso-node-stroke)" strokeWidth="1.5" className="doodle-flag" />

                {/* Striped Smokestack */}
                <rect x="46" y="176" width="12" height="19" rx="2.5" fill="#EA580C" stroke="var(--iso-node-stroke)" strokeWidth="2" />
                <rect x="46" y="182" width="12" height="4.5" fill="#FFFDF8" />

                {/* Pilothouse Cabin with Friendly Eyes */}
                <rect x="54" y="188" width="32" height="22" rx="5" fill="#FFF3E0" stroke="var(--iso-node-stroke)" strokeWidth="2" />
                <rect x="51" y="184" width="38" height="6" rx="3" fill="#EA580C" stroke="var(--iso-node-stroke)" strokeWidth="1.8" />
                <circle cx="65" cy="199" r="2.6" fill="#1F120A" />
                <circle cx="77" cy="199" r="2.6" fill="#1F120A" />
                <circle cx="65.8" cy="198.2" r="0.8" fill="#FFFDF8" />
                <circle cx="77.8" cy="198.2" r="0.8" fill="#FFFDF8" />

                {/* Main Tugboat Hull with Sheer Stripe */}
                <path
                  d="M 24 210 L 106 210 Q 100 229 88 232 L 38 232 Q 28 228 24 210 Z"
                  fill="#7C3AED"
                  stroke="var(--iso-node-stroke)"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path d="M 27 216 L 103 216" stroke="#FDE68A" strokeWidth="2.6" strokeLinecap="round" />

                {/* Brass Portholes */}
                <circle cx="48" cy="224" r="3.2" fill="#FDE68A" stroke="var(--iso-node-stroke)" strokeWidth="1.4" />
                <circle cx="62" cy="224" r="3.2" fill="#FDE68A" stroke="var(--iso-node-stroke)" strokeWidth="1.4" />
                <circle cx="76" cy="224" r="3.2" fill="#FDE68A" stroke="var(--iso-node-stroke)" strokeWidth="1.4" />
              </g>
            </motion.g>

            {/* Clean Boat Label */}
            <rect
              x="36"
              y="246"
              width="60"
              height="16"
              rx="5"
              fill="var(--doodle-sign-bg)"
              stroke="var(--color-sand-strong)"
              strokeWidth="1.3"
            />
            <text x="66" y="257" textAnchor="middle" fontSize="8.8" fontWeight="800" fontFamily="JetBrains Mono, monospace" fill="var(--color-ink)">
              TRAFFIC
            </text>
          </g>

          {/* 9. Corrugated Shipping Container Characters on Piers */}
          {pods.map((pod, idx) => {
            const isCrashed = pod.status === 'crashed';
            const isHealing = pod.status === 'healing';
            const isHappy = happyPodId === pod.id;
            const bodyColor = isCrashed ? '#EF4444' : isHealing ? '#22C55E' : pod.accent;
            const shadeColor = isCrashed ? '#B91C1C' : isHealing ? '#15803D' : pod.shade;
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
                initial={{ opacity: 0, y: -34, scale: 0.9 }}
                animate={{
                  opacity: 1,
                  y: isHappy ? -5 : 0,
                  scale: isHappy ? 1.08 : 1,
                  rotate: isCrashed ? [-4, 4, -3, 3, -5] : 0,
                }}
                transition={{
                  duration: isCrashed ? 0.36 : 0.28,
                  delay: isHappy || isCrashed ? 0 : idx * 0.04,
                  type: isCrashed ? 'tween' : 'spring',
                  stiffness: 380,
                  damping: 20,
                }}
                style={{ transformOrigin: `${pod.slotX}px ${pod.slotY}px` }}
              >
                {/* Grounded Contact Shadow */}
                <ellipse
                  cx={pod.slotX}
                  cy={pod.slotY + 21}
                  rx="27"
                  ry="5.5"
                  fill="var(--iso-shadow-color)"
                  fillOpacity="0.2"
                />

                <g className={isCrashed ? '' : 'doodle-pod-breathe'}>
                  {/* Container Lower Depth Side */}
                  <rect
                    x={pod.slotX - 26}
                    y={pod.slotY - 11}
                    width="52"
                    height="30"
                    rx="6"
                    fill={shadeColor}
                    stroke="var(--iso-node-stroke)"
                    strokeWidth="2.2"
                  />

                  {/* Main Corrugated Container Body */}
                  <rect
                    x={pod.slotX - 26}
                    y={pod.slotY - 15}
                    width="52"
                    height="30"
                    rx="6"
                    fill={bodyColor}
                    stroke="var(--iso-node-stroke)"
                    strokeWidth="2.2"
                  />

                  {/* Vertical Corrugation Ribs */}
                  <g stroke="#1F120A" strokeWidth="1.2" opacity="0.16">
                    <line x1={pod.slotX - 18} y1={pod.slotY - 10} x2={pod.slotX - 18} y2={pod.slotY + 12} />
                    <line x1={pod.slotX + 18} y1={pod.slotY - 10} x2={pod.slotX + 18} y2={pod.slotY + 12} />
                  </g>

                  {/* 2.5D Beveled Top Lid with Twist-Locks */}
                  <rect
                    x={pod.slotX - 26}
                    y={pod.slotY - 21}
                    width="52"
                    height="10"
                    rx="4"
                    fill={lidColor}
                    stroke="var(--iso-node-stroke)"
                    strokeWidth="2"
                  />
                  <rect x={pod.slotX - 23} y={pod.slotY - 18} width="4" height="4" rx="1" fill="#1F120A" opacity="0.28" />
                  <rect x={pod.slotX + 19} y={pod.slotY - 18} width="4" height="4" rx="1" fill="#1F120A" opacity="0.28" />

                  {/* Expressive Character Face */}
                  {isCrashed ? (
                    <g stroke="#1F120A" strokeWidth="2.2" strokeLinecap="round">
                      <line x1={pod.slotX - 12} y1={pod.slotY - 3} x2={pod.slotX - 6} y2={pod.slotY + 3} />
                      <line x1={pod.slotX - 6} y1={pod.slotY - 3} x2={pod.slotX - 12} y2={pod.slotY + 3} />
                      <line x1={pod.slotX + 6} y1={pod.slotY - 3} x2={pod.slotX + 12} y2={pod.slotY + 3} />
                      <line x1={pod.slotX + 12} y1={pod.slotY - 3} x2={pod.slotX + 6} y2={pod.slotY + 3} />
                      <path d={`M ${pod.slotX - 6} ${pod.slotY + 10} Q ${pod.slotX} ${pod.slotY + 5} ${pod.slotX + 6} ${pod.slotY + 10}`} fill="none" />
                    </g>
                  ) : isHappy || isHealing ? (
                    <g>
                      <path
                        d={`M ${pod.slotX - 12} ${pod.slotY + 1} Q ${pod.slotX - 8} ${pod.slotY - 4} ${pod.slotX - 4} ${pod.slotY + 1}`}
                        fill="none"
                        stroke="#1F120A"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <path
                        d={`M ${pod.slotX + 4} ${pod.slotY + 1} Q ${pod.slotX + 8} ${pod.slotY - 4} ${pod.slotX + 12} ${pod.slotY + 1}`}
                        fill="none"
                        stroke="#1F120A"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                      <circle cx={pod.slotX - 14} cy={pod.slotY + 5} r="2.6" fill="#FFFDF8" opacity="0.45" />
                      <circle cx={pod.slotX + 14} cy={pod.slotY + 5} r="2.6" fill="#FFFDF8" opacity="0.45" />
                      <path
                        d={`M ${pod.slotX - 6} ${pod.slotY + 6} Q ${pod.slotX} ${pod.slotY + 13} ${pod.slotX + 6} ${pod.slotY + 6}`}
                        fill="none"
                        stroke="#1F120A"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </g>
                  ) : (
                    <g>
                      <ellipse cx={pod.slotX - 8} cy={pod.slotY} rx="2.9" ry={blink ? '0.6' : '3.3'} fill="#1F120A" />
                      <ellipse cx={pod.slotX + 8} cy={pod.slotY} rx="2.9" ry={blink ? '0.6' : '3.3'} fill="#1F120A" />
                      {!blink && (
                        <>
                          <circle cx={pod.slotX - 7.1} cy={pod.slotY - 1.2} r="0.9" fill="#FFFDF8" />
                          <circle cx={pod.slotX + 8.9} cy={pod.slotY - 1.2} r="0.9" fill="#FFFDF8" />
                        </>
                      )}
                      <circle cx={pod.slotX - 13.5} cy={pod.slotY + 4.5} r="2.2" fill="#FFFDF8" opacity="0.32" />
                      <circle cx={pod.slotX + 13.5} cy={pod.slotY + 4.5} r="2.2" fill="#FFFDF8" opacity="0.32" />
                      <path
                        d={`M ${pod.slotX - 5} ${pod.slotY + 6.5} Q ${pod.slotX} ${pod.slotY + 11.5} ${pod.slotX + 5} ${pod.slotY + 6.5}`}
                        fill="none"
                        stroke="#1F120A"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {/* Miniature Check/Alert Corner Badge */}
                  <g transform={`translate(${pod.slotX + 21}, ${pod.slotY - 17})`}>
                    <circle r="6" fill={isCrashed ? '#FEE2E2' : '#DCFCE7'} stroke="var(--iso-node-stroke)" strokeWidth="1.6" />
                    {isCrashed ? (
                      <text y="3.2" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#DC2626">!</text>
                    ) : (
                      <path d="M -2.6 0.2 L -0.6 2.2 L 3 -2.2" fill="none" stroke="#15803D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    )}
                  </g>

                  {/* Tiny Pod ID Tag Centered on Lid */}
                  <text
                    x={pod.slotX}
                    y={pod.slotY - 13.6}
                    textAnchor="middle"
                    fontSize="7"
                    fontWeight="800"
                    fontFamily="JetBrains Mono, monospace"
                    fill="#1F120A"
                    opacity="0.78"
                  >
                    {pod.label}
                  </text>
                </g>

                {/* Crash Smoke Puffs */}
                {isCrashed && (
                  <g transform={`translate(${pod.slotX}, ${pod.slotY - 22})`}>
                    <circle cx="-6" cy="0" r="5" fill="#9CA3AF" className="doodle-smoke-1" />
                    <circle cx="4" cy="0" r="6" fill="#D1D5DB" className="doodle-smoke-2" />
                  </g>
                )}
              </motion.g>
            );
          })}

          {/* 10. Curved-Arc Parcel Packets in Flight */}
          {pulses.map((p) => (
            <motion.g
              key={p.id}
              initial={{ x: p.xs[0], y: p.ys[0], scale: 0.75, opacity: 0.9 }}
              animate={{ x: p.xs, y: p.ys, scale: [0.75, 1.15, 1], opacity: [0.9, 1, 1] }}
              transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
            >
              <circle r="10" fill={p.color} fillOpacity="0.28" />
              <rect
                x="-5.5"
                y="-5.5"
                width="11"
                height="11"
                rx="3"
                fill={p.color}
                stroke="var(--iso-node-stroke)"
                strokeWidth="1.7"
              />
              <path d="M -5.5 0 L 5.5 0 M 0 -5.5 L 0 5.5" stroke="#FFFDF8" strokeWidth="1.3" opacity="0.85" />
            </motion.g>
          ))}

          {/* 11. Floating Impact Pops (+1 / ✓ / !) */}
          <AnimatePresence>
            {pops.map((pop) => (
              <motion.g
                key={pop.id}
                initial={{ x: pop.x, y: pop.y, opacity: 1, scale: 0.7 }}
                animate={{ x: pop.x, y: pop.y - 24, opacity: 0, scale: 1.15 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              >
                {pop.kind === 'ok' && (
                  <g>
                    <circle r="10" fill="#F59E0B" stroke="#1F120A" strokeWidth="1.5" />
                    <text y="3.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fontFamily="JetBrains Mono, monospace" fill="#1F120A">
                      +1
                    </text>
                  </g>
                )}
                {pop.kind === 'heal' && (
                  <g>
                    <circle r="10" fill="#22C55E" stroke="#1F120A" strokeWidth="1.5" />
                    <path d="M -4 0 L -1 3 L 4.5 -3" fill="none" stroke="#FFFDF8" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
                {pop.kind === 'boom' && (
                  <g>
                    <polygon points="0,-12 3.5,-4 12,-4 5,2 8,11 0,5 -8,11 -5,2 -12,-4 -3.5,-4" fill="#EF4444" stroke="#1F120A" strokeWidth="1.5" />
                    <text y="3.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#FFFDF8">!</text>
                  </g>
                )}
              </motion.g>
            ))}
          </AnimatePresence>

          {/* 12. Coastal Lighthouse Control Tower Island — Click to Health Sweep */}
          <g
            onClick={triggerHealthSweep}
            className="cursor-pointer"
            role="button"
            tabIndex={0}
            aria-label="Lighthouse control tower: click to run cluster health check"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                triggerHealthSweep();
              }
            }}
          >
            {/* Shoreline Foam */}
            <ellipse
              cx="470"
              cy="288"
              rx="74"
              ry="18"
              fill="none"
              stroke="var(--doodle-wave-crest)"
              strokeWidth="2.6"
              opacity="0.72"
            />

            {/* Layered Rocky Headland Island */}
            <path
              d="M 402 288 Q 412 248 446 242 L 494 242 Q 528 248 538 288 Q 502 302 470 302 Q 436 302 402 288 Z"
              fill="var(--doodle-rock-mid)"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M 412 252 Q 438 232 470 232 Q 504 232 528 254 Q 506 264 470 264 Q 434 264 412 252 Z"
              fill="var(--doodle-rock-top)"
              stroke="var(--iso-node-stroke)"
              strokeWidth="1.8"
            />
            {/* Rock Shadow Facets */}
            <path d="M 488 264 L 516 292 L 478 298 Z" fill="var(--doodle-rock-dark)" opacity="0.55" />

            {/* Moss Grass Tufts */}
            <path d="M 418 249 Q 422 238 426 249 Q 431 240 434 249" fill="none" stroke="var(--doodle-grass)" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 508 248 Q 512 238 516 248 Q 521 240 524 248" fill="none" stroke="var(--doodle-grass)" strokeWidth="3.2" strokeLinecap="round" />

            {/* Cozy Red-Roofed Keeper Shed */}
            <rect x="492" y="218" width="28" height="24" rx="3" fill="#FFF8EB" stroke="var(--iso-node-stroke)" strokeWidth="1.9" />
            <polygon points="489,219 506,205 523,219" fill="#EA580C" stroke="var(--iso-node-stroke)" strokeWidth="1.9" strokeLinejoin="round" />
            <rect x="502" y="226" width="8" height="8" rx="1.5" fill="#FDE68A" stroke="var(--iso-node-stroke)" strokeWidth="1.4" />

            {/* 3D Shaded Lighthouse Shaft */}
            <polygon
              points="449,122 487,122 496,246 440,246"
              fill="url(#doodleTowerShade)"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Maritime Stripes */}
            <polygon points="446,154 490,154 492,176 444,176" fill="#EA580C" stroke="var(--iso-node-stroke)" strokeWidth="1.8" />
            <polygon points="443,194 493,194 495,216 441,216" fill="#7C3AED" stroke="var(--iso-node-stroke)" strokeWidth="1.8" />

            {/* Arched Door & Glowing Portholes */}
            <path d="M 461 246 L 461 232 Q 468 224 475 232 L 475 246 Z" fill="#8E5F3D" stroke="var(--iso-node-stroke)" strokeWidth="1.8" />
            <circle cx="468" cy="165" r="4.5" fill="#FDE68A" stroke="var(--iso-node-stroke)" strokeWidth="1.5" />
            <circle cx="468" cy="205" r="4.5" fill="#FDE68A" stroke="var(--iso-node-stroke)" strokeWidth="1.5" />

            {/* Iron Lantern Gallery Balcony */}
            <rect x="437" y="118" width="62" height="7" rx="3" fill="#1F120A" stroke="var(--iso-node-stroke)" strokeWidth="1.4" />
            <line x1="440" y1="112" x2="496" y2="112" stroke="var(--iso-node-stroke)" strokeWidth="1.6" />
            {[442, 454, 468, 482, 494].map((rx) => (
              <line key={rx} x1={rx} y1="112" x2={rx} y2="118" stroke="var(--iso-node-stroke)" strokeWidth="1.5" />
            ))}

            {/* Rotating Mini Radar Dish (static translate separated from CSS rotate!) */}
            <g transform="translate(496, 118)">
              <g className="doodle-radar">
                <line x1="0" y1="0" x2="4" y2="-10" stroke="var(--iso-node-stroke)" strokeWidth="1.8" />
                <path d="M -2 -16 Q 10 -12 8 -2" fill="none" stroke="var(--iso-node-stroke)" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="5" cy="-10" r="1.8" fill="#F59E0B" />
              </g>
            </g>

            {/* Glowing Fresnel Lantern Room with Friendly Eyes */}
            <rect
              x="445"
              y="88"
              width="46"
              height="30"
              rx="6"
              fill="#F59E0B"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2.2"
            />
            <rect x="449" y="92" width="38" height="22" rx="4" fill="#FDE68A" opacity="0.65" />
            <ellipse cx="460" cy="102" rx="2.8" ry={blink ? '0.6' : '3.2'} fill="#1F120A" />
            <ellipse cx="476" cy="102" rx="2.8" ry={blink ? '0.6' : '3.2'} fill="#1F120A" />
            <path d="M 463 110 Q 468 114 473 110" fill="none" stroke="#1F120A" strokeWidth="1.8" strokeLinecap="round" />

            {/* Painted Roof Cap & Weathervane */}
            <polygon
              points="440,89 468,62 496,89"
              fill="#1F120A"
              stroke="var(--iso-node-stroke)"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <line x1="468" y1="62" x2="468" y2="50" stroke="var(--iso-node-stroke)" strokeWidth="2" strokeLinecap="round" />
            <circle cx="468" cy="49" r="3.6" fill="#F59E0B" stroke="var(--iso-node-stroke)" strokeWidth="1.5" />

            {/* Control Tower Nameplate on Rock Base */}
            <rect
              x="420"
              y="268"
              width="98"
              height="20"
              rx="6"
              fill="var(--doodle-sign-bg)"
              stroke="var(--iso-node-stroke)"
              strokeWidth="1.8"
            />
            <text
              x="469"
              y="281.5"
              textAnchor="middle"
              fontSize="9.8"
              fontWeight="800"
              fontFamily="JetBrains Mono, monospace"
              fill="var(--color-ink)"
            >
              {t(UI_TEXT.doodle.towerLabel)}
            </text>
          </g>
        </svg>
      </div>

      {/* Dedicated Non-Overlapping Live Event Strip */}
      <div className="px-3 sm:px-3.5 py-1.5 border-t border-[var(--color-sand)] bg-[var(--color-cream)] text-[11px] font-medium text-[var(--color-ink)] truncate">
        {t(UI_TEXT.doodle[statusKey])}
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
