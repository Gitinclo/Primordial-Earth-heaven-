---
name: Release Checklist
about: Standard verification checklist for cutting a new release
title: "[Release Checklist] "
labels: release
assignees: ""
---

## Release Version
`vX.Y.Z`

## Pre-Release Gates
- [ ] `npm run lint` passes with zero TypeScript errors
- [ ] `npx --yes tsx --test src/core/planetMath.test.ts` passes 100%
- [ ] `npm run build` produces clean `dist/` bundle
- [ ] Continuous zoom verified from 2,500,000 km orbit to 1 m surface (`>= 36,000 px/km²`)
- [ ] 32×32×32 Voxel Citadel mounts flush with zero jitter
- [ ] `CHANGELOG.md` and `RELEASE_NOTES.md` updated
