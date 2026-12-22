# Axis Max Chatbot Redesign — Multi-Insurer Comparator

Interactive Axis Max Life Insurance prototype hub combining the original Design Canvas journeys (`.dc.html`) with a self-contained **Multi-Insurer Comparison AI** page, optional zero-dependency backend LLM proxy, and deploy-ready static configuration.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Branded prototype hub linking all experiences |
| `InsuranceAssistant.html` | Multi-insurer comparator (27 illustrative plans · 12 insurers · 6 categories, charts, riders, red-flag scanner, EN / Hinglish / हिंदी Assist strip, Web Speech voice, `localStorage` persistence) |
| `Calculator with AI.dc.html` | Investment calculator + AI drawer + 4-step journey (with 2-way handoff to Comparator) |
| `Insurance Assistant.dc.html` | Standalone Q&A & guided application flow (with direct link & handoff to Comparator) |
| `Insurance Assistant (standalone).html` | Pre-bundled offline snapshot of the original assistant |

## Quick Start (Zero `npm install`)

```bash
# Option A: Recommended — Node server with static hosting + /api/plans + optional POST /api/chat proxy
node server.js
# Open http://127.0.0.1:8080/

# Option B: Static-only Python server
python -m http.server 8000 --bind 127.0.0.1
# Open http://127.0.0.1:8000/
```

## Optional Live LLM Proxy

Never place API keys inside HTML/JS. To enable real LLM narrative explanations alongside the deterministic scorer:

1. Copy `.env.example` to `.env`.
2. Fill in either `GEMINI_API_KEY` or `OPENAI_API_KEY`.
3. Start `node server.js`.
4. In `InsuranceAssistant.html`, open **DEPENDENCIES → Optional Backend LLM Proxy URL**, save `http://127.0.0.1:8080/api/chat`.

Without any key, `POST /api/chat` cleanly returns a grounded `local-fallback` reply using the deterministic scorer's `rankedSummary`. See [`API_CONTRACT.md`](./API_CONTRACT.md) for full request/response specs.

## Managing Plan Data (`plans.json`)

All 27 sample plans and 6 categories live in `plans.json` (with an embedded snapshot inside `InsuranceAssistant.html` for direct `file://` usage). After updating rates, CSR, solvency, or hospital counts from verified insurer brochures:

```bash
node validate-plans.js
```

> **Note:** Sample premiums, CSR, and return figures in `plans.json` are **illustrative demo data**, not live underwriting quotes. Replace with verified IRDAI/insurer feeds before production launch.

## Deploying as Static Site

- **Vercel:** Import this folder (uses `vercel.json` automatically; `index.html` serves `/`).
- **Netlify:** Drag-and-drop or connect repo (uses `netlify.toml`).
- **GitHub Pages:** Publish the `Axis Max chatbot redesign` folder as the Pages root.

For production live LLM answers, host `server.js` (or an equivalent endpoint implementing `API_CONTRACT.md`) behind HTTPS and set its URL in the Comparator's proxy setting.
