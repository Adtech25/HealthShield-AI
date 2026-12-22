import { NextRequest } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LeadSchema = z.object({
  name: z.string().min(2).max(80),
  phone: z.string().min(8).max(20),
  email: z.string().email().optional().or(z.literal("")),
  slot: z.string().max(60).optional(),
  profile: z.record(z.unknown()),
  topPlan: z.string().max(120).optional(),
  estYearlyINR: z.number().optional()
});

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "leads", 10, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl, "lead submission");

  let lead: z.infer<typeof LeadSchema>;
  try {
    lead = LeadSchema.parse(await req.json());
  } catch (err) {
    return Response.json({ error: "Please enter a valid name and phone number.", details: String(err) }, { status: 400 });
  }

  const record = {
    ...lead,
    createdAt: new Date().toISOString(),
    source: "healthshield-next"
  };

  // Optional 1: Google Sheets / Zapier / Slack Webhook
  const webhookUrl = process.env.LEADS_WEBHOOK_URL?.trim();
  if (webhookUrl) {
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record)
      });
      if (res.ok) {
        return Response.json({ ok: true, destination: "webhook", refId: "HS-" + Date.now().toString(36).toUpperCase() });
      }
    } catch (err) {
      console.error("Webhook lead forward error:", err);
    }
  }

  // Optional 2: Supabase REST Insert (zero extra SDK needed!)
  const supaUrl = process.env.SUPABASE_URL?.trim();
  const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (supaUrl && supaKey) {
    try {
      const res = await fetch(`${supaUrl.replace(/\/$/, "")}/rest/v1/health_leads`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: supaKey,
          Authorization: `Bearer ${supaKey}`,
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          name: record.name,
          phone: record.phone,
          email: record.email || null,
          slot: record.slot || null,
          top_plan: record.topPlan || null,
          est_yearly_inr: record.estYearlyINR || null,
          profile_json: record.profile
        })
      });
      if (res.ok) {
        return Response.json({ ok: true, destination: "supabase", refId: "HS-" + Date.now().toString(36).toUpperCase() });
      }
    } catch (err) {
      console.error("Supabase lead insert error:", err);
    }
  }

  // Safe local demo fallback (works zero-config!)
  return Response.json({
    ok: true,
    destination: "local-demo",
    refId: "HS-" + Date.now().toString(36).toUpperCase()
  });
}
