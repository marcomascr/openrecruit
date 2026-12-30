import "server-only";

// Chosen by comparing Workers AI models on a sample call. It keeps no data and holds about 128,000 tokens.
const MODEL = "@cf/openai/gpt-oss-120b";
export const MAX_CHARACTERS = 300_000;

type Question<T> = { name: string; instructions: string; schema: object; /** What the text is, when it isn't a transcript. */ heading?: string; transcript: string; maxTokens: number; isAnswer: (value: unknown) => value is T };

/** Asks about a transcript. Models can stray from the schema, so nothing is used until `isAnswer` confirms its shape. */
export async function ask<T>(env: CloudflareEnv, { name, instructions, schema, heading = "Transcript", transcript, maxTokens, isAnswer }: Question<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const result = (await env.AI.run(MODEL, {
      messages: [{ role: "system", content: instructions }, { role: "user", content: `${heading}:\n${transcript.slice(0, MAX_CHARACTERS)}` }],
      response_format: { type: "json_schema", json_schema: { name, schema, strict: true } },
      max_tokens: maxTokens,
      temperature: 0.1,
    })) as { response?: unknown; choices?: { message?: { content?: unknown } }[] };
    const content = result.choices?.[0]?.message?.content ?? result.response;
    try {
      const answer: unknown = typeof content === "string" ? JSON.parse(content) : content;
      if (isAnswer(answer)) return answer;
    } catch {
      // Not JSON. Ask once more.
    }
    if (attempt === 2) throw new Error("The AI model didn't return a usable answer");
  }
}
