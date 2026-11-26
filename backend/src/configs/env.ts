import dotenv from "dotenv";

dotenv.config();

export const PORT = process.env.PORT || 3000;
export const NODE_ENV = process.env.NODE_ENV || "development";
export const DATABASE_URL = process.env.DATABASE_URL;
export const GROQ_API_KEY = process.env.GROQ_API_KEY;
export const GROQ_BASE_URL = process.env.GROQ_BASE_URL;