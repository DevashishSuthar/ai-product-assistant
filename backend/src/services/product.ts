import { desc, eq, sql } from "drizzle-orm";
import { db } from "../configs/db";
import logger from "../configs/logger";
import openai, { LLM_MODEL, reasoningParams } from "../configs/openai";
import { products } from "../models/index";
import type { ProductInput } from "../utils/validation";
import { indexProductInBackground } from "./embedding";

export const createProduct = async (data: ProductInput) => {
    const [product] = await db.insert(products).values(data as any).returning();

    // Embedding runs in the background so the request doesn't wait on Ollama;
    // the product stays "pending" (or "failed") until it succeeds.
    indexProductInBackground(product);

    return product;
};

export const getAllProducts = async (status?: "active" | "draft") => {
    const query = db.select().from(products);
    return status ? await query.where(eq(products.status, status)) : await query;
};

/**
 * One page of products plus the total, for the admin table.
 * Ordered newest first with id as a tie-breaker, so rows never move between pages while paging.
 * If the requested page is past the end (e.g. the last row on it was just deleted) the last
 * page is returned instead, and `page` in the result says which one that was.
 */
export const listProducts = async (opts: {
    status?: "active" | "draft";
    page: number;
    pageSize: number;
}) => {
    const where = opts.status ? eq(products.status, opts.status) : undefined;

    const [{ total }] = await db
        .select({ total: sql<number>`COUNT(*)::int` })
        .from(products)
        .where(where);

    const totalPages = Math.max(1, Math.ceil(total / opts.pageSize));
    const page = Math.min(opts.page, totalPages);

    const items = await db
        .select()
        .from(products)
        .where(where)
        .orderBy(desc(products.createdAt), desc(products.id))
        .limit(opts.pageSize)
        .offset((page - 1) * opts.pageSize);

    return { items, total, page, pageSize: opts.pageSize, totalPages };
};

export const getProductById = async (id: string) => {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product ?? null;
};

export const updateProduct = async (id: string, data: ProductInput) => {
    if (Object.keys(data).length === 0) return getProductById(id);

    const [product] = await db
        .update(products)
        .set({ ...data, embeddingStatus: "pending", embeddingError: null, updatedAt: new Date() })
        .where(eq(products.id, id))
        .returning();

    // Atomically replaces the old embedding in the background (see services/embedding.ts)
    if (product) indexProductInBackground(product);

    return product ?? null;
};

export const deleteProduct = async (id: string) => {
    // product_embeddings rows are removed by ON DELETE CASCADE
    const [product] = await db
        .delete(products)
        .where(eq(products.id, id))
        .returning();
    return product ?? null;
};

// Generate an AI-powered description for a product
export const generateProductDescription = async (
    productId: string,
    productName: string,
    category?: string,
    currentDescription?: string
): Promise<string> => {
    const prompt = `
        You are a professional product description writer. Generate a compelling, concise product description.

        Product Details:
        - Name: ${productName}
        ${category ? `- Category: ${category}` : ''}
        ${currentDescription ? `- Current Description: ${currentDescription}` : ''}

        Requirements:
        - Keep it under 150 words
        - Be engaging and highlight key benefits
        - Use professional language
        - Include relevant features and use cases

        Generate only the description text, no additional commentary.`.trim();

    try {
        logger.debug(`Generating AI description for product ${productId} - ${productName}`);
        const response = await openai.chat.completions.create({
            model: LLM_MODEL,
            messages: [{ role: 'user', content: prompt }],
            // Reasoning models count thinking tokens against this limit, so 300 can yield an empty answer
            max_completion_tokens: 1024,
            temperature: 0.7,
            ...reasoningParams,
        });

        const description = response.choices[0]?.message?.content?.trim() ?? '';

        if (!description) {
            throw new Error('Empty response from AI model');
        }

        return description;
    } catch (error) {
        logger.error(error, `Error generating AI description for product ${productId}`);
        throw new Error(`Failed to generate product description: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
};