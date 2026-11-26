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

// Embeddings (Ollama). Column in product_embeddings is vector(768) -> nomic-embed-text.
// Ollama server URL; the ollama client does not read OLLAMA_HOST itself in Node.
export const OLLAMA_HOST = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
export const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || "nomic-embed-text";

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
