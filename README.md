# VTU unlocked

Interactive **3D Academic Planner & Placement Readiness Platform** for Visvesvaraya Technological University (VTU) students. Built to run 100% locally in the browser with zero server tracking.

---

## Features

- **Multi-Scheme VTU Math (`2018` – `2025`):**
  - Supports **2025, 2024, 2022, 2021** (`CGPA × 10`) and **2018** (`(CGPA - 0.75) × 10`) schemes via JSON rule configs, plus **Lateral Entry** (Sem 3–8).
  - Enforces component-level passing rules (**CIE ≥ 40%**, **SEE ≥ 35%**, **Total ≥ 40%**), CIE-only courses (`maxSee = 0`), `0`-credit audit exclusion, and backlog-clearance deduplication.
- **Fast Marks Input:**
  - **PDF / HTML Upload:** Client-side parsing via `pdfjs-dist` and `DOMParser` with an inline verification table.
  - **Department Auto-Load:** Pick your branch (`CSE`, `AIML`, `ECE`, `EEE`, `ME`, `CV`), semester (`S1`–`S8`), and 1st-year **Physics / Chemistry Cycle** to populate subjects with credits pre-filled.
  - **CIE + SEE or Total-Only Mode:** Switch between split marks and total-only entry.
- **3D Spatial Lab (`@react-three/fiber`):**
  - **Landscape:** Credit-weighted semester SGPA pillars with a cumulative CGPA trajectory spline.
  - **Simulator:** Subject prisms with live CIE/SEE/Revaluation sliders and near-boundary indicators (`1–3` marks from the next grade).
  - **Cutoffs:** Translucent CGPA threshold planes (`6.0`, `7.0`, `7.5`, `8.5` + custom company cutoffs) comparing baseline vs. simulated standing.
- **Student Decision Tools:**
  - **Revaluation ROI Ranker:** Sorts subjects by CGPA gain per mark needed.
  - **Pre-Exam SEE Targets:** Shows exact SEE marks needed for `Pass`, `A`, `A+`, and `O` given current CIE.
  - **Target CGPA Solver:** Computes required SGPA across remaining credits.
  - **2D Accessible Fallback:** Full keyboard-navigable 2D tables and sliders without WebGL, plus JSON export and print summary.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4
- **3D:** Three.js, `@react-three/fiber`, `@react-three/drei`
- **State & Persistence:** Zustand + IndexedDB (`idb`)
- **Parsing:** `pdfjs-dist` (lazy-loaded) + `DOMParser`
- **Testing:** Vitest

---

## Local Development

```bash
npm install
npm run dev      # Start dev server
npm test         # Run unit tests
npm run build    # Typecheck & build dist/
```

---

## Deployment (Cloudflare)

- **Cloudflare Workers (Static Assets):** Configured via [wrangler.jsonc](./wrangler.jsonc) (`npm run build` → `npx wrangler deploy`).
- **Cloudflare Pages:** Framework `Vite` · Build command `npm run build` · Output directory `dist` · `NODE_VERSION = 22`.

---

## Credits

Built by **Shreyas** — [github.com/Shreyas0047](https://github.com/Shreyas0047)
