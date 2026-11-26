import OpenAI from "openai";
import { GROQ_API_KEY, GROQ_BASE_URL, GROQ_MODEL } from "./env";

const openai = new OpenAI({
  apiKey: GROQ_API_KEY,
  baseURL: GROQ_BASE_URL,
  timeout: 30_000,
  maxRetries: 2,
});

export const LLM_MODEL = GROQ_MODEL;

/**
 * gpt-oss models are reasoning models: without a low effort setting they spend a lot of
 * tokens/latency "thinking" before the first visible token. Other models don't accept this param.
 */
export const reasoningParams: { reasoning_effort?: "low" } =
  LLM_MODEL.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {};

export default openai;