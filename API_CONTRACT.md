# Axis Max Comparator — Data & Backend Proxy Contract

This project runs **100% locally** out of the box with zero API keys required. When you are ready to connect live insurer feeds or an LLM backend, follow the two contracts below.

---

## 1. External Plan Catalog (`plans.json`)

[`InsuranceAssistant.html`](./InsuranceAssistant.html) fetches `./plans.json` on load when served over HTTP/HTTPS (and falls back cleanly to its embedded snapshot when opened directly via `file://`).

```json
{
  "schemaVersion": "1.0.0",
  "updatedAt": "2026-12-21",
  "disclaimer": "Illustrative sample figures...",
  "categories": {
    "term": { "label": "Term Life", "short": "Term", "desc": "..." }
  },
  "plans": [
    {
      "id": "term-axis",
      "cat": "term",
      "insurer": "Axis Max Life",
      "name": "Smart Secure Plus",
      "baseMonthly": 1180,
      "smokerMult": 1.62,
      "csr": 99.65,
      "solvency": 1.88,
      "maxAge": 85,
      "featureScore": 93,
      "flexScore": 90,
      "pros": ["..."],
      "cons": ["..."]
    }
  ]
}
```

- Swap `./plans.json` with a server endpoint or scheduled build output to update premiums, CSR, hospital counts, or add new plans without editing HTML.
- Keep `categories` keys (`term`, `health`, `ulip`, `guaranteed`, `child`, `pension`) consistent with the header pill rail.

---

## 2. Optional Backend LLM Proxy (`POST`)

Never store LLM API keys (Gemini / OpenAI / Anthropic) in client-side HTML or JS. Instead, configure an `http://` or `https://` backend proxy URL inside **DEPENDENCIES → Optional Backend LLM Proxy URL** in the right inspector rail.

The deterministic scoring engine continues to own **all prices, tables, charts, scores, and red-flag checks** (preventing numeric hallucination). The proxy only supplies an optional conversational narrative rendered alongside those figures.

### Request (`POST <your-proxy-url>`)

```json
{
  "query": "Compare Term plans for age 28, ₹15L income, 2 Cr cover",
  "lang": "hi",
  "profile": {
    "name": "Sikandar Kumar",
    "age": 28,
    "incomeL": 15,
    "termCoverCr": 2,
    "healthCoverL": 10,
    "family": "2A",
    "horizon": 20,
    "monthlyBudget": 10000,
    "smoker": false,
    "priority": "balanced",
    "lang": "auto"
  },
  "category": "term",
  "rankedSummary": [
    { "id": "term-axis", "insurer": "Axis Max Life", "name": "Smart Secure Plus", "score": 94 }
  ]
}
```

### Response (`200 OK`, `application/json`)

```json
{
  "answer": "Short grounded explanation tailored to the user's profile and rankedSummary."
}
```

- If the proxy is unreachable or returns a non-200 status, the UI silently preserves the deterministic local comparison output.
- The frontend escapes `answer` text before rendering to prevent XSS.

---

## 3. Running the Included Proxy (`server.js`)

This folder includes a zero-dependency Node.js server ([`server.js`](./server.js)) that serves all pages, `/api/health`, `/api/plans`, and `POST /api/chat`:

```bash
cp .env.example .env   # optional — add GEMINI_API_KEY or OPENAI_API_KEY
node server.js         # starts at http://127.0.0.1:8080
```

Then open **DEPENDENCIES → Optional Backend LLM Proxy URL** in `InsuranceAssistant.html`, enter `http://127.0.0.1:8080/api/chat`, and click **Save Proxy URL**. Without an API key in `.env`, `/api/chat` cleanly returns a grounded `local-fallback` response so the integration works end-to-end immediately.
