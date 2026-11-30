import { z } from "zod";
import { ruleAssistant, runAssistant } from "@/lib/agent/assistant";
import { llmConfigured } from "@/lib/agent/llm";
import { allowLLM } from "@/lib/rateLimit";
import { CalendarItemInput } from "@/lib/itemSchema";
import { DEMO_USER } from "@/lib/demo";
import type { CalendarItem } from "@/lib/calendar";

const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(2000) })).min(1).max(20),
  items: z.array(CalendarItemInput).max(500),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

/**
 * AI 비서. 모델이 도구(일정 조회·빈 날·충돌·면접 준비·일정 제안)를 골라 쓰고, 제안은 사용자 승인 후 반영.
 * AI를 못 쓰면(키 없음·한도·장애) 같은 도구를 규칙으로 호출하는 예비 비서가 답한다.
 */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "잘못된 요청" }, { status: 400 });
  const { messages, today = new Date().toISOString().slice(0, 10) } = parsed.data;
  const items = parsed.data.items as CalendarItem[];
  const last = messages.at(-1)!;
  if (last.role !== "user") return Response.json({ error: "마지막 메시지는 사용자 메시지여야 해요" }, { status: 400 });

  if (llmConfigured() && allowLLM(request)) {
    try {
      return Response.json(await runAssistant(messages, items, today, DEMO_USER));
    } catch (e) {
      console.error("[assistant]", (e as Error).message);
    }
  }
  return Response.json(ruleAssistant(last.content, items, today));
}
