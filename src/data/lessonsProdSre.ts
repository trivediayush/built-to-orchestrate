import { buildLinearSteps } from '../logic/linearScene';
import type { Lesson } from '../types/course';

export const LESSONS_PROD_SRE: Lesson[] = [
  // =========================================================================
  // MODULE 14 · LESSON 1: Observability — Metrics, Logs & Distributed Traces
  // =========================================================================
  {
    id: 'observability-metrics-logs-traces',
    moduleId: 'mod-prod-sre',
    orderInModule: 1,
    title: 'Observability: Metrics, Logs & Distributed Traces',
    subtitle:
      'Wire Prometheus scraping, DaemonSet log shipping, OpenTelemetry traces, and SLO burn-rate alerting end to end',
    durationMin: 11,
    level: 'Advanced',
    examTag: 'CKA + CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Separate the three telemetry pillars: metrics for alerting, traces for latency hops, logs for payload context',
      'Collect container stdout logs via a node-level DaemonSet without adding sidecar bloat to every Pod',
      'Trace how OpenTelemetry Collector batches spans and correlates trace_id across metrics and logs',
      'Alert on multi-window SLO error-budget burn rates instead of noisy single-instance CPU spikes',
    ],
    steps: buildLinearSteps([
      {
        id: 'obs-1-workload',
        shortLabel: 'Instrumented Pod',
        category: 'Internals',
        title: 'App Pod Emits Structured Signals Without Hard-Coding Backends',
        paragraphs: [
          'Production observability starts inside the workload. Rather than opening direct sockets to proprietary SaaS APIs, your Pod exposes three clean interfaces: structured JSON logs to stdout, a Prometheus /metrics endpoint, and OTLP spans with a shared trace_id.',
          'Because containerd writes stdout to /var/log/pods/<ns>_<pod>/<container>.log on the host, the app never manages log rotation or disk pressure itself.',
        ],
        codeSnippet: `// Structured log with trace correlation\n{"ts":"2026-04-12T10:14:02Z","level":"info","trace_id":"8f9c2a1b","path":"/checkout","ms":184}`,
        keyIdea:
          'Emit vendor-neutral signals (stdout JSON, /metrics, OTLP) and offload transport to cluster collectors.',
        whatChanged: [
          'Checkout Pod exposes /metrics, writes JSON to stdout, and generates W3C traceparent headers',
        ],
        metrics: [
          { label: 'Log Sink', value: 'stdout → /var/log/pods' },
          { label: 'Metrics', value: 'GET :9090/metrics' },
          { label: 'Traces', value: 'OTLP gRPC :4317' },
        ],
        addNodes: [
          {
            id: 'pod',
            label: 'checkout-pod',
            sublabel: 'JSON + /metrics + OTLP',
            x: 150,
            y: 230,
            shape: 'pod',
            accent: 'marigold',
            callout: 'trace_id: 8f9c2a1b',
            highlighted: true,
          },
          {
            id: 'node-log',
            label: '/var/log/pods',
            sublabel: 'CRI container logs',
            x: 150,
            y: 355,
            shape: 'storage',
            accent: 'cream',
          },
        ],
        addEdges: [
          {
            id: 'e-pod-log',
            from: 'pod',
            to: 'node-log',
            label: 'stdout JSON',
            kind: 'data',
            animated: true,
          },
        ],
        completedObjectives: [0],
      },
      {
        id: 'obs-2-logs',
        shortLabel: 'Log DaemonSet',
        category: 'Mechanism',
        title: 'Node DaemonSet Tails Logs & Enriches Kubernetes Metadata',
        paragraphs: [
          'A single lightweight collector DaemonSet (Fluent Bit or Vector) runs once per worker node. It tails /var/log/pods, parses JSON lines, and enriches every event with namespace, pod_name, container_name, and node labels from the kubelet/API metadata cache.',
          'Running one agent per node keeps memory overhead constant even when 80 Pods run on that host.',
        ],
        codeSnippet: `kubectl get ds -n logging fluent-bit\n# DESIRED: 12  CURRENT: 12  READY: 12  (1 agent per worker node)`,
        whatChanged: [
          'Fluent Bit DaemonSet attaches to /var/log/pods and ships enriched logs to Loki / Log Store',
        ],
        metrics: [
          { label: 'Collector Pattern', value: '1 DaemonSet / node' },
          { label: 'Enrichment', value: 'ns, pod, container' },
          { label: 'Overhead', value: '~35 MiB / node', tone: 'confirm' },
        ],
        addNodes: [
          {
            id: 'fluent',
            label: 'Fluent Bit',
            sublabel: 'Node DaemonSet',
            x: 410,
            y: 355,
            shape: 'cube',
            accent: 'tangerine',
            highlighted: true,
          },
          {
            id: 'loki',
            label: 'Log Store',
            sublabel: 'Loki / OpenSearch',
            x: 660,
            y: 355,
            shape: 'storage',
            accent: 'saffron',
          },
        ],
        updateNodes: {
          pod: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-log-fluent',
            from: 'node-log',
            to: 'fluent',
            label: 'tail + parse',
            kind: 'data',
            animated: true,
          },
          {
            id: 'e-fluent-loki',
            from: 'fluent',
            to: 'loki',
            label: 'gzip batch',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'obs-3-prometheus',
        shortLabel: 'Metrics Scrape',
        category: 'Flow',
        title: 'Prometheus Discovers Pods Dynamically & Scrapes Time-Series',
        paragraphs: [
          'Instead of static IP lists, Prometheus watches Kubernetes EndpointSlices through a ServiceMonitor CRD. Whenever a Deployment scales up or rolls out, Prometheus automatically begins scraping the new Pod IPs every 15 seconds.',
          'Counters like http_requests_total and histograms like request_duration_seconds_bucket enable accurate P95 and P99 latency percentiles across all replicas.',
        ],
        codeSnippet: `histogram_quantile(0.99,\n  sum(rate(http_request_duration_seconds_bucket{app="checkout"}[5m])) by (le)\n)`,
        whatChanged: [
          'Prometheus pulls /metrics via ServiceMonitor discovery and stores TSDB histograms',
        ],
        metrics: [
          { label: 'Scrape Interval', value: '15s pull model' },
          { label: 'Discovery', value: 'ServiceMonitor CRD' },
          { label: 'Metric Type', value: 'Counter + Histogram' },
        ],
        addNodes: [
          {
            id: 'prom',
            label: 'Prometheus',
            sublabel: 'TSDB + PromQL',
            x: 410,
            y: 100,
            shape: 'hex',
            accent: 'plum',
            callout: 'scrape 15s',
            highlighted: true,
          },
        ],
        updateNodes: {
          fluent: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-prom-pod',
            from: 'prom',
            to: 'pod',
            label: 'GET /metrics',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [0],
      },
      {
        id: 'obs-4-otel',
        shortLabel: 'OTel Traces',
        category: 'Flow',
        title: 'OpenTelemetry Collector Pipelines Spans & Exemplars',
        paragraphs: [
          'When a user request fans out across Gateway → Checkout → Payments → Postgres, metrics alone cannot show which downstream hop stalled. The Pod exports OTLP spans to an OpenTelemetry Collector.',
          'The OTel Collector applies tail-based sampling — keeping 100% of slow or error traces while sampling 5% of healthy fast requests — keeping tracing storage affordable at scale.',
        ],
        codeSnippet: `processors:\n  tail_sampling:\n    policies:\n      - name: errors-all, type: status_code, status_code: { status_codes: [ERROR] }\n      - name: slow-p99, type: latency, latency: { threshold_ms: 500 }`,
        whatChanged: [
          'OpenTelemetry Collector receives OTLP spans, tail-samples errors/slowness, and exports to Trace Store',
        ],
        metrics: [
          { label: 'Protocol', value: 'OTLP / gRPC' },
          { label: 'Error Sample', value: '100% kept', tone: 'confirm' },
          { label: 'Healthy Sample', value: '5% tail-sampled' },
        ],
        addNodes: [
          {
            id: 'otel',
            label: 'OTel Collector',
            sublabel: 'Batch + Tail Sample',
            x: 410,
            y: 230,
            shape: 'hex',
            accent: 'orchid',
            highlighted: true,
          },
          {
            id: 'tempo',
            label: 'Trace Store',
            sublabel: 'Tempo / Jaeger',
            x: 660,
            y: 230,
            shape: 'storage',
            accent: 'plum',
          },
        ],
        updateNodes: {
          prom: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-pod-otel',
            from: 'pod',
            to: 'otel',
            label: 'OTLP spans',
            kind: 'data',
            animated: true,
          },
          {
            id: 'e-otel-tempo',
            from: 'otel',
            to: 'tempo',
            label: 'sampled traces',
            kind: 'data',
            animated: true,
          },
        ],
        completedObjectives: [2],
      },
      {
        id: 'obs-5-alert',
        shortLabel: 'SLO Burn Alert',
        category: 'Failure',
        title: 'Alertmanager Pages Only on SLO Error-Budget Burn Rate',
        paragraphs: [
          'Paging engineers on "CPU > 80%" causes alert fatigue when users are completely unaffected. Mature SRE teams alert on user-facing Service Level Objectives (SLOs): e.g., 99.9% of checkout requests succeed under 400ms.',
          'When error rate suddenly spikes to 5% (consuming a 30-day error budget in 2 hours), Prometheus evaluates the multi-window burn-rate rule and fires a high-priority page through Alertmanager.',
        ],
        codeSnippet: `alert: CheckoutErrorBudgetFastBurn\nexpr: job:http_error_rate:5m > (14.4 * 0.001) and job:http_error_rate:1h > (14.4 * 0.001)\nfor: 2m`,
        whatChanged: [
          'Checkout p99 jumps to 1.8s; Prometheus fires FastBurn rule to Alertmanager',
        ],
        metrics: [
          { label: 'SLO Target', value: '99.9% < 400ms' },
          { label: 'Observed p99', value: '1,840 ms', tone: 'alert' },
          { label: 'Burn Rate', value: '14.4× budget', tone: 'alert' },
        ],
        addNodes: [
          {
            id: 'alertmgr',
            label: 'Alertmanager',
            sublabel: 'SLO Page + Dedupe',
            x: 660,
            y: 100,
            shape: 'platform',
            accent: 'alert',
            status: 'alert',
            statusLabel: 'FastBurn Page',
            highlighted: true,
          },
        ],
        updateNodes: {
          otel: { highlighted: false },
          pod: { status: 'alert', statusLabel: 'p99 1.8s' },
          prom: { highlighted: true },
        },
        addEdges: [
          {
            id: 'e-prom-alert',
            from: 'prom',
            to: 'alertmgr',
            label: 'SLO burn > 14×',
            kind: 'alert',
            animated: true,
          },
        ],
        completedObjectives: [3],
      },
      {
        id: 'obs-6-correlate',
        shortLabel: 'Unified Triage',
        category: 'Recap',
        title: '30-Second Root Cause: Metric → Exemplar Trace → Exact Log Line',
        paragraphs: [
          'The on-call engineer clicks the SLO alert, sees the latency spike in Grafana, clicks a Prometheus exemplar dot carrying trace_id=8f9c2a1b, jumps straight into the waterfall trace showing a 1.6s DB lock wait, and pulls the matching Pod logs filtered by that exact trace_id.',
          'By correlating all three pillars with a shared trace_id, mean time to resolution (MTTR) drops from hours of guesswork to under a minute.',
        ],
        keyIdea:
          'Metrics tell you THAT users hurt; Traces tell you WHERE time went; Logs tell you WHY that specific request failed.',
        whatChanged: [
          'Unified correlation links Alertmanager → Trace Store → Log Store via trace_id',
        ],
        metrics: [
          { label: 'Correlation Key', value: 'trace_id: 8f9c2a1b', tone: 'accent' },
          { label: 'Root Cause', value: 'DB lock wait 1.6s' },
          { label: 'MTTR', value: '< 2 min', tone: 'confirm' },
        ],
        updateNodes: {
          pod: { status: 'confirm', statusLabel: 'Mitigated', highlighted: false },
          prom: { highlighted: false },
          alertmgr: { accent: 'confirm', status: 'confirm', statusLabel: 'Resolved', highlighted: false },
          tempo: { highlighted: true },
          loki: { highlighted: true },
        },
        updateEdges: {
          'e-prom-alert': { kind: 'confirm', label: 'exemplar link', animated: false },
        },
        addEdges: [
          {
            id: 'e-tempo-loki',
            from: 'tempo',
            to: 'loki',
            label: 'jump trace_id',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [0, 1, 2, 3],
        runtimeOverrides: {
          eks: {
            runtimeNote:
              'On AWS EKS, teams commonly pair OpenTelemetry ADOT Collector with Amazon Managed Prometheus (AMP), CloudWatch / OpenSearch, and X-Ray or Grafana Tempo.',
          },
          aks: {
            runtimeNote:
              'On Azure AKS, Azure Monitor Managed Service for Prometheus and Container Insights plug into the same OpenTelemetry and PromQL workflow.',
          },
          k3s: {
            runtimeNote:
              'On edge K3s nodes, run VictoriaMetrics or Grafana Alloy in agent mode to buffer telemetry locally during WAN disconnects.',
          },
        },
      },
    ]),
  },

  // =========================================================================
  // MODULE 14 · LESSON 2: Multi-Cluster HA, DR & Active-Active Failover
  // =========================================================================
  {
    id: 'multi-cluster-dr-failover',
    moduleId: 'mod-prod-sre',
    orderInModule: 2,
    title: 'Multi-Cluster HA, DR & Active-Active Failover',
    subtitle:
      'Survive full region outages using Global Anycast LBs, GitOps fleet sync, Velero backups, and automated failover',
    durationMin: 10,
    level: 'Advanced',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'eks',
    supportedPlatforms: ['eks', 'aks', 'k8s'],
    objectives: [
      'Understand why a single multi-AZ Kubernetes cluster still has regional blast radius (control plane, DNS, IAM, network)',
      'Keep identical cluster state across regions using GitOps (Argo CD / Flux) instead of manual kubectl apply',
      'Distinguish RPO (data loss window) vs RTO (recovery time) for stateful databases and Velero snapshots',
      'Execute zero-touch regional failover via Global Load Balancer health probes and automatic horizontal scaling',
    ],
    steps: buildLinearSteps([
      {
        id: 'dr-1-single',
        shortLabel: 'Single Region',
        category: 'Problem',
        title: 'Single-Region Blast Radius: Multi-AZ Is Not Multi-Region',
        paragraphs: [
          'Spreading worker nodes across 3 Availability Zones protects against a single data-center power outage, but the entire Kubernetes control plane, regional load balancer, container registry mirror, and managed DB primary still live inside one cloud region.',
          'If Region A suffers a regional networking or control-plane incident, 100% of global users go dark.',
        ],
        keyIdea:
          'Never stretch a single etcd cluster across WAN regions — high latency breaks Raft consensus. Run independent regional clusters instead.',
        whatChanged: [
          'Global users route 100% through Region A cluster backed by Primary DB',
        ],
        metrics: [
          { label: 'Active Regions', value: '1 (us-east-1)' },
          { label: 'Regional Fault', value: '100% outage risk', tone: 'alert' },
          { label: 'etcd Quorum', value: 'Local AZs only' },
        ],
        addNodes: [
          {
            id: 'glb',
            label: 'Global Edge LB',
            sublabel: 'Anycast / GeoDNS',
            x: 410,
            y: 80,
            shape: 'cloud',
            accent: 'plum',
          },
          {
            id: 'cluster-a',
            label: 'Cluster Region A',
            sublabel: 'us-east · 6 Pods',
            x: 200,
            y: 235,
            shape: 'hex',
            accent: 'marigold',
            status: 'confirm',
            statusLabel: '100% Traffic',
            highlighted: true,
          },
          {
            id: 'db-a',
            label: 'Primary DB (A)',
            sublabel: 'Read / Write',
            x: 200,
            y: 355,
            shape: 'storage',
            accent: 'tangerine',
          },
        ],
        addEdges: [
          {
            id: 'e-glb-a',
            from: 'glb',
            to: 'cluster-a',
            label: '100% traffic',
            kind: 'data',
            animated: true,
          },
          {
            id: 'e-a-dba',
            from: 'cluster-a',
            to: 'db-a',
            label: 'R/W SQL',
            kind: 'data',
            animated: true,
          },
        ],
        completedObjectives: [0],
      },
      {
        id: 'dr-2-gitops',
        shortLabel: 'GitOps Fleet',
        category: 'Mechanism',
        title: 'GitOps Provisions Identical Region B Cluster From One Source of Truth',
        paragraphs: [
          'To avoid configuration drift between primary and disaster-recovery clusters, both clusters reconcile manifests from the same Git repository using Argo CD ApplicationSets or Flux.',
          'Every Deployment, HPA, NetworkPolicy, RBAC Role, and Ingress rule is guaranteed to exist in Region B before an outage ever occurs.',
        ],
        codeSnippet: `apiVersion: argoproj.io/v1alpha1\nkind: ApplicationSet\nspec:\n  generators:\n    - clusters: { selector: { matchLabels: { env: prod } } }`,
        whatChanged: [
          'GitOps repo reconciles identical workloads into Cluster Region B',
        ],
        metrics: [
          { label: 'Config Drift', value: 'Zero (Git-driven)', tone: 'confirm' },
          { label: 'Clusters', value: '2 independent' },
          { label: 'Control Plane', value: 'Isolated per region' },
        ],
        addNodes: [
          {
            id: 'git',
            label: 'GitOps Repo',
            sublabel: 'Argo CD / Flux',
            x: 410,
            y: 235,
            shape: 'cube',
            accent: 'orchid',
            highlighted: true,
          },
          {
            id: 'cluster-b',
            label: 'Cluster Region B',
            sublabel: 'eu-west · Ready',
            x: 620,
            y: 235,
            shape: 'hex',
            accent: 'saffron',
            status: 'confirm',
            statusLabel: 'Synced',
            highlighted: true,
          },
        ],
        updateNodes: {
          'cluster-a': { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-git-a',
            from: 'git',
            to: 'cluster-a',
            label: 'sync',
            kind: 'control',
          },
          {
            id: 'e-git-b',
            from: 'git',
            to: 'cluster-b',
            label: 'sync',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'dr-3-active-active',
        shortLabel: 'Active-Active',
        category: 'Flow',
        title: 'Global LB Splits Traffic by Proximity Across Both Healthy Clusters',
        paragraphs: [
          'Instead of letting Region B sit idle (and risk hidden bugs when failover day arrives), Active-Active routing sends Americas users to Region A and European users to Region B continuously.',
          'Both clusters stay continuously exercised in production, slashing tail latency for global users while proving failover readiness every second.',
        ],
        whatChanged: [
          'Global Edge LB shifts from 100/0 to 50/50 Geo-proximity traffic across Region A and Region B',
        ],
        metrics: [
          { label: 'Routing Policy', value: 'Geo-Proximity' },
          { label: 'Traffic Split', value: '50% A / 50% B', tone: 'confirm' },
          { label: 'User Latency', value: '-48% global p95', tone: 'confirm' },
        ],
        updateNodes: {
          git: { highlighted: false },
          glb: { highlighted: true },
          'cluster-a': { statusLabel: '50% Traffic' },
          'cluster-b': { statusLabel: '50% Traffic' },
        },
        updateEdges: {
          'e-glb-a': { label: '50% US traffic' },
        },
        addEdges: [
          {
            id: 'e-glb-b',
            from: 'glb',
            to: 'cluster-b',
            label: '50% EU traffic',
            kind: 'data',
            animated: true,
          },
        ],
        completedObjectives: [3],
      },
      {
        id: 'dr-4-replication',
        shortLabel: 'State & RPO',
        category: 'Internals',
        title: 'Cross-Region DB Replication & Velero Snapshots Define Your RPO',
        paragraphs: [
          'Stateless Pods fail over in seconds; stateful data is the hard part. The database streams WAL logs asynchronously to a cross-region replica (typically RPO < 5 seconds), while Velero schedules encrypted etcd + CSI volume snapshots to cross-region object storage.',
          'RPO (Recovery Point Objective) is the maximum data you can afford to lose; RTO (Recovery Time Objective) is how fast traffic resumes.',
        ],
        codeSnippet: `velero schedule create prod-hourly --schedule="0 * * * *" --include-namespaces prod --snapshot-volumes`,
        whatChanged: [
          'Cross-region DB Replica (B) streams continuous WAL replication from Primary DB (A)',
        ],
        metrics: [
          { label: 'Replication', value: 'Async WAL stream' },
          { label: 'Target RPO', value: '< 5 seconds', tone: 'confirm' },
          { label: 'Backups', value: 'Velero + Object Store' },
        ],
        addNodes: [
          {
            id: 'db-b',
            label: 'Replica DB (B)',
            sublabel: 'Async WAL Replica',
            x: 620,
            y: 355,
            shape: 'storage',
            accent: 'tangerine',
            highlighted: true,
          },
        ],
        updateNodes: {
          glb: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-db-rep',
            from: 'db-a',
            to: 'db-b',
            label: 'async WAL sync (<2s)',
            kind: 'dashed',
            animated: true,
          },
          {
            id: 'e-b-dbb',
            from: 'cluster-b',
            to: 'db-b',
            label: 'local reads',
            kind: 'data',
          },
        ],
        completedObjectives: [2],
      },
      {
        id: 'dr-5-outage',
        shortLabel: 'Region A Outage',
        category: 'Failure',
        title: 'Region A Fails Health Probes — Global Edge Evicts Region Automatically',
        paragraphs: [
          'A regional fiber cut isolates Region A. Within 3 consecutive failed HTTPS health probes (~15 seconds), the Global Edge LB marks Cluster Region A unhealthy and stops routing any new connections to it.',
          'Because Region B already runs live code and holds a warm database replica, users do not wait for cold Terraform provisioning.',
        ],
        whatChanged: [
          'Cluster Region A fails global health checks; Global Edge LB cuts Region A edge',
        ],
        metrics: [
          { label: 'Region A', value: 'UNHEALTHY', tone: 'alert' },
          { label: 'Detection Time', value: '15 seconds' },
          { label: 'Failover Mode', value: 'Automatic DNS/Anycast' },
        ],
        updateNodes: {
          'cluster-a': {
            accent: 'alert',
            status: 'alert',
            statusLabel: 'Region Down',
            dimmed: true,
          },
          'db-a': { accent: 'alert', status: 'alert', statusLabel: 'Unreachable', dimmed: true },
          'db-b': { highlighted: false },
          glb: { highlighted: true },
        },
        updateEdges: {
          'e-glb-a': { kind: 'alert', label: 'evicted (0%)', animated: false },
          'e-db-rep': { kind: 'alert', label: 'link lost', animated: false },
        },
        completedObjectives: [3],
      },
      {
        id: 'dr-6-failover',
        shortLabel: 'Full Failover',
        category: 'Recap',
        title: 'Region B Promotes DB Primary & HPA Scales to Absorb 100% Load',
        paragraphs: [
          'Global Edge LB shifts 100% of worldwide traffic to Cluster Region B. Replica DB (B) promotes to read/write Primary, while HPA + Cluster Autoscaler double the Pod count in Region B to handle the extra load cleanly.',
          'Total RTO stays under 60 seconds with near-zero manual intervention — and regular quarterly game-days verify the failover path stays sharp.',
        ],
        keyIdea:
          'Untested disaster recovery is wishful thinking: Active-Active routing + automated failover drills make region survival routine.',
        whatChanged: [
          'Region B scales to 12 Pods serving 100% traffic; DB (B) promoted to Primary R/W',
        ],
        metrics: [
          { label: 'Region B Load', value: '100% (12 Pods)', tone: 'confirm' },
          { label: 'DB (B) Role', value: 'Promoted Primary', tone: 'confirm' },
          { label: 'Achieved RTO', value: '45 seconds', tone: 'confirm' },
        ],
        updateNodes: {
          glb: { highlighted: false },
          'cluster-b': {
            sublabel: 'eu-west · 12 Pods (HPA)',
            status: 'confirm',
            statusLabel: '100% Traffic',
            highlighted: true,
          },
          'db-b': {
            label: 'Primary DB (B)',
            sublabel: 'Promoted R/W',
            status: 'confirm',
            statusLabel: 'Primary',
            highlighted: true,
          },
        },
        updateEdges: {
          'e-glb-b': { label: '100% global traffic', kind: 'confirm', animated: true },
          'e-b-dbb': { label: 'R/W SQL', kind: 'confirm', animated: true },
        },
        completedObjectives: [0, 1, 2, 3],
        runtimeOverrides: {
          eks: {
            runtimeNote:
              'AWS EKS pairs Route 53 ARC / Global Accelerator with Aurora Global Database for sub-minute cross-region promotion.',
          },
          aks: {
            runtimeNote:
              'Azure AKS pairs Azure Front Door and Azure Kubernetes Fleet Manager with Cosmos DB or PostgreSQL Flexible Server geo-replication.',
          },
        },
      },
    ]),
  },

  // =========================================================================
  // MODULE 14 · LESSON 3: Kubernetes FinOps, Bin-Packing & Capacity Rightsizing
  // =========================================================================
  {
    id: 'finops-capacity-rightsizing',
    moduleId: 'mod-prod-sre',
    orderInModule: 3,
    title: 'FinOps, Bin-Packing & Capacity Rightsizing',
    subtitle:
      'Eliminate idle cloud waste with VPA recommendations, dense bin-packing, Spot pools, PDBs, and node consolidation',
    durationMin: 9,
    level: 'Advanced',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'eks',
    supportedPlatforms: ['eks', 'aks', 'k8s', 'k3s'],
    objectives: [
      'Spot why the Kubernetes scheduler reserves CPU/Memory based on requests — not actual utilization',
      'Use Vertical Pod Autoscaler (VPA) in recommendation mode to rightsize bloated requests safely',
      'Combine Spot/Preemptible worker pools with PodDisruptionBudgets to cut compute bills 50–70%',
      'Automate empty/underutilized node consolidation with Karpenter or Cluster Autoscaler',
    ],
    steps: buildLinearSteps([
      {
        id: 'fin-1-waste',
        shortLabel: 'Over-Requested',
        category: 'Problem',
        title: 'Bloated Requests Strand 75% of Your Node Capacity Idle',
        paragraphs: [
          'The Kubernetes scheduler places Pods using spec.containers[].resources.requests — never real-time CPU usage. If a developer copies "requests: cpu: 2000m" for a service that peaks at 300m, each 4-vCPU worker node can only fit 2 Pods.',
          'You end up paying for 3 full worker nodes while cluster CPU utilization hovers at 18%.',
        ],
        codeSnippet: `resources:\n  requests:\n    cpu: "2000m"      # Actual P95 usage is only 300m!\n    memory: "2Gi"     # Actual P95 usage is 420Mi`,
        keyIdea:
          'You pay cloud providers for requested capacity reserved on nodes, not actual CPU cycles burned.',
        whatChanged: [
          '3 worker nodes run at only 18% actual CPU utilization because requests are 6× too large',
        ],
        metrics: [
          { label: 'Active Nodes', value: '3 × m6i.xlarge' },
          { label: 'Actual CPU', value: '18% utilized', tone: 'alert' },
          { label: 'Monthly Waste', value: '~$380 / svc', tone: 'alert' },
        ],
        addNodes: [
          {
            id: 'node-1',
            label: 'Worker Node 1',
            sublabel: '2 Pods · 18% real CPU',
            x: 165,
            y: 250,
            shape: 'platform',
            accent: 'marigold',
            loadPercent: 18,
            status: 'alert',
            statusLabel: '82% Idle',
          },
          {
            id: 'node-2',
            label: 'Worker Node 2',
            sublabel: '2 Pods · 16% real CPU',
            x: 410,
            y: 250,
            shape: 'platform',
            accent: 'marigold',
            loadPercent: 16,
            status: 'alert',
            statusLabel: '84% Idle',
          },
          {
            id: 'node-3',
            label: 'Worker Node 3',
            sublabel: '2 Pods · 20% real CPU',
            x: 655,
            y: 250,
            shape: 'platform',
            accent: 'marigold',
            loadPercent: 20,
            status: 'alert',
            statusLabel: '80% Idle',
          },
        ],
        addEdges: [],
        completedObjectives: [0],
      },
      {
        id: 'fin-2-vpa',
        shortLabel: 'VPA Profiler',
        category: 'Mechanism',
        title: 'VPA Recommender Profiles Historical P95 Usage Safely',
        paragraphs: [
          'Running Vertical Pod Autoscaler with updateMode: "Off" watches Prometheus/Metrics Server history without restarting Pods. It outputs exact LowerBound, Target (P95), and UpperBound CPU & Memory recommendations.',
          'Teams review VPA targets in pull requests (or apply them via Goldilocks/Kubecost) so rightsizing stays Git-reviewed and predictable.',
        ],
        codeSnippet: `kubectl describe vpa api-vpa\n# Target:  cpu: 350m, memory: 512Mi  (down from 2000m / 2Gi)`,
        whatChanged: [
          'VPA Recommender profiles all 3 nodes and computes exact 350m / 512Mi target requests',
        ],
        metrics: [
          { label: 'VPA Mode', value: 'updateMode: Off' },
          { label: 'Recommended CPU', value: '350m (-82%)', tone: 'confirm' },
          { label: 'Recommended Mem', value: '512Mi (-75%)', tone: 'confirm' },
        ],
        addNodes: [
          {
            id: 'vpa',
            label: 'VPA Recommender',
            sublabel: 'P95 Usage Profiler',
            x: 410,
            y: 90,
            shape: 'hex',
            accent: 'plum',
            callout: 'Target: 350m / 512Mi',
            highlighted: true,
          },
        ],
        addEdges: [
          { id: 'e-vpa-1', from: 'vpa', to: 'node-1', kind: 'dashed', animated: true },
          { id: 'e-vpa-2', from: 'vpa', to: 'node-2', label: 'sample P95', kind: 'dashed', animated: true },
          { id: 'e-vpa-3', from: 'vpa', to: 'node-3', kind: 'dashed', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'fin-3-binpack',
        shortLabel: 'Dense Bin-Pack',
        category: 'Flow',
        title: 'Rightsized Requests Pack All 6 Pods Onto One Efficient Node',
        paragraphs: [
          'Once requests drop from 2000m to 350m, all 6 Pods comfortably schedule onto Worker Node 1 with healthy headroom (~62% utilization), leaving Worker Nodes 2 and 3 completely empty.',
          'Remember: set memory limit = memory request for Guaranteed/predictable QoS, and consider omitting hard CPU limits on latency-sensitive services to avoid unnecessary CFS bandwidth throttling.',
        ],
        whatChanged: [
          'All 6 rightsized Pods bin-pack onto Node 1 (62% CPU); Nodes 2 & 3 become empty',
        ],
        metrics: [
          { label: 'Node 1 Load', value: '62% (6 Pods)', tone: 'confirm' },
          { label: 'Empty Nodes', value: '2 ready to reclaim', tone: 'accent' },
          { label: 'CFS Throttling', value: '0%', tone: 'confirm' },
        ],
        updateNodes: {
          vpa: { highlighted: false },
          'node-1': {
            sublabel: '6 Pods · 62% real CPU',
            loadPercent: 62,
            accent: 'confirm',
            status: 'confirm',
            statusLabel: 'Bin-Packed',
            highlighted: true,
          },
          'node-2': {
            sublabel: '0 Pods · Empty',
            loadPercent: 3,
            status: undefined,
            statusLabel: undefined,
            dimmed: true,
          },
          'node-3': {
            sublabel: '0 Pods · Empty',
            loadPercent: 3,
            status: undefined,
            statusLabel: undefined,
            dimmed: true,
          },
        },
        completedObjectives: [1],
      },
      {
        id: 'fin-4-consolidate',
        shortLabel: 'Consolidate',
        category: 'Mechanism',
        title: 'Karpenter / Cluster Autoscaler Terminates Empty Nodes Automatically',
        paragraphs: [
          'Empty nodes still burn hourly cloud bills until the autoscaler deletes them. Karpenter or Cluster Autoscaler detects Nodes 2 and 3 have zero non-DaemonSet Pods, cordons them, and terminates the underlying EC2/Azure VMs within minutes.',
          'Node consolidation can even replace a half-empty large VM with a cheaper, right-sized instance type seamlessly.',
        ],
        codeSnippet: `spec:\n  disruption:\n    consolidationPolicy: WhenEmptyOrUnderutilized\n    consolidateAfter: 30s`,
        whatChanged: [
          'Node Consolidator terminates empty Worker Nodes 2 & 3 — cutting node bill by 66%',
        ],
        metrics: [
          { label: 'Nodes Running', value: '3 → 1 node', tone: 'confirm' },
          { label: 'Immediate Savings', value: '-66% compute', tone: 'confirm' },
          { label: 'Disruption', value: 'Zero dropped reqs' },
        ],
        removeNodeIds: ['node-2', 'node-3'],
        addNodes: [
          {
            id: 'karpenter',
            label: 'Node Consolidator',
            sublabel: 'Karpenter / CA',
            x: 410,
            y: 355,
            shape: 'cube',
            accent: 'tangerine',
            callout: 'Reclaimed 2 VMs',
            highlighted: true,
          },
        ],
        updateNodes: {
          'node-1': { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-karp-n1',
            from: 'karpenter',
            to: 'node-1',
            label: 'rightsize VM',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [3],
      },
      {
        id: 'fin-5-spot',
        shortLabel: 'Spot + PDB',
        category: 'Flow',
        title: 'Spot/Preemptible Pools + PodDisruptionBudgets Cut Cost Another 60%',
        paragraphs: [
          'For stateless workloads, pairing a baseline On-Demand node with a Spot/Preemptible NodePool cuts per-hour VM costs by 60–75%. When the cloud sends a 2-minute Spot interruption notice, the node termination handler cordons and drains Pods gracefully.',
          'A PodDisruptionBudget (minAvailable: 80%) and TopologySpreadConstraints guarantee Spot interruptions never take down the whole service.',
        ],
        codeSnippet: `apiVersion: policy/v1\nkind: PodDisruptionBudget\nspec:\n  minAvailable: 80%\n  selector: { matchLabels: { app: checkout } }`,
        whatChanged: [
          'Spot NodePool joins alongside On-Demand baseline, guarded by PodDisruptionBudget',
        ],
        metrics: [
          { label: 'Spot Discount', value: '~68% off On-Demand', tone: 'confirm' },
          { label: 'PDB Guard', value: 'minAvailable: 80%' },
          { label: 'Drain Window', value: '120s graceful' },
        ],
        addNodes: [
          {
            id: 'spot-node',
            label: 'Spot Worker Pool',
            sublabel: 'Preemptible · -68% cost',
            x: 645,
            y: 250,
            shape: 'platform',
            accent: 'orchid',
            loadPercent: 68,
            status: 'confirm',
            statusLabel: 'PDB Protected',
            highlighted: true,
          },
        ],
        updateNodes: {
          karpenter: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-karp-spot',
            from: 'karpenter',
            to: 'spot-node',
            label: 'diversified Spot',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [2],
      },
      {
        id: 'fin-6-chargeback',
        shortLabel: 'FinOps Loop',
        category: 'Recap',
        title: 'OpenCost Namespace Attribution Keeps Efficiency Permanent',
        paragraphs: [
          'Rightsizing once is not enough — new features gradually re-inflate requests. OpenCost combines Prometheus CPU/RAM usage with cloud billing APIs to attribute exact hourly dollar cost per Namespace, Deployment, and team label.',
          'Engineering teams see cost alongside latency right on their service dashboards, closing the FinOps feedback loop.',
        ],
        keyIdea:
          'Great Kubernetes FinOps = Rightsized Requests (VPA) + Automated Consolidation (Karpenter) + Spot Diversity (PDB) + Team Cost Visibility (OpenCost).',
        whatChanged: [
          'OpenCost dashboard tracks live cost-per-namespace across On-Demand and Spot pools',
        ],
        metrics: [
          { label: 'Total Reduction', value: '-74% cloud bill', tone: 'confirm' },
          { label: 'Cluster Density', value: '65% real CPU', tone: 'confirm' },
          { label: 'Visibility', value: 'OpenCost / ns' },
        ],
        addNodes: [
          {
            id: 'opencost',
            label: 'OpenCost',
            sublabel: 'Per-Namespace FinOps',
            x: 645,
            y: 90,
            shape: 'hex',
            accent: 'saffron',
            status: 'confirm',
            statusLabel: '-74% Spend',
            highlighted: true,
          },
        ],
        updateNodes: {
          'spot-node': { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-oc-vpa',
            from: 'opencost',
            to: 'vpa',
            label: 'efficiency score',
            kind: 'confirm',
          },
          {
            id: 'e-oc-spot',
            from: 'opencost',
            to: 'spot-node',
            label: 'spot $/hr',
            kind: 'dashed',
            animated: true,
          },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  // =========================================================================
  // MODULE 14 · LESSON 4: End-to-End Production Architecture (Kernel to Edge)
  // =========================================================================
  {
    id: 'production-readiness-architecture',
    moduleId: 'mod-prod-sre',
    orderInModule: 4,
    title: 'End-to-End Production Architecture: Kernel to Global Edge',
    subtitle:
      'Trace one live HTTPS request across every layer you mastered: Anycast LB → Gateway → eBPF CNI → Linux Kernel → Storage & Security',
    durationMin: 12,
    level: 'Advanced',
    examTag: 'CKA + CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s', 'kind'],
    objectives: [
      'Connect every curriculum phase into one unified mental model from Global Load Balancer down to Linux syscalls',
      'Trace exact packet, TLS, scheduling, isolation, storage, and security enforcement boundaries for a single request',
      'Identify the 6 non-negotiable production readiness gates before shipping a cluster to real customers',
    ],
    steps: buildLinearSteps([
      {
        id: 'arch-1-edge',
        shortLabel: 'Global Edge',
        category: 'Flow',
        title: 'Layer 1–2: Client → Anycast L4/L7 Load Balancer & Rate Limiting',
        paragraphs: [
          'A customer taps "Checkout". DNS resolves to a Global Anycast IP, TCP + TLS 1.3 handshake terminates at the nearest edge POP, and the L7 Load Balancer enforces token-bucket rate limits and WAF rules before forwarding over a pooled connection.',
          'Unhealthy regions are skipped automatically via active health checks.',
        ],
        whatChanged: [
          'HTTPS request enters Global Edge LB (TLS 1.3 + Rate Limiter + Active Health Probes)',
        ],
        metrics: [
          { label: 'TLS Handshake', value: 'TLS 1.3 (1-RTT)' },
          { label: 'Edge Protection', value: 'WAF + Rate Limit' },
          { label: 'Phase Link', value: 'Phase 2 · Load Balancing' },
        ],
        addNodes: [
          {
            id: 'client',
            label: 'Global Client',
            sublabel: 'HTTPS / HTTP3',
            x: 100,
            y: 105,
            shape: 'cloud',
            accent: 'cream',
          },
          {
            id: 'edge-lb',
            label: 'L4/L7 Edge LB',
            sublabel: 'TLS 1.3 + Rate Limit',
            x: 300,
            y: 105,
            shape: 'hex',
            accent: 'plum',
            status: 'confirm',
            statusLabel: 'Healthy POP',
            highlighted: true,
          },
        ],
        addEdges: [
          {
            id: 'e-c-lb',
            from: 'client',
            to: 'edge-lb',
            label: 'TLS 1.3',
            kind: 'data',
            animated: true,
          },
        ],
        completedObjectives: [0],
      },
      {
        id: 'arch-2-gateway-cni',
        shortLabel: 'Gateway + CNI',
        category: 'Flow',
        title: 'Layer 3: Gateway API & eBPF CNI Route Straight to Ready Pod IP',
        paragraphs: [
          'Inside the cluster, the Gateway API controller matches hostname and path /checkout, checks Cilium NetworkPolicy (L3–L7 allowlist), and uses an eBPF socket map to jump straight into the Ready Pod network namespace — bypassing legacy O(N) iptables chains.',
          'CoreDNS resolves internal service names in microseconds via node-local-dns cache.',
        ],
        whatChanged: [
          'Gateway API + eBPF CNI routes packet directly into Ready Pod netns',
        ],
        metrics: [
          { label: 'Ingress Spec', value: 'Gateway API' },
          { label: 'Dataplane', value: 'eBPF / EndpointSlice' },
          { label: 'Phase Link', value: 'Phase 1 & 4 · Networking' },
        ],
        addNodes: [
          {
            id: 'gw-cni',
            label: 'Gateway + eBPF',
            sublabel: 'NetPolicy + Direct Route',
            x: 505,
            y: 105,
            shape: 'hex',
            accent: 'tangerine',
            highlighted: true,
          },
        ],
        updateNodes: {
          'edge-lb': { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-lb-gw',
            from: 'edge-lb',
            to: 'gw-cni',
            label: 'mTLS forward',
            kind: 'data',
            animated: true,
          },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'arch-3-kernel',
        shortLabel: 'Container + Kernel',
        category: 'Internals',
        title: 'Layer 4: OCI Container Runs Inside Hardened Linux Kernel Boundaries',
        paragraphs: [
          'The checkout container executes as a non-root UID on a read-only OverlayFS root filesystem. Linux Namespaces isolate its PID, mount, and network views, cgroups v2 enforce memory limits, and Seccomp drops unnecessary syscalls.',
          'Its image digest was verified via Cosign signature at admission time before containerd ever unpacked a single layer.',
        ],
        whatChanged: [
          'Checkout Pod executes inside PID/NET namespaces, cgroups v2, Seccomp, and non-root UID',
        ],
        metrics: [
          { label: 'Isolation', value: 'NS + cgroups v2' },
          { label: 'Syscall Filter', value: 'Seccomp + Non-Root', tone: 'confirm' },
          { label: 'Phase Link', value: 'Phase 1 & 3 · Linux & OCI' },
        ],
        addNodes: [
          {
            id: 'pod-kernel',
            label: 'Checkout Pod',
            sublabel: 'NS · cgroups · Seccomp',
            x: 710,
            y: 105,
            shape: 'pod',
            accent: 'marigold',
            status: 'confirm',
            statusLabel: 'Signed & Hardened',
            highlighted: true,
          },
        ],
        updateNodes: {
          'gw-cni': { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-gw-pod',
            from: 'gw-cni',
            to: 'pod-kernel',
            label: 'veth / eBPF',
            kind: 'data',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'arch-4-storage',
        shortLabel: 'CSI & Secrets',
        category: 'Mechanism',
        title: 'Layer 5: Ephemeral Secrets & Encrypted CSI Persistent Storage',
        paragraphs: [
          'The Pod authenticates to the database using short-lived Workload Identity tokens and reads encrypted credentials from a tmpfs CSI volume (never baked into container images).',
          'Committed transactions persist to an encrypted CSI StorageClass volume with automated snapshots replicated out-of-region.',
        ],
        whatChanged: [
          'Pod commits transactional state via encrypted CSI volume and short-lived Workload Identity',
        ],
        metrics: [
          { label: 'Secrets', value: 'tmpfs CSI / KMS' },
          { label: 'Persistence', value: 'Encrypted CSI + Snap' },
          { label: 'Auth', value: 'Short-lived OIDC JWT', tone: 'confirm' },
        ],
        addNodes: [
          {
            id: 'csi-db',
            label: 'Encrypted CSI & DB',
            sublabel: 'KMS + Snapshots',
            x: 710,
            y: 330,
            shape: 'storage',
            accent: 'saffron',
            highlighted: true,
          },
        ],
        updateNodes: {
          'pod-kernel': { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-pod-csi',
            from: 'pod-kernel',
            to: 'csi-db',
            label: 'TLS + OIDC auth',
            kind: 'data',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'arch-5-control-sec',
        shortLabel: 'Control & Security',
        category: 'Mechanism',
        title: 'Layer 6: Control Plane Reconciliation, Falco Runtime Guard & Telemetry',
        paragraphs: [
          'Continuously in the background, the Kubernetes Control Plane (etcd + HPA + PDB) maintains desired replicas across zones, Falco eBPF probes monitor kernel syscalls for runtime anomalies, and OpenTelemetry + Prometheus stream real-time SLO telemetry.',
          'Every change flows through GitOps with automated Cosign verification and progressive canary rollouts.',
        ],
        whatChanged: [
          'Control Plane (etcd + HPA), Falco eBPF Guard, and OTel/SLO Observability surround the stack',
        ],
        metrics: [
          { label: 'Runtime Guard', value: 'Falco eBPF active', tone: 'confirm' },
          { label: 'Reconciliation', value: 'GitOps + HPA + PDB' },
          { label: 'Phase Link', value: 'Phase 5 · CKS & SRE' },
        ],
        addNodes: [
          {
            id: 'ctrl-plane',
            label: 'Control Plane + GitOps',
            sublabel: 'etcd · HPA · Admission',
            x: 185,
            y: 330,
            shape: 'tower',
            accent: 'orchid',
            highlighted: true,
          },
          {
            id: 'obs-sec',
            label: 'Falco + OTel + SLOs',
            sublabel: 'eBPF Audit & Telemetry',
            x: 455,
            y: 330,
            shape: 'platform',
            accent: 'confirm',
            status: 'confirm',
            statusLabel: 'All Gates Green',
            highlighted: true,
          },
        ],
        updateNodes: {
          'csi-db': { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-ctrl-pod',
            from: 'ctrl-plane',
            to: 'gw-cni',
            label: 'reconcile + PSA',
            kind: 'control',
            animated: true,
          },
          {
            id: 'e-pod-obs',
            from: 'pod-kernel',
            to: 'obs-sec',
            label: 'OTel + Falco',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [2],
      },
      {
        id: 'arch-6-mastery',
        shortLabel: 'Full-Stack Mastery',
        category: 'Recap',
        title: 'You Completed All 60 InfraAtlas Lessons — From Linux Kernel to Global K8s!',
        paragraphs: [
          'Every single box on this diagram is no longer a black box. You can trace a packet from TCP handshake and iptables/eBPF, through L4/L7 Load Balancing algorithms, into Linux namespaces and OCI runtimes, across the Kubernetes Control Plane, CKA scheduling, CKS hardening, and Production SRE.',
          'Jump into the Interactive Labs anytime to test live cluster reconciliation and Load Balancer algorithms, or use the Cheatsheets & Scenario Practice to stay interview- and exam-ready.',
        ],
        keyIdea:
          'Production infrastructure is one continuous chain: Linux Kernel → Networking → Load Balancing → Containers → Kubernetes → Security & SRE.',
        whatChanged: [
          'All 6 production readiness gates verified across every layer of the stack',
        ],
        metrics: [
          { label: 'Curriculum', value: '60 / 60 Lessons', tone: 'confirm' },
          { label: 'Readiness', value: 'Production Grade', tone: 'confirm' },
          { label: 'Stack Scope', value: 'Linux → Global K8s', tone: 'accent' },
        ],
        updateNodes: {
          'edge-lb': { highlighted: true },
          'gw-cni': { highlighted: true },
          'pod-kernel': { highlighted: true },
          'csi-db': { highlighted: true },
          'ctrl-plane': { highlighted: true },
          'obs-sec': { highlighted: true },
        },
        completedObjectives: [0, 1, 2],
        runtimeOverrides: {
          eks: {
            runtimeNote:
              'AWS EKS production blueprint: Global Accelerator/ALB → Gateway API/Cilium → Karpenter Spot/On-Demand → KMS CSI Secrets → ADOT/AMP.',
          },
          aks: {
            runtimeNote:
              'Azure AKS production blueprint: Azure Front Door/AppGW → Cilium Azure CNI → Workload Identity + Key Vault CSI → Azure Monitor Prometheus.',
          },
          k3s: {
            runtimeNote:
              'Edge K3s production blueprint: Keepalived/MetalLB → Traefik/Cilium → Embedded etcd HA → Local-path/Longhorn CSI → Grafana Alloy.',
          },
          kind: {
            runtimeNote:
              'Use kind locally to mirror this entire architecture (Cilium, Gateway API, Argo CD, Prometheus, Falco) in CI before promoting to cloud clusters.',
          },
        },
      },
    ]),
  },
];
