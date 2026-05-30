# Citely — Chrome Extension

A free Chrome (MV3) extension that audits any webpage for AI Search visibility — Google AI Overviews, Perplexity, ChatGPT Search, Gemini. Local-first via Chrome's built-in Gemini Nano (`window.ai`) with BYOK fallback.

## Stack

- Vite + React 18 + TypeScript
- `@crxjs/vite-plugin` for MV3 packaging
- Chrome `sidePanel` API for the audit sidebar
- `chrome.scripting.executeScript` for in-page DOM capture
- `chrome.storage.local` for settings + history

## Surfaces

| Surface | Path |
|---|---|
| Side panel (audit sidebar) | `src/sidebar/` |
| Toolbar popup | `src/popup/` |
| Welcome (first-run) | `src/welcome/` |
| Full report | `src/report/` |
| Comparison | `src/compare/` |
| Settings (also `options_ui`) | `src/settings/` |
| Upgrade modal (embeddable) | `src/upgrade/` |
| Background service worker + audit engine | `src/background/` |
| Shared primitives & tokens | `src/primitives/`, `src/styles/` |

## Develop

```bash
npm install
npm run dev          # Vite dev server (HMR) — load `dist/` as unpacked
npm run build        # Production build → ./dist
node scripts/generate-icons.mjs   # Regenerate PNG icons from SVG
```

## Load in Chrome

1. `npm run build`
2. Open `chrome://extensions`
3. Toggle **Developer mode**
4. **Load unpacked** → pick `./dist`
5. Pin the toolbar icon → click the icon (or `⌘⇧A`) on any normal page to open the side panel and run an audit.

## Audit engine notes

The audit engine (`src/background/audit-engine.ts`) implements:

- **SSR delta** — `fetch()` the raw HTML and compare its extracted text length to the rendered DOM
- **Schema** — parse all `<script type="application/ld+json">` blocks and score Article/FAQPage/HowTo presence
- **Answer-first** — heuristic: does each H1/H2/H3 get a declarative answer in the first 30 words after it
- **Density** — flag promotional fluff vs. sentences containing numbers / definitional verbs
- **Citation** — premium-gated, stays locked in v1

Hooks for real Gemini Nano (`window.ai.languageModel`) live where the heuristics run — swap in the Prompt API call when the model is available and downloaded. BYOK provider routing reads from `chrome.storage.local` settings.

## Design fidelity

UI ported directly from the Citely design handoff bundle. Tokens (citrine accent, OKLCH dark slate palette, score scale) and motion (count-up ring, bar-fill, hover lift, citrine highlighter sweep) match the source 1:1. Sidebar is dark-only by design; welcome / report / settings respect the user's theme choice.

## Chrome Web Store submission

### Packaging

```bash
npm run build
cd dist && zip -r ../citely-1.0.0.zip . && cd ..
# upload citely-1.0.0.zip in the Chrome Web Store developer dashboard
```

The `dist/` folder is the publishable artifact. `dist/manifest.json` is generated from `manifest.config.ts` at build time — bump `version` there before each store upload.

### Permission justifications (paste into the developer dashboard)

| Permission | Justification |
|---|---|
| `activeTab` | Required to capture the active tab's DOM when the user clicks **Run audit** or invokes the `Ctrl+Shift+A` command. |
| `tabs` | Used to read the active tab's URL/title for the audit header and to query the focused tab when the keyboard command fires. |
| `storage` | Persists user settings, scoring weights, and the last 50 audits in `chrome.storage.local`. Nothing is sent to a server. |
| `sidePanel` | Hosts the audit UI as a Chrome side panel (the primary surface). |
| `scripting` | Executes a single one-shot snapshot function in the audited tab to read headings, JSON-LD schemas, and rendered text. No persistent content scripts. |
| `<all_urls>` host permission | The audit engine must `fetch()` the raw HTML of any URL the user audits to compute the SSR-vs-rendered-DOM delta (the "Server-side visibility" score). The fetch is bounded to 8 seconds and 2 MB and is made with `credentials: 'omit'`. |

### Single-purpose declaration

> Citely audits a single open webpage for AI Search citability — Google AI Overviews, Perplexity, ChatGPT Search, Gemini — and returns a 0–100 score with fix suggestions. It does nothing else.

### Privacy declaration

- Free-tier audits run entirely on-device using Chrome's built-in Gemini Nano (Prompt API).
- URLs, page content, and audit results are stored only in `chrome.storage.local`.
- No analytics, no telemetry, no server-side logging.
- BYOK mode sends prompts to the user's chosen provider (OpenAI / Anthropic / Google) using a key the user pastes themselves; the key is stored locally in `chrome.storage.local`.
- The only outbound network call Citely itself makes is the Formspree-backed waitlist submission for premium citation tracking — and only when the user clicks "Get early access".

### Pre-submission checklist

- [ ] Bump `version` in `manifest.config.ts`
- [ ] `npm run build` succeeds
- [ ] `npm test` passes
- [ ] `dist/icons/icon-{16,32,48,128}.png` all present
- [ ] `dist/manifest.json` `description` ≤ 132 chars
- [ ] Load `dist/` unpacked in a clean Chrome profile and run an audit
- [ ] Confirm `chrome://extensions/?errors` is empty after one full audit
- [ ] Zip `dist/` and upload
