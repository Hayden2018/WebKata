# WebKata

A self-hosted **19×19 Go (Weiqi)** web application backed by local GPU [KataGo](https://github.com/lightvector/KataGo) analysis engines, designed for both desktop and mobile browsers.

## Features

- **10 Difficulty Tiers (`1D`–`10D`):** Eager-loads three persistent KataGo neural network tiers (`6B` for `1D–4D`, `10B` for `5D–7D`, `18B` for `8D–10D`) with tuned visit budgets (`5`–`200` visits) for instant responses.
- **Hand-Coded Go Rules Engine:** Custom HTML5 `<canvas>` 19×19 board with captures, group liberty tracking, suicide & Ko validation, 0–9 star-point handicaps, Chinese/Japanese rules, undo, pass, resign, and mobile touch move-confirmation.
- **Territory & Dead-Stone Scoring:** Automatic dead-stone estimation (`@sabaki/deadstones`) + territory projection (`@sabaki/influence`) with interactive manual dead-stone toggling.
- **Game Analytics & SGF Export:** Live Plotly win-rate and score-lead graph plus one-click `.sgf` download annotated with per-move KataGo win rates.
- **Bilingual UI & Auto-Save:** English and Traditional Chinese (`ENG` / `中文`) interface with `localStorage` session persistence and stone/pass audio effects.

---

## Project History & Modernization

- **Original Build (`2022–2023`):** Started in March 2022 as a hand-coded personal Go web app split into two separate sub-projects:
  - `backend/` — an Express server (`Server.js`) spawning three GPU KataGo `analysis` processes, exposing `/api/create`, `/api/move`, and `/api/deadstones`, and statically serving a copied frontend bundle from `backend/public/` on ports `80` and `3002`.
  - `frontend/` — a React 17 Create React App (`react-scripts@5.0.0`) with `styled-components`, `i18next`, Plotly, and the custom canvas Go engine.
  - Updated in late 2022 (moving all three KataGo tiers to GPU) and November 2023 (upgrading to KataGo `v1.12.4`).
- **Next.js Modernization (`December 2026`):** Consolidated the legacy `backend/` and `frontend/` folders into a single **Next.js 16 (App Router) + React 19** application so the full stack builds and runs in one command—while intentionally keeping the original user-facing UI/UX and core hand-coded Go algorithm intact. Key fixes made during the migration:
  - Eager-loaded, HMR-safe (`globalThis`) KataGo process manager via `src/instrumentation.js` with line-buffered JSON parsing, `queryCache` cleanup, and clean child-process teardown on exit.
  - Fixed the `/api/deadstones` runtime crash (`const` reassignment) and stderr response parsing.
  - Hardened Go rules & UI edge cases: exact board-repetition Ko check (fixing snapback false positives and post-`pass` crash), undo/error-rollback safety at move `0`, dead-stone click bounds & Japanese dame prisoner scoring, `pass()` error recovery, draw handling, SGF `RE[...]` export, and the missing `"10D"` English locale key.

---

## Code Structure

```text
.
├── katago-v1.12.4-cuda11.2-windows-x64/   # Local KataGo binary, config & weights (gitignored)
├── public/
│   ├── audio/                             # Stone placement & pass sound effects
│   └── image/                             # Go board SVG, stone PNGs, UI icons
├── src/
│   ├── instrumentation.js                 # Eager-loads 6B / 10B / 18B KataGo engines on server boot
│   ├── API.js                             # Client fetch wrapper for /api/*
│   ├── localizer.js                       # i18next setup (en / zh)
│   ├── locales/                           # English & Traditional Chinese strings
│   ├── app/
│   │   ├── layout.js                      # Root HTML, mobile viewport scaling & styled-components SSR registry
│   │   ├── page.js                        # Dynamic client entry with Loading screen fallback
│   │   ├── globals.css                    # Base typography & canvas styles
│   │   └── api/
│   │       ├── create/route.js            # POST /api/create — initial position evaluation
│   │       ├── move/route.js              # POST /api/move — KataGo move & eval query
│   │       └── deadstones/route.js        # POST /api/deadstones — @sabaki/deadstones estimation
│   ├── server/
│   │   ├── katago.js                      # Persistent GPU KataGo pool, auto-restart & shutdown hooks
│   │   └── backend-utils.js               # Difficulty/visit mapping, handicaps & GTP coordinate helpers
│   ├── game/
│   │   ├── game.js                        # Hand-coded 19x19 Go board, captures, Ko, scoring & canvas renderer
│   │   ├── sgf.js                         # SGF record exporter
│   │   └── utils.js                       # Board/handicap initialization & coordinate conversions
│   └── components/
│       ├── WebKataApp.js                  # Main game controller & board screen
│       ├── newGameModal.js                # Side, rank (1D–10D), komi, handicap & rules selector
│       ├── recordModal.js                 # Win-rate / score chart & SGF download modal
│       ├── settingModal.js                # Mid-game player/AI settings, sound & language switcher
│       ├── uiComponent.js                 # Custom styled-components controls
│       ├── PlotlyChart.js                 # Client-only plotly.js-basic-dist-min wrapper
│       ├── StyledComponentsRegistry.js    # Next.js App Router styled-components SSR sheet
│       └── loading.js                     # Startup loading splash
├── next.config.mjs
└── package.json
```

---

## Prerequisites

1. **Node.js** (v20+ recommended).
2. **KataGo binary & neural network weights** (not committed to Git due to size). Place them in `./katago-v1.12.4-cuda11.2-windows-x64/` at the project root with:
   - `katago.exe` (or `katago` on Linux/macOS)
   - `analysis_example.cfg`
   - `b6c96-10000.txt.gz` (`6B` model, used for `1D–4D`)
   - `b10c128-11500.txt.gz` (`10B` model, used for `5D–7D`)
   - `b18c384-13500.bin.gz` (`18B` model, used for `8D–10D`)

   You can override the default engine paths with environment variables if needed:
   - `KATAGO_DIR` — directory containing KataGo, config, and weight files
   - `KATAGO_BIN` — custom path to the KataGo executable
   - `KATAGO_CFG` — custom path to the analysis `.cfg` file

---

## How to Run

Install dependencies:

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. All three KataGo analysis engines will eager-load automatically on server startup.

### Production

```bash
npm run build
npm start
```

Pass `-p <port>` (for example `npx next start -p 80`) if you want to serve on a custom port.
