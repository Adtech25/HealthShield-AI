import { NextRequest } from "next/server";
import { CATALOG } from "@/lib/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const hasWebhook = Boolean(process.env.LEADS_WEBHOOK_URL?.trim());
  const hasSupabase = Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const hasAnalytics = Boolean(
    process.env.NEXT_PUBLIC_GA_ID?.trim() || process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim()
  );

  return Response.json({
    ok: true,
    app: "HealthShield AI",
    geminiConfigured: hasGemini,
    mode: hasGemini ? "gemini-live" : "local-fallback",
    model: hasGemini ? model : null,
    leadsDestination: hasWebhook ? "webhook" : hasSupabase ? "supabase" : "local-demo",
    analyticsConfigured: hasAnalytics,
    plansCount: CATALOG.plans.length,
    hospitalsCount: CATALOG.hospitals.length,
    catalogUpdatedAt: CATALOG.updatedAt
  });
}
