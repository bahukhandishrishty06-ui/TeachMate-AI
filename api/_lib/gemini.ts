import { GoogleGenAI } from '@google/genai';

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

export function getGeminiModel(): string {
  return DEFAULT_MODEL;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

let cachedAi: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in your Vercel environment variables or local .env file.',
    );
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({ apiKey });
  }
  return cachedAi;
}

export function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

export async function generateStructuredJson<T>(options: {
  systemInstruction: string;
  userPrompt: string;
  parse: (data: unknown) => T;
  model?: string;
}): Promise<{ data: T; model: string; inputTokens?: number; outputTokens?: number }> {
  const ai = getGeminiClient();
  const model = options.model ?? getGeminiModel();

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const prompt =
      attempt === 0
        ? options.userPrompt
        : `${options.userPrompt}\n\nIMPORTANT: Your previous response was not valid JSON matching the required schema (${
            lastError instanceof Error ? lastError.message : 'parse error'
          }). Return ONLY valid JSON matching the schema with no markdown fences or commentary.`;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: options.systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0.65,
      },
    });

    const text = response.text ?? '';
    try {
      const parsedJson = JSON.parse(stripJsonFences(text));
      const validated = options.parse(parsedJson);
      return {
        data: validated,
        model,
        inputTokens: response.usageMetadata?.promptTokenCount,
        outputTokens: response.usageMetadata?.candidatesTokenCount,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw new Error(
    `AI returned an unexpected format after retry: ${
      lastError instanceof Error ? lastError.message : 'invalid JSON'
    }`,
  );
}
