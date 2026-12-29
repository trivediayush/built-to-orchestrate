import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getZoneCornerTag,
  isLeaderNode,
  resolveNodePrimitive,
  resolveVisualArchetype,
} from './isoArchetypeResolver';

test('resolveNodePrimitive maps all 6 unified primitives and key lesson labels accurately', () => {
  const cases: Array<{
    node: Parameters<typeof resolveNodePrimitive>[0];
    expected: ReturnType<typeof resolveNodePrimitive>;
  }> = [
    {
      node: { id: 'pod1', label: 'dev-pod-1', sublabel: 'No limits specified!', shape: 'pod' },
      expected: { primitive: 'iso-block', glyph: 'pod' },
    },
    {
      node: { id: 'ns', label: 'Namespace: team-dev', sublabel: 'Shared Cluster Tenant', shape: 'platform' },
      expected: { primitive: 'iso-zone' },
    },
    {
      node: { id: 'poda', label: 'Pod A (Node 1)', sublabel: 'eth0: 10.244.1.5', shape: 'pod' },
      expected: { primitive: 'iso-block', glyph: 'pod' },
    },
    {
      node: { id: 'n1', label: 'Node 1 Bridge / CNI', sublabel: 'CIDR 10.244.1.0/24', shape: 'platform' },
      expected: { primitive: 'iso-block', glyph: 'network' },
    },
    {
      node: { id: 'cdns', label: 'CoreDNS (kube-dns)', sublabel: '10.96.0.10:53 · Corefile', shape: 'hex' },
      expected: { primitive: 'iso-globe' },
    },
    {
      node: { id: 'pod', label: 'Pod (ns: payments)', sublabel: '/etc/resolv.conf → 10.96.0.10', shape: 'pod' },
      expected: { primitive: 'iso-block', glyph: 'pod' },
    },
    {
      node: { id: 'u1', label: 'User: London', sublabel: 'HTTPS request', shape: 'cloud' },
      expected: { primitive: 'iso-device' },
    },
    {
      node: { id: 'crowd', label: 'Global Traffic (100k Users)', sublabel: 'Peak RPS', shape: 'cloud' },
      expected: { primitive: 'iso-crowd' },
    },
    {
      node: { id: 'clients', label: 'Clients (10k RPS)', sublabel: 'Browsers & Mobile Apps', shape: 'cloud' },
      expected: { primitive: 'iso-crowd' },
    },
    {
      node: { id: 'e1', label: 'etcd-1 (Leader)', sublabel: 'Peer :2380 · Client :2379', shape: 'storage' },
      expected: { primitive: 'iso-cylinder' },
    },
    {
      node: { id: 'ing', label: 'Ingress', sublabel: 'HTTPS :443', shape: 'cloud' },
      expected: { primitive: 'iso-block', glyph: 'lb' },
    },
    {
      node: { id: 'api', label: 'kube-apiserver', sublabel: 'REST + Watch', shape: 'hex' },
      expected: { primitive: 'iso-block', glyph: 'api' },
    },
    {
      node: { id: 'sec', label: 'RBAC', sublabel: 'RoleBinding check', shape: 'hex' },
      expected: { primitive: 'iso-block', glyph: 'shield' },
    },
    {
      node: { id: 'kern', label: 'Linux Kernel', sublabel: 'Ring 0', shape: 'kernel' },
      expected: { primitive: 'iso-block', glyph: 'cpu' },
    },
    {
      node: { id: 'prom', label: 'Prometheus', sublabel: 'TSDB + PromQL', shape: 'cube' },
      expected: { primitive: 'iso-block', glyph: 'monitor' },
    },
    {
      node: { id: 'git', label: 'Argo CD GitOps', sublabel: 'Sync loop', shape: 'cube' },
      expected: { primitive: 'iso-block', glyph: 'git' },
    },
    {
      node: { id: 'gpu', label: 'H100 GPU Node', sublabel: 'vLLM · DRA', shape: 'platform' },
      expected: { primitive: 'iso-block', glyph: 'gpu' },
    },
    {
      node: { id: 'srv', label: 'Worker Node 1', sublabel: 'kubelet', shape: 'platform' },
      expected: { primitive: 'iso-block', glyph: 'server' },
    },
  ];

  for (const c of cases) {
    assert.deepEqual(
      resolveNodePrimitive(c.node),
      c.expected,
      `Failed for label "${c.node.label}"`
    );
  }
});

test('resolveNodePrimitive prevents naive dev/team/app and id/sublabel collisions', () => {
  // Bare "dev", "team", "app" never resolve to laptop
  assert.deepEqual(
    resolveNodePrimitive({ id: 'dev-app', label: 'team-dev app', shape: 'cube' }),
    { primitive: 'iso-block', glyph: 'pod' }
  );

  // Explicit visual override always wins
  assert.deepEqual(
    resolveNodePrimitive({
      id: 'x',
      label: 'User: London',
      shape: 'cloud',
      visual: 'globe-dns',
    }),
    { primitive: 'iso-globe' }
  );

  // Legacy id "client" never overrides visible label "Ingress"
  assert.deepEqual(
    resolveNodePrimitive({
      id: 'client',
      label: 'Ingress',
      sublabel: 'HTTPS :443',
      shape: 'cloud',
    }),
    { primitive: 'iso-block', glyph: 'lb' }
  );

  // Pod sublabel mentioning "/metrics" never overrides pod glyph
  assert.deepEqual(
    resolveNodePrimitive({
      id: 'checkout',
      label: 'checkout-pod',
      sublabel: 'JSON + /metrics + OTLP',
      shape: 'pod',
    }),
    { primitive: 'iso-block', glyph: 'pod' }
  );

  // "policies" never matches "ci" (git)
  assert.deepEqual(
    resolveNodePrimitive({
      id: 'np',
      label: 'Network Policies',
      shape: 'hex',
    }),
    { primitive: 'iso-block', glyph: 'shield' }
  );

  // resolveVisualArchetype helper remains consistent
  assert.equal(
    resolveVisualArchetype({ id: 'ns', label: 'Namespace: team-dev', shape: 'platform' }),
    'namespace-zone'
  );
  assert.equal(
    resolveVisualArchetype({ id: 'n1', label: 'Node 1 Bridge / CNI', shape: 'platform' }),
    'network-switch'
  );
});

test('isLeaderNode and getZoneCornerTag return accurate labels', () => {
  assert.equal(isLeaderNode({ label: 'etcd-1 (Leader)' }), true);
  assert.equal(isLeaderNode({ label: 'etcd-2', statusLabel: 'Raft Leader' }), true);
  assert.equal(isLeaderNode({ label: 'etcd-3', sublabel: 'Follower' }), false);

  assert.equal(getZoneCornerTag({ label: 'Namespace: team-dev' }), 'NS');
  assert.equal(getZoneCornerTag({ label: 'Prod VPC' }), 'VPC');
  assert.equal(getZoneCornerTag({ label: '10.244.0.0/16 CIDR' }), 'CIDR');
});
