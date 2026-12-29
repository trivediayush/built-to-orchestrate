import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const SITE_URL = 'https://built-to-orchestrate.vercel.app';
const REPO_URL = 'https://github.com/trivediayush/built-to-orchestrate';
const AUTHOR_URL = 'https://github.com/trivediayush';
const DEVOPS_CHEATSHEETS_URL = 'https://devops.atrivedi.online/';
const DEVOPS_PRACTICE_URL = 'https://practice.atrivedi.online/';
const TODAY = new Date().toISOString().slice(0, 10);

const MODULE_DESCRIPTIONS = {
  'mod-linux-os': 'Kernel protection rings, syscalls, processes, signals, SSH/users, file permissions, virtual memory, and daily diagnostic CLI tools.',
  'mod-linux-net': 'OSI/TCP-IP encapsulation, TCP & TLS handshakes, DNS/ARP/BGP routing, network namespaces, veth/bridges, iptables/NAT, and eBPF.',
  'mod-load-balancing': 'L4 vs L7 load balancing, routing algorithms, health checks, failover, TLS/sticky sessions, rate limiting, backpressure, and Anycast.',
  'mod-01-kernel': 'Linux namespaces, cgroups v2 resource limits, OverlayFS image layers, capabilities, seccomp, and AppArmor isolation.',
  'mod-02-runtimes': 'Docker vs Podman architecture, OCI container lifecycle, BuildKit multi-stage builds, container networking, and volumes.',
  'mod-03-control-plane': 'kubectl apply anatomy, etcd Raft quorum and backup/restore, reconciliation loops, kubeadm bootstrap, and cluster upgrades.',
  'mod-04-scheduling': 'kube-scheduler placement pipeline, taints/tolerations/affinity, topology spread, PriorityClasses, ResourceQuotas, and LimitRanges.',
  'mod-05-workloads': 'Worker node internals, ReplicaSets, rolling updates, StatefulSets, DaemonSets, Jobs/CronJobs, HPA, and cluster autoscaling.',
  'mod-06-networking': 'CNI pod networking, Services, kube-proxy, CoreDNS, LoadBalancer/Ingress, Gateway API, DNS service discovery, and NetworkPolicies.',
  'mod-07-storage': 'Volumes, PV/PVC lifecycle, CSI dynamic provisioning, ConfigMaps, Secrets, projected volumes, snapshots, and reclaim policies.',
  'mod-09-troubleshooting': 'Startup/readiness/liveness probes, CrashLoopBackOff triage, Node NotReady debugging, Cilium eBPF service mesh, XDP, and TC.',
  'mod-10-distros-cloud': 'Lightweight/local Kubernetes distros (K3s vs kind), managed cloud internals (AWS EKS vs Azure AKS), Helm, and GitOps.',
  'mod-prod-sre': 'Metrics/logs/traces observability, multi-cluster HA/DR failover, FinOps capacity rightsizing, and production-readiness architecture.',
  'mod-08-security-cks': 'RBAC, API server TLS hardening, Pod Security Admission, SBOM/Cosign supply chain, Falco runtime security, KMS/Vault, SPIFFE/mTLS, and forensics.',
  'mod-15-platform': 'CRDs and operators, progressive canary delivery, zero-downtime upgrades with PDB/drain, and AI/GPU scheduling with DRA.',
};

async function loadCatalogData() {
  const result = await build({
    stdin: {
      contents: `
        export { ALL_LESSONS, COURSE_MODULES, LESSON_MAP } from './src/data/courseCatalog.ts';
        export { LAB_CHALLENGES } from './src/data/challenges.ts';
        export { DIAGNOSTIC_RUNBOOKS } from './src/data/runbooks.ts';
      `,
      resolveDir: process.cwd(),
      loader: 'ts',
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    logLevel: 'silent',
  });

  const code = result.outputFiles[0].text;
  const tempDir = mkdtempSync(join(tmpdir(), 'bto-seo-'));
  const bundlePath = join(tempDir, 'catalog.mjs');
  writeFileSync(bundlePath, code, 'utf8');

  try {
    return await import(pathToFileURL(bundlePath).href);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

function escapeXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function extractKeyCommands(lesson, limit = 3) {
  const seen = new Set();
  const commands = [];
  for (const step of lesson.steps ?? []) {
    if (step.verifyCommand) {
      const cmd = step.verifyCommand.replace(/\s+/g, ' ').trim();
      if (cmd && !seen.has(cmd)) {
        seen.add(cmd);
        commands.push(cmd);
      }
    }
    if (commands.length >= limit) break;
  }
  return commands;
}

async function generate() {
  const { ALL_LESSONS, COURSE_MODULES, LESSON_MAP, LAB_CHALLENGES, DIAGNOSTIC_RUNBOOKS } =
    await loadCatalogData();

  const outDir = resolve('public');
  mkdirSync(outDir, { recursive: true });

  // 1. public/robots.txt
  const robotsTxt = `User-agent: *
Allow: /

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;

  // 2. public/sitemap.xml
  const coreRoutes = [
    { path: '/', priority: '1.0' },
    { path: '/curriculum', priority: '0.9' },
    { path: '/labs/yaml', priority: '0.9' },
    { path: '/labs/cluster', priority: '0.9' },
    { path: '/labs/lb', priority: '0.9' },
    { path: '/labs/incidents', priority: '0.9' },
    { path: '/compare', priority: '0.9' },
    { path: '/runbooks', priority: '0.9' },
  ];

  const lessonRoutes = ALL_LESSONS.map((lesson) => ({
    path: `/lesson/${lesson.id}`,
    priority: '0.8',
  }));

  const allSitemapUrls = [...coreRoutes, ...lessonRoutes];

  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allSitemapUrls
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(`${SITE_URL}${entry.path}`)}</loc>
    <lastmod>${TODAY}</lastmod>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

  // 3. public/llms.txt (llmstxt.org concise directory)
  const llmsTxt = `# Built to Orchestrate

> Free, open-source interactive visual course and Kubernetes/Linux/Networking simulator by Ayush Trivedi (${REPO_URL}). Built for students, CKA/CKS candidates, and senior SREs.

Built to Orchestrate teaches ${COURSE_MODULES.length} modules and ${ALL_LESSONS.length} animated isometric lessons alongside a browser-based kubectl Cluster Simulator, bi-directional YAML Studio, Load Balancer Studio, ${LAB_CHALLENGES.length} CKA/CKS/SRE incident labs, runtime architecture comparisons, and ${DIAGNOSTIC_RUNBOOKS.length} diagnostic SRE runbooks.

## Core Pages & Interactive Labs
- [Home & Overview](${SITE_URL}/): Interactive platform overview, learning tracks, and live architecture hero.
- [Visual Curriculum](${SITE_URL}/curriculum): All ${COURSE_MODULES.length} modules and ${ALL_LESSONS.length} step-by-step animated lessons.
- [YAML Studio](${SITE_URL}/labs/yaml): Edit Kubernetes YAML manifests with live validation and visual stage sync.
- [Cluster & Terminal](${SITE_URL}/labs/cluster): Interactive kubectl terminal simulator connected to a live visual 3-node cluster.
- [Load Balancer Studio](${SITE_URL}/labs/lb): Simulate L4/L7 traffic routing algorithms, health checks, failover, and config generation.
- [15 Incident Labs](${SITE_URL}/labs/incidents): Hands-on CKA, CKS, and SRE debugging scenarios with hints and validation.
- [Runtime Compare](${SITE_URL}/compare): Side-by-side internals for Docker, Podman, containerd, Kubernetes, K3s, kind, EKS, and AKS.
- [SRE Runbooks](${SITE_URL}/runbooks): Symptom-to-root-cause diagnostic trees, Pod QoS & CIDR calculators, and CLI cheatsheets.

## Curriculum Modules (${COURSE_MODULES.length})
${COURSE_MODULES.map((mod) => {
  const firstLesson = mod.lessonIds[0];
  const desc = MODULE_DESCRIPTIONS[mod.id] ?? `${mod.sectionLabel} track covering ${mod.title}.`;
  return `- [Module ${mod.index}: ${mod.title}](${SITE_URL}/lesson/${firstLesson}) (${mod.lessonIds.length} lessons) — ${desc}`;
}).join('\n')}

## Companion Resources & Source
- [GitHub Repository](${REPO_URL}): Open-source code by [Ayush Trivedi](${AUTHOR_URL}).
- [DevOps Cheatsheets](${DEVOPS_CHEATSHEETS_URL}): Quick CLI and Kubernetes command references.
- [DevOps Practice](${DEVOPS_PRACTICE_URL}): Extra hands-on DevOps practice drills and exercises.
- [Full Knowledge Export (llms-full.txt)](${SITE_URL}/llms-full.txt): Complete directory of all ${ALL_LESSONS.length} lessons, summaries, key commands, and ${LAB_CHALLENGES.length} incident labs.
`;

  // 4. public/llms-full.txt (complete knowledge export)
  const moduleSections = COURSE_MODULES.map((mod) => {
    const desc = MODULE_DESCRIPTIONS[mod.id] ?? '';
    const lessonBlocks = mod.lessonIds
      .map((id) => LESSON_MAP[id])
      .filter(Boolean)
      .map((lesson) => {
        const cmds = extractKeyCommands(lesson, 3);
        const cmdLine = cmds.length > 0 ? `\n  - Key commands: ${cmds.map((c) => `\`${c}\``).join(' · ')}` : '';
        return `- **[${lesson.title}](${SITE_URL}/lesson/${lesson.id})** (${lesson.level}, ${lesson.durationMin} min${lesson.examTag ? `, ${lesson.examTag}` : ''})\n  - Summary: ${lesson.subtitle}${cmdLine}`;
      })
      .join('\n');
    return `### Module ${mod.index}: ${mod.title} (${mod.sectionLabel})
${desc ? `${desc}\n` : ''}
${lessonBlocks}`;
  }).join('\n\n');

  const incidentBlocks = LAB_CHALLENGES.map(
    (c) =>
      `- **[${c.title}](${SITE_URL}/labs/incidents/${c.id})** [${c.examTag} · ${c.domain} · ${c.difficulty}]\n  - Symptom: ${c.symptom}\n  - Mission: ${c.mission}`
  ).join('\n');

  const runbookBlocks = DIAGNOSTIC_RUNBOOKS.map(
    (r) =>
      `- **[${r.symptom}](${SITE_URL}/runbooks/${r.id})** (Severity: ${r.severity}) — First command: \`${r.firstCommand}\``
  ).join('\n');

  const llmsFullTxt = `${llmsTxt}
---

## Full Lesson Catalog (${ALL_LESSONS.length} Lessons)

${moduleSections}

---

## Incident Labs (${LAB_CHALLENGES.length} Scenarios)

${incidentBlocks}

---

## SRE Diagnostic Runbooks (${DIAGNOSTIC_RUNBOOKS.length} Playbooks)

${runbookBlocks}
`;

  writeFileSync(resolve(outDir, 'robots.txt'), robotsTxt, 'utf8');
  writeFileSync(resolve(outDir, 'sitemap.xml'), sitemapXml, 'utf8');
  writeFileSync(resolve(outDir, 'llms.txt'), llmsTxt, 'utf8');
  writeFileSync(resolve(outDir, 'llms-full.txt'), llmsFullTxt, 'utf8');

  console.log(
    `[generate-seo] Generated robots.txt, sitemap.xml (${allSitemapUrls.length} URLs), llms.txt, and llms-full.txt (${COURSE_MODULES.length} modules, ${ALL_LESSONS.length} lessons, ${LAB_CHALLENGES.length} incidents).`
  );
}

generate().catch((err) => {
  console.error('[generate-seo] Failed:', err);
  process.exit(1);
});
