import test from 'node:test';
import assert from 'node:assert/strict';
import {
  K8S_COMMANDS,
  YAML_TEMPLATES,
  YAML_TEMPLATE_GROUPS,
  applyYamlQuickAction,
  buildCommandTrace,
  buildLiveArchitectureGraph,
  buildYamlMonitorAndState,
  parseEditableYaml,
} from './yamlCommandSimulator';

test('all 19 YAML templates and 7 commands generate valid 6-step IsometricStage scenes', () => {
  assert.equal(YAML_TEMPLATES.length, 19);
  for (const tpl of YAML_TEMPLATES) {
    const plan = buildCommandTrace(tpl.recommendedCommand, tpl.defaultYaml, tpl.fileName);
    assert.equal(plan.steps.length, 6, `${tpl.id} must have 6 steps`);
    assert.ok(plan.cliCommand.length > 5);

    const totalLines = plan.manifest.lines.length;
    for (const step of plan.steps) {
      const [start, end] = step.highlightLines;
      assert.ok(start >= 1 && start <= totalLines, `${tpl.id} ${step.id} highlight start out of bounds`);
      assert.ok(end >= start && end <= totalLines, `${tpl.id} ${step.id} highlight end out of bounds`);

      assert.ok(step.nodes.length >= 2, `${tpl.id} ${step.id} needs >=2 isometric nodes`);
      const ids = new Set(step.nodes.map((n) => n.id));
      for (const edge of step.edges) {
        assert.ok(ids.has(edge.from), `${tpl.id} ${step.id} edge.from missing node ${edge.from}`);
        assert.ok(ids.has(edge.to), `${tpl.id} ${step.id} edge.to missing node ${edge.to}`);
      }
      assert.ok(step.metrics.length >= 2);
    }
  }

  for (const cmd of K8S_COMMANDS) {
    const plan = buildCommandTrace(cmd.id, YAML_TEMPLATES[0].defaultYaml);
    assert.equal(plan.steps.length, 6);
    assert.ok(plan.cliCommand.length > 5);
  }
});

test('multi-document YAML stacks separated by --- parse every object accurately', () => {
  const multiDocTpl = YAML_TEMPLATES.find((t) => t.id === 'multi-doc')!;
  const plan = buildCommandTrace('apply', multiDocTpl.defaultYaml, multiDocTpl.fileName);

  assert.equal(plan.manifest.documents.length, 3);
  assert.deepEqual(
    plan.manifest.documents.map((d) => d.kind),
    ['ConfigMap', 'Deployment', 'Service']
  );
  assert.match(plan.steps[0].title, /3 YAML Documents/);
});

test('custom / pasted CRD YAML auto-detects kind and creates Operator reconciliation flow', () => {
  const crdYaml = `# custom cert-manager resource
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: wildcard-prod-tls
  namespace: ingress
spec:
  secretName: prod-tls-secret
  dnsNames:
    - "*.example.com"`;

  const plan = buildCommandTrace('apply', crdYaml);
  assert.equal(plan.manifest.kind, 'Certificate');
  assert.equal(plan.manifest.name, 'wildcard-prod-tls');
  assert.equal(plan.manifest.namespace, 'ingress');
  assert.match(plan.steps[3].title, /Certificate Operator/);
});

test('editing replicas/name/image updates CLI, line highlights, and isometric stage nodes dynamically', () => {
  const edited = `# header comment
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: kafka-broker
  namespace: messaging
spec:
  replicas: 5
  selector:
    matchLabels:
      app: kafka
  template:
    spec:
      containers:
        - name: kafka
          image: bitnami/kafka:3.7.0
          ports:
            - containerPort: 9092`;

  const plan = buildCommandTrace('scale', edited);
  assert.equal(plan.cliCommand, 'kubectl scale statefulset/kafka-broker --replicas=5 -n messaging');
  assert.equal(plan.manifest.replicas, 5);
  assert.equal(plan.steps[5].nodes.some((n) => n.label === 'kafka-broker-0'), true);
  assert.equal(plan.steps[5].nodes.some((n) => n.label === '+2 More Pods'), true);
});

test('malformed YAML handles errors safely without throwing', () => {
  const parsed = parseEditableYaml('just some random text');
  assert.equal(parsed.replicas, 3);
  assert.ok(parsed.lines.length === 1);
});

test('YAML_TEMPLATE_GROUPS covers all 19 templates and monitor helper tracks cumulative steps', () => {
  const groupedIds = YAML_TEMPLATE_GROUPS.flatMap((g) => g.templateIds);
  assert.equal(groupedIds.length, YAML_TEMPLATES.length);
  for (const tpl of YAML_TEMPLATES) {
    assert.ok(groupedIds.includes(tpl.id), `Template ${tpl.id} missing from groups`);
  }

  const plan = buildCommandTrace('apply', YAML_TEMPLATES[0].defaultYaml, YAML_TEMPLATES[0].fileName);
  const step0 = buildYamlMonitorAndState(plan, 0);
  const step3 = buildYamlMonitorAndState(plan, 3);
  assert.ok(step3.events.length > step0.events.length);
  assert.equal(step3.stateRows.length, 6);
  assert.ok(step3.whatChanged.length >= 2);
});

test('buildLiveArchitectureGraph scales individual Pods live from replicas count', () => {
  const make = (r: number) =>
    parseEditableYaml(`apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: prod
spec:
  replicas: ${r}
  template:
    spec:
      containers:
        - name: api
          image: ghcr.io/acme/api:2.1.0
          ports:
            - containerPort: 8080`);

  const g1 = buildLiveArchitectureGraph(make(1), 'converged', 'apply');
  assert.equal(g1.nodes.filter((n) => n.id.startsWith('live-pod-')).length, 1);

  const g3 = buildLiveArchitectureGraph(make(3), 'converged', 'apply');
  assert.equal(g3.nodes.filter((n) => n.id.startsWith('live-pod-')).length, 3);

  const g6 = buildLiveArchitectureGraph(make(6), 'converged', 'apply');
  const podNodes6 = g6.nodes.filter((n) => n.id.startsWith('live-pod-'));
  assert.equal(podNodes6.length, 4);
  assert.ok(podNodes6.some((n) => n.label === '+3 More Pods'));

  const g0 = buildLiveArchitectureGraph(make(0), 'converged', 'apply');
  assert.equal(g0.nodes.filter((n) => n.id === 'live-pod-zero').length, 1);
});

test('applyYamlQuickAction mutates YAML cleanly and morphs graph nodes/edges with zero duplicates', () => {
  let yaml = YAML_TEMPLATES.find((t) => t.id === 'deployment')!.defaultYaml;

  yaml = applyYamlQuickAction(yaml, 'add-replica');
  assert.equal(parseEditableYaml(yaml).replicas, 4);
  yaml = applyYamlQuickAction(yaml, 'remove-replica');
  assert.equal(parseEditableYaml(yaml).replicas, 3);

  yaml = applyYamlQuickAction(yaml, 'add-sidecar');
  yaml = applyYamlQuickAction(yaml, 'add-service');
  yaml = applyYamlQuickAction(yaml, 'add-ingress');
  yaml = applyYamlQuickAction(yaml, 'add-pvc');
  yaml = applyYamlQuickAction(yaml, 'add-configmap');
  yaml = applyYamlQuickAction(yaml, 'add-hpa');

  // Calling again should be idempotent
  const twice = applyYamlQuickAction(yaml, 'add-service');
  assert.equal(twice, yaml);

  const parsed = parseEditableYaml(yaml);
  assert.ok(parsed.containerNames.includes('metrics-sidecar'));
  assert.equal(parsed.hasServiceDoc, true);
  assert.equal(parsed.hasIngressDoc, true);
  assert.equal(parsed.hasPvcDoc, true);
  assert.equal(parsed.hasConfigMapDoc, true);
  assert.equal(parsed.hasHpaDoc, true);

  const graph = buildLiveArchitectureGraph(parsed, 'converged', 'apply');
  const nodeIds = graph.nodes.map((n) => n.id);
  assert.equal(new Set(nodeIds).size, nodeIds.length, 'No duplicate node IDs allowed');
  const idSet = new Set(nodeIds);
  for (const edge of graph.edges) {
    assert.ok(idSet.has(edge.from), `Dangling edge.from: ${edge.from}`);
    assert.ok(idSet.has(edge.to), `Dangling edge.to: ${edge.to}`);
  }
  assert.ok(idSet.has('live-ingress'));
  assert.ok(idSet.has('live-service'));
  assert.ok(idSet.has('live-pvc'));
  assert.ok(idSet.has('live-configmap'));
  assert.ok(idSet.has('live-hpa'));
  assert.ok(graph.nodes.some((n) => n.sublabel?.includes('metrics-sidecar')));
});
