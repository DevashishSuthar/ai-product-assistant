import OpenAI from "openai";
import { GROQ_API_KEY, GROQ_BASE_URL } from "./env";

const openai = new OpenAI({
  apiKey: GROQ_API_KEY,
  baseURL: GROQ_BASE_URL,
});

export default openai;