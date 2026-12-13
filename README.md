# Interactive 3D Pop-Up E-Card Studio

A WebGL 3D pop-up greeting card studio built with **Three.js**, **postprocessing**, **N8AO**, **perfect-freehand**, **Vite**, and **esbuild**. Design, customize, sign, and export self-contained read-only HTML e-cards that run cleanly on both desktop and mobile browsers.

## Features

- **6 Interactive 3D Pop-Up Themes**:
  - **Birthday** (`birthday`): Toy theatre stage with interactive actors and marquee bulbs.
  - **Farewell** (`farewell`): Hot-air balloon send-off across layered clouds.
  - **Anniversary** (`anniversary`): Starlit couple anniversary with heart-arch cutout, rose floral gazebo, gliding swan boat, and heart confetti (`Send Love`).
  - **Welcome 2027** (`baby`): Midnight Countdown edition with skyline wings, clock tower, champagne flutes, and 2× `2027` medallions (`Countdown`).
  - **Christmas** (`christmas`): Glowing snow-globe winter eve stage with 3D cover ornaments, Santa sleigh, fireplace, and true falling snowflakes (`Snowfall`).
  - **New Year** (`newyear`): Crimson lantern & midnight fireworks edition with 3-shell aerial bursts and curled streamers (`Fireworks`).
- **Typography & Signing Studio**:
  - 14 English handwritten fonts + 6 Chinese artistic fonts (`Ma Shan Zheng`, `Long Cang`, `ZCOOL KuaiLe`, `ZCOOL XiaoWei`, `ZCOOL QingKe HuangYou`, `Liu Jian Mao Cao`).
  - Editable theme cover, banner, and sheet copy with per-theme note persistence, freehand drawing (`perfect-freehand`), and metallic ink foils.
- **Standalone Read-Only HTML Export**:
  - Bundles only `viewer-core.js` + the active `theme-*.js` + `viewer.css` + baked WebP/PNG signature sheets into a single offline-ready `.html` file (`~1.1–1.3 MB`) with mobile touch/pinch-zoom and WebGL fallback.

## Project Structure

- `src/engine/` — Procedural cardstock shaders, PCSS shadows, PMREM softboxes, 3D gate-fold card engine, and art helpers
- `src/themes/` — All 6 modular 3D pop-up themes and theme registry
- `src/studio/` — Studio drawer UI, signing overlay editor, font loader, thumbnails, and HTML exporter
- `src/viewer/` — Standalone read-only HTML viewer runtime
- `scripts/build-viewers.mjs` — esbuild pipeline emitting `public/runtime/` viewer bundles

## Quick Start

```bash
npm install
npm run dev      # Builds viewer runtimes and starts Vite dev server
npm run build    # Production build into dist/ + public/runtime/
npm run preview  # Serve dist/ locally
```
