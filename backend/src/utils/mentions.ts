export type HistoryMessage = { role: 'user' | 'assistant'; content: string };

/**
 * Product names the assistant put in bold in its most recent replies, e.g.
 * "**Oversized Graphic Tee – Concrete Jungle**". Those are the products the customer means by
 * "it", "above", "that one" in the next message. Newest first, de-duplicated, capped.
 *
 * Bold text that is not a product ("**S, M, L**") is harmless: it is resolved against the catalog
 * afterwards and dropped unless it matches exactly one active product.
 */
export const extractMentionedNames = (history: HistoryMessage[], maxMessages = 2, maxNames = 3): string[] => {
  const names: string[] = [];
  const recentAssistant = history.filter(m => m.role === 'assistant').slice(-maxMessages).reverse();
  for (const message of recentAssistant) {
    for (const hit of message.content.matchAll(/\*\*([^*\n]{3,120})\*\*/g)) {
      const name = hit[1].trim();
      if (!names.some(n => n.toLowerCase() === name.toLowerCase())) names.push(name);
    }
  }
  return names.slice(0, maxNames);
};
