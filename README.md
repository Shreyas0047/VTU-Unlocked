# VTU unlocked

> **See if you're cooked, or 2 marks from A+.**  
> A privacy-first, mobile-friendly **3D Academic & Placement Readiness Platform** built for VTU students who are tired of shady ad-filled SGPA calculators.

---

## Why This Exists

Every VTU result day has the same lore:
- Refreshing a portal that's fighting for its life
- Wondering why `28 CIE + 17 SEE = 45` still gave you an **F** *(spoiler: SEE minimum is 18/50)*
- Guessing whether paying for **revaluation** will actually move your CGPA or just donate money to the university
- Calculating at 2 AM what SGPA you need next semester to unlock that `7.5` or `8.5` placement drive

**VTU unlocked** turns your marks into an interactive **3D spatial command center** (with full **2D High-Contrast fallback**)—100% local in your browser, zero tracking, zero backend.

---

## What It Can Do

### 1. Multi-Scheme VTU Accuracy (`2018` – `2025`)
- Supports **2025, 2024, 2022, 2021** (`CGPA × 10`) and **2018** (`(CGPA - 0.75) × 10`) schemes via decoupled JSON configs.
- Supports **Lateral Entry** (calculates CGPA from Sem 3–8).
- Enforces component-level passing rules (**CIE ≥ 40%**, **SEE ≥ 35%**, **Aggregate ≥ 40%**), CIE-only courses (`maxSee = 0`), and `0`-credit audit exclusion.
- Deduplicates repeated/backlog-cleared subjects so credits are never double-counted.

### 2. Zero-Friction Marks Input
- **PDF / HTML Upload:** Client-side parsing (`pdfjs-dist` + `DOMParser`) extracts USN, subject codes, CIE, SEE, and totals right in your browser.
- **Department Auto-Load Manual Grid:** Pick your branch (`CSE / ISE`, `AI & ML / DS`, `ECE`, `EEE`, `ME`, `Civil`), semester (`S1`–`S8`), and 1st-year **Physics / Chemistry Cycle** to auto-populate subjects with exact credits.
- **CIE + SEE or Total-Only Mode:** Enter split marks or just totals—with live red highlights if you're below the CIE/SEE minimum.

### 3. Interactive 3D Spatial Lab (`@react-three/fiber`)
- **Landscape:** Credit-weighted semester pillars connected by a glowing cumulative CGPA trajectory spline.
- **Simulator:** Radial subject prisms that rise/shift color live as you drag CIE, SEE, or Revaluation sliders—with **amber pulsing halos** on subjects `1–3` marks below the next grade band.
- **Cutoffs:** Translucent horizontal **Placement Cutoff Planes** (`6.0`, `7.0`, `7.5`, `8.5` + custom company drives) with baseline ghost vs. simulated solid pillars.

### 4. Student Decision Tools
- **Revaluation ROI Optimizer:** Ranks subjects by **CGPA gain per mark needed** so you know where revaluation is actually worth it.
- **Pre-Exam SEE Target Cheat-Sheet:** Tells you the exact SEE marks needed for `Pass`, `A`, `A+`, and `O` based on your current CIE.
- **Target CGPA Solver:** Computes the exact required SGPA across remaining credits.
- **1-Tap Share & Export:** Copy a WhatsApp-ready summary, export JSON backups, or print your readiness report.
- **2D Accessible Mode:** Full-parity keyboard-navigable 2D tables & sliders when WebGL or reduced-motion is preferred.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS v4
- **3D Engine:** Three.js, `@react-three/fiber`, `@react-three/drei`
- **State & Local Storage:** Zustand + IndexedDB (`idb`)
- **Client Document Parsing:** `pdfjs-dist` (lazy-loaded) + `DOMParser`
- **Testing:** Vitest

---

## Run Locally

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Run unit tests
npm test

# Typecheck & build for production
npm run build
```

---

## Deploy on Cloudflare (Free Tier)

- **Cloudflare Pages:** Connect repo → Framework: `Vite` → Build command: `npm run build` → Output directory: `dist` → Env var `NODE_VERSION = 22`.
- **Cloudflare Workers (Static Assets):** Uses [wrangler.jsonc](./wrangler.jsonc) → Build command: `npm run build` → Deploy command: `npx wrangler deploy`.

---

## Credits

Built by **[Shreyas](https://github.com/Shreyas0047)**  
GitHub: [https://github.com/Shreyas0047](https://github.com/Shreyas0047)
