export type LbAlgorithm =
  | 'round-robin'
  | 'weighted'
  | 'least-conn'
  | 'consistent-hash';

export interface LbBackend {
  id: string;
  name: string;
  zone: string;
  weight: number;
  healthy: boolean;
  activeConns: number;
  totalHandled: number;
  baseLatencyMs: number;
  /** Internal smooth-weighted-round-robin current weight */
  currentWeight: number;
}

export interface LbDispatchEvent {
  id: string;
  seq: number;
  key: string;
  algorithm: LbAlgorithm;
  targetBackendId: string | null;
  targetName: string;
  status: 200 | 503;
  reason: string;
}

export interface LbSimState {
  algorithm: LbAlgorithm;
  backends: LbBackend[];
  rrCursor: number;
  totalDispatched: number;
  totalErrors: number;
  lastSelectedId: string | null;
  events: LbDispatchEvent[];
}

export const LB_ALGORITHM_META: Record<
  LbAlgorithm,
  { label: string; summary: string; bestFor: string }
> = {
  'round-robin': {
    label: 'Round Robin',
    summary: 'Cycles strictly 1 → 2 → 3 → 4 across all healthy backends in order.',
    bestFor: 'Homogeneous stateless pods with uniform request cost.',
  },
  weighted: {
    label: 'Weighted RR',
    summary: 'Uses smooth weighted distribution (like NGINX) proportional to each server weight.',
    bestFor: 'Mixed hardware capacities or canary rollouts (e.g., 70% v1 / 30% v2).',
  },
  'least-conn': {
    label: 'Least Connections',
    summary: 'Picks the healthy backend with the fewest currently open in-flight connections.',
    bestFor: 'Variable-duration requests (DB queries, streaming, LLM inference, WebSockets).',
  },
  'consistent-hash': {
    label: 'Consistent Hash',
    summary: 'Hashes the request key onto a virtual-node ring so the same key sticks to the same server.',
    bestFor: 'In-memory caches, stateful shards, and sticky sessions with minimal remapping on failover.',
  },
};

export function fnv1aHash(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function createInitialLbState(
  algorithm: LbAlgorithm = 'round-robin'
): LbSimState {
  return {
    algorithm,
    backends: [
      {
        id: 'api-1',
        name: 'api-pod-1',
        zone: 'az-a',
        weight: 3,
        healthy: true,
        activeConns: 2,
        totalHandled: 0,
        baseLatencyMs: 18,
        currentWeight: 0,
      },
      {
        id: 'api-2',
        name: 'api-pod-2',
        zone: 'az-b',
        weight: 2,
        healthy: true,
        activeConns: 5,
        totalHandled: 0,
        baseLatencyMs: 24,
        currentWeight: 0,
      },
      {
        id: 'api-3',
        name: 'api-pod-3',
        zone: 'az-c',
        weight: 1,
        healthy: true,
        activeConns: 1,
        totalHandled: 0,
        baseLatencyMs: 21,
        currentWeight: 0,
      },
      {
        id: 'api-4',
        name: 'api-pod-4',
        zone: 'az-a',
        weight: 2,
        healthy: true,
        activeConns: 4,
        totalHandled: 0,
        baseLatencyMs: 29,
        currentWeight: 0,
      },
    ],
    rrCursor: 0,
    totalDispatched: 0,
    totalErrors: 0,
    lastSelectedId: null,
    events: [],
  };
}

export function setLbAlgorithm(
  state: LbSimState,
  algorithm: LbAlgorithm
): LbSimState {
  return {
    ...state,
    algorithm,
    rrCursor: 0,
    backends: state.backends.map((b) => ({ ...b, currentWeight: 0 })),
  };
}

function pickConsistentHashBackend(
  healthy: LbBackend[],
  key: string
): { backend: LbBackend; hashHex: string } {
  const virtualNodesPerServer = 24;
  const ring: Array<{ pos: number; backend: LbBackend }> = [];

  for (const b of healthy) {
    for (let v = 0; v < virtualNodesPerServer; v++) {
      ring.push({
        pos: fnv1aHash(`${b.id}#vnode-${v}`),
        backend: b,
      });
    }
  }
  ring.sort((a, b) => a.pos - b.pos);

  const keyHash = fnv1aHash(key);
  const found = ring.find((entry) => entry.pos >= keyHash) ?? ring[0];
  return {
    backend: found.backend,
    hashHex: `0x${keyHash.toString(16).padStart(8, '0').slice(0, 6)}`,
  };
}

export function dispatchLbRequest(
  state: LbSimState,
  requestKey?: string
): LbSimState {
  const seq = state.totalDispatched + 1;
  const key = requestKey && requestKey.trim().length > 0 ? requestKey.trim() : `req-${seq}`;
  const healthy = state.backends.filter((b) => b.healthy);

  if (healthy.length === 0) {
    const errEvent: LbDispatchEvent = {
      id: `lb-ev-${seq}`,
      seq,
      key,
      algorithm: state.algorithm,
      targetBackendId: null,
      targetName: '503 Service Unavailable',
      status: 503,
      reason: 'Zero healthy backends passed active health probes.',
    };
    return {
      ...state,
      totalDispatched: seq,
      totalErrors: state.totalErrors + 1,
      lastSelectedId: null,
      events: [errEvent, ...state.events].slice(0, 30),
    };
  }

  let selected: LbBackend;
  let nextRrCursor = state.rrCursor;
  let nextBackends = state.backends.map((b) => ({ ...b }));
  let reason = '';

  if (state.algorithm === 'round-robin') {
    const idx = state.rrCursor % healthy.length;
    selected = healthy[idx];
    nextRrCursor = (idx + 1) % healthy.length;
    reason = `RR cursor #${idx + 1}/${healthy.length} → ${selected.name}`;
  } else if (state.algorithm === 'weighted') {
    // NGINX Smooth Weighted Round-Robin algorithm
    const totalWeight = healthy.reduce((sum, b) => sum + b.weight, 0);
    let bestIdx = -1;
    let bestWeight = -Infinity;

    nextBackends = nextBackends.map((b, i) => {
      if (!b.healthy) return b;
      const cw = b.currentWeight + b.weight;
      if (cw > bestWeight) {
        bestWeight = cw;
        bestIdx = i;
      }
      return { ...b, currentWeight: cw };
    });

    nextBackends[bestIdx] = {
      ...nextBackends[bestIdx],
      currentWeight: nextBackends[bestIdx].currentWeight - totalWeight,
    };
    selected = nextBackends[bestIdx];
    reason = `Smooth WRR (weight ${selected.weight}/${totalWeight}) → ${selected.name}`;
  } else if (state.algorithm === 'least-conn') {
    const sorted = [...healthy].sort(
      (a, b) => a.activeConns - b.activeConns || b.weight - a.weight
    );
    selected = sorted[0];
    reason = `Lowest active conns (${selected.activeConns} open) → ${selected.name}`;
  } else {
    const hashed = pickConsistentHashBackend(healthy, key);
    selected = hashed.backend;
    reason = `Ring hash ${hashed.hashHex}("${key}") → ${selected.name}`;
  }

  nextBackends = nextBackends.map((b) =>
    b.id === selected.id
      ? {
          ...b,
          activeConns: b.activeConns + 1,
          totalHandled: b.totalHandled + 1,
        }
      : b
  );

  const event: LbDispatchEvent = {
    id: `lb-ev-${seq}`,
    seq,
    key,
    algorithm: state.algorithm,
    targetBackendId: selected.id,
    targetName: selected.name,
    status: 200,
    reason,
  };

  return {
    ...state,
    backends: nextBackends,
    rrCursor: nextRrCursor,
    totalDispatched: seq,
    lastSelectedId: selected.id,
    events: [event, ...state.events].slice(0, 30),
  };
}

export function dispatchLbBurst(
  state: LbSimState,
  count: number,
  fixedKey?: string
): LbSimState {
  let next = state;
  const sampleKeys = ['user-42', 'cart-91', 'sess-alpha', 'user-108', 'api-key-7'];
  for (let i = 0; i < count; i++) {
    const key =
      fixedKey && fixedKey.trim().length > 0
        ? fixedKey.trim()
        : state.algorithm === 'consistent-hash'
        ? sampleKeys[(state.totalDispatched + i) % sampleKeys.length]
        : undefined;
    next = dispatchLbRequest(next, key);
  }
  return next;
}

export function drainActiveConnections(state: LbSimState): LbSimState {
  return {
    ...state,
    backends: state.backends.map((b) => ({
      ...b,
      activeConns: Math.max(0, b.activeConns - 2),
    })),
  };
}

export function toggleBackendHealth(
  state: LbSimState,
  backendId: string
): LbSimState {
  return {
    ...state,
    backends: state.backends.map((b) =>
      b.id === backendId
        ? {
            ...b,
            healthy: !b.healthy,
            activeConns: b.healthy ? 0 : b.activeConns,
            currentWeight: 0,
          }
        : b
    ),
  };
}

export function updateBackendWeight(
  state: LbSimState,
  backendId: string,
  weight: number
): LbSimState {
  const clamped = Math.max(1, Math.min(5, Math.round(weight)));
  return {
    ...state,
    backends: state.backends.map((b) =>
      b.id === backendId ? { ...b, weight: clamped, currentWeight: 0 } : b
    ),
  };
}
