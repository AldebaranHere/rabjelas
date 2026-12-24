# RABJelas — Platform Audit & Transparansi RAB Publik

**Event:** AXIS 2026 - Front-end Development

---

## 1. Problem Statement & Civic Impact

Public and institutional budgets (*Rencana Anggaran Biaya* / RAB) in Indonesia—such as *Dana Desa*, *Dana Kelurahan*, and campus facility procurements—are typically distributed as static spreadsheets or PDFs. Citizens and budget verifiers (*verifikator / bendahara*) lack a fast, transparent, zero-friction tool to:

1. Verify whether proposed unit prices comply with official **PMK SBM Kemenkeu** (*Standar Biaya Masukan*) and **SHSD Kota Semarang / Provinsi Jawa Tengah** ceilings,
2. Detect duplicate line items and undocumented cost assumptions before disbursement, and
3. Prove cryptographically that an approved budget has not been silently altered after sign-off.

**`RABJelas`** addresses all three gaps as a **100% client-side, zero-login civic audit ledger** with deterministic verification math, transparent regulation citations, and a live Web Crypto `SHA-256` tamper-evident audit chain.

---

## 2. Core Features

- **Deterministic SBM/SHSD Reference Checking (28 Curated Entries):** Every line item is matched deterministically by exact `sbmCode` or normalized alias + compatible unit against embedded PMK SBM Kemenkeu and SHSD Semarang/Jawa Tengah ceilings:
  - `≤ 10%` above ceiling → **`WAJAR`**
  - `> 10%` to `30%` → **`PERLU_KLARIFIKASI`**
  - `> 30%` → **`INDIKASI_MARKUP`**
  - Unmatched items → explicitly labeled **`NON_SBM`** (*"Tidak tercakup plafon SBM — perlu verifikasi manual"*). RABJelas never fabricates or guesses ceilings.
- **Duplicate Line-Item Detection & Transparent 0–100 Fairness Score:** Flags normalized `uraian + satuan` duplicates and exposes every point deduction (`BASE`, `MARKUP`, `KLARIFIKASI`, `DUPLIKAT`, `HASH_CHAIN`) openly in the UI.
- **Zero-Login Role Switcher (`Publik / Warga` ↔ `Verifikator / Bendahara`):** Opens directly on 3 realistic synthetic Semarang/Jawa Tengah projects (*Drainase Kel. Tembalang*, *Lab Komputer Kampus Vokasi*, *Pelatihan UMKM Kec. Banyumanik*) with `localStorage` (`rabjelas_v1`) persistence, safe in-memory fallback, verification progress bar, 1-click batch **`Sesuaikan Semua ke Plafon SBM`** with confirmation preview, and 1-click `Reset Demo`.
- **Interactive SBM/SHSD Reference Catalog (`Referensi SBM` Tab):** Dedicated searchable and category-filterable browser for all 28 embedded PMK SBM Kemenkeu / SHSD Kota Semarang/Jawa Tengah ceilings, aliases, units, and regulation citations.
- **Sortable Audit Table & Web Crypto `SHA-256` Audit Chain:** Sort line items by *Potensi Penghematan*, *Selisih (%)*, *Subtotal*, or *Uraian* across desktop headers and mobile selector. Every approval, ceiling revision, batch remediation, or clarification request appends a linked `SHA-256` block sealing the canonical JSON snapshot. Includes **`Simulasikan Manipulasi Data`** and 1-click **`Pulihkan Integritas`**.
- **Custom CSV Import, Counter-Proposal Export & Printable Berita Acara:** Drag-and-drop CSV upload (with Indonesian header aliases like `nama_item`, `qty`, `harga` and `Rp 98.600` parsing), 1-click template download, 1-click sample anomalous CSV loader, instant 3-point pre-check validation, RFC4180 Counter-Proposal CSV export, and clean `@media print` *Berita Acara Verifikasi RAB*.

---

## 3. Architecture & Strict Pure Core Boundary

All domain logic lives in `src/lib/core/` with **zero React, DOM, `window`, or network imports**, ensuring deterministic execution across both browsers and Node/Vitest:

```text
rabjelas/
├── src/
│   ├── lib/
│   │   ├── core/                     # PURE TypeScript ONLY (zero React/DOM/window imports)
│   │   │   ├── types.ts              # Canonical domain types & enums
│   │   │   ├── sbm-checker.ts        # SBM/SHSD lookup, 10%/30% flags, duplicate detection
│   │   │   ├── integrity-score.ts    # Transparent 0–100 Fairness Score + factor breakdown
│   │   │   ├── hash-chain.ts         # Web Crypto SHA-256 blocks, verifyChain, simulateTamper
│   │   │   ├── csv-codec.ts          # RFC4180 CSV parser, pre-check validator, exporter
│   │   │   └── __tests__/            # 38 deterministic Vitest unit tests (4 suites)
│   │   ├── storage/
│   │   │   └── demo-store.ts         # localStorage (rabjelas_v1) + memory fallback + reset
│   │   └── format.ts                 # IDR currency, compact rupiah, delta & timestamp formatters
│   ├── data/
│   │   ├── sbm-rates.json            # 28 curated PMK SBM & SHSD Semarang/Jateng ceilings
│   │   └── seed-projects.json        # 3 synthetic Semarang/Jawa Tengah RAB projects
│   ├── components/                   # Custom Tailwind CSS v4 UI (Civic Audit Ledger)
│   │   ├── Navbar.tsx                # Compact header + Role Switcher + Reset Demo
│   │   ├── KpiStrip.tsx              # 4 tabular-nums KPI cards
│   │   ├── BudgetComparisonChart.tsx # Lazy-loaded Recharts horizontal category comparison
│   │   ├── AuditTable.tsx            # Container-responsive sortable/filterable table + batch remediation
│   │   ├── CitationDrawer.tsx        # Native <dialog> detail drawer + Verifikator actions
│   │   ├── HashChainPanel.tsx        # Linked SHA-256 timeline + Tamper Simulator + Alert Banner
│   │   ├── SbmReferencePanel.tsx     # Searchable catalog of 28 embedded SBM/SHSD reference ceilings
│   │   ├── CsvUploadPanel.tsx        # Drag-and-drop CSV + pre-check + sample/template loader
│   │   ├── PrintReport.tsx           # Clean @media print "Berita Acara Verifikasi RAB"
│   │   └── StatusBadge.tsx           # WCAG AA (>= 4.5:1) status & duplicate badges
│   └── pages/
│       ├── LandingPage.tsx           # Product-first hero with live flagged-row preview
│       ├── AuditWorkspace.tsx        # Primary audit dashboard (Rincian RAB | Jejak SHA-256 | Referensi SBM)
│       └── UploadPage.tsx            # Custom CSV upload & validation workflow
├── public/
│   ├── favicon.svg
│   └── sample-rab-bermasalah.csv     # Ready-to-test sample CSV with realistic anomalies
├── vercel.json                       # Static SPA rewrite configuration
├── LICENSE                           # MIT License
└── SPEC.md                           # Single-source product & engineering specification
```

---

## 4. Local Setup, Build & Verification

**Requirements:** Node.js 20+ (tested on Node 24) and npm. Zero environment variables or backend services are required.

```bash
# Install dependencies
npm install

# Run local dev server
npm run dev

# Run deterministic unit test suite (38 tests across 4 files)
npm run test

# Run strict TypeScript typecheck
npx tsc --noEmit

# Build static production bundle (dist/)
npm run build

# Preview production bundle locally
npm run preview
```

### Verified Quality Metrics
- **Unit Tests (`npm run test`):** 38/38 passed across `sbm-checker.test.ts` (11), `integrity-score.test.ts` (8), `hash-chain.test.ts` (9), and `csv-codec.test.ts` (10).
- **Lighthouse (`npm run build && npm run preview`):**
  - `/` (Landing Page): **Performance 100 · Accessibility 100 · Best Practices 100**
  - `/#/audit` (Audit Workspace): **Performance 99 · Accessibility 100 · Best Practices 100**
- **Responsive & Hygiene:** 0px horizontal overflow across `/`, `/audit`, and `/upload` at `375px` mobile and `1440px` desktop, native `<dialog>` keyboard/Escape support, 0 console errors, 0 broken assets.

### Static Edge Deployment
- **Vercel:** Import the GitHub repository into Vercel (configured via `vercel.json` with SPA fallback rewrites to `/index.html`, output `dist`).
- **Cloudflare Workers Static Assets:** Sign in with `cf auth login` (or set `CLOUDFLARE_API_TOKEN`) and deploy `dist/` with `single-page-application` not-found handling.

---

## 5. Evidence Boundary & Synthetic Data Notice

- Reference ceilings in `src/data/sbm-rates.json` follow the structure and unit conventions of **PMK Standar Biaya Masukan (SBM) Kemenkeu** and **SHSD Kota Semarang / Provinsi Jawa Tengah** for demonstration purposes.
- All three preloaded RAB projects in `src/data/seed-projects.json` and `public/sample-rab-bermasalah.csv` are **100% synthetic demonstration datasets** containing **zero real personal PII** (no real NIK, phone numbers, email addresses, or real officials' names).
- Line items without a matching official reference ceiling are explicitly marked **`NON_SBM`** for manual HPS / market-survey verification.

---

## 6. Transparent AI-Assisted Development Disclosure

This project was architected and built using a spec-driven, human-in-the-loop workflow with AI coding assistance:
- **Human Ownership & Architecture:** Product problem framing, civic governance scope, SBM/SHSD evidence boundaries, phased delivery gates (`SPEC.md` & `AGENTS.md`), visual design direction (*Civic Audit Ledger*), and end-to-end verification decisions were defined and reviewed by the team.
- **Deterministic Verification:** All core financial math, variance thresholds, duplicate detection, SHA-256 hash-chain verification, and CSV parsing are pure deterministic TypeScript verified by 38 automated Vitest unit tests, strict TypeScript checks, live browser testing, and Lighthouse audits—no LLM calls exist anywhere in the runtime application.

---

## License

Licensed under the [MIT License](./LICENSE).
