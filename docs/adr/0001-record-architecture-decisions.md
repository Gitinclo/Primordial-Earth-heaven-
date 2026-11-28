# 1. Record Architecture Decisions

Date: 2026-11-28

## Status

Accepted

## Context

The Primordial BRBGW Planet Engine combines a $1{,}000{,}000\text{ km}$ 64-bit spherical renderer, procedural Web Worker tile streaming, GLSL scattering shaders, and a 32×32×32 voxel surface bridge. Significant technical choices (such as RTE origin rebasing, Philip Nowell spherified cube projection, LRU cache budgets, and BRBGW alpha-channel band encoding) carry long-term precision and compatibility consequences.

## Decision

We will record architecturally significant decisions as numbered Architecture Decision Records (ADRs) under `docs/adr/` following the format in [TEMPLATE.md](TEMPLATE.md).

## Consequences

- Every structural change to coordinate precision, quadtree LOD rules, shader encoding contracts, or voxel serialization has an auditable rationale.
- Contributors and AI coding agents can review historical constraints before modifying core invariants.
