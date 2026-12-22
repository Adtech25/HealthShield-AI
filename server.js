// Zero-dependency Node.js static server + optional LLM proxy for Axis Max Chatbot Redesign.
// Run: node server.js (defaults to http://127.0.0.1:8080)
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
loadDotEnv(path.join(ROOT, ".env"));

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || "127.0.0.1";
const MAX_BODY_BYTES = 64 * 1024;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8"
};

function loadDotEnv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith("\"") && val.endsWith("\"")) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

function getProviderConfig() {
  const pref = (process.env.LLM_PROVIDER || "").toLowerCase().trim();
  const hasGemini = !!(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
  const hasOpenAI = !!(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim());
  if ((pref === "gemini" || !pref) && hasGemini) {
    return {
      provider: "gemini",
      key: process.env.GEMINI_API_KEY.trim(),
      model: (process.env.LLM_MODEL || "gemini-2.5-flash").trim()
    };
  }
  if ((pref === "openai" || !pref) && hasOpenAI) {
    return {
      provider: "openai",
      key: process.env.OPENAI_API_KEY.trim(),
      model: (process.env.LLM_MODEL || "gpt-4o-mini").trim()
    };
  }
  return { provider: "none", key: "", model: "" };
}

function setCors(req, res) {
  const origin = req.headers.origin || "";
  if (/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "X-Content-Type-Options": "nosniff"
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error("BODY_TOO_LARGE"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (_) {
        reject(new Error("INVALID_JSON"));
      }
    });
    req.on("error", reject);
  });
}

function buildGroundedPrompt(payload) {
  const langMap = { en: "English", hi: "Hinglish (Latin script)", dev: "simple Hindi (Devanagari)" };
  const langLabel = langMap[payload.lang] || "English";
  const profile = payload.profile && typeof payload.profile === "object" ? payload.profile : {};
  const ranked = Array.isArray(payload.rankedSummary) ? payload.rankedSummary.slice(0, 5) : [];
  return [
    "You are an insurance comparison assistant for India.",
    "STRICT RULE: Do NOT invent premiums, CSR percentages, or returns. Refer ONLY to the rankedSummary and profile given below.",
    "Write a concise, helpful 2–4 sentence explanation in " + langLabel + ".",
    "Always remind the user briefly to verify live quotes and official policy brochures.",
    "",
    "User query: " + String(payload.query || "").slice(0, 500),
    "Category: " + String(payload.category || "general"),
    "Profile: " + JSON.stringify(profile),
    "Ranked Summary: " + JSON.stringify(ranked)
  ].join("\n");
}

function buildLocalFallback(payload) {
  const ranked = Array.isArray(payload.rankedSummary) ? payload.rankedSummary : [];
  const top = ranked[0];
  const second = ranked[1];
  const lang = payload.lang || "en";
  if (!top) {
    return lang === "dev"
      ? "लोकल प्रॉक्सी तैयार है। किसी श्रेणी (Term, Health, ULIP आदि) की तुलना करें ताकि मैं रैंकिंग के आधार पर सुझाव दे सकूँ।"
      : lang === "hi"
      ? "Local proxy ready hai. Koi category (Term, Health, ULIP, etc.) compare karo taaki ranked summary par grounded advice mil sake."
      : "Local proxy is connected (no LLM API key configured yet). Compare any category to get grounded guidance from the deterministic scorer.";
  }
  const gap = second ? top.score - second.score : 0;
  if (lang === "dev") {
    return `${top.insurer} ${top.name} (${top.score}/100) आपकी प्रोफाइल के हिसाब से #1 है${second ? ` — ${second.name} (${second.score}/100) से +${gap} अंक आगे` : ""}। खरीदने से पहले आधिकारिक ब्रोशर और लाइव कोट की पुष्टि ज़रूर करें।`;
  }
  if (lang === "hi") {
    return `Aapke profile ke hisaab se ${top.insurer} ${top.name} (${top.score}/100) #1 ranked hai${second ? `, ${second.name} (${second.score}/100) se +${gap} pts aage` : ""}. Final purchase se pehle live quote aur official brochure zaroor verify karein.`;
  }
  return `${top.insurer} ${top.name} (${top.score}/100) leads for your current profile${second ? `, ahead of ${second.name} (${second.score}/100) by +${gap} points` : ""}. Verify live insurer quotes and policy brochures before purchasing.`;
}

async function callGemini(cfg, prompt) {
  const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(cfg.model) + ":generateContent";
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": cfg.key },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 320 }
    })
  });
  if (!res.ok) throw new Error("Gemini HTTP " + res.status);
  const data = await res.json();
  const text = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts
    ? data.candidates[0].content.parts.map(p => p.text || "").join("").trim()
    : "";
  if (!text) throw new Error("Empty Gemini response");
  return text;
}

async function callOpenAI(cfg, prompt) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": "Bearer " + cfg.key
    },
    body: JSON.stringify({
      model: cfg.model,
      temperature: 0.3,
      max_tokens: 320,
      messages: [
        { role: "system", content: "You explain insurance comparisons strictly from supplied data without inventing numbers." },
        { role: "user", content: prompt }
      ]
    })
  });
  if (!res.ok) throw new Error("OpenAI HTTP " + res.status);
  const data = await res.json();
  const text = data && data.choices && data.choices[0] && data.choices[0].message ? (data.choices[0].message.content || "").trim() : "";
  if (!text) throw new Error("Empty OpenAI response");
  return text;
}

function readPlansCount() {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(ROOT, "plans.json"), "utf8"));
    return Array.isArray(d.plans) ? d.plans.length : 0;
  } catch (_) {
    return 0;
  }
}

function serveStatic(req, res, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch (_) {
    res.writeHead(400);
    res.end("Bad request");
    return;
  }
  if (decoded === "/") decoded = "/index.html";
  // Block hidden dotfiles (.env, .DS_Store, etc.) and server internals
  const base = path.basename(decoded);
  if (base.startsWith(".") || base === "server.js" || base === "validate-plans.js") {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  const safePath = path.resolve(ROOT, "." + decoded);
  if (safePath !== ROOT && !safePath.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.stat(safePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(safePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": st.size,
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin"
    });
    fs.createReadStream(safePath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  setCors(req, res);
  const url = new URL(req.url || "/", "http://" + HOST + ":" + PORT);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (url.pathname === "/api/health" && req.method === "GET") {
    const cfg = getProviderConfig();
    sendJson(res, 200, {
      status: "ok",
      mode: cfg.provider === "none" ? "local-fallback" : "live-llm",
      provider: cfg.provider,
      model: cfg.model || null,
      plansCount: readPlansCount()
    });
    return;
  }

  if (url.pathname === "/api/plans" && req.method === "GET") {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(ROOT, "plans.json"), "utf8"));
      sendJson(res, 200, data);
    } catch (_) {
      sendJson(res, 500, { error: "Could not read plans.json" });
    }
    return;
  }

  if (url.pathname === "/api/chat" && req.method === "POST") {
    let payload;
    try {
      payload = await readJsonBody(req);
    } catch (err) {
      sendJson(res, err.message === "BODY_TOO_LARGE" ? 413 : 400, { error: err.message });
      return;
    }
    if (!payload || typeof payload !== "object") {
      sendJson(res, 400, { error: "Expected JSON object" });
      return;
    }
    const cfg = getProviderConfig();
    if (cfg.provider === "none") {
      sendJson(res, 200, { answer: buildLocalFallback(payload), source: "local-fallback" });
      return;
    }
    try {
      const prompt = buildGroundedPrompt(payload);
      const answer = cfg.provider === "gemini" ? await callGemini(cfg, prompt) : await callOpenAI(cfg, prompt);
      sendJson(res, 200, { answer, source: cfg.provider, model: cfg.model });
    } catch (err) {
      sendJson(res, 200, {
        answer: buildLocalFallback(payload),
        source: "local-fallback",
        warning: "Upstream LLM unavailable (" + String(err.message || "error") + ")"
      });
    }
    return;
  }

  if (req.method === "GET" || req.method === "HEAD") {
    serveStatic(req, res, url.pathname);
    return;
  }

  sendJson(res, 405, { error: "Method not allowed" });
});

server.listen(PORT, HOST, () => {
  const cfg = getProviderConfig();
  console.log(`Axis Max Chatbot server running at http://${HOST}:${PORT}`);
  console.log(`LLM Proxy: ${cfg.provider === "none" ? "local-fallback (set GEMINI_API_KEY or OPENAI_API_KEY in .env for live LLM)" : cfg.provider + " (" + cfg.model + ")"}`);
});
