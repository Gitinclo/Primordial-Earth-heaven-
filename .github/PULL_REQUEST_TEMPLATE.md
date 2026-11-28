## Summary
Describe what changed and why.

## Linked Issues
Closes #

## Verification Checklist
- [ ] `npm run lint` (`tsc --noEmit`) passes cleanly
- [ ] `npx --yes tsx --test src/core/planetMath.test.ts` passes
- [ ] `npm run build` succeeds
- [ ] No raw `10^9 m` coordinates passed directly to Float32 GPU buffers (64-bit RTE preserved)
- [ ] No GPU memory leaks (`.dispose()` called on geometries/textures/materials)
- [ ] Relevant documentation updated
