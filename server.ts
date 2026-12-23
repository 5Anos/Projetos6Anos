import "dotenv/config";
import express from "express";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_VOICES = new Set(["Kore", "Puck", "Zephyr", "Charon", "Fenrir"]);
const MAX_CACHE_ENTRIES = 48;
const DISK_CACHE_DIR = path.join(os.tmpdir(), "ecoanima-pt-tts-cache");

type CachedAudio = {
  audioBase64: string;
  mimeType: string;
};

const ttsCache = new Map<string, CachedAudio>();
const inFlightTts = new Map<string, Promise<CachedAudio>>();

function getDiskCachePath(cacheKey: string): string {
  const hash = crypto.createHash("sha256").update(cacheKey).digest("hex");
  return path.join(DISK_CACHE_DIR, `${hash}.json`);
}

function readDiskCache(cacheKey: string): CachedAudio | null {
  try {
    const filePath = getDiskCachePath(cacheKey);
    if (!fs.existsSync(filePath)) return null;
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8")) as CachedAudio;
    if (parsed?.audioBase64 && parsed?.mimeType) {
      return parsed;
    }
  } catch {
    // Ignore corrupt cache entries
  }
  return null;
}

function writeDiskCache(cacheKey: string, value: CachedAudio) {
  try {
    fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
    fs.writeFileSync(getDiskCachePath(cacheKey), JSON.stringify(value), "utf8");
  } catch {
    // Best-effort disk cache
  }
}

// Audio TTS requires v1beta endpoint on @google/genai
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

function setCacheEntry(key: string, value: CachedAudio) {
  if (ttsCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, value);
}

function getErrorStatusCode(err: unknown): number {
  if (err && typeof err === "object") {
    const record = err as Record<string, unknown>;
    if (typeof record.status === "number") return record.status;
    if (typeof record.statusCode === "number") return record.statusCode;
  }
  return 500;
}

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function isRateLimitError(err: unknown): boolean {
  const status = getErrorStatusCode(err);
  const message = getErrorMessage(err);
  return (
    status === 429 ||
    message.includes("429") ||
    message.includes("RESOURCE_EXHAUSTED") ||
    message.toLowerCase().includes("rate limit")
  );
}

async function callTtsModel(
  model: "gemini-3.8-flash-lite-tts" | "gemini-3.8-flash-tts",
  text: string,
  voice: string,
  fullStyle: string
): Promise<CachedAudio> {
  const interaction = await audioAi.interactions.create({
    model,
    input: [
      {
        type: "text",
        text,
        annotations: [
          {
            type: "speech_metadata",
            style: fullStyle,
          },
        ],
      },
    ],
    response_format: { type: "audio" },
    generation_config: {
      speech_config: [
        {
          language: "pt-PT",
          voice,
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error("O serviço de voz não devolveu dados de áudio.");
  }

  return {
    audioBase64: audio.data,
    mimeType: audio.mime_type || "audio/wav",
  };
}

function wrapPcm16AsWav(pcm: Buffer, sampleRate = 24000, channels = 1): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function callPreviewTtsFallback(
  text: string,
  voice: string,
  fullStyle: string
): Promise<CachedAudio> {
  const previewModels = [
    "gemini-3.1-flash-tts-preview",
    "gemini-2.5-flash-preview-tts",
  ];
  let lastErr: unknown;

  for (const model of previewModels) {
    try {
      const response = await audioAi.models.generateContent({
        model,
        contents: [
          {
            parts: [
              {
                text: `Lê EXATAMENTE o texto seguinte em Português europeu de Portugal (pt-PT, sotaque de Portugal continental), sem acrescentar nem alterar nenhuma palavra (${fullStyle}):\n\n${text}`,
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice,
              },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.[0];
      const inlineData = part?.inlineData;
      if (!inlineData?.data) {
        throw new Error("O serviço de voz alternativo não devolveu dados de áudio.");
      }

      const rawBuf = Buffer.from(inlineData.data, "base64");
      const mime = inlineData.mimeType || "audio/L16;codec=pcm;rate=24000";
      if (mime.toLowerCase().includes("pcm") || mime.toLowerCase().includes("l16")) {
        const rateMatch = mime.match(/rate=(\d+)/i);
        const rate = rateMatch ? Number(rateMatch[1]) : 24000;
        const wavBuf = wrapPcm16AsWav(rawBuf, rate, 1);
        return {
          audioBase64: wavBuf.toString("base64"),
          mimeType: "audio/wav",
        };
      }

      return {
        audioBase64: inlineData.data,
        mimeType: mime,
      };
    } catch (err) {
      lastErr = err;
    }
  }

  throw lastErr;
}

// Track whether flash-tts hit a rate limit so subsequent requests try lite-tts immediately
let flashRateLimitedUntil = 0;

async function generatePtPtSpeech(
  text: string,
  voice: string,
  style: string
): Promise<CachedAudio> {
  const fullStyle = `${style}. Falar sempre em Português europeu de Portugal (pt-PT, pronúncia de Portugal continental), com dicção nítida e ritmo natural, lendo exclusivamente o texto fornecido sem inventar palavras.`;

  const modelsToTry: Array<"gemini-3.8-flash-tts" | "gemini-3.8-flash-lite-tts"> =
    Date.now() < flashRateLimitedUntil
      ? ["gemini-3.8-flash-lite-tts"]
      : ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"];

  let lastError: unknown;
  for (const model of modelsToTry) {
    try {
      return await callTtsModel(model, text, voice, fullStyle);
    } catch (err) {
      lastError = err;
      if (isRateLimitError(err)) {
        if (model === "gemini-3.8-flash-tts") {
          flashRateLimitedUntil = Date.now() + 15 * 60 * 1000;
          console.warn(
            "[/api/tts] gemini-3.8-flash-tts rate-limited; trying fallback"
          );
        }
        continue;
      }
      const status = getErrorStatusCode(err);
      if (status >= 500) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        try {
          return await callTtsModel(model, text, voice, fullStyle);
        } catch (retryErr) {
          lastError = retryErr;
        }
      }
      throw lastError;
    }
  }

  // Fallback to gemini-2.5-flash-preview-tts when 3.8 TTS quota is exhausted
  try {
    return await callPreviewTtsFallback(text, voice, fullStyle);
  } catch (fallbackErr) {
    throw fallbackErr ?? lastError;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "256kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post("/api/tts", async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          "Chave de API não configurada no servidor. Verifique Settings > Secrets para ativar a locução em Português de Portugal.",
      });
      return;
    }

    const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    const rawVoice = typeof req.body?.voice === "string" ? req.body.voice : "Kore";
    const rawStyle =
      typeof req.body?.style === "string" && req.body.style.trim().length > 0
        ? req.body.style.trim().slice(0, 240)
        : "Voz alegre, calorosa e clara para campanha ambiental";

    if (!rawText) {
      res.status(400).json({ error: "Escreva o texto da locução antes de gerar o áudio." });
      return;
    }
    if (rawText.length > 3600) {
      res.status(400).json({
        error: "O texto da locução é demasiado longo (máximo de 3600 carateres).",
      });
      return;
    }

    const voice = ALLOWED_VOICES.has(rawVoice) ? rawVoice : "Kore";
    const cacheKey = `${voice}::${rawStyle}::${rawText}`;
    const cached = ttsCache.get(cacheKey) ?? readDiskCache(cacheKey);
    if (cached) {
      ttsCache.set(cacheKey, cached);
      res.json({ ...cached, cached: true });
      return;
    }

    try {
      let pending = inFlightTts.get(cacheKey);
      if (!pending) {
        pending = generatePtPtSpeech(rawText, voice, rawStyle).finally(() => {
          inFlightTts.delete(cacheKey);
        });
        inFlightTts.set(cacheKey, pending);
      }

      const result = await pending;
      setCacheEntry(cacheKey, result);
      writeDiskCache(cacheKey, result);
      res.json({ ...result, cached: false });
    } catch (err) {
      const status = getErrorStatusCode(err);
      const message = getErrorMessage(err);
      console.error("[/api/tts] Error generating PT-PT audio:", status, message);

      if (status === 401 || status === 403 || message.includes("API_KEY_INVALID")) {
        res.status(403).json({
          error:
            "A chave de API Gemini não tem permissão ou é inválida. Verifique a configuração em Settings > Secrets.",
        });
        return;
      }
      if (isRateLimitError(err)) {
        res.status(429).json({
          error:
            "Limite diário do plano gratuito do serviço de voz atingido. Pode associar uma chave paga em Settings > Secrets ou tentar mais tarde.",
        });
        return;
      }

      res.status(502).json({
        error: "Não foi possível gerar a locução de áudio neste momento. Tente novamente.",
      });
    }
  });

  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, "0.0.0.0", () => {
    console.log(`EcoAnima PT server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
