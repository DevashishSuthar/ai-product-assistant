import type { Page } from '@playwright/test';

export type AdminTabName = 'Dashboard' | 'Products' | 'AI Index' | 'Chat logs' | 'System Health';

export const primaryNav = (page: Page) => page.getByRole('navigation', { name: 'Primary' });
export const adminNav = (page: Page) => page.getByRole('navigation', { name: 'Back office' });

export async function openStore(page: Page) {
  await page.goto('/');
  await page.getByRole('log', { name: 'Conversation' }).waitFor();
}

export async function openAdmin(page: Page, tab: AdminTabName = 'Dashboard') {
  await page.goto('/');
  await primaryNav(page).getByRole('button', { name: 'Back office' }).click();
  await adminNav(page).getByRole('button', { name: tab }).click();
}

export const chatInput = (page: Page) => page.getByRole('textbox', { name: 'Message' });
export const sendButton = (page: Page) => page.getByRole('button', { name: 'Send message' });
export const conversation = (page: Page) => page.getByRole('log', { name: 'Conversation' });

export async function ask(page: Page, text: string) {
  await chatInput(page).fill(text);
  await chatInput(page).press('Enter');
}

/** Catalog panel on the storefront (the <aside>). */
export const catalog = (page: Page) => page.locator('aside');
