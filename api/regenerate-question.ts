import type { VercelRequest, VercelResponse } from '@vercel/node';
import { generateStructuredJson, isGeminiConfigured } from './_lib/gemini.js';
import { handleApiError, methodNotAllowed, sendJson } from './_lib/http.js';
import { buildSystemInstruction } from './_lib/prompts.js';
import { generatedQuestionSchema, regenerateQuestionRequestSchema } from './_lib/schemas.js';

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  if (req.method !== 'POST') {
    methodNotAllowed(res, ['POST']);
    return;
  }

  try {
    if (!isGeminiConfigured()) {
      sendJson(res, 503, {
        error: 'GEMINI_API_KEY is not configured yet.',
        code: 'GEMINI_NOT_CONFIGURED',
      });
      return;
    }

    const input = regenerateQuestionRequestSchema.parse(req.body ?? {});

    const exclusionList =
      input.existing_prompts.length > 0
        ? `\nDo NOT repeat or closely paraphrase any of these existing questions:\n${input.existing_prompts
            .slice(0, 40)
            .map((p, idx) => `${idx + 1}. ${p}`)
            .join('\n')}`
        : '';

    const userPrompt = `Generate ONE fresh, distinct ${input.question_type} question for ${input.class_level}.
- Subject: ${input.subject}
- Topic: ${input.topic}
- Language: ${input.language}
- Difficulty: ${input.difficulty}
- Marks: ${input.marks}
${exclusionList}

Return ONLY a single JSON object with this exact shape:
{
  "question_type": "${input.question_type}",
  "prompt_en": "string",
  "prompt_hi": "string | null",
  "payload": {},
  "answer_en": "string",
  "answer_hi": "string | null",
  "marking_scheme": [{ "point": "string", "marks": ${input.marks} }],
  "marks": ${input.marks},
  "difficulty": "${input.difficulty}"
}`;

    const result = await generateStructuredJson({
      systemInstruction: buildSystemInstruction(input.language),
      userPrompt,
      parse: (raw) => generatedQuestionSchema.parse(raw),
    });

    // Lock marks deterministically to the requested mark weight
    sendJson(res, 200, {
      question: {
        ...result.data,
        marks: input.marks,
        difficulty: input.difficulty,
        question_type: input.question_type,
      },
      model: result.model,
    });
  } catch (error) {
    handleApiError(res, error);
  }
}
