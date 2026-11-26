import { eq } from "drizzle-orm";
import { db } from "../configs/db";
import { generateEmbedding } from "./embedding";
import { products, productEmbeddings } from "../models/index";

export const createProduct = async (data) => {
    const [product] = await db.insert(products).values(data).returning();

    await generateEmbedding(product);

    return product;
};

export const getAllProducts = async () => {
    return await db.select().from(products);
};

export const getProductById = async (id) => {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product ?? null;
};

export const updateProduct = async (id, data) => {
    const [product] = await db
        .update(products)
        .set(data)
        .where(eq(products.id, id))
        .returning();

    if (product) {
        try {
            await db.delete(productEmbeddings).where(eq(productEmbeddings.productId, id));
            await generateEmbedding(product);
        } catch (err) {
            console.error(`Failed to re-embed product ${id}:`, err);
        }
    }

    return product ?? null;
};

export const deleteProduct = async (id) => {
    const [product] = await db
        .delete(products)
        .where(eq(products.id, id))
        .returning();
    return product ?? null;
};