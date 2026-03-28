import "dotenv/config";
import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const {
  LLM_PROVIDER = "openai",
  LLM_API_KEY,
  LLM_MODEL = "gpt-4o",
  LLM_TEMPERATURE = "0.7",
  RELAY_SECRET,
  PORT = 4000,
} = process.env;

if (!LLM_API_KEY) {
  console.error("ERROR: LLM_API_KEY is required in .env");
  process.exit(1);
}

if (!RELAY_SECRET) {
  console.error("ERROR: RELAY_SECRET is required in .env");
  process.exit(1);
}

// ── Auth middleware ──
function authenticate(req, res, next) {
  const token = req.headers["x-relay-secret"];
  if (token !== RELAY_SECRET) {
    return res.status(401).json({ error: "Invalid relay secret" });
  }
  next();
}

// ── Health check (no auth needed) ──
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    provider: LLM_PROVIDER,
    model: LLM_MODEL,
    version: "1.0.0",
  });
});

// ── Ping (with auth, used by main server to verify) ──
app.post("/ping", authenticate, (req, res) => {
  res.json({ status: "ok", provider: LLM_PROVIDER, model: LLM_MODEL });
});

// ── Evolution endpoint ──
app.post("/evolve", authenticate, async (req, res) => {
  const { systemPrompt, userPrompt } = req.body;

  if (!systemPrompt || !userPrompt) {
    return res.status(400).json({ error: "systemPrompt and userPrompt required" });
  }

  try {
    const temperature = parseFloat(LLM_TEMPERATURE) || 0.7;
    let response;

    switch (LLM_PROVIDER) {
      case "openai":
        response = await callOpenAI(systemPrompt, userPrompt, temperature);
        break;
      case "anthropic":
        response = await callAnthropic(systemPrompt, userPrompt, temperature);
        break;
      case "google":
        response = await callGemini(systemPrompt, userPrompt, temperature);
        break;
      case "mistral":
        response = await callMistral(systemPrompt, userPrompt, temperature);
        break;
      default:
        // Treat as OpenAI-compatible
        response = await callOpenAI(systemPrompt, userPrompt, temperature);
    }

    if (!response) {
      return res.status(502).json({ error: "LLM returned empty response" });
    }

    res.json({ response });
  } catch (err) {
    console.error("LLM call failed:", err.message);
    res.status(502).json({ error: "LLM call failed", detail: err.message });
  }
});

// ── LLM Providers ──

async function callOpenAI(system, user, temp) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${LLM_API_KEY}` },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: temp,
      max_tokens: 1024,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.choices?.[0]?.message?.content || null;
}

async function callAnthropic(system, user, temp) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": LLM_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      max_tokens: 1024,
      temperature: temp,
      system,
      messages: [{ role: "user", content: user }],
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.content?.[0]?.text || null;
}

async function callGemini(system, user, temp) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${LLM_MODEL}:generateContent?key=${LLM_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ parts: [{ text: user }] }],
        generationConfig: { temperature: temp, maxOutputTokens: 1024 },
      }),
    }
  );
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.candidates?.[0]?.content?.parts?.[0]?.text || null;
}

async function callMistral(system, user, temp) {
  const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${LLM_API_KEY}` },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: temp,
      max_tokens: 1024,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.choices?.[0]?.message?.content || null;
}

// ── Start ──
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════╗
║     TFYN RELAY — ${LLM_PROVIDER}/${LLM_MODEL}
║     http://localhost:${PORT}
╚═══════════════════════════════════════════╝
  `);
});
