# Built to Orchestrate — Open-Source Launch & LinkedIn Marketing Guide

This guide walks you through everything required to publish **Built to Orchestrate** as a public open-source project, deploy it for free at production scale, and market it effectively on **LinkedIn** and developer communities as a DevOps / Cloud-Native Engineer.

---

## 1. Is It Ready to Launch? (Final Readiness Audit)

**Yes — Built to Orchestrate is production-ready to launch as v1.0.0 right now.**

### What Is Already Done
- **Complete 65-Lesson Linear Curriculum** sorted strictly Beginner → Advanced across **Linux → Networking (including Load Balancing) → Kubernetes (including Containers, CKA & CKS) → Security** (14 modules, zero unfinished phases).
- **8 Switchable Engines & Distros**: Docker, Podman, containerd, Kubernetes, K3s, kind, AWS EKS, and Azure AKS — both inside lessons and side-by-side in the Compare view.
- **2 Live Interactive Labs**: Cluster Orchestrator Simulator + Load Balancer Algorithm Simulator (Round Robin, Smooth Weighted RR, Least Connections, Consistent Hashing + Failover).
- **Vibrant Light & Dark Modes**, responsive 100%-viewport desktop layout, fullscreen diagram zoom, keyboard shortcuts (`←/→`, `R`, `Space`, `Ctrl+K`), deep-link sharing (`#/lesson-id/step`), CLI cheatsheets, and a 15-question scenario quiz.
- **Automated Quality Gates**: 25 unit & curriculum-integrity tests, TypeScript type-check (`npm run lint`), production bundle (`npm run build`), MIT `LICENSE`, `README.md`, and `CONTRIBUTING.md`.
- **100% Static Architecture**: Zero backend servers, zero database costs, zero API keys — scales infinitely on free static CDN hosting.

### 5-Minute Pre-Launch Polish (Do Before Pushing Public)
1. **Generate a 1200×630 Social Preview Image (`public/og-image.png`)**: Take a clean desktop screenshot of Lesson 8 (`pod-scaling-replicasets`) or the Load Balancer Simulator in Light or Dark mode, crop to `1200×630`, save to `public/og-image.png`, and add `<meta property="og:image" content="https://YOUR-DOMAIN/og-image.png" />` in `index.html`. Links with an OG image get **2–3× more clicks** on LinkedIn.
2. **Add Live Demo URL & GitHub Star Badge** to the top of `README.md` once deployed.
3. **Package metadata already set**: `package.json` and `metadata.json` are configured as `built-to-orchestrate` (`v1.0.0`, MIT).

---

## 2. Step-by-Step Open-Source Launch on GitHub

### Step 1: Create the Public Repository
1. Go to GitHub → **New Repository**:
   - **Repository name**: `built-to-orchestrate`
   - **Description**: `Interactive visual platform to master Linux, Networking, Load Balancing, Containers, Kubernetes (CKA/CKS) & Security — 65 step-by-step lessons + live simulators.`
   - **Visibility**: `Public`
   - **License**: Already included (`LICENSE` — MIT).
2. Push your local code:
   ```bash
   git init
   git add .
   git commit -m "feat: initial v1.0.0 release of Built to Orchestrate"
   git branch -M main
   git remote add origin https://github.com/trivediayush/built-to-orchestrate.git
   git push -u origin main
   ```

### Step 2: Enforce DevSecOps PR Checks & Owner-Only Merge Protection (Mandatory!)

This repository already ships with a full DevSecOps pipeline in **`.github/workflows/devsecops-pr.yml`**, **`.github/CODEOWNERS`**, **`.github/dependabot.yml`**, **`.github/PULL_REQUEST_TEMPLATE.md`**, and **`SECURITY.md`**.

Follow these 3 quick steps right after pushing to GitHub so **nobody can merge a PR without passing all DevSecOps checks AND getting your explicit Owner approval**:

1. **`.github/CODEOWNERS` & Owner Gate Are Already Configured for `@trivediayush`**:
   - All files and the `DevSecOps · Owner Merge Approval` workflow check are pre-configured for **Ayush Trivedi (`@trivediayush`)**.
2. **Enable GitHub Branch Protection on `main`** (*Settings → Branches → Add branch ruleset / protection rule* for `main`):
   - ✅ **Require a pull request before merging**
     - Required approvals: **`1`**
     - ✅ **Dismiss stale pull request approvals when new commits are pushed**
     - ✅ **Require review from Code Owners** *(forces YOUR explicit approval on every PR!)*
     - ✅ **Require approval of the most recent reviewable push**
   - ✅ **Require status checks to pass before merging** → ✅ **Require branches to be up to date** → Select all **6 DevSecOps checks**:
     1. `DevSecOps · Secret Scan (Gitleaks)`
     2. `DevSecOps · SAST (CodeQL)`
     3. `DevSecOps · Dependency & License SCA`
     4. `DevSecOps · Trivy Scan & SBOM`
     5. `DevSecOps · Quality, Tests & Build`
     6. `DevSecOps · Owner Merge Approval`
   - ✅ **Do not allow bypassing the above settings** (recommended) & **Block force pushes / deletions**.
3. **Configure Topics, Discussions & Tag `v1.0.0`**:
   - Add GitHub Topics: `kubernetes`, `docker`, `devops`, `devsecops`, `linux`, `networking`, `load-balancing`, `cka`, `cks`, `podman`, `k3s`, `open-source`.
   - Enable **GitHub Discussions** (*Settings → Features → Discussions*) and **Private Vulnerability Reporting** (*Settings → Code security and analysis*).
   - Tag your first release:
     ```bash
     git tag -a v1.0.0 -m "Built to Orchestrate v1.0.0 — 65 interactive lessons, 2 live labs & DevSecOps pipeline"
     git push origin v1.0.0
     ```

---

## 2.5 Activating Google AdSense (Optional Monetization)

**Built to Orchestrate** comes pre-wired with policy-compliant, zero-clutter Google AdSense support (`vite.config.ts` head script injector + `src/components/AdSlot.tsx` + strict `ca-pub-XXXXXXXXXXXXXXXX` validation in `src/logic/adsenseConfig.ts`):

- **By default (when env vars are blank)**: Zero AdSense scripts are loaded and zero ad boxes appear — keeping local development, previews, and self-hosted forks 100% clean.
- **How to turn AdSense ON for your live production domain**:
  1. Deploy to your own custom domain (e.g., `builttoorchestrate.dev`) — Google AdSense requires a top-level custom domain (not `localhost`).
  2. Apply at [adsense.google.com](https://www.google.com/adsense/start/) and copy your Publisher ID (`ca-pub-XXXXXXXXXXXXXXXX`).
  3. Set these **2 environment variables** in **Vercel / Cloudflare Pages / GitHub Actions** and redeploy:
     - `VITE_ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXXXXXX` *(injects Google's `<meta name="google-adsense-account">` + official async `adsbygoogle.js` verification script into `<head>` automatically!)*
     - `VITE_ADSENSE_SLOT_ID=1234567890` *(activates clean, non-intrusive responsive ad units at the bottom of Compare & Cheatsheets — never overlapping your interactive architecture diagrams!)*
  4. Create **`public/ads.txt`** with your publisher number (without `ca-`):
     ```text
     google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
     ```
  5. Wait for Google AdSense site review approval (typically 2–7 days). Keep a Privacy Policy link if enabling personalized ads in EEA/UK regions.

---

## 3. Free Production Hosting Options (Zero Monthly Cost)

Because **Built to Orchestrate** compiles into a pure static bundle (`dist/`) and uses hash routing (`#/lesson/step`), every route works out of the box with zero server rewrites.

### Option A: Vercel (Fastest — ~60 Seconds, Recommended)
1. Sign in to [vercel.com](https://vercel.com) with GitHub → **Add New Project** → select `built-to-orchestrate`.
2. Framework preset auto-detects **Vite**:
   - Build Command: `npm run build`
   - Output Directory: `dist`
3. Click **Deploy**. Every push to `main` auto-deploys, and every PR gets a live preview URL.
4. *(Optional)* Connect a memorable custom domain like `builttoorchestrate.dev` (~$12/yr on Cloudflare Registrar).

### Option B: Cloudflare Pages (Unlimited Free Bandwidth)
1. Sign in to Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Select `built-to-orchestrate`, Build command `npm run build`, Output directory `dist`.
3. Deploy globally across Cloudflare's edge network at $0/month.

### Option C: GitHub Pages (100% Inside GitHub)
1. In `vite.config.ts`, set `base: '/built-to-orchestrate/'` (only if deploying to `trivediayush.github.io/built-to-orchestrate`; keep `base: '/'` if using a custom domain).
2. Enable **Settings → Pages → Source: GitHub Actions**.
3. Add `.github/workflows/deploy.yml`:
   ```yaml
   name: Deploy to GitHub Pages
   on:
     push:
       branches: [main]
   permissions:
     contents: read
     pages: write
     id-token: write
   jobs:
     build-and-deploy:
       runs-on: ubuntu-latest
       environment:
         name: github-pages
         url: ${{ steps.deployment.outputs.page_url }}
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: 22
             cache: npm
         - run: npm ci
         - run: npm run build
         - uses: actions/upload-pages-artifact@v3
           with:
             path: dist
         - id: deployment
           uses: actions/deploy-pages@v4
   ```

---

## 4. LinkedIn Marketing Playbook for DevOps Engineers

As a DevOps engineer, you already have the **highest-converting audience on LinkedIn** (SREs, Cloud/Platform Engineers, DevOps learners, CKA/CKS exam takers, and Engineering Managers). The key is to **teach visually rather than pitch**.

### A. Pre-Launch LinkedIn Profile Setup (10 Minutes)
- **Featured Section**: Pin the live **Built to Orchestrate** URL and GitHub repo as your #1 Featured card.
- **Headline**: Add `Creator of Built to Orchestrate (Open Source)` at the end of your DevOps Engineer headline.
- **Record a 20–30 second crisp screen video (MP4 / GIF)** using OBS or Loom at `1440×900`:
  - Show clicking through **Linear Pod Scaling** (1 Pod → 2 Pods → 3 Pods connected live), switching **K8s → EKS → AKS → Podman**, toggling **Dark Mode**, and clicking **Send +10 Burst** in the **Load Balancer Simulator** while failing a backend health probe.
  - Native video + carousel posts consistently get **3–5× higher organic reach** on LinkedIn than plain text links.

### B. Launch-Day LinkedIn Post Template (Copy, Customize & Post)
> **Rule**: Put the live site & GitHub link in the **first comment** (or add them after 10 minutes), and attach your **25-second interactive demo video** directly to the post so LinkedIn's algorithm promotes it widely.

```text
Most Kubernetes tutorials dump 400 lines of YAML and expect you to imagine what happens inside the Linux kernel and control plane.

So I built an open-source, interactive visual platform to fix that: Built to Orchestrate.

No sign-ups. No paywalls. Just 65 step-by-step interactive lessons in strict Beginner → Advanced order:

1. Linux Internals (syscalls, PID 1, signals, cgroups, OOM killer, diagnostics)
2. Networking & Load Balancing (TCP/TLS, DNS, veth/bridges, iptables/eBPF, L4/L7, Round Robin vs Least-Conn vs Consistent Hashing)
3. Containers & Kubernetes (Docker, Podman, containerd, etcd Raft, Scheduler, CNI, Gateway API, K3s, kind, EKS, AKS, CKA depth)
4. Production Security (RBAC, CIS hardening, Supply Chain, Falco eBPF, KMS v2, SPIFFE mTLS, Incident Forensics — CKS depth)

My favorite parts to build:
→ Linear diagrams that evolve step-by-step in place (watch a single Pod scale into a ReplicaSet and drain gracefully without resetting the scene)
→ Switch any lesson live between Docker, Podman, K8s, K3s, kind, EKS, and AKS
→ Two interactive browser labs: a Cluster Orchestrator (inject OOMKilled / node failures!) and a Load Balancer Algorithm Simulator

It's 100% free and MIT open-source. If you're preparing for CKA/CKS, onboarding junior DevOps engineers, or refreshing cluster internals, give it a spin!

Live site + GitHub repo in the first comment 👇

What Kubernetes or Linux internal topic should the community add next?

#Kubernetes #DevOps #Docker #OpenSource #CloudNative #CKA #SRE #Linux
```

**First Comment (Post immediately after publishing):**
```text
🚀 Try it live (free, zero login): https://YOUR-LIVE-URL
⭐ Star or contribute on GitHub (MIT): https://github.com/trivediayush/built-to-orchestrate

If you find it helpful, a GitHub star or sharing it with a teammate studying for CKA/CKS means a ton!
```

### C. 4-Week DevOps Content Calendar (Keep Momentum Alive!)
Don't just post once on launch day — turn the platform into a **4-week educational mini-series** where each post teaches one concrete concept and links directly to that exact deep-linked lesson (`#/lesson-id/1`):

| Week | Post Format | Topic & Hook | Deep-Link Lesson |
|------|-------------|--------------|------------------|
| **Week 1** | 25s Video | Launch announcement — "I built an open-source visual platform for Linux, Networking & Kubernetes internals" | Home (`#/linux-kernel-syscalls/1`) |
| **Week 2** | 6-Slide PDF Carousel | "Docker vs Podman vs containerd: What actually happens when you run `docker run`?" (Export clean screenshots of the Compare view!) | `#/docker-vs-podman-architecture/1` |
| **Week 3** | 20s Video | "Why Round Robin breaks under uneven latency — watching Least Connections & Consistent Hashing live" (Screen-record the Load Balancer Lab failing a node!) | Labs → Load Balancer Simulator |
| **Week 4** | Text + Diagram Image | "Passing CKA & CKS by understanding what happens *under the hood* (etcd Raft, Scheduler scoring, NetworkPolicies & Falco eBPF)" | `#/control-plane-kubectl-apply/1` |

### D. High-Leverage DevOps Engagement Habits
- **Reply to every comment within the first 2 hours** — ask people what tooling they run in production (EKS vs AKS vs self-hosted K3s/kubeadm).
- **Share genuinely in DevOps comment threads**: Whenever someone asks *"Best free resources to learn Kubernetes internals or CKA?"*, share a direct deep link to a relevant lesson.
- **Acknowledge early contributors publicly on LinkedIn**: When someone opens your first PR or issue, thank them in a post — this sparks a flywheel of open-source contributions.

---

## 5. High-Impact Communities Beyond LinkedIn

To accelerate GitHub stars and real-world industry recognition during Launch Week:

1. **Reddit**:
   - `r/kubernetes`, `r/devops`, `r/docker`, `r/selfhosted`, `r/linuxadmin`
   - *Tip*: Write a genuine builder post (*"I built a free open-source visual simulator for Linux, Load Balancing & K8s internals — looking for technical feedback from senior engineers"*). Engineers love inspecting accuracy and suggesting edge cases.
2. **Hacker News (`Show HN`)**:
   - Title: `Show HN: Built to Orchestrate – Interactive visual guide to Linux, Networking & K8s`
   - Post between **8:00–10:30 AM US Eastern** on Tuesday–Thursday and stay active answering technical questions.
3. **KubeWeekly (Official CNCF Newsletter)**:
   - Submit your live URL & GitHub repo to CNCF's weekly Kubernetes newsletter (`kubeweekly.io`) — getting featured puts your project in front of tens of thousands of K8s practitioners overnight.
4. **CNCF Slack & Dev.to / Hashnode**:
   - Write a short engineering blog post (*"How I modeled 65 interactive Kubernetes & Linux diagrams in pure TypeScript + SVG"*) and share it in CNCF Slack's `#kubernetes-users` / `#showcase` channels.
