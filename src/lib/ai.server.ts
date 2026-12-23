import { streamResponse } from "@lovable.dev/ai-gateway";

const MODEL = "openai/gpt-6-astra";

/** Runs one text request and returns the full answer once the model has finished. */
export async function generateText(instructions: string, input: string): Promise<string> {
  const stream = await streamResponse({
    model: MODEL,
    instructions,
    input: [{ role: "user", content: input }],
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return text.trim();
}

/** Runs one request whose answer must be JSON matching the given schema. */
export async function generateJson(
  instructions: string,
  input: string,
  name: string,
  schema: Record<string, unknown>,
): Promise<unknown> {
  const stream = await streamResponse({
    model: MODEL,
    instructions,
    input: [{ role: "user", content: input }],
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return JSON.parse(text);
}
