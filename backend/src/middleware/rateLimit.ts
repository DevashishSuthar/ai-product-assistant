import { rateLimit } from "express-rate-limit";

const envInt = (name: string, fallback: number) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const limiter = (limit: number, message: string) =>
  rateLimit({
    windowMs: 60_000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: message },
  });

/** Every /api route: a broad safety net. */
export const apiLimiter = () =>
  limiter(envInt("RATE_LIMIT_API_PER_MIN", 300), "Too many requests, please slow down");

/** Chat and search: each call costs an embedding and (for chat) LLM tokens. */
export const aiLimiter = () =>
  limiter(envInt("RATE_LIMIT_AI_PER_MIN", 20), "Too many AI requests, please wait a minute");

/** LLM-backed admin helper (description generation). */
export const generationLimiter = () =>
  limiter(envInt("RATE_LIMIT_GENERATE_PER_MIN", 10), "Too many generation requests, please wait a minute");


/** Image uploads: each one is decoded and re-encoded by sharp, which is CPU heavy. */
export const uploadLimiter = () =>
  limiter(envInt("RATE_LIMIT_UPLOAD_PER_MIN", 30), "Too many image uploads, please wait a minute");
