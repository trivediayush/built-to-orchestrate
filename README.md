# Built to Orchestrate v2.0

An interactive visual engineering studio for learning **Linux internals, Networking, eBPF, Docker, Podman, containerd, Kubernetes (CKA & CKS), and Platform SRE** — from your first syscall to debugging production outages.

**Live:** https://built-to-orchestrate.vercel.app/  
**Repo:** https://github.com/trivediayush/built-to-orchestrate

## What's New in v2.0.0

- **English-Only, Instant First Paint:** Removed all runtime translation layers and fake preloader overlays for a crisp, fast, single-language experience.
- **Crisp Swiss Technical Grid Theme:** Clean light studio canvas with vibrant Coral, Violet, Magenta, and Crimson architectural accents and dark code terminals.
- **Real History API Routing (`wouter`):** Clean shareable URLs (`/learn/:lessonId/:step`, `/labs/cluster`, `/labs/incidents/:id`, `/compare/:left-vs-:right`, `/runbooks`). Legacy `#/` links automatically redirect.
- **15 Modules · 70 Interactive Lessons:** Expanded with **eBPF Internals (XDP & TC)** and a new **Module 15: Platform Engineering & Modern SRE** (CRDs/Operators, Progressive Delivery, Zero-Downtime Upgrades/PDBs, and GPU/DRA AI Scheduling).
- **Dual-Audience Technical Depth:** Toggle between **Simple Analogy** and **Deep Internals**, view syntax-highlighted YAML/CLI code blocks, always-visible Production Gotchas, Verify commands, and active-recall Quick Checks.
- **Live Browser `kubectl` Mini-Terminal:** Practice `get pods`, `get nodes`, `get events`, `top pods`, `describe`, `logs`, `scale`, `set image`, `delete`, `cordon`, `uncordon`, and `drain` directly against the live simulated cluster with `Tab` autocomplete and command history.
- **15 Progressive Incident Labs:** 14 broken-YAML challenges + 1 live cluster traffic-spike challenge across CKA, CKS, and SRE domains with diff previews and progress persistence.
- **Interactive SRE Runbooks & Calculators:** Symptom-to-root-cause diagnostic trees plus live **Pod QoS Class** and **Pod-CIDR Capacity** calculators.
- **Bi-Directional YAML ↔ Stage Sync:** Hover YAML blocks to spotlight corresponding cluster nodes (and vice versa), plus click any node on the isometric canvas to inspect its links.

## Local Development

```bash
npm install
npm run dev
```

## Scripts

```bash
npm run test     # Run pure TypeScript logic unit tests
npm run lint     # Type-check with tsc --noEmit
npm run seo      # Regenerate public/sitemap.xml, llms.txt & llms-full.txt
npm run build    # Production build
```

## License

MIT © Ayush Trivedi
