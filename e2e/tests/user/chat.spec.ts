import { test, expect } from '../../fixtures';
import { openStore, ask, chatInput, sendButton, conversation, catalog } from '../../fixtures/pages';

const seed = async (products: any) => {
  await products.create({ name: 'Aurora Headphones', description: 'wireless audio', category: 'Headphones', price: 9000 });
  await products.create({ name: 'Zephyr Laptop', description: 'ultrabook computing', category: 'Laptops', price: 85000 });
};

test.describe('Chat – happy path', () => {
  test.beforeEach(async ({ products }) => { await seed(products); });

  test('suggested prompts are derived from the catalog and send on click', async ({ page, stub }) => {
    await stub.set({ reply: 'Top headphones coming right up.' });
    await openStore(page);
    await expect(page.getByRole('button', { name: 'Top headphones products' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Best laptops under ₹15000/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Compare Aurora Headphones vs/ })).toHaveCount(0); // needs 2 products in one category
    await page.getByRole('button', { name: 'Top headphones products' }).click();
    await expect(conversation(page).getByText('Top headphones products')).toBeVisible();
    await expect(conversation(page).getByText('Top headphones coming right up.')).toBeVisible();
  });

  test('shows user message, streamed answer, sources and updates the product panel with matches', async ({ page, stub }) => {
    await stub.set({ reply: 'The **Aurora Headphones** fit your needs.' });
    await openStore(page);
    await ask(page, 'headphones');
    await expect(conversation(page).locator('.message-user')).toContainText('headphones');
    const answer = conversation(page).locator('.message-ai').last();
    await expect(answer).toContainText('The Aurora Headphones fit your needs.');
    await expect(answer.locator('strong')).toHaveText('Aurora Headphones'); // markdown rendered
    await expect(answer.getByRole('button', { name: /Sources \(1\)/ })).toBeVisible();
    await expect(answer).toContainText(/Aurora Headphones\s*\d+%/);
    // right panel switches to AI mode
    await expect(page.getByRole('heading', { name: 'Recommended for you' })).toBeVisible();
    await expect(catalog(page).getByText('“headphones”')).toBeVisible();
    await expect(catalog(page).locator('article')).toHaveCount(1);
    await expect(catalog(page).locator('article').first()).toContainText('(best)');
    await expect(chatInput(page)).toHaveValue('');
  });

  test('no catalog match → "No matches found" in the panel and no Sources chip', async ({ page, stub }) => {
    await stub.set({ reply: "I couldn't find a matching product." });
    await openStore(page);
    await ask(page, 'bananas');
    await expect(conversation(page).getByText("I couldn't find a matching product.")).toBeVisible();
    await expect(catalog(page).getByText('No matches found')).toBeVisible();
    await expect(conversation(page).getByRole('button', { name: /Sources/ })).toHaveCount(0);
  });

  test('conversation history is sent with follow-up questions (welcome message excluded)', async ({ page, stub }) => {
    await stub.set({ reply: 'First answer.' });
    await openStore(page);
    await ask(page, 'headphones');
    await expect(conversation(page).getByText('First answer.')).toBeVisible();
    await stub.set({ reply: 'Second answer.' });
    await ask(page, 'and laptops?');
    await expect(conversation(page).getByText('Second answer.')).toBeVisible();
    const reqs = await stub.llmRequests();
    const msgs = reqs.at(-1).messages.slice(1);
    expect(msgs).toEqual([
      { role: 'user', content: 'headphones' },
      { role: 'assistant', content: 'First answer.' },
      { role: 'user', content: 'and laptops?' },
    ]);
  });

  test('Enter sends; Send button is disabled for empty / whitespace input', async ({ page }) => {
    await openStore(page);
    await expect(sendButton(page)).toBeDisabled();
    await chatInput(page).fill('    ');
    await expect(sendButton(page)).toBeDisabled();
    await chatInput(page).press('Enter');
    await expect(conversation(page).locator('.message-user')).toHaveCount(0);
    await chatInput(page).fill('  headphones  ');
    await expect(sendButton(page)).toBeEnabled();
    await sendButton(page).click();
    await expect(conversation(page).locator('.message-user')).toHaveText(/headphones/);
  });

  test('conversation is persisted as a chat log (visible via API, session id stable across reload)', async ({ page, api, stub }) => {
    await stub.set({ reply: 'Logged reply.' });
    await openStore(page);
    await ask(page, 'headphones');
    await expect(conversation(page).getByText('Logged reply.')).toBeVisible();
    await expect.poll(async () => (await (await api.get('/api/chat-logs')).json()).length).toBe(1);
    const [log] = await (await api.get('/api/chat-logs')).json();
    expect(log).toMatchObject({ userQuery: 'headphones', aiResponse: 'Logged reply.', messageCount: 2 });
    await page.reload();
    await ask(page, 'laptops');
    await expect.poll(async () => (await (await api.get('/api/chat-logs')).json()).length).toBe(2);
    const logs = await (await api.get('/api/chat-logs')).json();
    expect(new Set(logs.map((l: any) => l.sessionId)).size).toBe(1);
  });

  test('assistant markup is rendered as text, not executed (XSS)', async ({ page, stub }) => {
    await stub.set({ reply: '<img src=x onerror="window.__xss=1"> <script>window.__xss=1</script> done' });
    await openStore(page);
    await ask(page, 'hello');
    await expect(conversation(page).getByText('done')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
    await expect(conversation(page).locator('img')).toHaveCount(0);
  });

  test('user-typed HTML is shown literally', async ({ page }) => {
    await openStore(page);
    await ask(page, '<b>bold</b><script>window.__xss=1</script>');
    await expect(conversation(page).locator('.message-user')).toContainText('<b>bold</b>');
    expect(await page.evaluate(() => (window as any).__xss)).toBeUndefined();
  });
});

test.describe('Chat – validation, errors and resilience', () => {
  test('query over 2000 chars → friendly error bubble (server 400), app still usable', async ({ page, stub }) => {
    await openStore(page);
    await ask(page, 'a'.repeat(2001));
    await expect(conversation(page).getByText('Sorry, something went wrong while searching. Please try again.')).toBeVisible();
    await stub.set({ reply: 'Recovered.' });
    await ask(page, 'hello');
    await expect(conversation(page).getByText('Recovered.')).toBeVisible();
  });

  test('query of exactly 2000 chars succeeds', async ({ page, stub }) => {
    await stub.set({ reply: 'Long ok.' });
    await openStore(page);
    await ask(page, 'b'.repeat(2000));
    await expect(conversation(page).getByText('Long ok.')).toBeVisible();
  });

  test('LLM provider failure → error message in chat', async ({ page, stub }) => {
    await stub.set({ llm: 'fail' });
    await openStore(page);
    await ask(page, 'hello');
    await expect(conversation(page).getByText('Sorry, something went wrong while searching. Please try again.')).toBeVisible();
    await expect(sendButton(page)).toBeDisabled(); // input empty again, not stuck in "typing"
    await expect(chatInput(page)).toBeEnabled();
  });

  test('embedding provider failure → error message in chat', async ({ page, stub }) => {
    await stub.set({ embed: 'fail' });
    await openStore(page);
    await ask(page, 'hello');
    await expect(conversation(page).getByText(/Sorry, something went wrong/)).toBeVisible();
  });

  test('network failure → error message, then recovery on retry', async ({ page, stub }) => {
    await openStore(page);
    await page.route('**/api/ai/chat', (route) => route.abort('connectionfailed'));
    await ask(page, 'hello');
    await expect(conversation(page).getByText(/Sorry, something went wrong/)).toBeVisible();
    await page.unroute('**/api/ai/chat');
    await stub.set({ reply: 'Back online.' });
    await ask(page, 'hello again');
    await expect(conversation(page).getByText('Back online.')).toBeVisible();
  });

  test('HTTP 500 and 429 responses → error message', async ({ page }) => {
    await openStore(page);
    for (const status of [500, 429]) {
      await page.route('**/api/ai/chat', (route) => route.fulfill({ status, json: { error: 'nope' } }));
      await ask(page, `try ${status}`);
      await expect(conversation(page).getByText(`try ${status}`)).toBeVisible();
      await page.unroute('**/api/ai/chat');
    }
    await expect(conversation(page).getByText(/Sorry, something went wrong/)).toHaveCount(2);
  });

  test('stream "error" event from server → error message', async ({ page }) => {
    await openStore(page);
    await page.route('**/api/ai/chat', (route) =>
      route.fulfill({ status: 200, contentType: 'text/event-stream', body: 'event: sources\ndata: []\n\nevent: error\ndata: {"message":"Chat stream failed"}\n\n' }));
    await ask(page, 'hello');
    await expect(conversation(page).getByText(/Sorry, something went wrong/)).toBeVisible();
  });

  test('slow response: no duplicate sends while a request is in flight (double submit)', async ({ page, stub }) => {
    await stub.set({ delayMs: 1200, reply: 'Slow reply.' });
    await openStore(page);
    let calls = 0;
    page.on('request', (r) => r.url().endsWith('/api/ai/chat') && calls++);
    await chatInput(page).fill('headphones');
    await chatInput(page).press('Enter');
    await chatInput(page).press('Enter');
    await sendButton(page).click({ force: true }).catch(() => {});
    await expect(conversation(page).getByText('Slow reply.')).toBeVisible({ timeout: 10_000 });
    expect(calls).toBe(1);
    await expect(conversation(page).locator('.message-user')).toHaveCount(1);
  });

  test('assistant empty output renders an empty bubble without crashing', async ({ page, stub }) => {
    await stub.set({ llm: 'empty' });
    await openStore(page);
    await ask(page, 'hello');
    await expect(conversation(page).locator('.message-ai')).toHaveCount(2); // welcome + empty reply
    await expect(chatInput(page)).toBeEnabled();
  });

  test('client request timeout surfaces as error (30s abort) – simulated with hung request', async ({ page }) => {
    test.slow();
    await page.clock.install();
    await openStore(page);
    await page.route('**/api/ai/chat', () => { /* never responds */ });
    await ask(page, 'hello');
    await page.clock.fastForward(31_000);
    await expect(conversation(page).getByText(/Sorry, something went wrong/)).toBeVisible();
  });

  test('"Clear" button resets the conversation to the welcome message', async ({ page, stub }) => {
    await stub.set({ reply: 'Something.' });
    await openStore(page);
    await ask(page, 'hello');
    await expect(conversation(page).getByText('Something.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear' }).click();
    await expect(conversation(page).locator('.message-user')).toHaveCount(0);
    await expect(conversation(page).getByText("Hello! I'm your AI product assistant")).toBeVisible();
  });
});
