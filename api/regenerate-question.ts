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

    const strictLanguageRule =
      input.language === 'hi'
        ? 'STRICT LANGUAGE: Write ONLY in natural Hindi (Devanagari script). Do NOT translate into English. Set both prompt_en and prompt_hi to the same Hindi question, and both answer_en and answer_hi to the same Hindi answer.'
        : input.language === 'bilingual'
          ? 'STRICT LANGUAGE: Write BOTH English (prompt_en, answer_en) AND natural Hindi Devanagari (prompt_hi, answer_hi) for the NEW question.'
          : 'STRICT LANGUAGE: Write ONLY in English. Do NOT write Hindi. Set prompt_hi and answer_hi to null.';

    const exclusionList =
      input.existing_prompts.length > 0
        ? `\nFORBIDDEN QUESTIONS (you MUST NOT repeat, translate, or paraphrase ANY of these):\n${input.existing_prompts
            .slice(0, 50)
            .map((p, idx) => `${idx + 1}. ${p}`)
            .join('\n')}`
        : '';

    const userPrompt = `Generate ONE COMPLETELY NEW and DIFFERENT ${input.question_type} question for ${input.class_level}.
- Subject: ${input.subject}
- Topic: ${input.topic}
- Language code: ${input.language}
- Difficulty: ${input.difficulty}
- Marks: ${input.marks}

${strictLanguageRule}

CRITICAL RULES:
1. Do NOT just translate an existing question into another language.
2. Do NOT reuse the same fact, equation, blank word, or scenario from any forbidden question below — pick a genuinely different concept, example, or number set within "${input.topic}".
3. For fill_in_blanks, keep the answer short (1–3 words) so it fits cleanly in a Word Bank.
4. For mcq, include payload.options with 4 distinct choices.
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
      temperature: 0.85,
      parse: (raw) => generatedQuestionSchema.parse(raw),
    });

    // Lock marks, difficulty, type, and enforce language hygiene for English-only papers
    const cleanedQuestion = {
      ...result.data,
      marks: input.marks,
      difficulty: input.difficulty,
      question_type: input.question_type,
      prompt_hi: input.language === 'en' ? null : result.data.prompt_hi ?? null,
      answer_hi: input.language === 'en' ? null : result.data.answer_hi ?? null,
    };

    sendJson(res, 200, {
      question: cleanedQuestion,
      model: result.model,
    });
  } catch (error) {
    handleApiError(res, error);
  }
}
