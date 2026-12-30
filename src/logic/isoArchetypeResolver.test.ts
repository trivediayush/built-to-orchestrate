import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getZoneCornerTag,
  isLeaderNode,
  resolveNodePrimitive,
  resolveVisualArchetype,
} from './isoArchetypeResolver';
import { ALL_LESSONS } from '../data/courseCatalog';

const VALID_ARCHETYPES = new Set([
  'iso-device',
  'iso-crowd',
  'iso-cluster',
  'iso-server',
  'iso-pod',
  'iso-chip',
  'iso-switch',
  'iso-api',
  'iso-vault',
  'iso-shield',
  'iso-monitor',
  'iso-gitops',
  'iso-cylinder',
  'iso-globe',
  'iso-zone',
]);

test('resolveNodePrimitive maps all 15 distinct 3D archetypes accurately across curriculum domains', () => {
  const cases: Array<{
    node: Parameters<typeof resolveNodePrimitive>[0];
    expected: string;
  }> = [
    // 1. iso-crowd
    {
      node: { id: 'crowd', label: 'Global Traffic (100k Users)', sublabel: 'Peak RPS', shape: 'cloud' },
      expected: 'iso-crowd',
    },
    {
      node: { id: 'clients', label: 'Clients (10k RPS)', sublabel: 'Browsers & Mobile Apps', shape: 'cloud' },
      expected: 'iso-crowd',
    },
    // 2. iso-device
    {
      node: { id: 'u1', label: 'User: London', sublabel: 'HTTPS request', shape: 'cloud' },
      expected: 'iso-device',
    },
    {
      node: { id: 'cli', label: 'kubectl apply', sublabel: 'REST POST', shape: 'cube' },
      expected: 'iso-device',
    },
    {
      node: { id: 'gc', label: 'Global Client', sublabel: 'Anycast HTTPS', shape: 'cloud' },
      expected: 'iso-device',
    },
    // 3. iso-vault
    {
      node: { id: 'vault', label: 'HashiCorp Vault', sublabel: 'KMS unseal', shape: 'storage' },
      expected: 'iso-vault',
    },
    {
      node: { id: 'tls', label: 'cert-manager PKI', sublabel: 'mTLS rotation', shape: 'hex' },
      expected: 'iso-vault',
    },
    // 4. iso-api
    {
      node: { id: 'api', label: 'kube-apiserver', sublabel: 'REST + Watch', shape: 'hex' },
      expected: 'iso-api',
    },
    {
      node: { id: 'eso', label: 'ESO / CSI Driver', sublabel: 'Sync secrets', shape: 'hex' },
      expected: 'iso-api',
    },
    {
      node: { id: 'csi', label: 'CSI Driver', sublabel: 'Volume attach', shape: 'storage' },
      expected: 'iso-api',
    },
    {
      node: { id: 'sysd', label: 'systemd (PID 1)', sublabel: 'Unit manager', shape: 'kernel' },
      expected: 'iso-api',
    },
    // 5. iso-cluster
    {
      node: { id: 'reg', label: 'Cluster Region A', sublabel: 'Multi-AZ', shape: 'platform' },
      expected: 'iso-cluster',
    },
    {
      node: { id: 'az', label: 'Zone: us-east-1a', sublabel: '3 workers', shape: 'platform' },
      expected: 'iso-cluster',
    },
    // 6. iso-gitops
    {
      node: { id: 'git', label: 'Argo CD GitOps', sublabel: 'Sync loop', shape: 'cube' },
      expected: 'iso-gitops',
    },
    {
      node: { id: 'helm', label: 'Helm Chart YAML', sublabel: 'Release v2', shape: 'cube' },
      expected: 'iso-gitops',
    },
    // 7. iso-monitor
    {
      node: { id: 'prom', label: 'Prometheus', sublabel: 'TSDB + PromQL', shape: 'cube' },
      expected: 'iso-monitor',
    },
    {
      node: { id: 'hubble', label: 'Hubble Telemetry', sublabel: 'L4/L7 flows', shape: 'cube' },
      expected: 'iso-monitor',
    },
    // 8. iso-shield
    {
      node: { id: 'sec', label: 'RBAC', sublabel: 'RoleBinding check', shape: 'hex' },
      expected: 'iso-shield',
    },
    {
      node: { id: 'np', label: 'Network Policies', sublabel: 'Default deny', shape: 'hex' },
      expected: 'iso-shield',
    },
    {
      node: { id: 'falco', label: 'Falco', sublabel: 'Runtime eBPF alert', shape: 'hex' },
      expected: 'iso-shield',
    },
    // 9. iso-chip
    {
      node: { id: 'kern', label: 'Linux Kernel', sublabel: 'Ring 0', shape: 'kernel' },
      expected: 'iso-chip',
    },
    {
      node: { id: 'gpu', label: 'H100 GPU Node', sublabel: 'vLLM · DRA', shape: 'platform' },
      expected: 'iso-chip',
    },
    // 10. iso-globe
    {
      node: { id: 'cdns', label: 'CoreDNS (kube-dns)', sublabel: '10.96.0.10:53 · Corefile', shape: 'hex' },
      expected: 'iso-globe',
    },
    {
      node: { id: 'edge', label: 'Global Edge / Anycast', sublabel: 'BGP POP', shape: 'cloud' },
      expected: 'iso-globe',
    },
    // 11. iso-switch
    {
      node: { id: 'ing', label: 'Ingress', sublabel: 'HTTPS :443', shape: 'cloud' },
      expected: 'iso-switch',
    },
    {
      node: { id: 'n1', label: 'Node 1 Bridge / CNI', sublabel: 'CIDR 10.244.1.0/24', shape: 'platform' },
      expected: 'iso-switch',
    },
    {
      node: { id: 'lb', label: 'L4 Load Balancer', sublabel: 'NLB / IPVS', shape: 'platform' },
      expected: 'iso-switch',
    },
    // 12. iso-cylinder
    {
      node: { id: 'e1', label: 'etcd-1 (Leader)', sublabel: 'Peer :2380 · Client :2379', shape: 'storage' },
      expected: 'iso-cylinder',
    },
    {
      node: { id: 'pvc', label: 'PVC / StorageClass', sublabel: 'gp3 volume', shape: 'storage' },
      expected: 'iso-cylinder',
    },
    // 13. iso-zone
    {
      node: { id: 'ns', label: 'Namespace: team-dev', sublabel: 'Shared Cluster Tenant', shape: 'platform' },
      expected: 'iso-zone',
    },
    {
      node: { id: 'netns', label: 'netns: ns-red', sublabel: '10.10.0.2/24 (Isolated)', shape: 'pod' },
      expected: 'iso-zone',
    },
    // 14. iso-pod
    {
      node: { id: 'pod1', label: 'dev-pod-1', sublabel: 'No limits specified!', shape: 'pod' },
      expected: 'iso-pod',
    },
    {
      node: { id: 'poda', label: 'Pod A (Node 1)', sublabel: 'eth0: 10.244.1.5', shape: 'pod' },
      expected: 'iso-pod',
    },
    {
      node: { id: 'wrk', label: 'PID 413: worker-1', sublabel: 'Serving HTTP', shape: 'pod' },
      expected: 'iso-pod',
    },
    // 15. iso-server
    {
      node: { id: 'srv', label: 'Worker Node 1', sublabel: 'kubelet', shape: 'platform' },
      expected: 'iso-server',
    },
    {
      node: { id: 'be', label: 'Backend Host', sublabel: 'Linux VM', shape: 'platform' },
      expected: 'iso-server',
    },
  ];

  const seen = new Set<string>();
  for (const c of cases) {
    const actual = resolveNodePrimitive(c.node).primitive;
    seen.add(actual);
    assert.equal(actual, c.expected, `Failed for label "${c.node.label}"`);
  }

  // Ensure every single one of the 15 archetypes was exercised
  assert.equal(seen.size, 15, `Expected all 15 archetypes to be tested, got ${seen.size}`);
});

test('resolveNodePrimitive respects explicit overrides and prevents label/sublabel collisions', () => {
  // Bare "dev", "team", "app" never resolve to laptop
  assert.equal(
    resolveNodePrimitive({ id: 'dev-app', label: 'team-dev app', shape: 'cube' }).primitive,
    'iso-pod'
  );

  // Explicit visual override always wins (both legacy semantic and new iso-* names)
  assert.equal(
    resolveNodePrimitive({
      id: 'x',
      label: 'User: London',
      shape: 'cloud',
      visual: 'globe-dns',
    }).primitive,
    'iso-globe'
  );
  assert.equal(
    resolveNodePrimitive({
      id: 'y',
      label: 'Worker Node 1',
      shape: 'platform',
      visual: 'iso-vault',
    }).primitive,
    'iso-vault'
  );

  // Legacy id "client" never overrides visible label "Ingress"
  assert.equal(
    resolveNodePrimitive({
      id: 'client',
      label: 'Ingress',
      sublabel: 'HTTPS :443',
      shape: 'cloud',
    }).primitive,
    'iso-switch'
  );

  // Pod sublabel mentioning "/metrics" never overrides pod silhouette
  assert.equal(
    resolveNodePrimitive({
      id: 'checkout',
      label: 'checkout-pod',
      sublabel: 'JSON + /metrics + OTLP',
      shape: 'pod',
    }).primitive,
    'iso-pod'
  );

  // resolveVisualArchetype helper returns valid iso-* id directly
  assert.equal(
    resolveVisualArchetype({ id: 'ns', label: 'Namespace: team-dev', shape: 'platform' }),
    'iso-zone'
  );
  assert.equal(
    resolveVisualArchetype({ id: 'n1', label: 'Node 1 Bridge / CNI', shape: 'platform' }),
    'iso-switch'
  );
});

test('every node across the entire curriculum resolves to one of the 15 valid archetypes (never iso-block)', () => {
  const counts = new Map<string, number>();
  let totalNodes = 0;

  for (const lesson of ALL_LESSONS) {
    for (const step of lesson.steps) {
      for (const node of step.nodes) {
        totalNodes++;
        const prim = resolveNodePrimitive(node).primitive;
        assert.equal(
          VALID_ARCHETYPES.has(prim),
          true,
          `Invalid primitive "${prim}" for lesson "${lesson.id}" node "${node.label}"`
        );
        counts.set(prim, (counts.get(prim) ?? 0) + 1);
      }
    }
  }

  assert.ok(totalNodes > 300, `Expected >300 lesson nodes, found ${totalNodes}`);
  // Every single one of the 15 silhouettes should appear naturally across the curriculum
  assert.equal(
    counts.size,
    15,
    `Expected all 15 archetypes to appear in curriculum, got ${counts.size}: ${[...counts.keys()].join(', ')}`
  );
});

test('isLeaderNode and getZoneCornerTag return accurate labels', () => {
  assert.equal(isLeaderNode({ label: 'etcd-1 (Leader)' }), true);
  assert.equal(isLeaderNode({ label: 'etcd-2', statusLabel: 'Raft Leader' }), true);
  assert.equal(isLeaderNode({ label: 'etcd-3', sublabel: 'Follower' }), false);

  assert.equal(getZoneCornerTag({ label: 'Namespace: team-dev' }), 'NS');
  assert.equal(getZoneCornerTag({ label: 'netns: cni-0' }), 'NETNS');
  assert.equal(getZoneCornerTag({ label: 'Prod VPC' }), 'VPC');
  assert.equal(getZoneCornerTag({ label: '10.244.0.0/16 CIDR' }), 'CIDR');
  assert.equal(getZoneCornerTag({ label: 'Pause Sandbox' }), 'SANDBOX');
  assert.equal(getZoneCornerTag({ label: 'Tenant Quota' }), 'QUOTA');
});
