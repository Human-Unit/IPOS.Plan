import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isAdmin, sameOrigin } from "@/lib/admin/auth";
import { JsonBodyError, readBoundedJson } from "@/lib/http/request-json";

const payload = z.strictObject({ instruction: z.string().trim().min(1).max(680) });
const providerOutput = z.object({
  status: z.literal("completed"),
  output: z.array(z.object({
    type: z.string(),
    content: z.array(z.object({ type: z.string(), text: z.string().max(680).optional() })).optional(),
  })),
});
const headers = { "Cache-Control": "no-store" };
const instructions = `Translate the user's input to exactly one supported IPOS.Plan command, with no Markdown.
Only these commands are supported:
Сводка
Что просрочено?
Что на проверке?
Нагрузка
Создай задачу «EXACT_TITLE»
Назначь «EXACT_TITLE» «EXACT_ACTIVE_ROSTER_NAME»
Дедлайн «EXACT_TITLE» YYYY-MM-DD
Перемести «EXACT_TITLE» в STAGE
Allowed stages: Идея, Назначено, Производство, Монтаж, На проверке.
Copy entity names exactly as written. Do not invent task names, people, or dates.
Never interpret publishing, cancelling, approval, policy override, multiple changes, or ambiguous requests as supported commands.
Return exactly UNSUPPORTED if any required input is missing or the command is not supported.
You cannot access or update any plan.`;

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Запрос отклонён." }, { status: 403, headers });
  if (!(await isAdmin())) return NextResponse.json({ error: "Для AI-режима войдите в админку." }, { status: 401, headers });
  const apiKey = process.env.IPOS_AGENT_OPENAI_KEY;
  const model = process.env.IPOS_AGENT_OPENAI_MODEL;
  if (!apiKey || !model) return NextResponse.json({ error: "AI-режим не настроен." }, { status: 503, headers });
  let input: unknown;
  try {
    input = await readBoundedJson(request, 4_096);
  } catch (error) {
    if (!(error instanceof JsonBodyError)) throw error;
    return NextResponse.json({ error: error.message }, { status: error.status, headers });
  }
  const parsed = payload.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: "Укажите один текстовый запрос до 680 символов." }, { status: 400, headers });

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + apiKey },
      body: JSON.stringify({ model, instructions, input: parsed.data.instruction, max_output_tokens: 256, store: false }),
      signal: AbortSignal.timeout(12_000),
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) throw new Error("Provider failed");
    const result = providerOutput.parse(await response.json());
    const texts = result.output.filter((item) => item.type === "message")
      .flatMap((item) => item.content ?? [])
      .filter((item) => item.type === "output_text");
    const command = texts.length === 1 ? texts[0].text?.trim() : undefined;
    if (!command || command === "UNSUPPORTED" || /[\r\n]/u.test(command))
      return NextResponse.json({ error: "Модель не распознала одну допустимую команду. Попробуйте точный формат." }, { status: 422, headers });
    return NextResponse.json({ command }, { headers });
  } catch {
    return NextResponse.json({ error: "AI-режим недоступен. Обычные команды работают без модели." }, { status: 502, headers });
  }
}
