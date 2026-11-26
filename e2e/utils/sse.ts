export interface SseEvent { event: string; data: any }

export function parseSse(text: string): SseEvent[] {
  return text.split('\n\n').filter(Boolean).map((frame) => {
    let event = '';
    let data = '';
    for (const line of frame.split('\n')) {
      if (line.startsWith('event: ')) event = line.slice(7);
      else if (line.startsWith('data: ')) data += line.slice(6);
    }
    return { event, data: data ? JSON.parse(data) : undefined };
  });
}

export const tokensOf = (events: SseEvent[]) => events.filter((e) => e.event === 'token').map((e) => e.data).join('');
