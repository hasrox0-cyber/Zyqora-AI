export interface StreamSSEOptions {
  url: string;
  token: string;
  body: Record<string, unknown>;
  signal?: AbortSignal;
  onChunk: (text: string) => void;
  onDone?: (meta: { modelUsed?: string; tokensUsed?: number }) => void;
  onError?: (message: string) => void;
}

export async function streamSSE(opts: StreamSSEOptions): Promise<string> {
  const res = await fetch(opts.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${opts.token}`,
    },
    body: JSON.stringify(opts.body),
    signal: opts.signal,
  });

  if (!res.ok) {
    let errText = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) errText = data.error;
    } catch {
      // ignore json parse error
    }
    opts.onError?.(errText);
    throw new Error(errText);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error('Streaming response body unavailable.');
  }

  const decoder = new TextDecoder();
  let buffer = '';
  let accumulated = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;

      try {
        const parsed = JSON.parse(jsonStr);
        if (parsed.error) {
          opts.onError?.(parsed.error);
          throw new Error(parsed.error);
        }
        if (typeof parsed.text === 'string' && parsed.text.length > 0) {
          accumulated += parsed.text;
          opts.onChunk(parsed.text);
        }
        if (parsed.done) {
          opts.onDone?.({
            modelUsed: parsed.modelUsed,
            tokensUsed: parsed.tokensUsed,
          });
        }
      } catch (e) {
        if (e instanceof Error && !e.message.includes('Unexpected')) {
          throw e;
        }
      }
    }
  }

  return accumulated;
}
