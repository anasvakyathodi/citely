# Chrome Web Store — Citely listing copy

Copy each block into the matching field in the developer dashboard.

---

## Store listing → Product details

### Title (from package — auto-filled)
`Citely — AI Search visibility audit`

### Summary (from package — auto-filled, ≤132 chars)
`Audit any webpage for AI Search visibility — see whether AI Overviews, Perplexity, ChatGPT & Gemini will cite it.`

### Description (≤16,000 chars)
```
Citely audits any webpage in seconds and tells you whether AI search engines — Google AI Overviews, Perplexity, ChatGPT Search, and Gemini — are likely to cite it. The whole audit runs on your device using Chrome's built-in Gemini Nano. No URLs leave your browser.

WHAT YOU GET

• AI-Ready Score (0–100) — a single number summarising how citable the page is, computed from five weighted sub-scores.
• Server-side visibility — measures how much of the page's content is in the raw HTML versus only after JavaScript runs. AI crawlers see the raw HTML; if your hero section lives in a client-rendered div, they miss it.
• Structured data quality — detects Article, FAQPage, HowTo, BreadcrumbList, and Organization JSON-LD schemas and flags missing high-impact ones.
• Answer-first structure — analyses every H1/H2/H3 and verdicts whether the first 30 words deliver a tight declarative answer, an answer buried behind filler, or no answer at all.
• Information density — flags marketing fluff ("industry-leading", "best-in-class") and rewards sentences with numbers, definitions, and specifics.
• Top fixes — the highest-impact actions for this page, each with an estimated point gain.
• Side-by-side comparison — audit a competitor's page and see exactly what they're doing differently.
• Markdown export — download the audit as a .md file, or open the printable full report and Save as PDF.

PRIVACY BY DEFAULT

• Audits run on-device via Chrome's built-in Gemini Nano (Prompt API). No analytics, no telemetry, no server-side logging.
• Your settings and the last 50 audits are stored locally in chrome.storage.local.
• If on-device AI isn't available, Citely can use your own API key (OpenAI, Anthropic, or Google). The key is stored locally — only you ever see it.
• The premium "Citation tracking" waitlist signup is the only outbound call Citely itself makes — and only when you tap "Get early access".

WHO IT'S FOR

In-house SEO leads, content strategists, technical writers, indie publishers, and any builder who wants AI search engines to cite their work instead of a competitor's.

REQUIRES

Chrome 114 or newer (for the side panel API). On-device audits use Chrome's built-in Gemini Nano — for the best experience, enable it in chrome://flags or stay on a recent Chrome release.
```

### Category
**Productivity** (alt: Developer Tools — pick whichever feels closer; Productivity is the safer match for an SEO audience).

### Language
**English (United States)** — `en_US`

---

## Store listing → Graphic assets

| Slot | File (in `cws-assets/`) | Dimensions |
|---|---|---|
| Store icon | `store-icon-128x128.png` | 128×128 |
| Screenshot 1 (hero) | `screenshot-1-sidebar-1280x800.png` | 1280×800 |
| Screenshot 2 | `screenshot-2-report-1280x800.png` | 1280×800 |
| Screenshot 3 | `screenshot-3-compare-1280x800.png` | 1280×800 |
| Screenshot 4 | `screenshot-4-welcome-1280x800.png` | 1280×800 |
| Screenshot 5 | `screenshot-5-settings-1280x800.png` | 1280×800 |
| Small promo tile | `small-tile-440x280.png` | 440×280 |
| Marquee promo tile | `marquee-1400x560.png` | 1400×560 |

Drop each PNG into the matching slot in the dashboard.

---

## Additional fields

| Field | Value |
|---|---|
| Official URL | None (skip — no Search Console-verified site yet) |
| Homepage URL | `https://anasvakyathodi.github.io/` |
| Support URL | `https://anasvakyathodi.github.io/` |
| Mature content | Off |

---

## Privacy → Single purpose

```
Citely audits a single open webpage for AI Search citability — Google AI Overviews, Perplexity, ChatGPT Search, and Gemini — and returns a 0–100 score with concrete fix suggestions. It does nothing else.
```

---

## Privacy → Permission justification

### activeTab justification
```
When the user clicks "Run audit" in the popup, side panel, or via the Ctrl+Shift+A keyboard command, Citely uses chrome.scripting.executeScript on the active tab to extract the page's headings, JSON-LD schemas, language, and rendered text. The injected function runs once and reads only; no persistent content script is attached.
```

### storage justification
```
Citely uses chrome.storage.local to persist (a) user settings such as theme, scoring weights, and engine choice; and (b) the last 50 audits so the user can review history and the side panel can re-open to the previous result. Nothing is sent to a remote server.
```

### tabs justification
```
Citely reads the active tab's URL and title to label the audit header, detect chrome:// and file:// pages that cannot be audited, and route the keyboard-command audit to the currently focused tab. No tab content is read via this permission — the audit's DOM read happens through chrome.scripting.executeScript under activeTab.
```

### sidePanel justification
```
The audit UI is hosted in Chrome's side panel — it's the extension's primary surface. sidePanel is required to register the panel path, enable it per-tab when the user invokes an audit, and open it from the user-gesture handler in the popup and keyboard command.
```

### scripting justification
```
chrome.scripting.executeScript injects a single one-shot snapshot function that runs in the audited page to collect headings, JSON-LD schemas, the document's lang attribute, and the rendered innerText. The function only reads from the DOM — it does not modify the page, register listeners, or persist after execution. No remote code is loaded; the function is statically defined in the extension bundle.
```

### Host permission justification (`<all_urls>`)
```
The "Server-side visibility" sub-score compares the raw HTML a search-engine crawler would see against the rendered DOM a user sees. To get the raw HTML, Citely calls fetch() against the audited URL from the service worker. Because the user can audit any page they open, the host permission must cover all URLs. The fetch is bounded by an 8-second AbortController timeout and a 2 MB streamed byte cap, uses credentials: 'omit' so authenticated content isn't read, and the response is only parsed for text content (no scripts are executed). The raw HTML never leaves the user's device.
```

---

## Privacy → Remote code

**Are you using remote code?** → **No, I am not using remote code.**

(All JavaScript ships inside the extension package. The extension does not load scripts via `<script src="…">` tags, dynamic `import()` of remote URLs, or `eval()` on remote strings. BYOK mode sends prompt text to the user's chosen LLM provider and receives text back — no executable code is fetched.)

---

## Privacy → Data usage

### What user data do you plan to collect?

Check **only**:
- ☑ **Website content** — to compute the audit (page headings, schemas, body text, raw HTML). All processing happens on-device. The data is never transmitted to a Citely-controlled server. In BYOK mode the audited page's text is sent to the API endpoint the user configured (OpenAI / Anthropic / Google); in default on-device mode it is not transmitted at all.

Leave **unchecked**:
- ☐ Personally identifiable information
- ☐ Health information
- ☐ Financial and payment information
- ☐ Authentication information
- ☐ Personal communications
- ☐ Location
- ☐ Web history
- ☐ User activity

### Certifications (all three must be checked)
- ☑ I do not sell or transfer user data to third parties, outside of the approved use cases.
- ☑ I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- ☑ I do not use or transfer user data to determine creditworthiness or for lending purposes.

---

## Distribution

| Field | Value |
|---|---|
| Visibility | Public |
| Regions | All regions |
| Pricing | Free |

---

## Privacy policy URL (required because host permissions include `<all_urls>`)

Publish a short page at `https://anasvakyathodi.github.io/citely-privacy/` (or any URL you control) containing the privacy disclaimer below, then paste the URL into the dashboard's **Privacy policy** field.

```
CITELY — PRIVACY POLICY

Last updated: 2026-05-23

Citely is a Chrome extension that audits the webpage you have open and reports
how well it is positioned to be cited by AI search engines. This policy
explains what data Citely handles.

WHAT CITELY READS
• Citely reads the URL, title, language, headings, body text, JSON-LD schemas,
  and raw HTML of the webpage you explicitly choose to audit (by clicking
  "Run audit", invoking the Ctrl+Shift+A command, or opening the side panel).
• Citely does not read any other tabs or any data outside the active tab.

WHERE THAT DATA GOES
• Default mode (Local AI): nothing leaves your browser. All analysis runs
  on-device via Chrome's built-in Gemini Nano (Prompt API).
• BYOK mode (you opt in by pasting an API key in Settings): the audited page's
  text is sent to the LLM provider you choose (OpenAI, Anthropic, or Google)
  using the API key you provided. The key is stored locally in
  chrome.storage.local and is sent only to your chosen provider.
• Premium citation-tracking waitlist: when you tap "Get early access", your
  email address is submitted to a Formspree form. This is the only outbound
  call Citely itself makes, and it only happens on that explicit action.

WHAT CITELY STORES
• Your settings (theme, scoring weights, engine choice, BYOK API key if any)
  and the last 50 audit results, all in chrome.storage.local on your device.
• No analytics, no telemetry, no server-side logging.

THIRD PARTIES
• Chrome's built-in Gemini Nano is provided by Google as part of Chrome.
• If you opt into BYOK, your provider's privacy policy applies to the prompts
  you send through them.
• Formspree handles the premium waitlist submission only when you click it.

YOUR CHOICES
• Switch off BYOK to keep all audits on-device.
• Clear chrome.storage.local in chrome://extensions to wipe all stored audits
  and settings.
• Uninstall the extension to remove everything.

CONTACT
For questions, file an issue at https://anasvakyathodi.github.io/
```
