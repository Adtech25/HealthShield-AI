# HealthShield AI — Production Setup Guide

Follow this 5-minute checklist to connect real lead storage, keep plan data verified, and verify API safety on Vercel.

---

## 1. Connect Real Lead Storage (Pick One)

### Option A: Google Sheets Webhook (2 minutes, free)
1. Create a new Google Sheet with Row 1 headers:
   `Timestamp | Name | Phone | Email | Slot | Top Plan | Est Yearly INR | City | Cover SI | Members | PEDs`
2. Open **Extensions → Apps Script**, paste the code below, and click **Save**:
   ```javascript
   function doPost(e) {
     var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
     var d = JSON.parse(e.postData.contents || "{}");
     var p = d.profile || {};
     sheet.appendRow([
       d.createdAt || new Date().toISOString(),
       d.name || "",
       "'" + (d.phone || ""),
       d.email || "",
       d.slot || "",
       d.topPlan || "",
       d.estYearlyINR || "",
       p.city || "",
       p.coverL ? "₹" + p.coverL + "L" : "",
       (p.adults || 0) + "A " + (p.kids || 0) + "K " + (p.parents || 0) + "P",
       Array.isArray(p.peds) ? p.peds.join(", ") : ""
     ]);
     return ContentService
       .createTextOutput(JSON.stringify({ ok: true }))
       .setMimeType(ContentService.MimeType.JSON);
   }
   ```
3. Click **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Copy the generated `https://script.google.com/macros/s/.../exec` URL.
5. In **Vercel → Project → Settings → Environment Variables**, add:
   `LEADS_WEBHOOK_URL` = *(your exec URL)*
6. Redeploy and confirm `/api/status` shows `"leadsDestination": "webhook"`.

### Option B: Supabase Database (Free Tier, Postgres)
1. In Supabase **SQL Editor**, run:
   ```sql
   create table if not exists public.health_leads (
     id uuid default gen_random_uuid() primary key,
     created_at timestamptz default now(),
     name text not null,
     phone text not null,
     email text,
     slot text,
     top_plan text,
     est_yearly_inr integer,
     profile_json jsonb
   );

   alter table public.health_leads enable row level security;
   -- No public read/write policy: inserts go securely through server-side service_role key!
   ```
2. In **Vercel → Settings → Environment Variables**, add:
   - `SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = *(service_role secret key — never commit!)*
3. Redeploy and confirm `/api/status` shows `"leadsDestination": "supabase"`.

---

## 2. Updating Plan Data Safely (`health-plans.json`)

The single source of truth for **both** `/` and `/enterprise` inside Next.js is:
- `healthshield-next/src/data/health-plans.json`
- `healthshield-next/public/health-plans.json`

Whenever you verify updated CSR, solvency, hospital counts, room-rent caps, or sample rates against official IRDAI annual reports & insurer brochures:
1. Edit the plan values and bump `"updatedAt": "YYYY-MM-DD"` (and set `"dataStatus": "verified"` if verified against official brochures).
2. Run validation before pushing:
   ```bash
   cd healthshield-next
   npm run validate-data
   ```
3. Copy the updated file to `public/health-plans.json` (and root `health-plans.json` if keeping offline HTML in sync) and push to `main`.

---

## 3. Built-In API Safety

- **Sliding-window IP rate limits** (`src/lib/rateLimit.ts`):
  - `POST /api/chat` → 20 requests / min / IP (`429` with `Retry-After`)
  - `POST /api/xray-pdf` → 6 requests / min / IP (`429` with `Retry-After`)
  - `POST /api/leads` → 10 requests / min / IP (`429` with `Retry-After`)
- **Health-Data (PED) Privacy Consent:** Users see an explicit notice before sending pre-existing conditions or policy PDFs to Gemini AI.
- **No secrets in client bundles:** `GEMINI_API_KEY`, `LEADS_WEBHOOK_URL`, and `SUPABASE_SERVICE_ROLE_KEY` stay strictly server-side.

---

## 4. Custom Domain & Analytics (Launch Checklist)

### Custom Domain on Vercel
1. **Vercel Dashboard** → `HealthShield-AI` → **Settings → Domains**
2. Add your domain (e.g. `healthshield.in` or `app.yourdomain.com`)
3. Add these DNS records at your registrar (GoDaddy / Namecheap / Cloudflare):
   - Root domain (`@`): `A` → `76.76.21.21`
   - `www`: `CNAME` → `cname.vercel-dns.com`
4. Click **Verify** — free SSL (`https://`) activates automatically.

### Optional Visitor Analytics
Set either variable in **Vercel → Settings → Environment Variables** and redeploy:
- **Google Analytics 4:** `NEXT_PUBLIC_GA_ID` = `G-XXXXXXXXXX`
- **Plausible Analytics:** `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` = `yourdomain.com`

### SEO Files Included
- `GET /robots.txt` — allows `/` and `/enterprise`, blocks `/admin` and `/api/`
- `GET /sitemap.xml` — auto-generated XML sitemap
- `GET /og` — dynamic 1200×630 PNG preview card for WhatsApp & LinkedIn
- JSON-LD `WebApplication` schema embedded in `/` and `/enterprise`
