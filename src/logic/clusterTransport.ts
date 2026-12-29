import type { ClusterSimState } from '../types/course';
import {
  createInitialCluster,
  injectPodFault,
  toggleNodeFailure,
} from './clusterSimulator';
import {
  autocompleteTerminalInput,
  executeTerminalCommand,
  type TerminalOutputLine,
} from './terminalSimulator';

export type ClusterScenarioId = 'default' | 'oom' | 'crashloop' | 'node-notready';

export interface ClusterScenarioOption {
  id: ClusterScenarioId;
  label: string;
  hint: string;
}

export const CLUSTER_SCENARIOS: ClusterScenarioOption[] = [
  { id: 'default', label: 'Default 3-Node Cluster', hint: 'Healthy baseline with 3 api replicas' },
  { id: 'oom', label: 'OOMKilled Incident', hint: 'Pod killed with exit code 137 (512Mi limit)' },
  { id: 'crashloop', label: 'CrashLoopBackOff', hint: 'Failing /healthz liveness probe on api pod' },
  { id: 'node-notready', label: 'Node NotReady / Drain', hint: 'worker-node-02 lost heartbeat; pods evicted' },
];

export function createClusterScenario(scenario: ClusterScenarioId): ClusterSimState {
  const base = createInitialCluster('k8s', 3);
  switch (scenario) {
    case 'oom':
      return {
        ...injectPodFault(base, 'OOMKilled'),
        autoHealEnabled: false,
      };
    case 'crashloop':
      return {
        ...injectPodFault(base, 'CrashLoopBackOff'),
        autoHealEnabled: false,
      };
    case 'node-notready':
      return {
        ...toggleNodeFailure(base, 'k8s-w2'),
        autoHealEnabled: false,
      };
    case 'default':
    default:
      return base;
  }
}

export interface ClusterTransportHandlers {
  onData: (chunk: string) => void;
  onStateChange: (state: ClusterSimState) => void;
  onConnectionChange?: (status: 'connected' | 'connecting' | 'disconnected') => void;
}

export interface ClusterTransport {
  readonly mode: 'local' | 'remote';
  readonly label: string;
  connect: (handlers: ClusterTransportHandlers) => void;
  sendInput: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  reset: (scenario: ClusterScenarioId) => void;
  dispose: () => void;
}

// Crisp ANSI escape palette matched to Vibrant Studio tokens
const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  emerald: '\x1b[38;2;52;211;153m',
  violet: '\x1b[38;2;196;181;253m',
  coral: '\x1b[38;2;249;115;91m',
  crimson: '\x1b[38;2;251;113;133m',
  inkLight: '\x1b[38;2;228;228;240m',
  muted: '\x1b[38;2;138;138;162m',
};

const PROMPT = `${ANSI.emerald}bto@k8s${ANSI.reset}${ANSI.muted}:${ANSI.reset}${ANSI.violet}~${ANSI.reset}${ANSI.coral}$${ANSI.reset} `;
const CLEAR_SCREEN = '\x1b[2J\x1b[H';

function colorizeLine(line: TerminalOutputLine): string {
  switch (line.kind) {
    case 'stderr':
      return `${ANSI.crimson}${line.text}${ANSI.reset}`;
    case 'confirm':
      return `${ANSI.emerald}${line.text}${ANSI.reset}`;
    case 'info':
      return `${ANSI.bold}${ANSI.violet}${line.text}${ANSI.reset}`;
    case 'stdout':
    default:
      return `${ANSI.inkLight}${line.text}${ANSI.reset}`;
  }
}

/**
 * Local PTY-style Kubernetes CLI transport backed by `terminalSimulator` + `clusterSimulator`.
 * Handles raw xterm keystrokes: Backspace, Delete, Left/Right, Up/Down history, Tab autocomplete,
 * Ctrl+C, Ctrl+L, Ctrl+U, Ctrl+A, Ctrl+E.
 */
export class LocalClusterTransport implements ClusterTransport {
  readonly mode = 'local' as const;
  readonly label = 'Local Cluster Engine';

  private handlers: ClusterTransportHandlers | null = null;
  private state: ClusterSimState;
  private scenario: ClusterScenarioId;
  private buffer = '';
  private cursor = 0;
  private history: string[] = [];
  private historyIdx = -1;
  private draft = '';

  constructor(initialScenario: ClusterScenarioId = 'default') {
    this.scenario = initialScenario;
    this.state = createClusterScenario(initialScenario);
  }

  connect(handlers: ClusterTransportHandlers) {
    this.handlers = handlers;
    handlers.onConnectionChange?.('connected');
    handlers.onStateChange(this.state);
    this.writeBannerAndSeed();
  }

  reset(scenario: ClusterScenarioId) {
    this.scenario = scenario;
    this.state = createClusterScenario(scenario);
    this.buffer = '';
    this.cursor = 0;
    this.historyIdx = -1;
    this.draft = '';
    this.handlers?.onStateChange(this.state);
    this.emit(CLEAR_SCREEN);
    this.writeBannerAndSeed();
  }

  resize(_cols: number, _rows: number) {
    // No-op for local transport
  }

  dispose() {
    this.handlers = null;
  }

  sendInput(data: string) {
    // Handle multi-byte ANSI escape sequences cleanly
    let i = 0;
    while (i < data.length) {
      const rest = data.slice(i);
      if (rest.startsWith('\x1b[A')) {
        this.navigateHistory(1);
        i += 3;
        continue;
      }
      if (rest.startsWith('\x1b[B')) {
        this.navigateHistory(-1);
        i += 3;
        continue;
      }
      if (rest.startsWith('\x1b[C')) {
        if (this.cursor < this.buffer.length) {
          this.cursor++;
          this.emit('\x1b[C');
        }
        i += 3;
        continue;
      }
      if (rest.startsWith('\x1b[D')) {
        if (this.cursor > 0) {
          this.cursor--;
          this.emit('\x1b[D');
        }
        i += 3;
        continue;
      }
      if (rest.startsWith('\x1b[H') || rest.startsWith('\x1bOH')) {
        this.cursor = 0;
        this.redrawLine();
        i += 3;
        continue;
      }
      if (rest.startsWith('\x1b[F') || rest.startsWith('\x1bOF')) {
        this.cursor = this.buffer.length;
        this.redrawLine();
        i += 3;
        continue;
      }
      if (rest.startsWith('\x1b[1~')) {
        this.cursor = 0;
        this.redrawLine();
        i += 4;
        continue;
      }
      if (rest.startsWith('\x1b[4~')) {
        this.cursor = this.buffer.length;
        this.redrawLine();
        i += 4;
        continue;
      }
      if (rest.startsWith('\x1b[3~')) {
        // Delete forward
        if (this.cursor < this.buffer.length) {
          this.buffer = this.buffer.slice(0, this.cursor) + this.buffer.slice(this.cursor + 1);
          this.redrawLine();
        }
        i += 4;
        continue;
      }

      const ch = data[i];
      const code = ch.charCodeAt(0);
      i++;

      if (ch === '\r') {
        if (data[i] === '\n') i++;
        this.executeCurrentBuffer();
      } else if (ch === '\n') {
        this.executeCurrentBuffer();
      } else if (code === 127 || code === 8) {
        // Backspace
        if (this.cursor > 0) {
          this.buffer = this.buffer.slice(0, this.cursor - 1) + this.buffer.slice(this.cursor);
          this.cursor--;
          this.redrawLine();
        }
      } else if (code === 9) {
        // Tab autocomplete
        this.handleAutocomplete();
      } else if (code === 3) {
        // Ctrl+C
        this.emit('^C\r\n');
        this.buffer = '';
        this.cursor = 0;
        this.historyIdx = -1;
        this.emit(PROMPT);
      } else if (code === 12) {
        // Ctrl+L
        this.emit(CLEAR_SCREEN);
        this.redrawLine();
      } else if (code === 21) {
        // Ctrl+U
        this.buffer = this.buffer.slice(this.cursor);
        this.cursor = 0;
        this.redrawLine();
      } else if (code === 1) {
        // Ctrl+A
        this.cursor = 0;
        this.redrawLine();
      } else if (code === 5) {
        // Ctrl+E
        this.cursor = this.buffer.length;
        this.redrawLine();
      } else if (code >= 32) {
        // Printable character (or pasted text chunk)
        this.buffer = this.buffer.slice(0, this.cursor) + ch + this.buffer.slice(this.cursor);
        this.cursor++;
        if (this.cursor === this.buffer.length) {
          this.emit(ch);
        } else {
          this.redrawLine();
        }
      }
    }
  }

  private emit(chunk: string) {
    this.handlers?.onData(chunk);
  }

  private writeBannerAndSeed() {
    const scenarioMeta =
      CLUSTER_SCENARIOS.find((s) => s.id === this.scenario) ?? CLUSTER_SCENARIOS[0];
    this.emit(
      `${ANSI.muted}# ${ANSI.reset}${ANSI.bold}${ANSI.inkLight}Built to Orchestrate Cluster Shell${ANSI.reset} ` +
        `${ANSI.muted}· ${scenarioMeta.label} · type ${ANSI.reset}${ANSI.violet}help${ANSI.reset}${ANSI.muted} or press ${ANSI.reset}${ANSI.violet}Tab${ANSI.reset}\r\n`
    );
    const seedCmd = this.scenario === 'node-notready' ? 'kubectl get nodes' : 'kubectl get pods -o wide';
    this.emit(`${PROMPT}${seedCmd}\r\n`);
    const res = executeTerminalCommand(seedCmd, this.state);
    for (const line of res.lines) {
      this.emit(`${colorizeLine(line)}\r\n`);
    }
    this.history = [seedCmd];
    this.emit(PROMPT);
  }

  private redrawLine() {
    this.emit(`\r\x1b[2K${PROMPT}${this.buffer}`);
    const back = this.buffer.length - this.cursor;
    if (back > 0) {
      this.emit(`\x1b[${back}D`);
    }
  }

  private navigateHistory(delta: 1 | -1) {
    if (this.history.length === 0) return;
    if (delta === 1) {
      if (this.historyIdx === -1) this.draft = this.buffer;
      const next = Math.min(this.history.length - 1, this.historyIdx + 1);
      this.historyIdx = next;
      this.buffer = this.history[next] ?? '';
    } else {
      const next = this.historyIdx - 1;
      if (next < 0) {
        this.historyIdx = -1;
        this.buffer = this.draft;
      } else {
        this.historyIdx = next;
        this.buffer = this.history[next] ?? '';
      }
    }
    this.cursor = this.buffer.length;
    this.redrawLine();
  }

  private handleAutocomplete() {
    const matches = autocompleteTerminalInput(this.buffer, this.state);
    if (matches.length === 0) return;
    if (matches.length === 1) {
      this.buffer = matches[0];
      this.cursor = this.buffer.length;
      this.redrawLine();
      return;
    }
    // Print compact candidates and restore line
    this.emit(`\r\n${ANSI.muted}${matches.slice(0, 6).join('   ')}${ANSI.reset}\r\n`);
    this.redrawLine();
  }

  private executeCurrentBuffer() {
    const cmd = this.buffer.trim();
    this.emit('\r\n');
    this.buffer = '';
    this.cursor = 0;
    this.historyIdx = -1;
    this.draft = '';

    if (!cmd) {
      this.emit(PROMPT);
      return;
    }

    if (this.history[0] !== cmd) {
      this.history = [cmd, ...this.history].slice(0, 50);
    }

    const res = executeTerminalCommand(cmd, this.state);
    if (res.clear) {
      this.emit(CLEAR_SCREEN);
      this.emit(PROMPT);
      return;
    }

    const changed = res.nextState !== this.state;
    this.state = res.nextState;
    for (const line of res.lines) {
      this.emit(`${colorizeLine(line)}\r\n`);
    }
    if (changed) {
      this.handlers?.onStateChange(this.state);
    }
    this.emit(PROMPT);
  }
}

/**
 * WebSocket PTY transport for real remote k3s / vcluster sessions when `VITE_CLUSTER_WS_URL` is configured.
 */
export class WebSocketClusterTransport implements ClusterTransport {
  readonly mode = 'remote' as const;
  readonly label = 'Live Remote k3s';

  private url: string;
  private ws: WebSocket | null = null;
  private handlers: ClusterTransportHandlers | null = null;
  private scenario: ClusterScenarioId;

  constructor(url: string, initialScenario: ClusterScenarioId = 'default') {
    this.url = url;
    this.scenario = initialScenario;
  }

  connect(handlers: ClusterTransportHandlers) {
    this.handlers = handlers;
    handlers.onStateChange(createClusterScenario(this.scenario));
    handlers.onConnectionChange?.('connecting');
    try {
      const ws = new WebSocket(this.url);
      this.ws = ws;
      ws.onopen = () => {
        handlers.onConnectionChange?.('connected');
        handlers.onData(
          `${ANSI.emerald}Connected to remote cluster PTY (${this.url})${ANSI.reset}\r\n`
        );
      };
      ws.onmessage = (ev) => {
        if (typeof ev.data === 'string') {
          handlers.onData(ev.data);
        }
      };
      ws.onerror = () => {
        handlers.onConnectionChange?.('disconnected');
        handlers.onData(
          `\r\n${ANSI.crimson}WebSocket error connecting to ${this.url}.${ANSI.reset}\r\n`
        );
      };
      ws.onclose = () => {
        handlers.onConnectionChange?.('disconnected');
      };
    } catch (err) {
      handlers.onConnectionChange?.('disconnected');
      handlers.onData(
        `${ANSI.crimson}Failed to open WebSocket: ${err instanceof Error ? err.message : String(err)}${ANSI.reset}\r\n`
      );
    }
  }

  sendInput(data: string) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'stdin', data }));
    }
  }

  resize(cols: number, rows: number) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'resize', cols, rows }));
    }
  }

  reset(scenario: ClusterScenarioId) {
    this.scenario = scenario;
    this.handlers?.onStateChange(createClusterScenario(scenario));
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'reset', scenario }));
    }
  }

  dispose() {
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.handlers = null;
  }
}

export function getConfiguredClusterWsUrl(): string | null {
  const url = import.meta.env.VITE_CLUSTER_WS_URL;
  return typeof url === 'string' && url.trim().length > 0 ? url.trim() : null;
}

export function createClusterTransport(scenario: ClusterScenarioId = 'default'): ClusterTransport {
  const wsUrl = getConfiguredClusterWsUrl();
  if (wsUrl) {
    return new WebSocketClusterTransport(wsUrl, scenario);
  }
  return new LocalClusterTransport(scenario);
}
