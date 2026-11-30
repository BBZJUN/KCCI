import { z } from "zod";
import { llmConfigured, structured, WEB_BUDGET } from "@/lib/agent/llm";
import { allowLLM } from "@/lib/rateLimit";
import { CalendarItemInput } from "@/lib/itemSchema";
import { briefFacts, briefingGrounded, ruleBriefing } from "@/lib/briefing";
import { DEMO_USER } from "@/lib/demo";
import type { CalendarItem } from "@/lib/calendar";

const Body = z.object({
  items: z.array(CalendarItemInput).max(500),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const Out = z.object({ lines: z.array(z.string()).describe("정확히 3줄: 오늘 / 이번 주·마감 / 겹침") });

const SYSTEM = `너는 취업 준비생의 일정 비서다. 주어진 사실 목록만으로 '오늘의 브리핑' 3줄을 쓴다.
- 1줄: 오늘 할 일 (없으면 준비에 쓰기 좋은 날이라고)
- 2줄: 이번 주 핵심 일정과 3일 안 마감 (가장 중요한 것 먼저)
- 3줄: 겹치는 일정과 짧은 조언 (없으면 없다고)
- 확정 시각(HH:MM)이 있는 일정은 시각도 함께 쓴다. 겹침이 '추정 포함'이면 확정 안내가 오면 조정하라는 식의 짧은 조언을 붙인다.
- 날짜는 사실 목록의 'M/D(요일)' 표기를 그대로, 시각은 HH:MM 그대로 쓴다. 목록에 없는 날짜·시각·회사를 만들지 않는다.
- 사실 목록에 없는 할 일(서류 작성 등)을 지어내지 않는다.
- 각 줄 70자 이내, 존댓말(~요), 이모지 없이.`;

/** 오늘의 브리핑: 사실은 코드가 계산, AI는 3줄로 다듬기만. 검증 실패·AI 불가면 규칙 요약. */
export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "잘못된 요청" }, { status: 400 });
  const facts = briefFacts(parsed.data.items as CalendarItem[], parsed.data.today);
  const rule = ruleBriefing(facts);

  if (llmConfigured() && allowLLM(request)) {
    try {
      const out = await structured({
        kind: "extract",
        name: "briefing",
        schema: Out,
        system: SYSTEM,
        user: `사용자: ${DEMO_USER}\n사실 목록(JSON):\n${JSON.stringify(facts, null, 1)}`,
        budget: WEB_BUDGET,
      });
      const lines = out.lines.map((l) => l.trim()).filter(Boolean);
      if (briefingGrounded(lines, facts)) return Response.json({ lines, mode: "ai", facts });
      console.warn("[briefing] 근거 없는 날짜·시각 → 규칙 요약", lines);
    } catch (e) {
      console.error("[briefing]", (e as Error).message);
    }
  }
  return Response.json({ lines: rule, mode: "rule", facts });
}
