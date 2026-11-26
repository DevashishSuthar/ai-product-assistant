import type { Page } from '@playwright/test';

export const form = {
  name: (p: Page) => p.getByPlaceholder('e.g. Wireless Headphones'),
  category: (p: Page) => p.getByPlaceholder('e.g. Electronics'),
  price: (p: Page) => p.getByPlaceholder('e.g. 9999 = $99.99'),
  description: (p: Page) => p.getByPlaceholder('Brief product description…'),
};

export async function fillProductForm(p: Page, v: { name?: string; category?: string; price?: number | string; description?: string }) {
  if (v.name !== undefined) await form.name(p).fill(v.name);
  if (v.category !== undefined) await form.category(p).fill(v.category);
  if (v.price !== undefined) await form.price(p).fill(String(v.price));
  if (v.description !== undefined) await form.description(p).fill(v.description);
}

export const row = (p: Page, text: string | RegExp) => p.getByRole('row', { name: text });
