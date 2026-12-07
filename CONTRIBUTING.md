# Contributing to Built to Orchestrate

Thank you for helping make Linux, networking, load balancing, container, and Kubernetes internals visual, accurate, and accessible to everyone!

## Authoring Linear Lessons

Every lesson in `src/data/lessons*.ts` is authored using `buildLinearSteps()` from `src/logic/linearScene.ts`:

1. Keep existing node IDs anchored in place across consecutive steps (`updateNodes` for status/label changes, `addNodes` for newly introduced components, `removeNodeIds` only when simulating eviction, scale-down, or drain).
2. Keep SVG coordinates spaced comfortably inside `x: 90..730`, `y: 78..385` so node labels and status pills never overlap.
3. Add `runtimeOverrides` whenever behavior differs meaningfully across `docker`, `podman`, `containerd`, `k8s`, `k3s`, `kind`, `eks`, or `aks`.

## Verification Before Opening a PR

Run the automated test suite (which enforces 100% linear node continuity and valid edges across every lesson), type check, and production build:

```bash
npx tsx --test src/logic/courseEngine.test.ts src/logic/clusterSimulator.test.ts src/logic/loadBalancerSimulator.test.ts src/logic/stageCamera.test.ts
npm run lint
npm run build
```

## Licensing & Contributor Terms

By opening a pull request to **Built to Orchestrate**, you agree that:
- Source code contributions are licensed under the **Apache License 2.0** ([LICENSE](./LICENSE)).
- Curriculum/lesson contributions under `src/data/` are licensed under **CC BY-NC-SA 4.0** ([CONTENT_LICENSE.md](./CONTENT_LICENSE.md)).
- The **Built to Orchestrate** name, logo, and brand identity remain reserved trademarks of **Ayush Trivedi** ([NOTICE](./NOTICE)).
