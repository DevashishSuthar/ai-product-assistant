import ollama from "ollama";
import { db } from "../configs/db";
import { productEmbeddings } from "../models/index";

/**
 * Generates and returns the raw embedding vector for any text string.
 * Used both when indexing products and when searching at query time.
 */
export const generateQueryEmbedding = async (text) => {
  try{
    console.log(`Generating embedding for text: "${text}"`);
    const response = await ollama.embeddings({
      model: "nomic-embed-text",
      prompt: text,
    });
    console.log(`Received embedding of length ${response.embedding.length} for text: "${text}"`);
    return response.embedding; // number[]
  }catch(err){
    console.error("Error generating embedding:", err);
    throw err;
  }
};

/**
 * Generates an embedding for a product and persists it in product_embeddings.
 */
export const generateEmbedding = async (product) => {
  const content = `Product Name: ${product.name}
Description: ${product.description}
Category: ${product.category}
Price: ${product.price}`;
console.log(`Generating embedding for product ${product.id} - ${product.name}...`);
  const embedding = await generateQueryEmbedding(content);
console.log(`Generated embedding for product ${product.id} - ${product.name}: [${embedding.slice(0,5).map(n => n.toFixed(4)).join(', ')}...]`);
  await db.insert(productEmbeddings).values({
    productId: product.id,
    content,
    embedding,
  });
};