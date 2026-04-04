import axios from 'axios';

const OLLAMA_URL = '/ollama/api/generate';

interface OllamaResponse {
  response: string;
}

async function queryLLM(prompt: string, signal?: AbortSignal): Promise<string> {
  const { data } = await axios.post<OllamaResponse>(
    OLLAMA_URL,
    {
      model: 'llama3',
      prompt,
      stream: false,
    },
    { signal, timeout: 120000 },
  );

  return data.response.trim();
}

export async function generateDescription(
  title: string,
  category: string,
  params: Record<string, unknown>,
  currentDescription?: string,
  signal?: AbortSignal,
): Promise<string> {
  const paramsStr = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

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

  return queryLLM(prompt, signal);
}

export async function suggestPrice(
  title: string,
  category: string,
  params: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<string> {
  const paramsStr = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  const prompt = `Подскажи рыночную цену для товара на Авито.
Название: ${title}
Категория: ${category}
Характеристики: ${paramsStr || 'не указаны'}

Требования:
- Ответь одним числом — рекомендуемой ценой в рублях
- Без символов валюты, пробелов и пояснений
- Только число`;

  return queryLLM(prompt, signal);
}
