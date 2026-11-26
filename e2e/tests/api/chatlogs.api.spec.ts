import { test, expect } from '../../fixtures';

const log = (over = {}) => ({ sessionId: 's-1', userQuery: 'hello?', aiResponse: 'hi there', messageCount: 2, ...over });
const MISSING = '00000000-0000-4000-8000-000000000000';

test.describe('Chat logs API', () => {
  test('POST creates (201), GET returns it, DELETE removes it', async ({ api }) => {
    const created = await api.post('/api/chat-logs', { data: log() });
    expect(created.status()).toBe(201);
    const body = await created.json();
    expect(body).toMatchObject(log());
    expect((await (await api.get(`/api/chat-logs/${body.id}`)).json()).id).toBe(body.id);
    const del = await api.delete(`/api/chat-logs/${body.id}`);
    expect(del.status()).toBe(200);
    expect((await del.json()).message).toBe('Chat log deleted');
    expect((await api.get(`/api/chat-logs/${body.id}`)).status()).toBe(404);
  });

  test('list is newest-first and honours limit/offset', async ({ api }) => {
    for (const q of ['first', 'second', 'third']) await api.post('/api/chat-logs', { data: log({ userQuery: q }) });
    const all = await (await api.get('/api/chat-logs')).json();
    expect(all.map((l: any) => l.userQuery)).toEqual(['third', 'second', 'first']);
    expect((await (await api.get('/api/chat-logs?limit=1')).json())).toHaveLength(1);
    expect((await (await api.get('/api/chat-logs?limit=1&offset=1')).json())[0].userQuery).toBe('second');
  });

  for (const field of ['sessionId', 'userQuery', 'aiResponse']) {
    test(`POST without ${field} → 400`, async ({ api }) => {
      const data: Record<string, unknown> = log();
      delete data[field];
      const res = await api.post('/api/chat-logs', { data });
      expect(res.status()).toBe(400);
      expect(await res.json()).toEqual({ error: 'sessionId, userQuery, and aiResponse are required' });
    });
  }

  test('POST with blank strings → 400', async ({ api }) => {
    expect((await api.post('/api/chat-logs', { data: log({ userQuery: '   ' }) })).status()).toBe(400);
  });

  test('invalid / unknown ids', async ({ api }) => {
    expect((await api.get('/api/chat-logs/nope')).status()).toBe(400);
    expect((await api.delete('/api/chat-logs/nope')).status()).toBe(400);
    expect((await api.get(`/api/chat-logs/${MISSING}`)).status()).toBe(404);
    expect((await api.delete(`/api/chat-logs/${MISSING}`)).status()).toBe(404);
  });

  test('very long response (80kb) is stored and returned intact', async ({ api }) => {
    const aiResponse = 'z'.repeat(80_000);
    const body = await (await api.post('/api/chat-logs', { data: log({ aiResponse }) })).json();
    expect((await (await api.get(`/api/chat-logs/${body.id}`)).json()).aiResponse).toHaveLength(80_000);
  });
});
