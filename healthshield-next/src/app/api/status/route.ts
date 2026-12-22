import { NextRequest } from "next/server";
import { CATALOG } from "@/lib/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest) {
  const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasGroq = Boolean(process.env.GROQ_API_KEY?.trim());
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const groqModel = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
  const hasWebhook = Boolean(process.env.LEADS_WEBHOOK_URL?.trim());
  const hasSupabase = Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
  const hasAnalytics = Boolean(
    process.env.NEXT_PUBLIC_GA_ID?.trim() || process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim()
  );

  return Response.json({
    ok: true,
    app: "AarogyaMax Capital",
    geminiConfigured: hasGemini,
    groqConfigured: hasGroq,
    mode: hasGemini ? "gemini-live" : hasGroq ? "groq-fallback" : "local-fallback",
    model: hasGemini ? model : hasGroq ? groqModel : null,
    fallbackModel: hasGroq ? groqModel : null,
    leadsDestination: hasWebhook ? "webhook" : hasSupabase ? "supabase" : "local-demo",
    analyticsConfigured: hasAnalytics,
    plansCount: CATALOG.plans.length,
    hospitalsCount: CATALOG.hospitals.length,
    catalogUpdatedAt: CATALOG.updatedAt
  });
}
