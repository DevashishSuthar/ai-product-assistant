import { sql } from 'drizzle-orm';
import { db } from '../configs/db';
import { generateQueryEmbedding } from './embedding';
import openai from '../configs/openai';

/**
 * Performs cosine similarity search across all product embeddings.
 * Returns the top-K most relevant chunks for the given query.
 *
 * pgvector's <=> operator = cosine distance.
 * similarity = 1 - cosine_distance  (1 = identical, 0 = orthogonal).
 */
export const searchSimilarProducts = async (query, topK = 5) => {
  const queryVector = await generateQueryEmbedding(query);
  const vectorLiteral = `[${queryVector.join(',')}]`;

  const result = await db.execute(sql`
    SELECT
      p.id          AS "productId",
      p.name        AS "productName",
      p.category,
      pe.content,
      ROUND((1 - (pe.embedding <=> ${vectorLiteral}::vector))::numeric, 4) AS score
    FROM product_embeddings pe
    JOIN products p ON p.id = pe.product_id
    ORDER BY pe.embedding <=> ${vectorLiteral}::vector
    LIMIT ${topK}
  `);

  return result.rows.map(r => ({
    productId:   r.productId,
    productName: r.productName,
    category:    r.category,
    content:     r.content,
    score:       parseFloat(String(r.score)),
  })).filter(r => r.score >= 0.30);
};

const SIMILARITY_THRESHOLD = 0.30;

export const generateRAGResponse = async (
  query: string,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[]
): Promise<ReadableStream<Uint8Array>> => {
  const chunks = await searchSimilarProducts(query, 5);
  const filtered = chunks.filter(c => c.score >= SIMILARITY_THRESHOLD);

  const context = filtered.length > 0
    ? filtered.map(c => c.content).join('\n')
    : '';

  const systemPrompt = filtered.length > 0
    ? `You are a helpful product assistant. Answer using ONLY the following product catalog data. Be conversational. If no products match, say so.\n\nProducts:\n${context}`
    : `You are a helpful product assistant. Answer using ONLY the following product catalog data. Be conversational. If no products match, say so.\n\nProducts: (no matching products found)`;

  const response = await openai.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    stream: true,
    messages: [
      { role: 'system', content: systemPrompt },
      ...conversationHistory,
      { role: 'user', content: query },
    ],
  });

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      try {
        for await (const chunk of response) {
          const token = chunk.choices[0]?.delta?.content ?? '';
          if (token) {
            controller.enqueue(encoder.encode(token));
          }
        }
      } finally {
        controller.close();
      }
    },
  });
};
