## Summary
<!-- Clearly describe what this PR adds or fixes -->

## Type of Change
- [ ] New lesson or curriculum improvement
- [ ] Interactive simulator / diagram enhancement
- [ ] Bug fix or accessibility improvement
- [ ] Security / DevSecOps update
- [ ] Documentation update

## DevSecOps & Quality Checklist
- [ ] No API keys, tokens, credentials, or hardcoded publisher IDs added
- [ ] No unsafe DOM sinks (`dangerouslySetInnerHTML`, `innerHTML`, `eval`) introduced
- [ ] `npm run lint` passes with zero errors
- [ ] All unit & linear continuity tests pass (`npx tsx --test src/logic/*.test.ts`)
- [ ] `npm run build` succeeds cleanly
- [ ] Requested review from the repository owner (`CODEOWNERS`)
