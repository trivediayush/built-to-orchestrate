import type { Lesson } from '../types/course';
import { buildLinearSteps } from '../logic/linearScene';

export const LESSONS_LOAD_BALANCING: Lesson[] = [
  /* =========================================================================
     MODULE 03: LOAD BALANCING & TRAFFIC ENGINEERING (6 Lessons)
     ========================================================================= */
  {
    id: 'lb-fundamentals-l4-l7',
    moduleId: 'mod-load-balancing',
    orderInModule: 1,
    title: 'How Load Balancing Works: Reverse Proxy, L4 TCP vs L7 HTTP',
    subtitle: 'Understand what happens inside a Load Balancer when thousands of clients hit one IP — and exact mechanics of L4 Transport vs L7 Application load balancing.',
    durationMin: 11,
    level: 'Beginner',
    examTag: 'Load Balancing',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Why a Load Balancer sits as a single stable Virtual IP (VIP) reverse proxy hiding backend server churn',
      'How L4 (TCP/UDP) Load Balancers route packets by IP + Port without decrypting TLS (ultra-fast, 10M+ RPS)',
      'How L7 (HTTP/gRPC) Load Balancers terminate TLS to inspect URLs (/api vs /static), headers, and cookies',
      'Why HTTP/2 and gRPC streams REQUIRE L7 Load Balancing instead of L4 TCP balancing',
    ],
    steps: buildLinearSteps([
      {
        id: 'lb1-1',
        shortLabel: 'Single Server Limit',
        category: 'Problem',
        title: 'One backend server hits 100% CPU — and becomes a Single Point of Failure!',
        paragraphs: [
          'When clients connect directly to `Server 1 (10.0.1.11)`, two fatal things happen: (1) traffic spikes saturate `Server 1`’s CPU and sockets, and (2) if `Server 1` reboots for a patch, 100% of users see `Connection Refused`!',
        ],
        keyIdea: 'A Load Balancer decouples the client-facing Virtual IP (VIP) from your backend fleet — giving you horizontal scaling, zero-downtime deploys, and automatic failover.',
        metrics: [
          { label: 'Backends', value: '1 Server (SPOF!)', tone: 'alert' },
          { label: 'Load', value: '98% Saturated', tone: 'alert' },
          { label: 'Failover', value: 'None' },
        ],
        addNodes: [
          { id: 'cli', label: 'Clients (10k RPS)', sublabel: 'Browsers & Mobile Apps', x: 105, y: 235, shape: 'cloud', accent: 'cream', highlighted: true },
          { id: 's1', label: 'Server 1', sublabel: '10.0.1.11 · 98% CPU!', x: 640, y: 110, shape: 'pod', accent: 'alert', loadPercent: 98, status: 'alert', statusLabel: 'Overloaded!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-s1', from: 'cli', to: 's1', label: '10k RPS direct!', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lb1-2',
        shortLabel: 'Insert Reverse Proxy',
        category: 'Mechanism',
        title: 'Insert a Load Balancer VIP in front of Server 1, Server 2 & Server 3',
        paragraphs: [
          'Clients now connect strictly to ONE stable **Load Balancer VIP** (`203.0.113.50:443`). The Load Balancer acts as a **Reverse Proxy**, accepting inbound connections and distributing requests smoothly across `Server 1`, `Server 2`, and `Server 3` — cooling every server down to `33%`!',
        ],
        whatChanged: ['Load Balancer VIP inserted in front of 3 balanced backend servers'],
        removeEdgeIds: ['e-c-s1'],
        addNodes: [
          { id: 'lb', label: 'Load Balancer (VIP)', sublabel: '203.0.113.50:443', x: 355, y: 235, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Distributing 33%×3', highlighted: true },
          { id: 's2', label: 'Server 2', sublabel: '10.0.1.12 · 33% CPU', x: 705, y: 235, shape: 'pod', accent: 'tangerine', loadPercent: 33, status: 'confirm', statusLabel: '33% Load', highlighted: true },
          { id: 's3', label: 'Server 3', sublabel: '10.0.1.13 · 33% CPU', x: 640, y: 350, shape: 'pod', accent: 'saffron', loadPercent: 33, status: 'confirm', statusLabel: '33% Load', highlighted: true },
        ],
        updateNodes: {
          s1: { accent: 'marigold', sublabel: '10.0.1.11 · 33% CPU', loadPercent: 33, status: 'confirm', statusLabel: '33% Load' },
        },
        addEdges: [
          { id: 'e-c-lb', from: 'cli', to: 'lb', label: '10k RPS → VIP', kind: 'control', animated: true },
          { id: 'e-lb-s1', from: 'lb', to: 's1', label: '3.3k RPS', kind: 'confirm', animated: true },
          { id: 'e-lb-s2', from: 'lb', to: 's2', label: '3.3k RPS', kind: 'confirm', animated: true },
          { id: 'e-lb-s3', from: 'lb', to: 's3', label: '3.3k RPS', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Fleet Load', value: '33% Per Server', tone: 'confirm' },
          { label: 'Client Sees', value: '1 Stable VIP', tone: 'confirm' },
          { label: 'SPOF?', value: 'Eliminated!', tone: 'confirm' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lb1-3',
        shortLabel: 'L4 Transport LB',
        category: 'Internals',
        title: 'Layer 4 (TCP/UDP) LB: Routes packets by IP+Port only — ZERO TLS decryption!',
        paragraphs: [
          'An **L4 Load Balancer** (AWS NLB, Azure LB, IPVS, HAProxy TCP mode, K8s `kube-proxy`) operates strictly at TCP/UDP packet level. It NEVER inspects URLs or decrypts TLS — it simply DNATs packets (or uses **Direct Server Return / DSR**) at multi-million RPS with sub-millisecond latency!',
        ],
        updateNodes: {
          lb: { label: 'L4 LB (NLB / IPVS)', sublabel: 'Inspects IP + Port ONLY · No TLS', highlighted: true },
        },
        metrics: [
          { label: 'L4 Sees', value: 'Src/Dst IP + Port Only', tone: 'accent' },
          { label: 'TLS Decrypted?', value: 'No (End-to-End Pass)', tone: 'confirm' },
          { label: 'Latency', value: '< 0.2 ms (Fastest!)', tone: 'confirm' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'lb1-4',
        shortLabel: 'L7 Application LB',
        category: 'Mechanism',
        title: 'Layer 7 (HTTP/gRPC) LB: Terminates TLS & routes smartly by Path, Host & Headers!',
        paragraphs: [
          'An **L7 Load Balancer** (NGINX, Envoy, AWS ALB, K8s Ingress/Gateway API) terminates the client TLS connection, parses full HTTP/gRPC requests, and routes `/api/*` → Server 1, `/checkout/*` → Server 2, and `/media/*` → Server 3 — plus injects headers, compresses responses, and enforces WAF rules!',
        ],
        codeSnippet: '# L7 NGINX / Envoy Routing:\nlocation /api      { proxy_pass http://api_pool; }\nlocation /checkout { proxy_pass http://checkout_pool; }',
        updateNodes: {
          lb: { label: 'L7 LB (Envoy / NGINX)', sublabel: 'Terminates TLS · Routes URL/Host', accent: 'orchid', statusLabel: 'Smart L7 Proxy', highlighted: true },
        },
        updateEdges: {
          'e-lb-s1': { label: 'GET /api' },
          'e-lb-s2': { label: 'POST /pay' },
          'e-lb-s3': { label: 'GET /static' },
        },
        metrics: [
          { label: 'L7 Sees', value: 'URL, Host, Cookie, JWT', tone: 'accent' },
          { label: 'TCP Sockets', value: '2 Separate (Front+Back)' },
          { label: 'Examples', value: 'Envoy, NGINX, ALB, HAProxy' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'lb1-5',
        shortLabel: 'gRPC / HTTP/2 Trap',
        category: 'Problem',
        title: 'Real-World Architecture Trap: Why L4 Load Balancers FAIL to balance gRPC!',
        paragraphs: [
          'Remember Lesson 07: **gRPC / HTTP/2** multiplexes 10,000 requests over ONE single persistent TCP connection! An **L4** LB (including Kubernetes `ClusterIP`!) pins that entire TCP connection to ONE Pod forever! You MUST use an **L7** proxy (Envoy / Linkerd / Gateway API) to split individual gRPC streams across all 3 Pods!',
        ],
        updateNodes: {
          lb: { statusLabel: 'Splits HTTP/2 Streams!', highlighted: true },
        },
        metrics: [
          { label: 'L4 on gRPC', value: '100% Pins to 1 Pod!', tone: 'alert' },
          { label: 'L7 on gRPC', value: 'Balances Every RPC!', tone: 'confirm' },
          { label: 'Fix in K8s', value: 'Envoy / Gateway / Mesh' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'lb1-6',
        shortLabel: 'L4 + L7 Together',
        category: 'Recap',
        title: 'Production Pattern: Pair L4 at the outer edge → L7 Envoy/Ingress fleet behind it!',
        paragraphs: [
          'Large architectures combine BOTH: an ultra-fast **L4 NLB/Anycast** spreads raw TCP connections across a scalable fleet of **L7 NGINX/Envoy** proxies, which then route HTTP/gRPC cleanly to your backend containers!',
        ],
        updateNodes: {
          lb: { highlighted: true },
          s1: { highlighted: true },
          s2: { highlighted: true },
          s3: { highlighted: true },
        },
        metrics: [
          { label: 'Outer Edge', value: 'L4 (Raw Speed)', tone: 'confirm' },
          { label: 'App Routing', value: 'L7 (Smart HTTP/gRPC)', tone: 'confirm' },
          { label: 'Next Lesson', value: 'Balancing Algorithms' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'lb-algorithms-internals',
    moduleId: 'mod-load-balancing',
    orderInModule: 2,
    title: 'Load Balancing Algorithms: Round Robin, Weighted, Least-Conn & Consistent Hashing',
    subtitle: 'See exactly how a Load Balancer picks the next server for every request — and when Round Robin breaks down compared to Least-Connections, Power-of-Two-Choices, and Hash Rings.',
    durationMin: 12,
    level: 'Beginner',
    examTag: 'Load Balancing',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'How Round Robin and Weighted Round Robin distribute stateless requests across homogeneous vs heterogeneous hardware',
      'Why Least Connections (and Power of Two Choices / P2C) beats Round Robin when request durations vary wildly',
      'How Consistent Hashing maps user/shard keys onto a hash ring so adding/removing a cache server moves only 1/N keys',
      'How to test all 4 algorithms live inside InfraAtlas Cluster Lab → Load Balancer Simulator!',
    ],
    steps: buildLinearSteps([
      {
        id: 'la-1',
        shortLabel: 'Round Robin',
        category: 'Mechanism',
        title: 'Algorithm 1 (Round Robin): Rotates strictly 1 → 2 → 3 → 1 → 2 → 3',
        paragraphs: [
          '**Round Robin** keeps a single counter (`index = (index + 1) % N`). Request 1 goes to `S1`, Request 2 to `S2`, Request 3 to `S3`, Request 4 back to `S1`. Simple, O(1), and great when all servers have identical CPU and all requests take ~10 ms!',
        ],
        keyIdea: 'Round Robin assumes every server is identical AND every request costs the same work — the moment hardware sizes or query latencies vary, upgrade to Weighted or Least Connections!',
        metrics: [
          { label: 'Algorithm', value: 'Round Robin (i % N)', tone: 'accent' },
          { label: 'Cost', value: 'O(1) Stateless' },
          { label: 'Best For', value: 'Fast Uniform APIs' },
        ],
        addNodes: [
          { id: 'lb', label: 'LB Dispatch Engine', sublabel: 'Algo: Round Robin (1→2→3)', x: 165, y: 235, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Rotating 1→2→3', highlighted: true },
          { id: 's1', label: 'Server 1 (4 vCPU)', sublabel: 'Req #1, #4', x: 600, y: 95, shape: 'pod', accent: 'marigold', loadPercent: 40, status: 'confirm', statusLabel: '2 Active' },
          { id: 's2', label: 'Server 2 (4 vCPU)', sublabel: 'Req #2, #5', x: 705, y: 235, shape: 'pod', accent: 'tangerine', loadPercent: 40, status: 'confirm', statusLabel: '2 Active' },
          { id: 's3', label: 'Server 3 (4 vCPU)', sublabel: 'Req #3, #6', x: 600, y: 350, shape: 'pod', accent: 'saffron', loadPercent: 40, status: 'confirm', statusLabel: '2 Active' },
        ],
        addEdges: [
          { id: 'e-1', from: 'lb', to: 's1', label: '#1, #4', kind: 'confirm', animated: true },
          { id: 'e-2', from: 'lb', to: 's2', label: '#2, #5', kind: 'confirm', animated: true },
          { id: 'e-3', from: 'lb', to: 's3', label: '#3, #6', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'la-2',
        shortLabel: 'Weighted RR',
        category: 'Mechanism',
        title: 'Algorithm 2 (Weighted Round Robin): Bigger server (weight: 3) takes 60% of traffic!',
        paragraphs: [
          'What if `Server 1` is a beefy 16-vCPU machine while `Server 2` & `Server 3` are 4-vCPU boxes (or you are running a **10% Canary** release)? Assign **Weights (`3 : 1 : 1`)** — **Smooth Weighted Round Robin** (NGINX) interleaves traffic cleanly (`S1, S2, S1, S3, S1`) without bursting one box!',
        ],
        codeSnippet: 'upstream backend {\n  server 10.0.1.11 weight=3;  # 60% traffic\n  server 10.0.1.12 weight=1;  # 20% traffic\n  server 10.0.1.13 weight=1;  # 20% traffic\n}',
        updateNodes: {
          lb: { sublabel: 'Algo: Weighted RR (3:1:1)', statusLabel: 'Weights 3:1:1', highlighted: true },
          s1: { label: 'Server 1 (16 vCPU · w=3)', sublabel: 'Receives 60% Traffic', loadPercent: 60, highlighted: true },
          s2: { label: 'Server 2 (4 vCPU · w=1)', sublabel: 'Receives 20% Traffic', loadPercent: 20 },
          s3: { label: 'Server 3 (4 vCPU · w=1)', sublabel: 'Receives 20% Traffic', loadPercent: 20 },
        },
        updateEdges: {
          'e-1': { label: '60% (w=3)' },
          'e-2': { label: '20% (w=1)' },
          'e-3': { label: '20% (w=1)' },
        },
        metrics: [
          { label: 'Algorithm', value: 'Smooth Weighted RR', tone: 'accent' },
          { label: 'Split', value: '60% / 20% / 20%', tone: 'confirm' },
          { label: 'Bonus Use', value: 'Canary Deployments!' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'la-3',
        shortLabel: 'Least Connections',
        category: 'Mechanism',
        title: 'Algorithm 3 (Least Connections): Always pick the server with fewest in-flight requests!',
        paragraphs: [
          'Suppose `Server 1` catches three heavy 5-second PDF export queries (`18 active conns`), while `Server 3` handled fast 5ms lookups (`2 active conns`). Round Robin would blindly pile MORE work onto `Server 1`! **Least Connections** tracks live open requests and immediately steers new traffic to `Server 3 (2 conns)`!',
        ],
        whatChanged: ['Least Connections routed new requests straight to least-busy Server 3 (2 conns)'],
        updateNodes: {
          lb: { sublabel: 'Algo: Least Connections', statusLabel: 'Min Active Wins', highlighted: true },
          s1: { label: 'Server 1', sublabel: '18 slow PDF queries!', loadPercent: 90, status: 'alert', statusLabel: '18 Active (Busy)' },
          s2: { label: 'Server 2', sublabel: '9 active requests', loadPercent: 45, status: 'confirm', statusLabel: '9 Active' },
          s3: { label: 'Server 3', sublabel: '2 active → PICKED!', loadPercent: 15, status: 'confirm', statusLabel: '2 Active (Winner!)', highlighted: true },
        },
        updateEdges: {
          'e-1': { label: 'skip (busy 18)', kind: 'dashed', animated: false },
          'e-2': { label: '9 open', kind: 'data' },
          'e-3': { label: 'STEER HERE (2)!', kind: 'confirm', animated: true },
        },
        metrics: [
          { label: 'Algorithm', value: 'Least Connections', tone: 'confirm' },
          { label: 'Picked', value: 'Server 3 (2 Active)', tone: 'confirm' },
          { label: 'Best For', value: 'WebSockets, DBs, Mixed Latency' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'la-4',
        shortLabel: 'Power of 2 (P2C)',
        category: 'Internals',
        title: 'Algorithm 4 (Power of Two Choices / EWMA): How Envoy & Linkerd beat herd spikes!',
        paragraphs: [
          'With 50 Load Balancers scanning 1,000 backends, pure Least Connections can cause a **thundering herd** (all 50 LBs pick the exact same quiet server simultaneously!). **Power of Two Choices (P2C)** picks 2 random backends and chooses the less busy (or lower EWMA p99 latency) one — delivering near-optimal balance in O(1) time!',
        ],
        updateNodes: {
          lb: { sublabel: 'Algo: P2C + EWMA Latency', statusLabel: 'No Thundering Herd', highlighted: true },
        },
        metrics: [
          { label: 'Used By', value: 'Envoy · NGINX · Linkerd', tone: 'accent' },
          { label: 'Complexity', value: 'O(1) (Sample 2 Random)', tone: 'confirm' },
          { label: 'EWMA Bonus', value: 'Dodges Slow Degraded Pods!' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'la-5',
        shortLabel: 'Consistent Hash',
        category: 'Mechanism',
        title: 'Algorithm 5 (Consistent Hashing): Pin user/key to the same cache node on a Hash Ring!',
        paragraphs: [
          'For in-memory caches (`Redis`, `Memcached`, CDN edges), Round Robin ruins cache hit rates (`33%` max)! **Consistent Hashing** hashes both servers (with virtual nodes) and keys (`hash(user_id)`) onto a `0..2^32` ring — so every call for `user:42` lands on the **same server**, and adding/removing a server remaps ONLY `~1/N` of keys!',
        ],
        codeSnippet: '# Consistent Hash Ring:\n# hash("user:42") → clockwise to Server 2 (99% Cache Hit Rate!)',
        updateNodes: {
          lb: { sublabel: 'Algo: Consistent Hash Ring', statusLabel: 'hash(key) → Ring', highlighted: true },
          s1: { accent: 'marigold', sublabel: 'Keys 0..120° (Warm Cache)', loadPercent: 35, status: 'confirm', statusLabel: 'Cache Hit 98%' },
          s2: { sublabel: 'Keys 120..240° (user:42)', loadPercent: 35, status: 'confirm', statusLabel: 'Hit: user:42', highlighted: true },
          s3: { sublabel: 'Keys 240..360° (Warm Cache)', loadPercent: 35, status: 'confirm', statusLabel: 'Cache Hit 98%' },
        },
        updateEdges: {
          'e-1': { label: '0..120°', kind: 'data', animated: true },
          'e-2': { label: 'hash(user:42)', kind: 'confirm', animated: true },
          'e-3': { label: '240..360°', kind: 'data', animated: true },
        },
        metrics: [
          { label: 'Cache Hit Rate', value: '33% → 98%!', tone: 'confirm' },
          { label: 'Node Added', value: 'Moves Only ~1/N Keys', tone: 'confirm' },
          { label: 'Virtual Nodes', value: 'Prevents Hotspots' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'la-6',
        shortLabel: 'Try It Live!',
        category: 'Recap',
        title: 'Decision Matrix: Pick the right algorithm & test all 4 live in Cluster Lab!',
        paragraphs: [
          'Open the **Cluster Lab** tab above and switch to **Load Balancer Simulator** to dispatch live requests across Round Robin, Weighted, Least Connections, and Consistent Hashing — and watch failover happen live!',
        ],
        updateNodes: {
          lb: { highlighted: true },
          s1: { highlighted: true },
          s2: { highlighted: true },
          s3: { highlighted: true },
        },
        metrics: [
          { label: 'Uniform Fast', value: 'Round Robin / Weighted' },
          { label: 'Mixed / Slow', value: 'Least-Conn / P2C', tone: 'confirm' },
          { label: 'Stateful Cache', value: 'Consistent Hashing', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'lb-health-checks-failover',
    moduleId: 'mod-load-balancing',
    orderInModule: 3,
    title: 'Active & Passive Health Checks, Draining & Circuit Breaking',
    subtitle: 'See how Load Balancers detect dead or slow backends in seconds, eject them cleanly without dropping users, and stop cascading retry storms.',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'Load Balancing',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'How Active Health Checks (periodic GET /healthz) differ from Passive Outlier Detection (watching live 5xx errors)',
      'Why you need Hysteresis (unhealthy_threshold: 3, healthy_threshold: 2) to prevent flapping servers',
      'How Connection Draining finishes in-flight requests cleanly during deploys or autoscaler scale-down',
      'How Circuit Breakers and Retry Budgets stop one slow microservice from causing a cluster-wide outage',
    ],
    steps: buildLinearSteps([
      {
        id: 'lh-1',
        shortLabel: 'Active Probes',
        category: 'Mechanism',
        title: 'Active Health Checks probe every backend every 5s (GET /healthz → 200 OK)',
        paragraphs: [
          'Every Load Balancer runs a background **Active Health Checker** sending `GET /healthz` (L7) or TCP SYN (L4) every few seconds. As long as all 3 servers reply `200 OK`, all 3 stay in the live rotation pool.',
        ],
        codeSnippet: '# HAProxy / Envoy Active Health Check:\noption httpchk GET /healthz\nserver s1 10.0.1.11:8080 check inter 5s fall 3 rise 2',
        keyIdea: 'Active checks catch dead servers even at zero traffic; Passive checks (Outlier Detection) catch sudden 500 error spikes within milliseconds before the next active probe fires!',
        metrics: [
          { label: 'Probe Interval', value: 'Every 5s (/healthz)', tone: 'accent' },
          { label: 'Fall / Rise', value: '3 Fails / 2 Passes' },
          { label: 'Healthy Pool', value: '3 / 3 Online', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'lb', label: 'Load Balancer', sublabel: 'Active + Passive Health', x: 155, y: 235, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: '3/3 Healthy', highlighted: true },
          { id: 's1', label: 'Backend 1', sublabel: '200 OK · 12ms', x: 615, y: 95, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Healthy' },
          { id: 's2', label: 'Backend 2', sublabel: '200 OK · 14ms', x: 705, y: 235, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Healthy' },
          { id: 's3', label: 'Backend 3', sublabel: '200 OK · 11ms', x: 615, y: 350, shape: 'pod', accent: 'saffron', status: 'confirm', statusLabel: 'Healthy' },
        ],
        addEdges: [
          { id: 'e-1', from: 'lb', to: 's1', label: '33%', kind: 'confirm', animated: true },
          { id: 'e-2', from: 'lb', to: 's2', label: '33%', kind: 'confirm', animated: true },
          { id: 'e-3', from: 'lb', to: 's3', label: '33%', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lh-2',
        shortLabel: 'Backend 2 Fails!',
        category: 'Failure',
        title: 'Backend 2 throws 5× consecutive HTTP 503s → Passive Outlier Detection trips instantly!',
        paragraphs: [
          'Suppose `Backend 2` corrupts its DB pool and starts returning `HTTP 503` on live user requests. Waiting 15 seconds for 3 active probes would fail thousands of users! **Passive Health Checking (Outlier Detection)** notices 5 consecutive `5xx` errors and ejects `Backend 2` in **< 100 ms**!',
        ],
        whatChanged: ['Backend 2 ejected by Passive Outlier Detection; traffic rerouted 50/50 to Backends 1 & 3'],
        removeEdgeIds: ['e-2'],
        updateNodes: {
          lb: { statusLabel: 'Ejected B2 (2/3)' },
          s2: { accent: 'alert', sublabel: '503 Storm — Ejected 30s', status: 'alert', statusLabel: 'Ejected (Outlier)', dimmed: true, highlighted: true },
        },
        updateEdges: {
          'e-1': { label: '50% Safe' },
          'e-3': { label: '50% Safe' },
        },
        metrics: [
          { label: 'Detection', value: '< 100ms (Passive 5xx)', tone: 'confirm' },
          { label: 'Backend 2', value: 'Ejected from Pool', tone: 'alert' },
          { label: 'User Traffic', value: '50% B1 · 50% B3', tone: 'confirm' },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'lh-3',
        shortLabel: 'Graceful Drain',
        category: 'Mechanism',
        title: 'Planned Deploy: Connection Draining stops NEW requests while finishing in-flight ones',
        paragraphs: [
          'When deploying a new version onto `Backend 3`, mark it **`DRAINING`**. The Load Balancer immediately sends zero *new* connections to `Backend 3` while letting existing HTTP/WebSocket calls finish cleanly for `30s` before shutdown!',
        ],
        updateNodes: {
          s3: { accent: 'cream', sublabel: 'Draining in-flight (0 new)', status: 'confirm', statusLabel: 'Draining Safely', highlighted: true },
        },
        updateEdges: {
          'e-3': { label: 'in-flight only', kind: 'dashed' },
          'e-1': { label: '100% New Req' },
        },
        metrics: [
          { label: 'Backend 3', value: 'DRAINING (30s)', tone: 'accent' },
          { label: 'Mid-Flight Drops', value: '0 Requests!', tone: 'confirm' },
          { label: 'K8s Equivalent', value: 'Endpoint Remove + preStop' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'lh-4',
        shortLabel: 'Panic Threshold',
        category: 'Internals',
        title: 'Safety Guard: What if ALL servers look unhealthy? Envoy Panic Threshold!',
        paragraphs: [
          'What if a bad health-check bug marks 90% of your fleet unhealthy? Dropping traffic to the last 10% would melt those survivors in seconds! **Panic Threshold** (e.g., `< 50%` healthy) stops ejecting backends and spreads load across ALL servers as a last-resort survival shield!',
        ],
        updateNodes: {
          lb: { sublabel: 'Panic Mode Guard (<50%)', highlighted: true },
        },
        metrics: [
          { label: 'Panic Guard', value: 'Activates < 50% Healthy', tone: 'accent' },
          { label: 'Prevents', value: 'Domino Overload Meltdown', tone: 'confirm' },
          { label: 'Retry Budget', value: 'Max 20% Retries' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'lh-5',
        shortLabel: 'Circuit Breaker',
        category: 'Mechanism',
        title: 'Circuit Breaking: Fail fast (503) instead of piling 50,000 hanging threads!',
        paragraphs: [
          'Without a **Circuit Breaker**, if a downstream payments DB slows from `20ms → 10s`, every upstream web worker blocks waiting on sockets until the entire company goes down! Setting `maxPendingRequests` & `maxConnections` opens the circuit fast and retries gently with exponential backoff + jitter!',
        ],
        addNodes: [
          { id: 'cb', label: 'Circuit Breaker', sublabel: 'Closed → Open → Half-Open', x: 385, y: 95, shape: 'cube', accent: 'orchid', status: 'confirm', statusLabel: 'Fail-Fast Guard', highlighted: true },
        ],
        addEdges: [
          { id: 'e-lb-cb', from: 'lb', to: 'cb', label: 'enforce cap', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'States', value: 'Closed → Open → Half-Open', tone: 'accent' },
          { label: 'Protection', value: 'Stops Cascading Failure', tone: 'confirm' },
          { label: 'Retry Rule', value: 'Backoff + Random Jitter' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'lh-6',
        shortLabel: 'Self-Healed Pool',
        category: 'Recap',
        title: 'Backend 2 passes 2 consecutive healthy probes → smoothly re-enters rotation!',
        paragraphs: [
          'With `rise: 2` hysteresis (plus slow-start warmup ramp), recovered `Backend 2` rejoins cleanly without catching a cold-cache spike.',
        ],
        updateNodes: {
          s2: { accent: 'tangerine', sublabel: '200 OK · Rejoined Warm', status: 'confirm', statusLabel: 'Healthy Again!', dimmed: false, highlighted: true },
          s3: { accent: 'saffron', sublabel: '200 OK · v2 Live', statusLabel: 'Healthy v2', highlighted: true },
          lb: { statusLabel: '3/3 Healthy' },
        },
        addEdges: [
          { id: 'e-2-rec', from: 'lb', to: 's2', label: '33% Warmup', kind: 'confirm', animated: true },
        ],
        updateEdges: {
          'e-1': { label: '33%' },
          'e-3': { label: '33%', kind: 'confirm' },
        },
        metrics: [
          { label: 'Health Checks', value: 'Active + Passive', tone: 'confirm' },
          { label: 'Zero-Drop Deploy', value: 'Connection Draining', tone: 'confirm' },
          { label: 'Blast Control', value: 'Circuit Breakers', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'lb-session-tls-sticky',
    moduleId: 'mod-load-balancing',
    orderInModule: 4,
    title: 'TLS Termination, X-Forwarded-For, Sticky Sessions & Connection Pooling',
    subtitle: 'See how Load Balancers offload HTTPS CPU work, preserve real client IPs, handle stateful sessions via cookies vs Redis, and pool backend TCP connections.',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'Load Balancing',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'Compare TLS Termination (offload at LB), TLS Re-Encryption (mTLS to backend), and TLS Passthrough (end-to-end)',
      'Why backends see the LB private IP as remote_addr and how X-Forwarded-For / PROXY Protocol restore the real client IP',
      'Why Sticky Sessions (Cookie Affinity) break even scaling compared to stateless JWT / Redis session stores',
      'How Upstream Connection Pooling slashes backend TCP handshake CPU by 90%',
    ],
    steps: buildLinearSteps([
      {
        id: 'ls-1',
        shortLabel: 'TLS Termination',
        category: 'Mechanism',
        title: 'TLS Termination offloads expensive HTTPS crypto & cert rotation to the Load Balancer',
        paragraphs: [
          'Instead of deploying TLS private keys onto 100 app servers, the Load Balancer terminates HTTPS (`TLS 1.3`) at the edge — centralizing Let’s Encrypt / ACM cert renewals and letting the LB inspect HTTP paths, compress gzip/brotli, and block SQLi at L7!',
        ],
        keyIdea: 'TLS Termination = fast & centralized certs; TLS Re-Encryption = full zero-trust encryption inside VPC; TLS Passthrough = backend owns the private key directly.',
        metrics: [
          { label: 'Client ↔ LB', value: 'HTTPS (TLS 1.3)', tone: 'confirm' },
          { label: 'Cert Store', value: 'Centralized at Edge', tone: 'confirm' },
          { label: 'App Crypto CPU', value: 'Offloaded!' },
        ],
        addNodes: [
          { id: 'cli', label: 'Client (198.51.100.7)', sublabel: 'HTTPS TLS 1.3', x: 115, y: 225, shape: 'cloud', accent: 'cream', highlighted: true },
          { id: 'lb', label: 'L7 LB (TLS Edge)', sublabel: 'Certs + XFF + Pool', x: 385, y: 225, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'TLS Terminated', highlighted: true },
          { id: 'app', label: 'App Fleet (×3)', sublabel: 'Stateless APIs', x: 690, y: 155, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Pooled Conns' },
        ],
        addEdges: [
          { id: 'e-c-lb', from: 'cli', to: 'lb', label: 'HTTPS :443', kind: 'confirm', animated: true },
          { id: 'e-lb-a', from: 'lb', to: 'app', label: 're-encrypted mTLS', kind: 'data', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ls-2',
        shortLabel: 'X-Forwarded-For',
        category: 'Internals',
        title: 'Preserve Real Client IP: L7 injects X-Forwarded-For; L4 uses PROXY Protocol!',
        paragraphs: [
          'Because the Load Balancer opens a brand-new TCP connection to the backend, your app sees `remote_addr = 10.0.0.5` (the LB!). L7 LBs stamp **`X-Forwarded-For: 198.51.100.7`** + `X-Forwarded-Proto: https` (and L4 TCP LBs prepend **PROXY Protocol v2**) so logs, geo-rules, and rate limiters see the true user!',
        ],
        codeSnippet: 'X-Forwarded-For: 198.51.100.7\nX-Forwarded-Proto: https\nX-Forwarded-Host: shop.example.com',
        updateEdges: {
          'e-lb-a': { label: 'XFF: 198.51.100.7', kind: 'confirm' },
        },
        metrics: [
          { label: 'L7 Header', value: 'X-Forwarded-For (XFF)', tone: 'accent' },
          { label: 'L4 Header', value: 'PROXY Protocol v2' },
          { label: 'Security Note', value: 'Trust XFF ONLY from LB!' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'ls-3',
        shortLabel: 'Sticky Sessions',
        category: 'Problem',
        title: 'Sticky Sessions (Cookie Affinity) cause hotspots & fail if that one Pod dies!',
        paragraphs: [
          'Legacy apps store login state in local server RAM, forcing the LB to stamp a `SERVERID=s1` sticky cookie. Problem: if a corporate office behind one NAT or a heavy power-user stays pinned to `Server 1`, `Server 1` melts while `Server 2 & 3` sit idle!',
        ],
        metrics: [
          { label: 'Sticky Cookie', value: 'Pins User → 1 Server', tone: 'alert' },
          { label: 'Pod Restart', value: 'Logs User Out!', tone: 'alert' },
          { label: 'Modern Fix', value: 'Externalize State!' },
        ],
        updateNodes: {
          app: { status: 'alert', statusLabel: 'Local RAM Trap!', highlighted: true },
        },
        completedObjectives: [2],
      },
      {
        id: 'ls-4',
        shortLabel: 'Stateless + Redis',
        category: 'Mechanism',
        title: 'Cloud-Native Fix: Store sessions in Redis / Signed JWT → EVERY Pod is interchangeable!',
        paragraphs: [
          'Move session state into **Redis** (or stateless signed **JWTs**). Now ANY request from ANY user can land on ANY healthy Pod cleanly — giving you true even load distribution and seamless autoscaling!',
        ],
        whatChanged: ['Shared Redis session store added making App Fleet 100% stateless & evenly balanceable'],
        addNodes: [
          { id: 'redis', label: 'Redis Session Store', sublabel: 'Shared Sub-ms State', x: 690, y: 345, shape: 'storage', accent: 'tangerine', status: 'confirm', statusLabel: 'Stateless App!', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-red', from: 'app', to: 'redis', label: 'GET session:uid', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          app: { status: 'confirm', statusLabel: '100% Stateless', highlighted: true },
        },
        metrics: [
          { label: 'App State', value: 'Externalized (Redis/JWT)', tone: 'confirm' },
          { label: 'Sticky Needed?', value: 'No! Any Pod Works', tone: 'confirm' },
          { label: 'Pod Failover', value: 'Zero Logout!', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'ls-5',
        shortLabel: 'Conn Pooling',
        category: 'Mechanism',
        title: 'Upstream Keep-Alive Connection Pooling cuts backend handshake overhead by 90%',
        paragraphs: [
          'Thousands of slow mobile clients connect and disconnect constantly at the edge. The Load Balancer absorbs that churn and maintains a small pool of **warm persistent Keep-Alive TCP connections** into your backend Pods — boosting API RPS dramatically!',
        ],
        codeSnippet: 'upstream api_pool {\n  server 10.244.1.8:8080;\n  keepalive 64;   # 64 warm persistent backend sockets!\n}',
        updateNodes: {
          lb: { sublabel: 'Keep-Alive Pool (64 warm sockets)', highlighted: true },
        },
        metrics: [
          { label: 'Edge Churn', value: 'Absorbed by LB', tone: 'confirm' },
          { label: 'Backend Pool', value: 'Warm Keep-Alive', tone: 'confirm' },
          { label: 'Latency Drop', value: '-15 to -40 ms / req' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ls-6',
        shortLabel: 'Edge Polished',
        category: 'Recap',
        title: 'Centralized TLS + XFF + Stateless Redis + Keep-Alive Pooling = Web-Scale Edge',
        paragraphs: [
          'Next up: what happens when a viral traffic surge or DDoS bot hits your Load Balancer at 10× normal capacity? Rate Limiting & Load Shedding!',
        ],
        updateNodes: {
          lb: { highlighted: true },
          app: { highlighted: true },
          redis: { highlighted: true },
        },
        metrics: [
          { label: 'TLS', value: 'Terminate or Re-Encrypt', tone: 'confirm' },
          { label: 'Client IP', value: 'XFF / PROXY v2', tone: 'confirm' },
          { label: 'Sessions', value: 'Stateless + Redis', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'lb-rate-limiting-backpressure',
    moduleId: 'mod-load-balancing',
    orderInModule: 5,
    title: 'Rate Limiting, Token Buckets, Queuing & Load Shedding',
    subtitle: 'Protect backend fleets from traffic spikes, abusive scrapers, and overload collapse using Token Buckets, HTTP 429, and priority load shedding.',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'Load Balancing',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks'],
    objectives: [
      'How Token Bucket and Sliding Window rate limiters throttle abusive clients cleanly with HTTP 429 Too Many Requests',
      'Why unbounded request queues destroy p99 latency (Little’s Law) compared to bounded queues + fast shedding',
      'How Priority Load Shedding drops low-priority traffic (recommendations) to keep high-priority checkout 100% online',
      'How Retry-After headers and exponential backoff + jitter prevent self-inflicted DDoS storms',
    ],
    steps: buildLinearSteps([
      {
        id: 'lr-1',
        shortLabel: '10× Flash Spike',
        category: 'Problem',
        title: 'Flash sale + scraper bot sends 50,000 RPS into a 10,000 RPS backend fleet!',
        paragraphs: [
          'Even with perfect load balancing, if incoming demand (`50k RPS`) exceeds fleet capacity (`10k RPS`) faster than autoscaling can boot VMs, EVERY server enters CPU thrash and **goodput collapses to 0%** unless your Load Balancer enforces admission control!',
        ],
        keyIdea: 'Serving 10,000 happy users + rejecting 40,000 cleanly with HTTP 429 is infinitely better than letting all 50,000 time out!',
        metrics: [
          { label: 'Inbound', value: '50,000 RPS Spike!', tone: 'alert' },
          { label: 'Fleet Max', value: '10,000 RPS' },
          { label: 'Without Guard', value: 'Total Collapse!', tone: 'alert' },
        ],
        addNodes: [
          { id: 'bot', label: 'Scraper / Spike (40k)', sublabel: 'Abusive burst traffic', x: 115, y: 120, shape: 'cloud', accent: 'alert', status: 'alert', statusLabel: '40k RPS Surge', highlighted: true },
          { id: 'usr', label: 'Checkout Users (10k)', sublabel: 'Critical revenue traffic', x: 115, y: 335, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Priority: High' },
          { id: 'app', label: 'Backend Fleet', sublabel: 'Max Capacity: 10k RPS', x: 690, y: 225, shape: 'platform', accent: 'alert', loadPercent: 100, status: 'alert', statusLabel: 'Thrashing 100%!' },
        ],
        addEdges: [
          { id: 'e-b-a', from: 'bot', to: 'app', label: 'floods 40k', kind: 'alert', animated: true },
          { id: 'e-u-a', from: 'usr', to: 'app', label: 'starved!', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lr-2',
        shortLabel: 'Token Bucket',
        category: 'Mechanism',
        title: 'Gate 1 (Token Bucket Rate Limiter): Refills steady tokens & allows short bursts',
        paragraphs: [
          'Insert a **Token Bucket** limiter per API Key / IP at the Load Balancer (or Envoy Global Rate Limit + Redis). Each user bucket refills at `100 req/s` with burst size `200`. The instant the scraper empties its bucket, it receives **`HTTP 429 Too Many Requests`** + `Retry-After: 5`!',
        ],
        codeSnippet: 'HTTP/1.1 429 Too Many Requests\nRetry-After: 5\nX-RateLimit-Remaining: 0',
        whatChanged: ['Token Bucket Rate Limiter blocked abusive 40k RPS burst with HTTP 429'],
        removeEdgeIds: ['e-b-a', 'e-u-a'],
        addNodes: [
          { id: 'rl', label: 'Token Bucket Limiter', sublabel: 'Per-IP/Key · 429 + Retry-After', x: 395, y: 225, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Shedding 40k (429)', highlighted: true },
        ],
        addEdges: [
          { id: 'e-b-rl', from: 'bot', to: 'rl', label: '429 Rejected!', kind: 'dashed' },
          { id: 'e-u-rl', from: 'usr', to: 'rl', label: '10k allowed', kind: 'confirm', animated: true },
          { id: 'e-rl-a', from: 'rl', to: 'app', label: 'steady 10k RPS', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          app: { accent: 'saffron', loadPercent: 72, status: 'confirm', statusLabel: 'Healthy 72%!' },
        },
        metrics: [
          { label: 'Scraper Traffic', value: 'HTTP 429 Shed', tone: 'confirm' },
          { label: 'Checkout Users', value: '100% Served (18ms)', tone: 'confirm' },
          { label: 'Backend CPU', value: '72% Safe', tone: 'confirm' },
        ],
        completedObjectives: [0, 3],
      },
      {
        id: 'lr-3',
        shortLabel: 'Bounded Queues',
        category: 'Internals',
        title: 'Why Unbounded Queues Kill Latency: Keep queues short (CoDel / LIFO)!',
        paragraphs: [
          'Letting 20,000 requests sit in a Load Balancer queue guarantees every user waits 15 seconds and hits timeout BEFORE your backend even starts processing them (wasted work!). Bound queue depth tightly and shed excess fast!',
        ],
        updateNodes: {
          rl: { sublabel: 'Bounded Queue + Fast Shed', highlighted: true },
        },
        metrics: [
          { label: 'Unbounded Queue', value: '15s Zombie Timeouts', tone: 'alert' },
          { label: 'Bounded Queue', value: 'Fast Fail + High Goodput', tone: 'confirm' },
          { label: 'Adaptive Concur', value: 'Gradient / AIMD Limits' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'lr-4',
        shortLabel: 'Priority Shedding',
        category: 'Mechanism',
        title: 'Priority Load Shedding: Drop /recommendations first, protect /checkout at all costs!',
        paragraphs: [
          'Tag requests by criticality (`P0: /checkout`, `P1: /search`, `P2: /recommendations`). Under extreme load, your edge proxy sheds `P2` gracefully while keeping `P0` revenue traffic at 99.99% availability!',
        ],
        addNodes: [
          { id: 'prio', label: 'Priority Shedder', sublabel: 'P0 Checkout > P2 Recs', x: 395, y: 80, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'P0 Protected', highlighted: true },
        ],
        addEdges: [
          { id: 'e-pr-rl', from: 'prio', to: 'rl', label: 'tier policy', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'P0 (/checkout)', value: '100% Admitted', tone: 'confirm' },
          { label: 'P2 (/recs)', value: 'Degraded / Cached' },
          { label: 'Revenue Impact', value: 'Near Zero!', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'lr-5',
        shortLabel: 'Backoff + Jitter',
        category: 'Internals',
        title: 'Client Retry Hygiene: Exponential Backoff + Full Jitter prevents retry waves',
        paragraphs: [
          'If 10,000 clients get `429` and ALL retry after exactly `1.0s`, they hit like a synchronized hammer! Always spread retries with **Exponential Backoff + Random Jitter** (`sleep = random(0, base * 2^attempt)`)!',
        ],
        metrics: [
          { label: 'Fixed Retry', value: 'Synchronized Spike!', tone: 'alert' },
          { label: 'Backoff + Jitter', value: 'Smooth Recovery', tone: 'confirm' },
          { label: 'Retry Header', value: 'Honor Retry-After' },
        ],
        updateNodes: {
          usr: { highlighted: true },
        },
        completedObjectives: [3],
      },
      {
        id: 'lr-6',
        shortLabel: 'Overload Proof',
        category: 'Recap',
        title: 'Rate Limiting + Bounded Queues + Priority Shedding keep your site up on Black Friday!',
        paragraphs: [
          'Next, let’s zoom out to planetary scale: how **GeoDNS, BGP Anycast, Cloud NLB/ALB, and MetalLB** balance traffic across continents and data centers!',
        ],
        updateNodes: {
          rl: { highlighted: true },
          prio: { highlighted: true },
          app: { highlighted: true },
        },
        metrics: [
          { label: 'Rate Limit', value: 'Token Bucket (429)', tone: 'confirm' },
          { label: 'Overload', value: 'Priority Shedding', tone: 'confirm' },
          { label: 'Goodput', value: 'Maximized', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'lb-global-anycast-k8s',
    moduleId: 'mod-load-balancing',
    orderInModule: 6,
    title: 'Global Load Balancing: GeoDNS, BGP Anycast, Cloud NLB/ALB & MetalLB',
    subtitle: 'Understand how global platforms balance millions of users across continents without making the Load Balancer itself a Single Point of Failure.',
    durationMin: 11,
    level: 'Advanced',
    examTag: 'Load Balancing',
    scope: 'orchestrator',
    defaultPlatform: 'eks',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Why a single Load Balancer VM is itself a SPOF — solved by Active-Active BGP ECMP & Anycast',
      'How GeoDNS / Latency-based DNS steers Tokyo users to ap-northeast and London users to eu-west',
      'How BGP Anycast advertises ONE single global IP from 50+ edge PoPs for sub-20ms routing & DDoS absorption',
      'How MetalLB brings real BGP/L2 LoadBalancer IPs to bare-metal & K3s on-prem clusters',
    ],
    steps: buildLinearSteps([
      {
        id: 'lg-1',
        shortLabel: 'LB SPOF Problem',
        category: 'Problem',
        title: 'Wait — what if the Load Balancer ITSELF crashes or users live on 3 continents?',
        paragraphs: [
          'Putting 100 servers behind ONE single Load Balancer moves the Single Point of Failure from your app to the Load Balancer! And sending a user in Tokyo across the Pacific to Virginia adds `180 ms` of speed-of-light latency!',
        ],
        keyIdea: 'Global traffic engineering stacks 3 tiers: (1) GeoDNS / BGP Anycast picks the closest healthy region → (2) Active-Active L4 ECMP fleet spreads raw TCP → (3) L7 Envoy/Ingress routes to Pods.',
        metrics: [
          { label: 'Challenge 1', value: 'LB High Availability' },
          { label: 'Challenge 2', value: 'Global Latency (<30ms)' },
          { label: 'Solution', value: 'GeoDNS + BGP Anycast' },
        ],
        addNodes: [
          { id: 'eu', label: 'User: London', sublabel: 'Needs eu-west', x: 115, y: 120, shape: 'cloud', accent: 'marigold', highlighted: true },
          { id: 'ap', label: 'User: Tokyo', sublabel: 'Needs ap-northeast', x: 115, y: 340, shape: 'cloud', accent: 'tangerine', highlighted: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lg-2',
        shortLabel: 'GeoDNS / Anycast',
        category: 'Mechanism',
        title: 'Tier 1: GeoDNS (Route53/Traffic Mgr) & BGP Anycast steer users to closest PoP!',
        paragraphs: [
          '**GeoDNS** answers DNS queries with the IP of the nearest healthy region. Even faster: **BGP Anycast** (Cloudflare, AWS Global Accelerator, Google Cloud LB) advertises the **EXACT same IP** from 100+ global PoPs — Internet BGP routers automatically send London → EU and Tokyo → Asia!',
        ],
        whatChanged: ['Global GeoDNS / BGP Anycast edge layer routing users to nearest regional cluster'],
        addNodes: [
          { id: 'edge', label: 'GeoDNS / BGP Anycast', sublabel: '1 Global IP · Health-Aware', x: 375, y: 230, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Nearest PoP', highlighted: true },
        ],
        addEdges: [
          { id: 'e-eu-ed', from: 'eu', to: 'edge', label: '12 ms RTT', kind: 'confirm', animated: true },
          { id: 'e-ap-ed', from: 'ap', to: 'edge', label: '15 ms RTT', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'GeoDNS Failover', value: '30–60s (DNS TTL)' },
          { label: 'BGP Anycast', value: '< 3s Instant Reroute!', tone: 'confirm' },
          { label: 'DDoS Benefit', value: 'Absorbed Locally' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'lg-3',
        shortLabel: 'Active-Active ECMP',
        category: 'Mechanism',
        title: 'Tier 2: BGP ECMP spreads traffic across Active-Active Regional L4 LB Clusters!',
        paragraphs: [
          'Inside each region, routers use **ECMP (Equal-Cost Multi-Path)** hashing to balance flows across multiple active Load Balancer nodes simultaneously! If one LB node dies, BGP withdraws its route in seconds with zero standby waste!',
        ],
        whatChanged: ['Regional Active-Active L4/L7 Clusters (EU-West & AP-Northeast) wired to Anycast edge'],
        addNodes: [
          { id: 'reg1', label: 'EU-West Cluster', sublabel: 'ECMP NLB → Ingress → Pods', x: 685, y: 120, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'Healthy EU', highlighted: true },
          { id: 'reg2', label: 'AP-East Cluster', sublabel: 'ECMP NLB → Ingress → Pods', x: 685, y: 340, shape: 'platform', accent: 'orchid', status: 'confirm', statusLabel: 'Healthy APAC', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ed-r1', from: 'edge', to: 'reg1', label: 'BGP ECMP', kind: 'confirm', animated: true },
          { id: 'e-ed-r2', from: 'edge', to: 'reg2', label: 'BGP ECMP', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'HA Model', value: 'Active-Active ECMP', tone: 'confirm' },
          { label: 'Legacy VRRP', value: 'Active-Passive (Keepalived)' },
          { label: 'Zero LB SPOF?', value: '100% Redundant', tone: 'confirm' },
        ],
        completedObjectives: [0, 2],
      },
      {
        id: 'lg-4',
        shortLabel: 'Region Failover',
        category: 'Failure',
        title: 'EU-West suffers a full cloud outage → Global Edge shifts London users to AP-East!',
        paragraphs: [
          'If EU-West fails global health checks, GeoDNS / Anycast withdraws EU-West automatically and drains London users over to surviving regions — keeping your product online through an entire regional disaster!',
        ],
        removeEdgeIds: ['e-ed-r1'],
        updateNodes: {
          reg1: { accent: 'alert', status: 'alert', statusLabel: 'Region Down!', dimmed: true, highlighted: true },
          reg2: { statusLabel: 'Absorbing Global!', highlighted: true },
        },
        metrics: [
          { label: 'EU-West', value: 'Withdrawn Safely', tone: 'alert' },
          { label: 'Failover Target', value: 'AP-East Online', tone: 'confirm' },
          { label: 'Availability', value: '99.99% Global SLA', tone: 'confirm' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'lg-5',
        shortLabel: 'Bare-Metal MetalLB',
        category: 'Internals',
        title: 'On-Prem & K3s: Why type: LoadBalancer stays <pending> without MetalLB / Cilium LB!',
        paragraphs: [
          'On AWS EKS or Azure AKS, the cloud controller automatically provisions an NLB/ALB. On bare-metal or K3s, `Service type: LoadBalancer` sits `<pending>` forever unless you install **MetalLB** (or **Cilium BGP** / K3s **Klipper**), which announces Service VIPs via L2 ARP or BGP right onto your LAN!',
        ],
        codeSnippet: 'kind: IPAddressPool\nmetadata: { name: corp-pool, namespace: metallb-system }\nspec:\n  addresses: ["192.168.10.240-192.168.10.250"]',
        updateNodes: {
          reg1: { accent: 'saffron', status: 'confirm', statusLabel: 'MetalLB / Cloud NLB', dimmed: false, highlighted: true },
        },
        addEdges: [
          { id: 'e-ed-r1-rec', from: 'edge', to: 'reg1', label: 'BGP / MetalLB', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Cloud', value: 'AWS NLB/ALB · Azure LB' },
          { label: 'Bare-Metal K8s', value: 'MetalLB / Cilium BGP', tone: 'accent' },
          { label: 'K3s Built-In', value: 'Klipper ServiceLB' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'lg-6',
        shortLabel: 'Phase 2 Complete!',
        category: 'Recap',
        title: 'Load Balancing Deep Dive Complete — Now enter Phase 3: Linux Isolation & Containers!',
        paragraphs: [
          'You now understand Load Balancing end to end: L4 vs L7, all 5 balancing algorithms, Active/Passive health checks, TLS/XFF/Pooling, Token Bucket rate limiting, and Global Anycast + MetalLB!',
        ],
        updateNodes: {
          edge: { highlighted: true },
          reg1: { highlighted: true },
          reg2: { highlighted: true },
        },
        metrics: [
          { label: 'Phase 2', value: '6 / 6 LB Lessons', tone: 'confirm' },
          { label: 'Next Phase', value: 'Phase 3 · Containers', tone: 'accent' },
          { label: 'Hands-On', value: 'Try LB Simulator in Lab!' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  /* =========================================================================
     MODULE 09 BRIDGE LESSON: END-TO-END K8S PACKET WALK (inside mod-06-networking)
     ========================================================================= */
  {
    id: 'k8s-lb-ingress-traffic',
    moduleId: 'mod-06-networking',
    orderInModule: 3,
    title: 'End-to-End Packet Walk: Browser → Cloud LB → Ingress → Service → Pod',
    subtitle: 'Connect EVERY networking & load balancing lesson together into one seamless 6-hop trace from a user clicking "Buy" to your container receiving HTTP.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'CKA',
    scope: 'orchestrator',
    defaultPlatform: 'eks',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Trace the exact IP and port rewrites across Cloud LB → NodePort → Ingress/Gateway → Pod IP',
      'Understand why Ingress controllers typically route directly to EndpointSlice Pod IPs (skipping extra kube-proxy hops!)',
      'Identify where TLS terminates, where X-Forwarded-For is stamped, and where NetworkPolicies filter packets',
      'Pinpoint the exact layer to debug when a user reports HTTP 502, 503, 504, or Connection Timeout',
    ],
    steps: buildLinearSteps([
      {
        id: 'pw-1',
        shortLabel: '1. DNS → Edge LB',
        category: 'Flow',
        title: 'Hop 1: Browser resolves shop.io → Cloud Edge Load Balancer (:443 HTTPS)',
        paragraphs: [
          'A shopper clicks **Buy**. DNS returns the Cloud Load Balancer VIP (`203.0.113.50`). Browser completes TCP 3-Way + TLS 1.3 (1-RTT) to the Edge LB!',
        ],
        keyIdea: 'Knowing every single hop (DNS → Cloud LB → Ingress/Gateway → EndpointSlice → CNI veth → Container) lets you isolate any 502/503/504 outage in under 60 seconds!',
        metrics: [
          { label: 'Hop 1', value: 'Browser → Cloud LB :443', tone: 'accent' },
          { label: 'Protocol', value: 'HTTPS (TLS 1.3)' },
          { label: 'Latency', value: '14 ms' },
        ],
        addNodes: [
          { id: 'brw', label: 'Browser Client', sublabel: 'POST https://shop.io/pay', x: 95, y: 230, shape: 'cloud', accent: 'cream', highlighted: true },
          { id: 'clb', label: 'Cloud LB (NLB/ALB)', sublabel: 'VIP 203.0.113.50:443', x: 270, y: 125, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Edge Entry', highlighted: true },
        ],
        addEdges: [
          { id: 'e-b-c', from: 'brw', to: 'clb', label: 'TLS 1.3 :443', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'pw-2',
        shortLabel: '2. Ingress / Envoy',
        category: 'Flow',
        title: 'Hop 2: Cloud LB forwards to Ingress / Gateway Controller (Envoy/NGINX Pod)',
        paragraphs: [
          'The Cloud LB distributes the connection across worker nodes running **Envoy / NGINX Ingress** Pods (using `externalTrafficPolicy: Local` so zero extra cross-node hops occur and real Client IP is preserved!).',
        ],
        whatChanged: ['Ingress/Gateway Controller Pod received request with real client IP preserved'],
        addNodes: [
          { id: 'ing', label: 'Ingress / Gateway Pod', sublabel: 'Matches /pay · Stamps XFF', x: 455, y: 230, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'L7 Matched /pay', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-i', from: 'clb', to: 'ing', label: 'Local Policy', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Hop 2', value: 'Cloud LB → Ingress Pod', tone: 'confirm' },
          { label: 'L7 Action', value: 'Match /pay + XFF Header' },
          { label: '404 Error Here?', value: 'Wrong Ingress Path/Host!' },
        ],
        completedObjectives: [0, 2],
      },
      {
        id: 'pw-3',
        shortLabel: '3. EndpointSlice',
        category: 'Internals',
        title: 'Hop 3: Smart Trick — Ingress reads EndpointSlice & routes DIRECTLY to Pod IP!',
        paragraphs: [
          'Many engineers think Ingress sends packets to the Service ClusterIP (`kube-proxy`). Actually, modern Ingress/Gateway controllers watch **`EndpointSlices`** directly and load-balance straight to Ready Pod IPs (`10.244.2.19:8080`) using Least-Connections/P2C — skipping an extra NAT hop and supporting HTTP/2 + gRPC!',
        ],
        whatChanged: ['Service EndpointSlice supplied live Ready Pod IPs straight to Ingress upstream pool'],
        addNodes: [
          { id: 'ep', label: 'Service EndpointSlice', sublabel: 'Live Ready IPs: .2.19, .3.22', x: 455, y: 80, shape: 'storage', accent: 'saffron', status: 'confirm', statusLabel: '2 Ready Pods', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ep-i', from: 'ep', to: 'ing', label: 'Watch Ready IPs', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Skip kube-proxy?', value: 'Yes (Direct Pod IP!)', tone: 'confirm' },
          { label: '503 Here?', value: '0 Ready Endpoints!', tone: 'alert' },
          { label: 'LB Algo', value: 'P2C / Least-Conn (L7)' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'pw-4',
        shortLabel: '4. CNI + NetPol',
        category: 'Mechanism',
        title: 'Hop 4: Packet crosses CNI fabric (VXLAN/VPC/eBPF) & passes NetworkPolicy check!',
        paragraphs: [
          'The packet travels from Ingress Pod over the node **CNI** (Calico BGP, Cilium eBPF, or AWS VPC ENI) to `worker-2`, passes the destination Pod’s **Ingress NetworkPolicy** check (`ALLOW from ingress-ns on :8080`), and enters the Pod’s `veth` pair!',
        ],
        whatChanged: ['CNI + NetworkPolicy verified and delivered packet to worker-2 veth pair'],
        addNodes: [
          { id: 'cni', label: 'CNI + NetPolicy', sublabel: 'eBPF/VPC Route · Allow :8080', x: 560, y: 350, shape: 'platform', accent: 'orchid', status: 'confirm', statusLabel: 'Policy Allowed', highlighted: true },
        ],
        addEdges: [
          { id: 'e-i-cni', from: 'ing', to: 'cni', label: 'dst 10.244.2.19:8080', kind: 'data', animated: true },
        ],
        metrics: [
          { label: 'Timeout / 504?', value: 'Check NetworkPolicy!', tone: 'alert' },
          { label: 'CNI Transport', value: 'Flat Pod IP (Zero NAT)', tone: 'confirm' },
          { label: 'MTU / Firewall', value: 'Verified Clean' },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'pw-5',
        shortLabel: '5. Container :8080',
        category: 'Flow',
        title: 'Hop 5: Container process inside Pause NET NS handles /pay & returns 200 OK!',
        paragraphs: [
          'Finally, your `payments` container listening on `0.0.0.0:8080` processes the order and streams `HTTP 200 OK` smoothly back along the warm Keep-Alive connections to the shopper’s browser!',
        ],
        addNodes: [
          { id: 'pod', label: 'Pod: payments-2', sublabel: '10.244.2.19:8080 → 200 OK', x: 720, y: 205, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: '200 OK (24ms)', highlighted: true },
        ],
        addEdges: [
          { id: 'e-cni-p', from: 'cni', to: 'pod', label: 'veth → :8080', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: '502 Bad Gateway?', value: 'App Crashed / Wrong Port!', tone: 'alert' },
          { label: 'Total Latency', value: '24 ms End-to-End', tone: 'confirm' },
          { label: 'Status', value: '200 OK', tone: 'confirm' },
        ],
        completedObjectives: [0, 3],
      },
      {
        id: 'pw-6',
        shortLabel: '5xx Debug Map',
        category: 'Recap',
        title: 'Cheat Map: 404 = Ingress Rule · 503 = Empty Endpoints · 504 = NetPol/Slow App · 502 = App Crash!',
        paragraphs: [
          'Every HTTP error code now points straight to the exact hop in this 5-stage chain — turning intimidating networking outages into calm 60-second diagnoses!',
        ],
        updateNodes: {
          clb: { highlighted: true },
          ing: { highlighted: true },
          pod: { highlighted: true },
        },
        metrics: [
          { label: '502', value: 'Container Crash / Port' },
          { label: '503', value: '0 Ready Endpoints', tone: 'accent' },
          { label: '504', value: 'NetPol Drop / Timeout', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
];
