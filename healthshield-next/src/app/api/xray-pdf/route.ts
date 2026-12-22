import { GoogleGenAI, Type } from "@google/genai";
import { NextRequest } from "next/server";
import { z } from "zod";
import { checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

const XrayResultSchema = z.object({
  insurerName: z.string(),
  policyName: z.string(),
  sumInsured: z.string(),
  overallScore: z.number().min(0).max(100),
  verdict: z.enum(["KEEP", "UPGRADE", "PORT"]),
  verdictTitle: z.string(),
  estimatedClaimLossOn12L: z.number().min(0),
  clauses: z.array(
    z.object({
      name: z.string(),
      value: z.string(),
      status: z.enum(["safe", "watch", "trap"]),
      impact: z.string()
    })
  ),
  keyFindings: z.array(z.string()),
  recommendedAction: z.string()
});

export type PolicyXrayResult = z.infer<typeof XrayResultSchema>;

function buildSampleAnalysis(sampleKey: string, fileName?: string): PolicyXrayResult {
  const lower = `${sampleKey} ${fileName || ""}`.toLowerCase();

  if (/optima|modern|zero|clean|reassure|acko|elevate/.test(lower)) {
    return {
      insurerName: "Modern Zero-Trap Insurer",
      policyName: fileName ? fileName.replace(/\.pdf$/i, "") : "Comprehensive Secure Plan",
      sumInsured: "₹15 Lakh",
      overallScore: 91,
      verdict: "KEEP",
      verdictTitle: "Strong zero-trap policy — Keep & renew on time",
      estimatedClaimLossOn12L: 0,
      clauses: [
        { name: "Room Rent Limit", value: "No limit (Any room / Suite)", status: "safe", impact: "Zero proportionate deduction on doctor/OT bills." },
        { name: "Consumables Cover", value: "Built-in (68+ items)", status: "safe", impact: "Gloves, PPE, syringes & kits fully reimbursed." },
        { name: "Mandatory Co-pay", value: "0% across ages", status: "safe", impact: "No fixed percentage deducted on claims." },
        { name: "PED Waiting Period", value: "Completed / 2–3 yrs", status: "safe", impact: "Maintain continuous renewal to preserve credit." },
        { name: "Restoration Benefit", value: "100% Unlimited (same illness)", status: "safe", impact: "Refills cover even for recurring treatments." },
        { name: "Disease Sub-limits", value: "None detected", status: "safe", impact: "Cataract & modern treatments covered up to SI." }
      ],
      keyFindings: [
        "No room-rent cap or co-pay deductions found in policy schedule.",
        "Consumables rider protects 10–15% of typical tertiary hospital bills.",
        "Consider adding a Super Top-Up only if your family cover is below ₹20L."
      ],
      recommendedAction: "Renew continuously 15 days prior to expiry. Check cashless hospitals near home once a year."
    };
  }

  if (/copay|mid|star|bajaj|care/.test(lower)) {
    return {
      insurerName: "Sample Standalone Insurer",
      policyName: fileName ? fileName.replace(/\.pdf$/i, "") : "Family Health Plus (Demo Audit)",
      sumInsured: "₹10 Lakh",
      overallScore: 58,
      verdict: "UPGRADE",
      verdictTitle: "Moderate claim leakage — Add riders or consider porting",
      estimatedClaimLossOn12L: 252000,
      clauses: [
        { name: "Room Rent Limit", value: "Single Private AC only", status: "watch", impact: "Upgrading to Deluxe triggers proportionate deduction." },
        { name: "Consumables Cover", value: "Not included", status: "trap", impact: "~₹1.3L out-of-pocket on a ₹12L cardiac/ICU bill." },
        { name: "Mandatory Co-pay", value: "10% (age 61+)", status: "trap", impact: "Flat ₹1L+ deduction on every senior claim." },
        { name: "PED Waiting Period", value: "2–3 years", status: "safe", impact: "Porting retains your completed waiting-period years." },
        { name: "Restoration Benefit", value: "1× per year (diff illness)", status: "watch", impact: "Won't refill for same-illness readmissions." },
        { name: "Disease Sub-limits", value: "Cataract ₹40k cap", status: "watch", impact: "Partial shortfall on premium lens procedures." }
      ],
      keyFindings: [
        "Consumables + 10% co-pay create a combined ₹2.5L+ leak on major hospitalizations.",
        "Restoration is limited to once per year for unrelated illnesses only.",
        "Initiate IRDAI portability 45–60 days before renewal if switching to a zero-trap plan."
      ],
      recommendedAction: "Upgrade to a zero-copay, consumables-included plan (e.g. HDFC Optima Secure or ABHI Activ One MAX) while preserving waiting-period credit."
    };
  }

  return {
    insurerName: "Legacy Group / PSU Policy (Demo)",
    policyName: fileName ? fileName.replace(/\.pdf$/i, "") : "Classic Mediclaim Policy.pdf",
    sumInsured: "₹5 Lakh",
    overallScore: 34,
    verdict: "PORT",
    verdictTitle: "High claim-risk exclusions — Strong candidate to PORT",
    estimatedClaimLossOn12L: 492000,
    clauses: [
      { name: "Room Rent Limit", value: "1% of SI (₹5,000/day)", status: "trap", impact: "Taking a ₹12k private room cuts ~58% across surgeon & OT fees!" },
      { name: "Consumables Cover", value: "Excluded (0% paid)", status: "trap", impact: "~₹1.32L non-payable hospital consumables out of pocket." },
      { name: "Mandatory Co-pay", value: "20% on non-network / senior", status: "trap", impact: "Heavy fixed out-of-pocket share on every bill." },
      { name: "Sum Insured Adequacy", value: "₹5 Lakh (outdated)", status: "trap", impact: "Severe shortfall against ₹12L–₹18L Metro tertiary bills." },
      { name: "Disease Sub-limits", value: "Cataract ₹24k · Hernia ₹45k", status: "trap", impact: "Hard caps sharply reduce surgical payouts." },
      { name: "Post-Hospitalisation", value: "60 days only", status: "watch", impact: "Short vs modern 180-day recovery & rehab coverage." }
    ],
    keyFindings: [
      "1% room-rent cap is the single biggest hidden deduction trigger on ₹10L+ claims.",
      "₹5L base cover leaves huge exposure against current Metro medical inflation (12–15%/yr).",
      "Under IRDAI Portability rules, you can shift to a zero-trap insurer 45–60 days before renewal without losing completed waiting periods."
    ],
    recommendedAction: "Strongly recommended to PORT to a no-room-rent-cap, zero-consumables policy with at least ₹15L Sum Insured before your next renewal window."
  };
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "xray-pdf", 6, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl, "PDF X-Ray");

  try {
    const formData = await req.formData();
    const sampleKey = String(formData.get("sample") || "").trim();
    const file = formData.get("file");

    if (sampleKey) {
      return Response.json({
        source: "sample-demo",
        analysis: buildSampleAnalysis(sampleKey)
      });
    }

    if (!(file instanceof File)) {
      return Response.json({ error: "Please upload a policy PDF file." }, { status: 400 });
    }
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      return Response.json({ error: "Only PDF policy documents are supported." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return Response.json({ error: "PDF file must be under 10 MB." }, { status: 413 });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
    const model =
      process.env.GEMINI_MODEL?.trim() && process.env.GEMINI_MODEL.trim() !== "gemini-2.5-flash"
        ? process.env.GEMINI_MODEL.trim()
        : "gemini-3.5-flash-lite";

    if (!apiKey) {
      return Response.json({
        source: "local-demo",
        note: "Add GEMINI_API_KEY in .env.local for live PDF text & clause extraction. Showing realistic demo audit below.",
        analysis: buildSampleAnalysis("legacy", file.name)
      });
    }

    const bytes = await file.arrayBuffer();
    const base64Pdf = Buffer.from(bytes).toString("base64");

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: "application/pdf",
                data: base64Pdf
              }
            },
            {
              text: [
                "You are an expert Indian Health Insurance policy auditor (IRDAI standards).",
                "Analyze this uploaded health insurance policy PDF / brochure / schedule carefully.",
                "Extract exact insurer name, policy name, Sum Insured, Room Rent Limit, Consumables / Non-payables status, Co-pay, PED waiting period, Restoration benefit, Sub-limits, and Post-hospitalisation window.",
                "Estimate realistic out-of-pocket loss (in INR integer) on a ₹12,00,000 Metro Deluxe-room bypass surgery bill due to room-rent cap, consumables, co-pay, or low SI.",
                "Score the policy 0-100 strictly on claim safety (100 = zero traps) and assign verdict KEEP (80+), UPGRADE (55-79), or PORT (<55)."
              ].join(" ")
            }
          ]
        }
      ],
      config: {
        temperature: 0.2,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            insurerName: { type: Type.STRING },
            policyName: { type: Type.STRING },
            sumInsured: { type: Type.STRING },
            overallScore: { type: Type.NUMBER },
            verdict: { type: Type.STRING, enum: ["KEEP", "UPGRADE", "PORT"] },
            verdictTitle: { type: Type.STRING },
            estimatedClaimLossOn12L: { type: Type.NUMBER },
            clauses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  value: { type: Type.STRING },
                  status: { type: Type.STRING, enum: ["safe", "watch", "trap"] },
                  impact: { type: Type.STRING }
                },
                required: ["name", "value", "status", "impact"]
              }
            },
            keyFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedAction: { type: Type.STRING }
          },
          required: [
            "insurerName",
            "policyName",
            "sumInsured",
            "overallScore",
            "verdict",
            "verdictTitle",
            "estimatedClaimLossOn12L",
            "clauses",
            "keyFindings",
            "recommendedAction"
          ]
        }
      }
    });

    const rawText = response.text || "";
    const parsedJson = JSON.parse(rawText);
    const validated = XrayResultSchema.parse(parsedJson);

    return Response.json({
      source: "gemini",
      model,
      analysis: validated
    });
  } catch (err) {
    console.error("PDF X-Ray error:", err);
    return Response.json(
      { error: "Could not analyze this PDF. Please verify it's a readable health policy PDF." },
      { status: 500 }
    );
  }
}
