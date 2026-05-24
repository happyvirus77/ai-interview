const OPENAI_API_URL = 'https://api.openai.com/v1/responses';
const DEFAULT_MODEL = 'gpt-4.1-mini';

const getOpenAIApiKey = () => {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error('VITE_OPENAI_API_KEY is not set.');
  }

  return apiKey;
};

const extractResponseText = (data) => {
  if (typeof data.output_text === 'string') {
    return data.output_text;
  }

  const textParts = data.output
    ?.flatMap((item) => item.content ?? [])
    .filter((content) => content.type === 'output_text')
    .map((content) => content.text);

  return textParts?.join('\n').trim() ?? '';
};

const stripMarkdownFence = (text) => {
  return text
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .trim();
};

const toScore = (value) => {
  const score = Number(value);

  if (!Number.isFinite(score)) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(score)));
};

const parseFeedbackText = (text) => {
  try {
    const parsed = JSON.parse(stripMarkdownFence(text));
    const scores = parsed.scores || {};

    return {
      strengths: parsed.strengths || '',
      improvements: parsed.improvements || '',
      sampleAnswer: parsed.sampleAnswer || '',
      scores: {
        logic: toScore(scores.logic),
        delivery: toScore(scores.delivery),
        jobFit: toScore(scores.jobFit),
        specificity: toScore(scores.specificity),
      },
    };
  } catch {
    return {
      strengths: text,
      improvements: 'The response could not be parsed as structured JSON. Please try again.',
      sampleAnswer: '',
      scores: {
        logic: 0,
        delivery: 0,
        jobFit: 0,
        specificity: 0,
      },
    };
  }
};

export const requestOpenAIResponse = async ({ prompt, model = DEFAULT_MODEL }) => {
  if (!prompt?.trim()) {
    throw new Error('OpenAI prompt is empty.');
  }

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${getOpenAIApiKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      input: prompt,
      text: {
        format: {
          type: 'json_object',
        },
      },
    }),
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error('OpenAI response was not valid JSON.');
  }

  if (!response.ok) {
    const errorMessage =
      data?.error?.message || `OpenAI request failed. (${response.status})`;
    throw new Error(errorMessage);
  }

  return {
    raw: data,
    text: extractResponseText(data),
  };
};

export const generateInterviewFeedback = async ({
  field,
  difficulty,
  question,
  answer,
}) => {
  const prompt = `
You are a Korean interview coach.
Analyze the candidate answer and respond only as JSON.
All text values must be written in Korean.
All score values must be integers from 0 to 100.

Required JSON shape:
{
  "strengths": "Korean feedback text",
  "improvements": "Korean feedback text",
  "sampleAnswer": "Korean sample answer",
  "scores": {
    "logic": 80,
    "delivery": 80,
    "jobFit": 80,
    "specificity": 80
  }
}

Scoring rubric:
- logic: logical structure, clear claim, evidence, and flow.
- delivery: clarity, readability, and interview-friendly expression.
- jobFit: relevance to the role, field, and question intent.
- specificity: concrete experience, role, numbers, action, and result.

Interview field: ${field}
Difficulty: ${difficulty}

Interview question:
${question}

Candidate answer:
${answer}
`;

  const { text } = await requestOpenAIResponse({ prompt });
  return parseFeedbackText(text);
};
