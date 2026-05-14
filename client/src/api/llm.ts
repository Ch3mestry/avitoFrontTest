const OLLAMA_URL = '/ollama/api/generate';

interface OllamaChunk {
  response: string;
  done: boolean;
}

export interface StreamOptions {
  onChunk?: (textSoFar: string) => void;
  signal?: AbortSignal;
}

async function streamLLM(prompt: string, options: StreamOptions = {}): Promise<string> {
  const { onChunk, signal } = options;

  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'llama3', prompt, stream: true }),
    signal,
  });

  if (!response.ok || !response.body) {
    throw new Error(`Ollama responded with ${response.status}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let acc = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const chunk: OllamaChunk = JSON.parse(trimmed);
          if (chunk.response) {
            acc += chunk.response;
            onChunk?.(acc);
          }
        } catch {
          // skip malformed lines
        }
      }
    }
  } finally {
    reader.releaseLock();
  }

  return acc.trim();
}

function buildParamsString(params: Record<string, unknown>): string {
  return Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
}

export async function generateDescription(
  title: string,
  category: string,
  params: Record<string, unknown>,
  currentDescription: string | undefined,
  options: StreamOptions = {},
): Promise<string> {
  const paramsStr = buildParamsString(params);
  const action = currentDescription ? 'Улучши' : 'Придумай';

  const prompt = `${action} описание для объявления на сайте Авито.
Название: ${title}
Категория: ${category}
Характеристики: ${paramsStr || 'не указаны'}
${currentDescription ? `Текущее описание: ${currentDescription}` : ''}

Требования:
- Напиши привлекательное описание на русском языке
- Описание должно быть информативным и помогать продать товар
- Длина: 2-4 предложения
- Не используй заголовки, списки и markdown-разметку
- Ответь ТОЛЬКО текстом описания, без пояснений`;

  return streamLLM(prompt, options);
}

export async function suggestPrice(
  title: string,
  category: string,
  params: Record<string, unknown>,
  options: StreamOptions = {},
): Promise<string> {
  const paramsStr = buildParamsString(params);

  const prompt = `Подскажи рыночную цену для товара на Авито.
Название: ${title}
Категория: ${category}
Характеристики: ${paramsStr || 'не указаны'}

Требования:
- Ответь одним числом — рекомендуемой ценой в рублях
- Без символов валюты, пробелов и пояснений
- Только число`;

  return streamLLM(prompt, options);
}
