import { fnv1aHash, type LbBackend, type LbSimState } from './loadBalancerSimulator';

export type LbConfigFormat = 'nginx' | 'envoy' | 'haproxy';

export interface HashRingVNode {
  id: string;
  backendId: string;
  backendName: string;
  healthy: boolean;
  /** Normalized position 0..1 on the 2^32 ring */
  pos: number;
  vIndex: number;
}

export interface HashRingSnapshot {
  vnodes: HashRingVNode[];
  keyPos: number;
  keyHashHex: string;
  owner: LbBackend | null;
  /** Normalized clockwise arc length from keyPos to owner vnode (0..1) */
  ownerPos: number;
  arcSpan: number;
}

const UINT32_MAX = 0x100000000;

/**
 * Computes exact virtual-node placement on a 0..2^32 consistent hash ring matching `fnv1aHash`.
 */
export function getConsistentHashRing(
  backends: LbBackend[],
  key: string,
  virtualNodesPerServer = 24
): HashRingSnapshot {
  const vnodes: HashRingVNode[] = [];
  for (const b of backends) {
    for (let v = 0; v < virtualNodesPerServer; v++) {
      const hash = fnv1aHash(`${b.id}#vnode-${v}`);
      vnodes.push({
        id: `${b.id}-v${v}`,
        backendId: b.id,
        backendName: b.name,
        healthy: b.healthy,
        pos: hash / UINT32_MAX,
        vIndex: v,
      });
    }
  }
  vnodes.sort((a, b) => a.pos - b.pos);

  const safeKey = key.trim() || 'user-42';
  const keyHash = fnv1aHash(safeKey);
  const keyPos = keyHash / UINT32_MAX;
  const keyHashHex = `0x${keyHash.toString(16).padStart(8, '0').toUpperCase()}`;

  const healthyNodes = vnodes.filter((v) => v.healthy);
  if (healthyNodes.length === 0) {
    return { vnodes, keyPos, keyHashHex, owner: null, ownerPos: keyPos, arcSpan: 0 };
  }

  const target = healthyNodes.find((v) => v.pos >= keyPos) ?? healthyNodes[0];
  const owner = backends.find((b) => b.id === target.backendId) ?? null;
  const arcSpan =
    target.pos >= keyPos ? target.pos - keyPos : 1 - keyPos + target.pos;

  return { vnodes, keyPos, keyHashHex, owner, ownerPos: target.pos, arcSpan };
}

/**
 * Drains 1 active connection from busy healthy backends to emulate natural live request completion.
 */
export function decayActiveConnections(state: LbSimState): LbSimState {
  let changed = false;
  const backends = state.backends.map((b) => {
    if (!b.healthy || b.activeConns <= 0) return b;
    changed = true;
    return { ...b, activeConns: Math.max(0, b.activeConns - 1) };
  });
  return changed ? { ...state, backends } : state;
}

/**
 * Generates real production-ready NGINX, Envoy, or HAProxy upstream configs
 * synced dynamically to the active algorithm, weights, and server health states.
 */
export function generateLbConfig(state: LbSimState, format: LbConfigFormat): string {
  const { algorithm, backends } = state;

  if (format === 'nginx') {
    const directive =
      algorithm === 'least-conn'
        ? '    least_conn;\n'
        : algorithm === 'consistent-hash'
        ? '    hash $request_key consistent;\n'
        : '';
    const servers = backends
      .map((b, idx) => {
        const weightPart = algorithm === 'weighted' ? ` weight=${b.weight}` : '';
        const downPart = b.healthy ? '' : ' down';
        return `    server 10.0.${idx + 1}.10:8080${weightPart}${downPart}; # ${b.id}`;
      })
      .join('\n');

    return `upstream api_backend {\n${directive}${servers}\n    keepalive 32;\n}\n\nserver {\n    listen 443 ssl http2;\n    location / {\n        proxy_pass http://api_backend;\n        proxy_http_version 1.1;\n        proxy_set_header Connection "";\n    }\n}`;
  }

  if (format === 'envoy') {
    const lbPolicy =
      algorithm === 'least-conn'
        ? 'LEAST_REQUEST'
        : algorithm === 'consistent-hash'
        ? 'RING_HASH'
        : 'ROUND_ROBIN';
    const endpoints = backends
      .map((b, idx) => {
        const weightYaml =
          algorithm === 'weighted' ? `\n          load_balancing_weight: ${b.weight}` : '';
        const healthYaml = b.healthy ? 'HEALTHY' : 'UNHEALTHY';
        return `        - endpoint:\n            address:\n              socket_address: { address: 10.0.${idx + 1}.10, port_value: 8080 }\n          health_status: ${healthYaml}${weightYaml}`;
      })
      .join('\n');

    return `clusters:\n  - name: api_cluster\n    connect_timeout: 0.5s\n    type: STATIC\n    lb_policy: ${lbPolicy}\n    load_assignment:\n      cluster_name: api_cluster\n      endpoints:\n      - lb_endpoints:\n${endpoints}`;
  }

  // HAProxy
  const balanceLine =
    algorithm === 'least-conn'
      ? '    balance leastconn'
      : algorithm === 'consistent-hash'
      ? '    balance hdr(X-Routing-Key)\n    hash-type consistent'
      : '    balance roundrobin';
  const serverLines = backends
    .map((b, idx) => {
      const weightPart = algorithm === 'weighted' ? ` weight ${b.weight}` : '';
      const statusPart = b.healthy ? '' : ' disabled';
      return `    server ${b.id} 10.0.${idx + 1}.10:8080 check${weightPart}${statusPart}`;
    })
    .join('\n');

  return `frontend https_in\n    bind *:443 ssl crt /etc/ssl/api.pem\n    default_backend api_pool\n\nbackend api_pool\n    mode http\n${balanceLine}\n    option httpchk GET /healthz\n${serverLines}`;
}
