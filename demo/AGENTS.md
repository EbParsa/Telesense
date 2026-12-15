# Telesense Demo — Agent Instructions

This directory (`demo/`) contains the multi-page interactive showcase for **Telesense**, deployed statically to GitHub Pages and served locally via `npm run demo` (`demo/server.js`).

## Design Language & Visual Rules

- **Direction:** Linear / Raycast — *Quiet Graphite Dark*. Exact, restrained, instrument-grade.
- **Zero Gradient Slop:** Never use purple/orange/teal gradients, glowing borders, radial background blobs, gradient text, or emoji icons.
- **Color Tokens (`demo/styles.css`):**
  - Surfaces: `--bg-canvas: #0b0c0e`, `--bg-surface: #131518`, `--bg-elevated: #1b1e23`
  - Hairlines: `1px solid rgba(255, 255, 255, 0.08)` (`--border-subtle`)
  - Text: `--text-primary: #ededef`, `--text-secondary: #9a9da6`, `--text-muted: #5c606b`
  - Primary CTA: Off-white `#ededef` background with `#0b0c0e` text
  - Functional Accents: Signal-Emerald (`#22c55e`) strictly for live capture/flush status; Ice-Blue (`#3b82f6` → `#93c5fd` → `#ffffff`) for active selections and heatmap density
- **Typography & Spacing:**
  - `Inter` (weights `400`, `500`, `600`) for UI, `JetBrains Mono` (`tabular-nums`) for telemetry figures, timestamps, and code.
  - Sentence case everywhere (no `ALL CAPS` tracked labels, no exclamation marks or hype copy).
  - `4px` spacing grid across all margins, paddings, and gaps.
- **Icons:** Inline Lucide-style SVGs (`16px`, `stroke-width="1.5"`) defined in `demo/shell.js` (`TeleShell.ICONS`). Do not introduce emoji icons.

## Architecture & Pages

All 6 pages share `demo/styles.css`, `demo/shell.js`, and `./dist/tele.umd.min.js`:

| Page | File | Purpose |
|---|---|---|
| Overview | `demo/index.html` | Split-pane interactive sandbox + live stream & queue/config inspector |
| Heatmap | `demo/heatmap.html` | Full-surface click, touch, and pointer density heatmap lab |
| Sessions | `demo/sessions.html` | Cross-page session timeline, route breakdown, JSON/NDJSON export |
| Privacy | `demo/privacy.html` | Live `[masked]` redaction bench and `tele.stop()` / `tele.start()` toggle |
| Config | `demo/config.html` | Interactive `TELE_CONFIG` builder and live session patcher |
| API | `demo/api.html` | Searchable `TeleInstance`, `TeleEvent`, and `TeleConfig` reference |

### Rules for Modifying Demo Code

1. **GitHub Pages Static Only:** Never rely on backend endpoints (`/telemetry`, `/events`, etc.) inside `demo/*.html` or `demo/shell.js`. Always persist cross-page state via `localStorage` and `sessionStorage` through `TeleShell`.
2. **Relative Paths Only:** Keep all asset and navigation links relative (`./styles.css`, `./shell.js`, `./dist/tele.umd.min.js`, `./heatmap.html`) so both GitHub Pages subpath hosting and `node demo/server.js` work identically.
3. **Script Load Order:** Every page must load `./shell.js` *before* `./dist/tele.umd.min.js` so `window.TELE_CONFIG` (`sessionId`, `onEvent`, `onFlush`) is configured prior to SDK auto-initialization.
4. **Live Config Updates:** When updating `capture` flags or `flushInterval` at runtime, call `tele.stop()`, `tele.config(patch)`, then `tele.start()` (if capture is active) so DOM listeners re-bind cleanly.
5. **Deployment Workflow Sync:** If you add new files or subdirectories under `demo/` that belong on GitHub Pages, update `.github/workflows/demo.yml` (`Assemble pages artifact`). Keep `demo/AGENTS.md` and `demo/server.js` excluded from the Pages artifact.

## Responsive & Mobile Standards

- **Navigation (`< 768px`):** Single `56px` top bar (`Telesense` brand, compact queue pill, search button, and hamburger drawer toggle) with a slide-down vertical navigation drawer.
- **Touch Ergonomics (`< 640px`):**
  - Hide desktop-only `<kbd>` shortcut badges on phones.
  - Keep interactive buttons/links at `>= 40px` tap height where practical.
  - Set `<input>`, `<select>`, and `<textarea>` font-size to `16px` on phones to prevent iOS Safari zoom-on-focus.
  - Prevent horizontal page overflow (`min-width: 0` on grid/flex children, wrapped toolbars, scrollable tables).
- **Touch Telemetry:** Both the Overview sandbox heatmap and Heatmap Lab must plot `touchstart` (treated like `click` taps) and `touchmove` (treated like `mousemove` trails) alongside mouse events.

## Verification & Git Workflow

After completing each task in `demo/`:

1. Run `node --check demo/shell.js` and `node --check demo/server.js`.
2. Verify inline `<script>` syntax across all `demo/*.html` files.
3. Serve via `npm run demo` and confirm `200 OK` on `/`, all 6 HTML pages, `styles.css`, `shell.js`, and `dist/tele.umd.min.js`.
4. Run `npm test` to ensure SDK tests still pass.
5. Commit using Conventional Commits (e.g., `feat(demo): ...`, `fix(demo): ...`, `docs(demo): ...`) and push to the remote (`git push`) if possible.
