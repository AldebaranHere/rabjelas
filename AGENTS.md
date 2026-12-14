# AGENTS.md — RABJelas Engineering Rules

Follow `SPEC.md` strictly as the single source of truth for product scope, domain logic, visual design, and phased delivery.

## Workflow & Verification Gates
1. **Execute one phase at a time** (Phase 1 → Phase 5 in `SPEC.md`). Do not start the next phase until the current phase gate passes (`npm run test`, `npx tsc --noEmit`, `npm run build`).
2. **Initial Repo Hygiene (before first commit):**
   - Create a complete `.gitignore` (`.env*`, `node_modules/`, `dist/`, `coverage/`, OS/editor files, logs/caches).
   - Add an **MIT `LICENSE`** file at the repository root.
   - **`.env.example`:** Do **NOT** create `.env.example` while the app remains 100% client-side static with zero environment variables. If any API key or `VITE_*` secret/config is introduced later, immediately add `.env.example` with dummy values and never commit real `.env` files.
3. **Small Atomic Commits:** Keep commits clean and scoped per phase or feature slice.
4. **Final `README.md` in Phase 5:** Keep a minimal placeholder during Phases 1–4, then write the complete `README.md` in Phase 5 so every URL, feature, and test count matches shipped code 100%.

## Architecture & Code Discipline
- **Strict Pure Core (`src/lib/core/`):** Zero React, DOM, `window`, or network imports. All SBM matching, fairness scoring, SHA-256 hash-chain verification, and CSV parsing must be deterministic and unit-tested with `vitest` (35+ tests).
- **Evidence Honesty:** Never fabricate SBM ceilings for unmatched items (always label them `NON_SBM`) and never introduce real personal PII into seed data or tests.
- **Zero Backend Failure Surface:** Persist demo state in `localStorage` with a safe in-memory fallback and a 1-click `Reset Demo` control.

## UI/UX & Craft Guardrails
- **Custom Tailwind UI Only:** No pre-made landing/admin templates, no website builders, no generic purple-blue AI gradients, and no `"Coming soon"` placeholder cards.
- **Civic Audit Ledger Polish:** Follow the semantic tokens in `SPEC.md` (Deep Civic Emerald `#0F766E`, WCAG AA ≥ 4.5:1 status badges, `Plus Jakarta Sans` + `JetBrains Mono` with `tabular-nums` on every numeric value).
- **Native Controls & Accessibility:** Use native `<dialog>` for drawers/mobile filters, `≥ 44×44 px` mobile touch targets, and `≥ 16 px` mobile inputs.
- **Zero-Error Bar:** Verify 0 browser console errors, 0 broken assets, responsive layouts at `375px` and `1440px`, and Lighthouse Performance/Accessibility/Best Practices ≥ 95 before deploying.
