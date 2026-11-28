# Justfile — Primordial BRBGW Planet Engine developer tasks

set shell := ["bash", "-cu"]

default:
  @just --list

# Install npm dependencies
install:
  npm install

# Start Vite development server on port 3000
dev:
  npm run dev

# Run TypeScript strict type-checking
lint:
  npm run lint

# Run deterministic planetary math, RTE 64-bit, TBN & BRBGW unit tests
test:
  npx --yes tsx --test src/core/planetMath.test.ts

# Clean and run production Vite build
build:
  npm run clean
  npm run build

# Preview production build locally
preview:
  npm run preview

# Full local verification gate (lint + tests + clean production build)
check: lint test build
