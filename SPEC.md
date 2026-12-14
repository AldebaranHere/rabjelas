# RABJelas — Product & Engineering Specification

**Project:** `RABJelas` — Platform Audit & Transparansi Rencana Anggaran Biaya (RAB) Publik
**Event:** Techcomfest 2027 — Web Application Competition (Sub-Theme 1: Smart Governance & Public Service, SDG 16)
**Deliverables:** Live Hosted Web App · Public Single GitHub Monorepo · Demo Video (Google Drive)

---

## 1. Overview & Problem Statement

Public and institutional budgets (*Rencana Anggaran Biaya* / RAB) in Indonesia—such as *Dana Desa*, *Dana Kelurahan*, and campus facility procurements—are typically circulated as static spreadsheets or PDFs. Citizens and budget verifiers (*verifikator/bendahara*) lack a fast, transparent way to:
1. Check whether proposed unit prices comply with official **SBM Kemenkeu (PMK Standar Biaya Masukan)** or **SHSD Jawa Tengah** ceilings,
2. Spot duplicate line items or undocumented cost assumptions, and
3. Verify that an approved budget has not been silently altered after sign-off.

**`RABJelas`** solves this with a deterministic, client-side civic audit platform:
- **Cited Reference-Price Verification:** Every RAB line item is checked deterministically against an embedded SBM/SHSD ceiling table and displays its exact regulation source. Items without an official ceiling are explicitly labeled **`Non-SBM (Verifikasi Manual)`**—no guessed numbers or LLM-invented prices.
- **Instant Seeded Demos + Custom CSV Audit:** Ships with 3 realistic Semarang/Jawa Tengah synthetic RABs accessible with zero login, plus drag-and-drop CSV upload, live pre-check validation, Counter-Proposal CSV export, and printable *Berita Acara Verifikasi RAB*.
- **Tamper-Evident SHA-256 Audit Chain:** Every approval or revision seals a Web Crypto `SHA-256` hash-chained block. A built-in **`Simulasikan Manipulasi Data`** control lets reviewers deliberately alter a historical rupiah value and immediately observe integrity failure, broken block index, and exact rupiah diff.
- **Zero-Login Role Switcher:** Instant toggle between **`Publik / Warga`** (public transparency & integrity audit) and **`Verifikator / Bendahara`** (approve, revise to SBM ceiling, add notes, seal revision blocks).

---

## 2. Hard Constraints & Quality Bar

- **Single Public Monorepo:** All frontend code, domain logic, seed data, and tests live in one repository.
- **Custom UI Only:** Build all UI components from scratch with Tailwind CSS (utility/icon/chart libraries like `lucide-react` and `recharts` are permitted; no pre-built landing or admin templates).
- **Zero Login Wall:** The core audit workspace must open directly into a populated RAB without authentication.
- **Zero Backend Failure Surface:** 100% client-side static edge app (`localStorage` persistence with safe in-memory fallback + 1-click `Reset Demo`).
- **Performance & Hygiene Targets:**
  - Zero runtime console errors, zero hydration mismatches, zero broken images/SVGs.
  - Chrome Lighthouse **Performance ≥ 95**, **Accessibility ≥ 95**, **Best Practices ≥ 95**.
  - Full responsive support across **375px mobile** and **1440px desktop**.
- **Privacy & Evidence Honesty:** Use synthetic Indonesian project data only (zero real personal NIK, phone numbers, or real officials' PII). Display a clear evidence-boundary notice distinguishing official SBM/SHSD reference structures from synthetic demonstration datasets.

---

## 3. Tech Stack & Architecture

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | React 19 + TypeScript (`strict: true`) + Vite | Fast build, clean static output, zero SSR hydration overhead. |
| **Styling** | Tailwind CSS + semantic CSS custom properties | Custom visual identity with high-contrast WCAG AA tokens. |
| **Visualization & Icons** | `recharts` + `lucide-react` | Clean category budget comparisons and crisp iconography. |
| **Routing** | Client-side router with static SPA fallback (or hash routing) | Guarantees direct URL refreshes never 404 on static edge hosting. |
| **Testing** | `vitest` | Fast, deterministic unit test suite for all core domain modules. |
| **Persistence** | `localStorage` (`rabjelas_v1`) + memory fallback | Survives reload with zero login and 1-click state reset. |
| **Deployment** | Static edge hosting (Cloudflare Workers Static Assets or Vercel) | Sub-1s global load, zero cold starts. |

### Strict One-Way Module Boundaries
```text
rabjelas/
├── src/
│   ├── lib/
│   │   ├── core/                     # PURE TypeScript ONLY (zero React, DOM, or window imports)
│   │   │   ├── types.ts              # Canonical domain types & enums
│   │   │   ├── sbm-checker.ts        # Deterministic ceiling lookup, variance flags, duplicate detection
│   │   │   ├── integrity-score.ts    # Transparent 0–100 RAB Fairness Score calculator
│   │   │   ├── hash-chain.ts         # Web Crypto SHA-256 block builder, chain verifier & tamper helper
│   │   │   ├── csv-codec.ts          # RFC4180 CSV parser, pre-check validator & counter-proposal exporter
│   │   │   └── __tests__/            # Vitest unit test suite (35+ deterministic tests)
│   │   │       ├── sbm-checker.test.ts
│   │   │       ├── integrity-score.test.ts
│   │   │       ├── hash-chain.test.ts
│   │   │       └── csv-codec.test.ts
│   │   └── storage/
│   │       └── demo-store.ts         # localStorage wrapper, seed hydration & resetDemo()
│   ├── data/
│   │   ├── sbm-rates.json            # 25–30 curated SBM Kemenkeu / SHSD Jateng reference rates
│   │   └── seed-projects.json        # 3 synthetic Semarang/Jawa Tengah RAB projects
│   ├── components/
│   │   ├── Navbar.tsx                # Compact non-sticky header + Role Switcher + Reset Demo
│   │   ├── KpiStrip.tsx              # 4 KPI cards with tabular-nums
│   │   ├── BudgetComparisonChart.tsx # Horizontal bar chart: Diajukan vs. Plafon SBM per kategori
│   │   ├── AuditTable.tsx            # Filterable line-item table with status badges & citation trigger
│   │   ├── CitationDrawer.tsx        # Native <dialog> detail drawer + Verifikator actions
│   │   ├── HashChainPanel.tsx        # Linked SHA-256 block timeline + Tamper Simulator controls
│   │   ├── CsvUploadPanel.tsx        # Drag-and-drop CSV + live pre-check + sample loader + export
│   │   └── PrintReport.tsx           # Clean @media print "Berita Acara Verifikasi RAB"
│   ├── pages/
│   │   ├── LandingPage.tsx           # Product-first landing page with live flagged-item preview
│   │   ├── AuditWorkspace.tsx        # Primary audit dashboard (Rincian RAB | Jejak SHA-256 tabs)
│   │   └── UploadPage.tsx            # Custom CSV upload, validation & export workflow
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css                     # Semantic tokens, font imports, tabular-nums, @media print
├── public/
│   └── sample-rab-bermasalah.csv     # Ready-to-test sample CSV with realistic anomalies
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 4. Core Domain Specifications (`src/lib/core/`)

### 4.1 SBM Reference Matching & Anomaly Detection (`sbm-checker.ts`)
Each `RabItem` includes: `id`, `kategori` (`Material` | `Peralatan` | `Jasa` | `Operasional` | `Konsumsi`), `uraian`, `spesifikasi`, `satuan`, `volume`, `hargaSatuan`, `sbmCode?`, `catatanVerifikator?`, `statusVerifikasi` (`MENUNGGU` | `DISETUJUI` | `REVISI_DIMINTA`).

Rules per item:
1. **Reference Lookup:** Match by exact `sbmCode` first; otherwise match by normalized keyword/alias + unit compatibility against `sbm-rates.json`.
2. **Duplicate Detection:** Set `isDuplicate = true` when two or more items in the same RAB share the same normalized `uraian` + `satuan` (case-insensitive, whitespace-trimmed).
3. **Variance Flag (`flag`):**
   - No matching reference rate → **`NON_SBM`** (*"Tidak tercakup plafon SBM — perlu verifikasi manual"*). Never fabricate a ceiling.
   - Matched rate → compute `deltaPercent = ((hargaSatuan - sbmMax) / sbmMax) * 100`:
     - `deltaPercent <= 10` → **`WAJAR`**
     - `10 < deltaPercent <= 30` → **`PERLU_KLARIFIKASI`**
     - `deltaPercent > 30` → **`INDIKASI_MARKUP`**
4. **Potential Savings:** If matched and `hargaSatuan > sbmMax`, `potensiPenghematan = (hargaSatuan - sbmMax) * volume`; otherwise `0`.
5. **Project Summary:** Return `totalDiajukan`, `totalPlafonSbm` (sum of `sbmMax * volume` for matched items + `hargaSatuan * volume` for `NON_SBM` items, annotated clearly), `totalPotensiPenghematan`, and per-flag item counts.

### 4.2 Transparent Fairness Score (`integrity-score.ts`)
Deterministic `skorKewajaran` (`0`–`100`, integer) with full factor breakdown (`factors[]`) exposed to the UI:
- Base score: `100`
- Markup penalty: `-min(50, markupBudgetRatio * 100 * 0.8)`
- Clarification penalty: `-min(20, klarifikasiBudgetRatio * 100 * 0.4)`
- Duplicate penalty: `-5` per duplicate item (capped at `-15`)
- Integrity chain failure penalty: `-15` if `hashChainValid === false`
- Clamp final score to `[0, 100]`.

### 4.3 Tamper-Evident SHA-256 Hash Chain (`hash-chain.ts`)
Each `HashBlock` stores:
- `index`: `0` (Genesis), `1`, `2`, ...
- `timestamp`: ISO-8601 string
- `actorRole`: `'PUBLIK' | 'VERIFIKATOR' | 'SISTEM'`
- `action`: `'INISIALISASI_RAB' | 'REVISI_KE_PLAFON_SBM' | 'PERSETUJUAN_ITEM' | 'KLARIFIKASI_ITEM'`
- `summary`: concise Indonesian audit description
- `snapshotDigest`: SHA-256 hex digest of canonical sorted JSON of `items[]`
- `prevHash`: `'0'.repeat(64)` for Genesis, else `blocks[i - 1].hash`
- `hash`: SHA-256 hex digest of canonical JSON of `{ index, timestamp, actorRole, action, summary, snapshotDigest, prevHash }`

Required functions:
- `sha256Hex(input: string): Promise<string>` via standard `globalThis.crypto.subtle.digest('SHA-256', ...)` (works identically in browser and Node 20+ / Vitest).
- `createGenesisBlock(items)` and `appendBlock(chain, payload, items)`.
- `verifyChain(chain, currentItems)` → returns `{ valid, brokenAtIndex, reason, expectedHash, actualHash, tamperedItemDiffs }`.
- `simulateTamper(items, itemId, multiplier = 1.65)` → mutates an item's `hargaSatuan` without appending a signed block so `verifyChain` immediately flags the break and pinpoints the changed item and rupiah delta.

### 4.4 CSV Import & Counter-Proposal Export (`csv-codec.ts`)
- Supported columns: `kategori,uraian,spesifikasi,satuan,volume,harga_satuan` (accept common Indonesian header aliases such as `nama_item`, `qty`, `harga`).
- `validateCsvPreview(rawText)`: runs instant client-side pre-checks (headers, row count > 0, positive numeric `volume` & `harga_satuan`) and returns row-indexed Indonesian error messages before import.
- `exportCounterProposalCsv(auditResult)`: outputs RFC4180 CSV with columns `Kategori,Uraian,Satuan,Volume,Harga Diajukan,Plafon SBM,Selisih (%),Status Audit,Rekomendasi Harga,Sumber Regulasi`.

---

## 5. Reference Data & Seeded Projects (`src/data/`)

### 5.1 `sbm-rates.json` (25–30 Entries)
Curated realistic Semarang/Jawa Tengah & PMK SBM ceilings with fields `{ code, nama, aliases, kategori, satuan, hargaMaks, sumber, tahun }`:
- **Material:** Semen Portland 50kg (`Rp 68.000/sak`), Pasir Beton (`Rp 320.000/m3`), Batu Split (`Rp 360.000/m3`), Besi Beton 10mm (`Rp 78.000/batang`), Pipa PVC 4" (`Rp 145.000/batang`), Cat Tembok Eksterior 5kg (`Rp 210.000/kaleng`), Paving Block K-300 (`Rp 115.000/m2`).
- **Peralatan:** Laptop Standar Operasional (`Rp 11.500.000/unit`), PC Desktop Lab (`Rp 10.200.000/unit`), Proyektor LCD (`Rp 7.500.000/unit`), Router Enterprise (`Rp 2.400.000/unit`), Printer Multifungsi (`Rp 3.200.000/unit`), Kabel LAN Cat6 (`Rp 1.850.000/box`).
- **Jasa:** Honor Narasumber Praktisi (`Rp 900.000/OJ`), Honor Moderator (`Rp 700.000/kegiatan`), Upah Tukang Bangunan (`Rp 145.000/OH`), Upah Pekerja Harian (`Rp 115.000/OH`), Jasa Desain & Cetak Spanduk (`Rp 35.000/m2`).
- **Konsumsi & Operasional:** Paket Konsumsi Rapat / Makan Siang (`Rp 47.000/orang`), Snack Rapat (`Rp 18.000/orang`), Sewa Ruang Pertemuan / Aula (`Rp 3.500.000/hari`), ATK Paket Peserta (`Rp 45.000/paket`), Kertas HVS A4 80gr (`Rp 58.000/rim`), Fotokopi & Jilid Modul (`Rp 32.000/eks`).

### 5.2 `seed-projects.json` (3 Seeded Semarang/Jateng Projects)
1. **Default Project:** *Perbaikan Drainase & Saluran Air Kel. Tembalang, Semarang* (`Dana Kelurahan`, 9 items, ~Rp 186 Jt) — includes 2 `INDIKASI_MARKUP` items (+45% Semen Portland, +38% Paving Block), 1 `PERLU_KLARIFIKASI` item (+20% Upah Tukang), 1 `DUPLIKAT` item, 1 `NON_SBM` item (*Sewa Pompa Dewatering Khusus*), and 4 `WAJAR` items.
2. **Project 2:** *Pengadaan Lab Komputer & Jaringan Kampus Vokasi* (`Anggaran Pendidikan`, 8 items, ~Rp 245 Jt) — marked-up laptops and enterprise routers.
3. **Project 3:** *Pelatihan Digitalisasi Pembukuan UMKM Kec. Banyumanik* (`Pemberdayaan Masyarakat`, 7 items, ~Rp 64,5 Jt) — predominantly `WAJAR` with 1 marked-up honorarium and 1 marked-up konsumsi for visual contrast.

---

## 6. Visual Design System & UX Rules

- **Visual Direction:** *Civic Audit Ledger* — crisp, light-first editorial financial precision. Strictly **no** purple-blue gradients, glowing blobs, or decorative stock illustrations.
- **Semantic Color Tokens (`src/index.css`):**
  - Surfaces & Text: `--bg-ground: #F8FAFC`, `--bg-surface: #FFFFFF`, `--bg-subtle: #F1F5F9`, `--ink-primary: #0F172A`, `--ink-secondary: #475569`, `--border-subtle: #E2E8F0`
  - Primary Accent: `--accent: #0F766E` (Deep Civic Emerald), `--accent-hover: #115E59`
  - Status Badges (all WCAG AA ≥ 4.5:1):
    - `WAJAR`: `#166534` on `#DCFCE7`
    - `PERLU_KLARIFIKASI`: `#92400E` on `#FEF3C7`
    - `INDIKASI_MARKUP` / `TAMPER`: `#991B1B` on `#FEE2E2`
    - `NON_SBM`: `#334155` on `#E2E8F0`
- **Typography:**
  - UI & Headings: `Plus Jakarta Sans`
  - All Rupiah amounts, percentages, counts, and SHA-256 hashes: `JetBrains Mono` with `font-variant-numeric: tabular-nums`.
- **Interaction & Layout Standards:**
  - **Product-First Landing Page:** Hero features a real interactive flagged-row preview card (`Semen Portland +45% Mark-Up` with clickable source citation) and a single filled primary CTA (`Mulai Audit RAB →`).
  - **One Primary CTA per Sequence:** Only the primary action uses filled `#0F766E`; secondary actions use outlined/ghost styles.
  - **Compact Non-Sticky Header:** Max 4 navigation links (`Ringkasan`, `Audit RAB`, `Unggah CSV`) + Role Switcher pill + `Reset Demo` button.
  - **Native Controls First:** Use native `<dialog>` for the Citation/Verification Drawer and mobile filter sheets; enforce `≥ 44×44 px` touch targets and `≥ 16 px` mobile inputs.
  - **Clean Editing Discipline:** No *"Coming soon"* placeholder cards, no duplicate eyebrow labels (`01 · STEP`), no fake testimonials.

---

## 7. Phased Implementation Plan & Verification Gates

Build strictly in order; pass each phase gate before advancing.

### Phase 1 — Monorepo Scaffold, Deterministic Core & Unit Tests
- Scaffold Vite + React 19 + TypeScript (strict) + Tailwind CSS + `lucide-react` + `recharts` + `vitest`, and create a complete `.gitignore` (`.env*`, `node_modules/`, `dist/`, `coverage/`, OS/editor files, logs/caches) before the initial commit.
- Implement `src/lib/core/{types,sbm-checker,integrity-score,hash-chain,csv-codec}.ts` (pure TS only).
- Author `src/data/{sbm-rates,seed-projects}.json` and `public/sample-rab-bermasalah.csv`.
- Write **35+ Vitest unit tests** covering threshold boundaries (`10%`, `30%`), duplicates, `NON_SBM` preservation, SHA-256 chain & tamper pinpointing, CSV edge cases, and score math.
- **Gate:** `npm run test` (100% pass) and `npx tsc --noEmit` (0 errors).

### Phase 2 — Audit Workspace, Visuals & Citation Drawer
- Implement `src/lib/storage/demo-store.ts`.
- Build `Navbar`, `KpiStrip`, `BudgetComparisonChart`, `AuditTable`, `CitationDrawer`, and `AuditWorkspace`.
- Wire `Verifikator` actions (*Setujui*, *Sesuaikan ke Plafon SBM*, *Minta Klarifikasi*) so updates recalculate totals live and append signed SHA-256 blocks.
- **Gate:** `npm run build` clean; browser check shows 0 console errors and instant zero-login load on the default Tembalang project.

### Phase 3 — SHA-256 Audit Chain, Tamper Simulator & CSV Workflow
- Build `HashChainPanel` with visual linked blocks, **`Simulasikan Manipulasi Data`**, **`Pulihkan Integritas`**, and top-of-page tamper alert banner showing exact broken block + rupiah diff.
- Build `CsvUploadPanel`, `UploadPage`, and `PrintReport` (`@media print` *Berita Acara Verifikasi RAB* + Counter-Proposal CSV export).
- **Gate:** End-to-end check passes (load sample CSV → inspect flags → switch to Verifikator → adjust item → verify new hash block → trigger tamper → restore → export CSV & print preview).

### Phase 4 — Landing Page, Craft Audit & Lighthouse QA
- Build `LandingPage` with interactive flagged-row preview and clear 3-pillar product overview.
- Audit responsive layout at **375px** and **1440px**, verify `tabular-nums`, WCAG AA contrast, and native `<dialog>` keyboard/Escape behavior.
- Run Lighthouse against `npm run build && npm run preview` (target ≥ 95 Performance, Accessibility, Best Practices).
- **Gate:** 0 console errors, 0 broken assets, 0 TypeScript errors, all Vitest tests passing.

### Phase 5 — Production Static Deploy & Documentation
- Deploy static `dist/` to Cloudflare Workers Static Assets or Vercel; verify direct HTTPS URL in an Incognito browser window.
- Write a thorough `README.md` covering problem context, deterministic architecture, SBM/SHSD evidence boundary, local setup & test commands, live demo URL, and transparent AI-assisted development disclosure.
