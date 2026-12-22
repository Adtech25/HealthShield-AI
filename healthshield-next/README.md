# HealthShield AI (`healthshield-next`)

World-class **Health Insurance-only** Next.js App Router application featuring:

- **Split-Screen Conversational Auto-Fill Agent** (left chat pane + right live form with animated green `field-flash` highlights!)
- **Real-Time Streaming Gemini 2.5 Flash API** (`/api/chat`) with **Function Calling** (`update_health_profile`) + Zod validation + zero-key local fallback
- **EN / Hinglish / हिंदी + Web Speech Voice Input**
- **6 Complete Health Modules:** Cover Advisor, Compare 10 Plans (+ Value Quadrant), Policy X-Ray Red-Flag Scanner, Hospital Bill Payout Simulator (proportionate deduction math), Cashless Hospital Finder & Section 80D Tax Calculator
- **Port Audit & Side-by-Side Pin Compare Modals**

## Quick Start

```bash
cd healthshield-next
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY in .env.local for real-time Gemini 2.5 Flash!
npm run dev
# Open http://localhost:3000
```

Without `GEMINI_API_KEY`, the app automatically uses the deterministic Hinglish/EN auto-fill extractor so every feature works right out of the box!

## Note on Demo Data

Plan premiums, CSR, ICR, solvency & hospital counts in `src/data/health-plans.json` are **illustrative sample figures** for prototype comparison only. Verify against live insurer quotes & IRDAI policy brochures before production.
