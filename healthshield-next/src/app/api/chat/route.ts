import { GoogleGenAI, Type, type FunctionDeclaration } from "@google/genai";
import { NextRequest } from "next/server";
import { z } from "zod";
import { buildRankedSummary, CATALOG, extractProfileLocally, recommendedCoverL } from "@/lib/engine";
import { checkRateLimit, rateLimitResponse } from "@/lib/rateLimit";
import { ProfilePatchSchema, type HealthProfile, type RiderId, type StepId, type StreamEvent } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  message: z.string().min(1).max(1000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(1500)
      })
    )
    .max(16)
    .optional(),
  profile: z.object({
    name: z.string(),
    city: z.string(),
    age: z.number(),
    adults: z.number(),
    kids: z.number(),
    parents: z.number(),
    parentAge: z.number(),
    coverL: z.number(),
    priority: z.enum(["balanced", "claims", "clean", "cost", "maternity", "senior"]),
    lang: z.enum(["en", "hi", "dev"]),
    peds: z.array(z.enum(["none", "diabetes", "bp", "thyroid", "asthma", "maternity"]))
  }),
  riders: z.array(z.enum(["consumables", "ped1", "restore", "maternity", "opd", "supertopup"])),
  currentStep: z.enum(["advisor", "compare", "xray", "simulator", "hospitals", "tax"]).optional()
});

const VALID_STEPS = new Set<StepId>(["advisor", "compare", "xray", "simulator", "hospitals", "tax"]);
const VALID_PLAN_IDS = new Set(CATALOG.plans.map((p) => p.id));

const UPDATE_PROFILE_TOOL: FunctionDeclaration = {
  name: "update_health_profile",
  description:
    "Extract any health insurance profile fields mentioned by the user so the live form auto-fills immediately. Also optionally navigate to a relevant view or pin plans to compare.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING, description: "User's name if stated." },
      city: {
        type: Type.STRING,
        enum: ["Delhi NCR", "Mumbai", "Bengaluru", "Hyderabad", "Chennai", "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Lucknow"],
        description: "Closest matching Indian city."
      },
      age: { type: Type.INTEGER, description: "Eldest adult's age (18-80)." },
      adults: { type: Type.INTEGER, description: "Number of adults (1 or 2)." },
      kids: { type: Type.INTEGER, description: "Number of children (0-3)." },
      parents: { type: Type.INTEGER, description: "Number of parents to cover (0-2)." },
      parentAge: { type: Type.INTEGER, description: "Eldest parent's age (45-85)." },
      coverL: {
        type: Type.INTEGER,
        enum: ["5", "10", "15", "20", "25", "50", "100"],
        description: "Sum Insured in Lakhs (100 = 1 Crore)."
      },
      priority: {
        type: Type.STRING,
        enum: ["balanced", "claims", "clean", "cost", "maternity", "senior"],
        description: "User's top priority."
      },
      peds: {
        type: Type.ARRAY,
        items: { type: Type.STRING, enum: ["none", "diabetes", "bp", "thyroid", "asthma", "maternity"] },
        description: "Pre-existing conditions or maternity plan."
      },
      riders: {
        type: Type.ARRAY,
        items: { type: Type.STRING, enum: ["consumables", "ped1", "restore", "maternity", "opd", "supertopup"] },
        description: "Full list of active add-on riders if user asks to turn one on."
      },
      navigate: {
        type: Type.STRING,
        enum: ["advisor", "compare", "xray", "simulator", "hospitals", "tax"],
        description: "Optional tab to jump to when user asks about bills, hospitals, X-ray traps, or 80D tax."
      },
      pinIds: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "Plan IDs to pin for comparison (e.g. hdfc-optima, niva-reassure2)."
      },
      suggestions: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "2-3 concise quick-reply chips matching the next question asked."
      }
    }
  }
};

function encodeEvent(ev: StreamEvent): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(ev) + "\n");
}

function sanitizeToolArgs(args: Record<string, unknown>) {
  const rawPatch: Record<string, unknown> = {};
  if (typeof args.name === "string" && args.name.trim()) rawPatch.name = args.name.trim().slice(0, 60);
  if (typeof args.city === "string") rawPatch.city = args.city;
  if (typeof args.age === "number") rawPatch.age = Math.round(args.age);
  if (typeof args.adults === "number") rawPatch.adults = Math.max(1, Math.min(2, Math.round(args.adults)));
  if (typeof args.kids === "number") rawPatch.kids = Math.max(0, Math.min(3, Math.round(args.kids)));
  if (typeof args.parents === "number") rawPatch.parents = Math.max(0, Math.min(2, Math.round(args.parents)));
  if (typeof args.parentAge === "number") rawPatch.parentAge = Math.max(45, Math.min(85, Math.round(args.parentAge)));
  if (args.coverL !== undefined) {
    const n = Number(args.coverL);
    if ([5, 10, 15, 20, 25, 50, 100].includes(n)) rawPatch.coverL = n;
  }
  if (typeof args.priority === "string") rawPatch.priority = args.priority;
  if (Array.isArray(args.peds)) rawPatch.peds = args.peds;
  if (Array.isArray(args.riders)) rawPatch.riders = args.riders;

  const parsed = ProfilePatchSchema.safeParse(rawPatch);
  const patch = parsed.success ? parsed.data : {};
  const filledFields = Object.keys(patch);

  const navigate = typeof args.navigate === "string" && VALID_STEPS.has(args.navigate as StepId)
    ? (args.navigate as StepId)
    : undefined;
  const pinIds = Array.isArray(args.pinIds)
    ? args.pinIds.filter((id): id is string => typeof id === "string" && VALID_PLAN_IDS.has(id)).slice(0, 4)
    : undefined;
  const suggestions = Array.isArray(args.suggestions)
    ? args.suggestions.filter((s): s is string => typeof s === "string" && s.trim().length > 0).slice(0, 3)
    : [];

  return { patch, filledFields, navigate, pinIds, suggestions };
}

function buildSystemInstruction(profile: HealthProfile, riders: RiderId[], currentStep: string) {
  const ranked = buildRankedSummary(profile, riders);
  const recL = recommendedCoverL(profile);
  const langLabel =
    profile.lang === "dev"
      ? "simple Hindi (Devanagari script)"
      : profile.lang === "hi"
      ? "friendly Hinglish (Latin script, natural Indian tone)"
      : "clear, warm English";

  return `You are **AarogyaMax Capital AI**, a world-class Indian Health Insurance intake & comparison advisor.
Language: Reply in ${langLabel} (or mirror the user's message language naturally).

YOUR CORE JOB (Conversational Auto-Fill Agent):
1. Whenever the user shares ANY detail (name, city, age, spouse/kids, parents, parent age, diseases/PEDs, maternity plan, budget/cover, priority, riders, or asks to compare/simulate/check hospitals/80D tax), ALWAYS call the \`update_health_profile\` tool FIRST to auto-fill their live form!
2. Keep the conversation flowing like Ditto Insurance — acknowledge what you just updated in 1 crisp sentence, give grounded advice from \`rankedSummary\` below, and ask **ONLY ONE smart next missing question** to complete their ideal profile.
3. Also provide 2–3 short quick-reply \`suggestions\` inside the tool call so the user can tap to answer easily!
4. Smart Indian Health Rules to share naturally when relevant:
   - Never hide pre-existing conditions (BP, Diabetes, Thyroid, Asthma).
   - Recommend a **separate policy** for Senior Parents (55+) so the young family floater stays cheap & Sec 80D is optimized.
   - Warn strongly against **room-rent caps** (proportionate deduction traps of 35–45%!).
   - Highlight **consumables cover** (10–15% non-payables).
5. STRICT ACCURACY RULE: NEVER invent premiums, CSR percentages, or hospital counts. Refer ONLY to the deterministic \`rankedSummary\` below. Always keep replies crisp (3–5 sentences max, clean markdown bolding).

Current User Profile: ${JSON.stringify(profile)}
Active Riders: ${JSON.stringify(riders)}
Recommended Cover SI for City: ₹${recL}L
Current Active Tab: ${currentStep}
Deterministic Top Ranked Plans (use ONLY these numbers):
${JSON.stringify(ranked, null, 2)}
Available Plan IDs: ${CATALOG.plans.map((p) => `${p.id} (${p.insurer} ${p.name})`).join(", ")}`;
}

async function tryGroqFallback(
  controller: ReadableStreamDefaultController<Uint8Array>,
  message: string,
  history: { role: "user" | "assistant"; content: string }[] | undefined,
  profile: HealthProfile,
  riders: RiderId[],
  currentStep: string
): Promise<boolean> {
  const groqKey = process.env.GROQ_API_KEY?.trim() || "";
  if (!groqKey) return false;
  const envGroqModel = process.env.GROQ_MODEL?.trim() || "";
  const groqCandidates = Array.from(
    new Set([envGroqModel, "openai/gpt-oss-120b", "openai/gpt-oss-20b"].filter(Boolean))
  );

  const local = extractProfileLocally(message, profile, riders);
  const updatedProfile: HealthProfile = {
    ...profile,
    ...local.patch,
    peds: local.patch.peds || profile.peds
  };
  const updatedRiders: RiderId[] = local.patch.riders || riders;
  const sysPrompt =
    buildSystemInstruction(updatedProfile, updatedRiders, local.navigate || currentStep) +
    "\n\nIMPORTANT RESPONSE FORMAT: Do NOT write tool calls, JSON blocks, or code fences. Reply directly in 2–4 clean, friendly, readable sentences.";

  for (const groqModel of groqCandidates) {
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${groqKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: groqModel,
          temperature: 0.35,
          max_tokens: 900,
          stream: true,
          messages: [
            { role: "system", content: sysPrompt },
            ...(history || []).map((m) => ({ role: m.role, content: m.content })),
            { role: "user", content: message }
          ]
        })
      });

      if (!res.ok || !res.body) {
        console.error(`Groq fallback error (${groqModel}):`, res.status);
        continue;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let streamedAny = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const parsed = JSON.parse(payload) as {
              choices?: { delta?: { content?: string } }[];
            };
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              if (!streamedAny) {
                streamedAny = true;
                controller.enqueue(encodeEvent({ type: "meta", source: "groq", model: groqModel }));
                if (local.filledFields.length || local.navigate || local.pinIds) {
                  controller.enqueue(
                    encodeEvent({
                      type: "patch",
                      patch: local.patch,
                      filledFields: local.filledFields,
                      navigate: local.navigate,
                      pinIds: local.pinIds
                    })
                  );
                }
              }
              controller.enqueue(encodeEvent({ type: "delta", text: delta }));
            }
          } catch {
            // skip malformed SSE chunk
          }
        }
      }

      if (streamedAny) {
        controller.enqueue(
          encodeEvent({
            type: "suggestions",
            items: local.suggestions,
            actions: local.actions
          })
        );
        controller.enqueue(encodeEvent({ type: "done" }));
        return true;
      }
    } catch (err) {
      console.error(`Groq fallback exception (${groqModel}):`, err);
    }
  }
  return false;
}

async function streamLocalFallback(
  controller: ReadableStreamDefaultController<Uint8Array>,
  message: string,
  profile: HealthProfile,
  riders: RiderId[]
) {
  controller.enqueue(encodeEvent({ type: "meta", source: "local-fallback", model: "deterministic-intake" }));
  const local = extractProfileLocally(message, profile, riders);
  if (local.filledFields.length || local.navigate || local.pinIds) {
    controller.enqueue(
      encodeEvent({
        type: "patch",
        patch: local.patch,
        filledFields: local.filledFields,
        navigate: local.navigate,
        pinIds: local.pinIds
      })
    );
  }

  // Stream smoothly in natural chunks so UX feels genuinely real-time
  const tokens = local.reply.split(/(\s+)/);
  for (let i = 0; i < tokens.length; i += 2) {
    const chunk = tokens.slice(i, i + 2).join("");
    controller.enqueue(encodeEvent({ type: "delta", text: chunk }));
    await new Promise((r) => setTimeout(r, 18));
  }

  controller.enqueue(
    encodeEvent({
      type: "suggestions",
      items: local.suggestions,
      actions: local.actions
    })
  );
  controller.enqueue(encodeEvent({ type: "done" }));
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, "chat", 20, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl, "chat");

  let body: z.infer<typeof RequestSchema>;
  try {
    const json = await req.json();
    body = RequestSchema.parse(json);
  } catch (err) {
    return Response.json({ error: "Invalid request payload", details: String(err) }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const envGeminiModel = process.env.GEMINI_MODEL?.trim() || "";
  const geminiCandidates = Array.from(
    new Set(["gemini-3.5-flash-lite", envGeminiModel, "gemini-3.5-flash", "gemini-flash-lite-latest"].filter((m) => m && m !== "gemini-2.5-flash"))
  );

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (!apiKey) {
        const groqOk = await tryGroqFallback(
          controller,
          body.message,
          body.history,
          body.profile,
          body.riders,
          body.currentStep || "advisor"
        );
        if (!groqOk) {
          await streamLocalFallback(controller, body.message, body.profile, body.riders);
        }
        controller.close();
        return;
      }

      try {
        const ai = new GoogleGenAI({ apiKey });
        const sysPrompt = buildSystemInstruction(body.profile, body.riders, body.currentStep || "advisor");

        const contents = [
          ...(body.history || []).map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }]
          })),
          { role: "user", parts: [{ text: body.message }] }
        ];

        let model = geminiCandidates[0];
        let firstPass: AsyncGenerator<any, any, any> | null = null;
        let lastGemErr: unknown = null;
        for (const cand of geminiCandidates) {
          try {
            firstPass = await ai.models.generateContentStream({
              model: cand,
              contents,
              config: {
                systemInstruction: sysPrompt,
                temperature: 0.35,
                maxOutputTokens: 480,
                tools: [{ functionDeclarations: [UPDATE_PROFILE_TOOL] }]
              }
            });
            model = cand;
            break;
          } catch (candErr) {
            lastGemErr = candErr;
            console.error(`Gemini candidate failed (${cand}):`, candErr);
          }
        }
        if (!firstPass) throw lastGemErr || new Error("No Gemini model available");

        controller.enqueue(encodeEvent({ type: "meta", source: "gemini", model }));

        let streamedAnyText = false;
        let capturedCall: { name?: string; args?: Record<string, unknown> } | null = null;
        let suggestions: string[] = [];

        for await (const chunk of firstPass) {
          if (chunk.functionCalls && chunk.functionCalls.length > 0) {
            const fc = chunk.functionCalls[0];
            capturedCall = { name: fc.name, args: (fc.args || {}) as Record<string, unknown> };
          }
          if (chunk.text) {
            streamedAnyText = true;
            controller.enqueue(encodeEvent({ type: "delta", text: chunk.text }));
          }
        }

        // Apply extracted tool patch live & ask Gemini for concise follow-up streaming reply if it returned tool-call only
        if (capturedCall && capturedCall.name === "update_health_profile" && capturedCall.args) {
          const clean = sanitizeToolArgs(capturedCall.args);
          suggestions = clean.suggestions;
          if (clean.filledFields.length || clean.navigate || (clean.pinIds && clean.pinIds.length)) {
            controller.enqueue(
              encodeEvent({
                type: "patch",
                patch: clean.patch,
                filledFields: clean.filledFields,
                navigate: clean.navigate,
                pinIds: clean.pinIds
              })
            );
          }

          if (!streamedAnyText) {
            const updatedProfile: HealthProfile = {
              ...body.profile,
              ...clean.patch,
              peds: clean.patch.peds || body.profile.peds
            };
            const updatedRiders: RiderId[] = clean.patch.riders || body.riders;
            const followUpSys = buildSystemInstruction(updatedProfile, updatedRiders, clean.navigate || body.currentStep || "advisor");

            const secondPass = await ai.models.generateContentStream({
              model,
              contents: [
                ...contents,
                {
                  role: "model",
                  parts: [{ functionCall: { name: "update_health_profile", args: capturedCall.args } }]
                },
                {
                  role: "user",
                  parts: [
                    {
                      functionResponse: {
                        name: "update_health_profile",
                        response: {
                          ok: true,
                          updatedFields: clean.filledFields,
                          topRanked: buildRankedSummary(updatedProfile, updatedRiders).slice(0, 3)
                        }
                      }
                    }
                  ]
                }
              ],
              config: {
                systemInstruction: followUpSys,
                temperature: 0.35,
                maxOutputTokens: 320
              }
            });

            for await (const chunk of secondPass) {
              if (chunk.text) {
                controller.enqueue(encodeEvent({ type: "delta", text: chunk.text }));
              }
            }
          }
        }

        if (suggestions.length) {
          controller.enqueue(encodeEvent({ type: "suggestions", items: suggestions }));
        }
        controller.enqueue(encodeEvent({ type: "done" }));
      } catch (err) {
        console.error("Gemini proxy fallback:", err);
        const groqOk = await tryGroqFallback(
          controller,
          body.message,
          body.history,
          body.profile,
          body.riders,
          body.currentStep || "advisor"
        );
        if (!groqOk) {
          await streamLocalFallback(controller, body.message, body.profile, body.riders);
        }
      } finally {
        controller.close();
      }
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no"
    }
  });
}
