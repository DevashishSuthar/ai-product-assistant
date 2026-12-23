import { resolve } from "node:path";
import dotenv from "dotenv";

dotenv.config();

export const PORT = Number(process.env.PORT) || 3000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const DATABASE_URL = process.env.DATABASE_URL;

// LLM (Groq via OpenAI-compatible API)
export const GROQ_API_KEY = process.env.GROQ_API_KEY;
export const GROQ_BASE_URL = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
// llama-3.3-70b-versatile was shut down by Groq on 2026-08-16.
// Keep the model in env so the next deprecation is a config change, not a code change.
export const GROQ_MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

// Agent tools (live stock, filtered search, compare). Set AGENT_TOOLS=off to fall back to plain
// retrieval-augmented answers without redeploying code.
export const AGENT_TOOLS_ENABLED = (process.env.AGENT_TOOLS || "on").toLowerCase() !== "off";
// Max rounds of tool calls per question (each round is one extra LLM call). Clamped to 1-5.
export const AGENT_MAX_ROUNDS = Math.min(Math.max(Number(process.env.AGENT_MAX_ROUNDS) || 3, 1), 5);

// Support contact details given to the assistant on EVERY question (not only policy questions), so it
// never has to guess them. Keep in sync with the contact details in the store policies.
export const STORE_SUPPORT_EMAIL = process.env.STORE_SUPPORT_EMAIL || "support@nexcart.com";
export const STORE_SUPPORT_WHATSAPP = process.env.STORE_SUPPORT_WHATSAPP || "+919876543210";

// Embeddings (Ollama). Column in product_embeddings is vector(768) -> nomic-embed-text.
// Ollama server URL; the ollama client does not read OLLAMA_HOST itself in Node.
export const OLLAMA_HOST = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
export const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "nomic-embed-text";

// Product images. Files are processed (WebP, EXIF stripped, resized) and stored under UPLOAD_DIR,
// then served from /uploads. On hosts with an ephemeral disk (Render, Heroku, containers without a
// volume) mount a persistent volume here, or swap services/imageStorage.ts for S3 / R2.
export const UPLOAD_DIR = resolve(process.env.UPLOAD_DIR || "uploads");
// Absolute origin the browser can reach the API on. Image URLs are built from it, so in production
// it must be the public API URL (e.g. https://api.myshop.com), not localhost.
export const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || `http://localhost:${PORT}`).replace(/\/+$/, "");
const clampInt = (value: unknown, fallback: number, min: number, max: number) =>
  Math.min(Math.max(Math.trunc(Number(value)) || fallback, min), max);
export const MAX_IMAGE_MB = clampInt(process.env.MAX_IMAGE_MB, 5, 1, 20);
export const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024;
export const MAX_IMAGES_PER_PRODUCT = clampInt(process.env.MAX_IMAGES_PER_PRODUCT, 6, 1, 12);

// Comma separated list of allowed origins, e.g. "http://localhost:5173,https://myapp.com"
export const CORS_ORIGIN = process.env.CORS_ORIGIN;

// Number of proxy hops (or an express "trust proxy" value) in front of the API
export const TRUST_PROXY = process.env.TRUST_PROXY;

/** Call once at startup so a missing variable fails loudly instead of at the first request. */
export const validateEnv = () => {
  const missing: string[] = [];
  if (!DATABASE_URL) missing.push("DATABASE_URL");
  if (!GROQ_API_KEY) missing.push("GROQ_API_KEY");
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
};