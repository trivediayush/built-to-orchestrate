![Built to Orchestrate — Visual Linux, Docker & Kubernetes Guide](./public/og-card.png)

# Built to Orchestrate

**See how Linux, networking, containers, and Kubernetes actually work — through interactive visual lessons and live browser labs.**

[Live Platform](https://built-to-orchestrate.vercel.app/) · [LLM Index](https://built-to-orchestrate.vercel.app/llms.txt) · [Code: Apache-2.0](./LICENSE) · [Content: CC BY-NC-SA 4.0](./CONTENT_LICENSE.md) · [Contributing](./CONTRIBUTING.md) · [Security](./SECURITY.md)

---

## About the Platform

**Built to Orchestrate** is a free, open-source visual learning platform designed for both complete beginners and practicing DevOps/platform engineers. Instead of walls of text, it breaks down real production infrastructure step by step with animated isometric architecture diagrams, side-by-side runtime comparisons, and interactive simulators that run right in your browser.

No account or login is required. Switch seamlessly between **Beginner mode** (everyday analogies) and **Engineer mode** (kernel, runtime, and Kubernetes internals), and translate the entire platform live into **English (default)**, **Hindi (हिन्दी)**, and **Spanish (Español)**.

---

## What You Can Explore

| Section | Highlights |
| --- | --- |
| **Interactive Lessons** | **14 sequential modules & 65 visual lessons** across Linux Internals, Networking & Load Balancing, Containers & Kubernetes (CKA), and Security & Incident Response (CKS). Every lesson steps through animated architecture diagrams with runtime toggles. |
| **Cluster Lab** | Live Kubernetes controller reconciliation simulator featuring Pod scaling, OOMKill self-healing, and **zero-downtime rolling updates** (`maxSurge=1`, `maxUnavailable=0` brings `v2` Pods Ready before terminating `v1`). |
| **YAML Studio** | Editable Kubernetes manifest tracer with **19 production templates** (including `Deployment`, `StatefulSet`, `DaemonSet`, `CronJob`, `PodDisruptionBudget`, `ResourceQuota`, Gateway API `HTTPRoute`, `RBAC`, `NetworkPolicy`, and `Helm Release`) plus an inline **before/after unified diff viewer**. |
| **Hands-On Challenges** | **5 guided CKA/CKS missions** — fix a failing readiness probe, repair a mismatched Service selector, harden a Pod for Restricted Pod Security Standards, resolve OOMKilled limits, and scale cleanly during a live traffic spike — with instant pass/fail verification. |
| **Load Balancer Lab** | Interactive L4/L7 traffic routing simulator covering Round Robin, Smooth Weighted Round Robin, Least Connections, and Consistent Hashing with live failover. |
| **Runtime Compare** | Side-by-side internal architecture comparison of **Docker Engine, Podman, containerd, Kubernetes, K3s, kind, AWS EKS, and Azure AKS**. |
| **Cheatsheets & Quizzes** | Copy-ready Linux diagnostics, networking, Docker, Podman, `kubectl`, CKA, and CKS security commands plus interactive scenario checks. |

---

## Built-In Translation (EN · HI · ES)

Instead of hardcoding separate prose files for every language, the platform runs a cached Express proxy (`POST /api/translate`) paired with a React-safe DOM translator that translates lesson prose, diagrams, comparisons, labs, and UI labels live into **Hindi** and **Spanish** (and restores **English** instantaneously). Code blocks, YAML manifests, CLI commands, URLs, and brand names are automatically preserved verbatim.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, `lucide-react`, `motion`
- **State & i18n:** `i18next` / `react-i18next` (language detection & persistence) + live cached translation proxy
- **Server:** Express (`server.ts`) mounting Vite middleware in development and serving static builds + `/api/translate`
- **Testing:** Built-in Node test runner via `tsx --test` covering curriculum continuity, simulator fidelity, YAML parsing/diffing, challenge validation, camera math, translator filtering, and SEO metadata
- **Hosting & Discovery:** Vercel (`vercel.json`) with Schema.org JSON-LD `@graph`, OpenGraph/Twitter cards, `sitemap.xml`, `robots.txt`, `llms.txt`, and `llms-full.txt`

---

## Run Locally

**Prerequisites:** Node.js 22+ and npm

```bash
# 1. Clone the repository
git clone https://github.com/trivediayush/built-to-orchestrate.git
cd built-to-orchestrate

# 2. Install dependencies
npm install

# 3. Start the dev server (Express + Vite on http://localhost:3000)
npm run dev
```

### Verification & Production Build

```bash
# Run unit tests across simulators, curriculum, challenges, diffing, translator & SEO
npx tsx --test src/logic/*.test.ts src/i18n/*.test.ts

# Type-check with TypeScript
npm run lint

# Build production bundle into dist/
npm run build

# Start production server
npm start
```

No API keys are required to run the platform locally.

---

## Machine-Readable Discovery

For search engines, researchers, and AI assistants:

- **Live App:** [`https://built-to-orchestrate.vercel.app/`](https://built-to-orchestrate.vercel.app/)
- **LLM Overview (`llms.txt`):** [`https://built-to-orchestrate.vercel.app/llms.txt`](https://built-to-orchestrate.vercel.app/llms.txt)
- **Full 65-Lesson Index (`llms-full.txt`):** [`https://built-to-orchestrate.vercel.app/llms-full.txt`](https://built-to-orchestrate.vercel.app/llms-full.txt)
- **Sitemap:** [`https://built-to-orchestrate.vercel.app/sitemap.xml`](https://built-to-orchestrate.vercel.app/sitemap.xml)

---

## Open Source & Licensing

Built to Orchestrate uses a **dual-license model** to keep the software freely reusable while protecting the original curriculum from commercial cloning:

| Scope | License | Summary |
| --- | --- | --- |
| **Application Code** (outside `src/data/`) | **[Apache License 2.0](./LICENSE)** | Free to use, modify, and distribute under Apache-2.0 (the same license used by Kubernetes), including patent grant and trademark exclusion. |
| **Educational Content** (`src/data/`) | **[CC BY-NC-SA 4.0](./CONTENT_LICENSE.md)** | Free for personal study, non-commercial sharing, and open-source contributions with attribution. Commercial or ad-monetized clones require written permission. |
| **Name, Logo & Brand** | **All Rights Reserved ([NOTICE](./NOTICE))** | The **Built to Orchestrate** name, logo, and official domain remain reserved trademarks of Ayush Trivedi. |

---

## Contributing & Security

- **Contributing:** Improvements to lessons, diagrams, labs, simulators, and accessibility are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.
- **Security:** Found a vulnerability? See [SECURITY.md](./SECURITY.md) for responsible disclosure instructions.
- **Commercial / Licensing Inquiries:** `ayushtrivedi415@gmail.com`

---

Created and maintained by **[Ayush Trivedi (`@trivediayush`)](https://github.com/trivediayush)**.
