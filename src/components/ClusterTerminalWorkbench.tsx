import { useEffect, useMemo, useRef, useState } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
import { ChevronDown, RotateCcw, Terminal as TerminalIcon } from 'lucide-react';
import {
  CLUSTER_SCENARIOS,
  createClusterScenario,
  createClusterTransport,
  getConfiguredClusterWsUrl,
  type ClusterScenarioId,
  type ClusterTransport,
} from '../logic/clusterTransport';
import type { ClusterSimState, SimNode, SimPod } from '../types/course';

function getPodTone(pod: SimPod) {
  if (pod.phase === 'OOMKilled' || pod.phase === 'CrashLoopBackOff') {
    return {
      top: '#FFF1F2',
      left: '#FECDD3',
      right: '#FBA8B3',
      accent: '#E11D48',
      label: pod.phase === 'OOMKilled' ? 'OOM' : 'ERR',
    };
  }
  if (pod.phase === 'Running' && pod.ready) {
    return {
      top: '#ECFDF5',
      left: '#B9F2DC',
      right: '#8EE6C5',
      accent: '#059669',
      label: pod.version,
    };
  }
  return {
    top: '#FFF0EC',
    left: '#FBD3C8',
    right: '#F5B8A8',
    accent: '#F95738',
    label: 'WAIT',
  };
}

function MiniIsoBlock({
  x,
  y,
  w = 34,
  top,
  left,
  right,
  accent,
  label,
  title,
  pulsing,
}: {
  x: number;
  y: number;
  w?: number;
  top: string;
  left: string;
  right: string;
  accent: string;
  label: string;
  title?: string;
  pulsing?: boolean;
}) {
  const hw = w / 2;
  const hh = hw * 0.5;
  const depth = 11;
  return (
    <g transform={`translate(${x}, ${y})`}>
      {title && <title>{title}</title>}
      {/* Soft shadow */}
      <ellipse cx="0" cy={hh + depth + 2} rx={hw * 0.85} ry={hh * 0.55} fill="#111116" fillOpacity="0.1" />
      {/* Left skirt */}
      <path
        d={`M ${-hw},0 L ${-hw},${depth} Q ${-hw},${depth + 3} ${-hw + 4},${depth + 5} L 0,${hh + depth} L 0,${hh} Z`}
        fill={left}
        stroke="#111116"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Right skirt */}
      <path
        d={`M ${hw},0 L ${hw},${depth} Q ${hw},${depth + 3} ${hw - 4},${depth + 5} L 0,${hh + depth} L 0,${hh} Z`}
        fill={right}
        stroke="#111116"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Top rounded diamond */}
      <path
        d={`M ${-hw + 3},-1.5 Q ${-hw},0 ${-hw + 3},1.5 L -2,${hh - 1} Q 0,${hh + 0.5} 2,${hh - 1} L ${hw - 3},1.5 Q ${hw},0 ${hw - 3},-1.5 L 2,${-hh + 1} Q 0,${-hh - 0.5} -2,${-hh + 1} Z`}
        fill={top}
        stroke="#111116"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {/* Center status dot */}
      <circle
        cx="0"
        cy="0"
        r="2.8"
        fill={accent}
        className={pulsing ? 'animate-led-alert' : undefined}
      />
      <text
        x="0"
        y={hh + depth + 12.5}
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="700"
        fontFamily="JetBrains Mono, monospace"
        fill={accent}
      >
        {label}
      </text>
    </g>
  );
}

function NodePlatformCard({
  node,
  pods,
}: {
  node: SimNode;
  pods: SimPod[];
}) {
  const isCp = node.role === 'control-plane';
  const statusColor = !node.healthy
    ? '#E11D48'
    : node.cordoned
    ? '#F95738'
    : '#059669';
  const statusText = !node.healthy ? 'NotReady' : node.cordoned ? 'Cordoned' : 'Ready';
  const cardBorder = !node.healthy
    ? 'border-[#FCA5A5] bg-[#FFF1F2]/55'
    : isCp
    ? 'border-[#DDD0FE] bg-[#F3EEFF]/50'
    : node.cordoned
    ? 'border-[#FBD3C8] bg-[#FFF0EC]/45'
    : 'border-[#E4E4EA] bg-white';

  // Arrange up to 6 pods nicely in a compact isometric SVG strip
  const podSlots = pods.slice(0, 6);
  const slotWidth = Math.max(220, podSlots.length * 48 + 20);

  return (
    <div className={`rounded-xl border p-2.5 transition-colors ${cardBorder}`}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="min-w-0 flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: statusColor }}
          />
          <span className="text-[11.5px] font-mono font-bold text-[#111116] truncate">
            {node.name}
          </span>
        </div>
        <span
          className="px-2 py-0.5 rounded-full text-[9.5px] font-mono font-bold bg-white border border-[#111116]/20 shrink-0"
          style={{ color: statusColor }}
        >
          {statusText}
        </span>
      </div>

      {isCp ? (
        <svg viewBox="0 0 260 66" className="w-full h-[64px]" role="img" aria-label={`${node.name} control plane topology`}>
          <line x1="65" y1="24" x2="130" y2="24" stroke="#6D28D9" strokeWidth="1.5" strokeDasharray="3 3" />
          <line x1="130" y1="24" x2="195" y2="24" stroke="#D91E75" strokeWidth="1.5" strokeDasharray="3 3" />
          <MiniIsoBlock x={65} y={22} top="#F3EEFF" left="#DDD0FE" right="#C7B4FA" accent="#6D28D9" label="api" title="kube-apiserver" />
          <MiniIsoBlock x={130} y={22} top="#F3EEFF" left="#DDD0FE" right="#C7B4FA" accent="#6D28D9" label="sched" title="kube-scheduler" />
          <MiniIsoBlock x={195} y={22} top="#FDF0F6" left="#F8CBE0" right="#F0ACD0" accent="#D91E75" label="etcd" title="etcd quorum store" />
        </svg>
      ) : podSlots.length === 0 ? (
        <div className="h-[58px] rounded-lg border border-dashed border-[#C8C8D4] bg-[#FAFAFB] flex items-center justify-center text-[10.5px] font-mono text-[#666678]">
          {!node.healthy ? 'Unreachable — pods evicted' : node.cordoned ? 'Cordoned / drained' : '0 pods scheduled'}
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${slotWidth} 62`}
          className="w-full h-[60px]"
          role="img"
          aria-label={`${node.name} pods`}
        >
          {podSlots.map((pod, idx) => {
            const tone = getPodTone(pod);
            const spacing = slotWidth / (podSlots.length + 1);
            return (
              <MiniIsoBlock
                key={pod.id}
                x={spacing * (idx + 1)}
                y={21}
                w={34}
                top={tone.top}
                left={tone.left}
                right={tone.right}
                accent={tone.accent}
                label={tone.label}
                title={`${pod.name} · ${pod.phase} · ${pod.memoryMi}Mi`}
                pulsing={pod.phase === 'OOMKilled' || pod.phase === 'CrashLoopBackOff'}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}

export function ClusterTerminalWorkbench() {
  const [scenario, setScenario] = useState<ClusterScenarioId>('default');
  const [sim, setSim] = useState<ClusterSimState>(() => createClusterScenario('default'));
  const [connStatus, setConnStatus] = useState<'connected' | 'connecting' | 'disconnected'>('connected');

  const transportRef = useRef<ClusterTransport | null>(null);
  const terminalHostRef = useRef<HTMLDivElement | null>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);

  const transportMeta = useMemo(() => {
    const isRemote = Boolean(getConfiguredClusterWsUrl());
    return {
      mode: isRemote ? ('remote' as const) : ('local' as const),
      label: isRemote ? 'Live Remote k3s' : 'Local Cluster Engine',
    };
  }, []);

  useEffect(() => {
    const host = terminalHostRef.current;
    if (!host) return;

    const term = new XTerm({
      cursorBlink: true,
      cursorStyle: 'block',
      fontFamily: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
      fontSize: 12.5,
      lineHeight: 1.45,
      scrollback: 600,
      theme: {
        background: '#14141A',
        foreground: '#F4F4F8',
        cursor: '#F95738',
        cursorAccent: '#14141A',
        selectionBackground: '#6D28D966',
        black: '#1E1E28',
        red: '#FB7185',
        green: '#34D399',
        yellow: '#F9735B',
        blue: '#A78BFA',
        magenta: '#F472B6',
        cyan: '#6EE7B7',
        white: '#F4F4F8',
        brightBlack: '#666678',
        brightWhite: '#FFFFFF',
      },
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(host);

    // Defer fit until layout stabilizes
    const rafId = window.requestAnimationFrame(() => {
      try {
        fitAddon.fit();
      } catch {
        // Ignore transient zero-size layout
      }
    });

    let active = true;
    const transport = createClusterTransport('default');
    transport.connect({
      onData: (chunk) => {
        if (active) term.write(chunk);
      },
      onStateChange: (next) => {
        if (active) setSim(next);
      },
      onConnectionChange: (status) => {
        if (active) setConnStatus(status);
      },
    });

    const dataSub = term.onData((data) => {
      transport.sendInput(data);
    });

    const resizeSub = term.onResize(({ cols, rows }) => {
      transport.resize(cols, rows);
    });

    const observer = new ResizeObserver(() => {
      try {
        fitAddon.fit();
      } catch {
        // Ignore resize race
      }
    });
    observer.observe(host);

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;
    transportRef.current = transport;

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      dataSub.dispose();
      resizeSub.dispose();
      transport.dispose();
      term.dispose();
      xtermRef.current = null;
      fitAddonRef.current = null;
      transportRef.current = null;
    };
  }, []);

  const handleScenarioChange = (next: ClusterScenarioId) => {
    setScenario(next);
    transportRef.current?.reset(next);
    xtermRef.current?.focus();
  };

  const handleReset = () => {
    transportRef.current?.reset(scenario);
    xtermRef.current?.focus();
  };

  const pendingPods = sim.pods.filter((p) => !p.nodeId);
  const recentEvents = sim.events.slice(0, 3);
  const dotColor =
    connStatus === 'connected'
      ? '#059669'
      : connStatus === 'connecting'
      ? '#F95738'
      : '#E11D48';

  return (
    <section
      aria-label="Cluster and Terminal workbench"
      className="space-y-3"
      data-testid="cluster-terminal-workbench"
    >
      {/* Minimal Single-Row Top Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl bg-white border border-[#E4E4EA]">
        <div
          className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-[#E4E4EA] bg-[#FAFAFB] text-[11.5px] font-mono font-semibold text-[#111116]"
          data-testid="cluster-conn-pill"
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: dotColor }}
          />
          <span>{transportMeta.label}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              aria-label="Select cluster scenario"
              data-testid="cluster-scenario-select"
              value={scenario}
              onChange={(e) => handleScenarioChange(e.target.value as ClusterScenarioId)}
              className="appearance-none h-8 pl-3 pr-8 rounded-lg bg-[#FAFAFB] border border-[#C8C8D4] hover:border-[#111116] text-xs font-semibold text-[#111116] focus:outline-none focus:border-[#6D28D9] cursor-pointer transition-colors"
            >
              {CLUSTER_SCENARIOS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-3.5 h-3.5 text-[#666678] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          </div>

          <button
            type="button"
            onClick={handleReset}
            title="Reset scenario"
            aria-label="Reset cluster scenario"
            data-testid="cluster-reset-btn"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#C8C8D4] hover:border-[#111116] hover:bg-[#F2F2F5] text-[#111116] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Clean 2-Pane Workbench: 60% Real Terminal / 40% Live Isometric Cluster */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left Pane (60% -> 7/12) — Real Interactive xterm.js PTY Terminal */}
        <div
          className="lg:col-span-7 rounded-2xl overflow-hidden border border-[#1E1E28] bg-[#14141A] flex flex-col min-h-[430px] lg:min-h-[500px] shadow-sm"
          onClick={() => xtermRef.current?.focus()}
        >
          <div className="h-9 px-3.5 bg-[#1B1B24] border-b border-[#2A2A38] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <TerminalIcon className="w-3.5 h-3.5 text-[#F95738] shrink-0" aria-hidden="true" />
              <span className="text-[11.5px] font-mono font-semibold text-[#F4F4F8] truncate">
                bto-shell — default
              </span>
            </div>
            <span className="text-[10.5px] font-mono text-[#8A8AA2] hidden sm:inline shrink-0">
              Tab · ↑/↓ · Ctrl+C · Ctrl+L · alias k
            </span>
          </div>

          <div
            ref={terminalHostRef}
            data-testid="xterm-container"
            className="flex-1 w-full p-2.5 overflow-hidden"
          />
        </div>

        {/* Right Pane (40% -> 5/12) — Live Reactive Isometric Topology + 3-Row Events */}
        <div className="lg:col-span-5 flex flex-col gap-3 min-h-[430px] lg:min-h-[500px]">
          <div className="flex-1 rounded-2xl bg-[#FAFAFB] border border-[#E4E4EA] p-3 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#666678]">
                Live Cluster Topology
              </span>
              <span
                data-testid="cluster-replica-badge"
                className="text-[11px] font-mono font-semibold text-[#111116]"
              >
                {sim.pods.filter((p) => p.ready && p.phase === 'Running').length}/{sim.desiredReplicas} Ready · api:{sim.targetVersion}
              </span>
            </div>

            <div className="space-y-2 flex-1">
              {sim.nodes.map((node) => (
                <NodePlatformCard
                  key={node.id}
                  node={node}
                  pods={sim.pods.filter((p) => p.nodeId === node.id)}
                />
              ))}

              {pendingPods.length > 0 && (
                <div className="rounded-xl border border-[#F95738]/50 bg-[#FFF0EC] px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-mono font-bold text-[#C43419]">
                    Pending ({pendingPods.length})
                  </span>
                  <span className="text-[10.5px] font-mono text-[#343440] truncate">
                    {pendingPods.map((p) => p.name).join(', ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Compact 3-row Live K8s Events Tail */}
          <div className="rounded-2xl bg-white border border-[#E4E4EA] p-3 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-[0.08em] text-[#666678]">
                Live K8s Events
              </span>
              <span className="text-[10.5px] font-mono text-[#666678]">latest 3</span>
            </div>
            <ul className="space-y-1.5" data-testid="cluster-events-tail">
              {recentEvents.map((ev) => {
                const isWarn = ev.type === 'Warning';
                return (
                  <li
                    key={ev.id}
                    className={`rounded-lg px-2.5 py-1.5 border text-[11px] leading-snug ${
                      isWarn
                        ? 'bg-[#FFF1F2] border-[#FECDD3] text-[#9F1239]'
                        : 'bg-[#FAFAFB] border-[#E4E4EA] text-[#343440]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono">
                      <span className={`font-bold ${isWarn ? 'text-[#E11D48]' : 'text-[#059669]'}`}>
                        {ev.type} {ev.reason}
                      </span>
                      <span className="text-[9.5px] text-[#666678] tabular-nums">{ev.timestamp}</span>
                    </div>
                    <div className="font-mono text-[10px] text-[#666678] truncate">
                      {ev.object} — {ev.message}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
