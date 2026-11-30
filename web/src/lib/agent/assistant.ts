import { josa } from "../josa";
import type OpenAI from "openai";
import type { CalendarItem } from "../calendar";
import { shortName } from "../calendar";
import { chatTurn } from "./llm";
import {
  addDays, conflictsOn, defaultChecklist, findInterview, freeDays, listEvents, makeProposal, prepDays, weekday,
  type Proposal,
} from "./assistantTools";

/**
 * AI 비서 에이전트: 사용자의 말을 듣고 모델이 직접 도구를 골라 호출한다 (function calling, 최대 6턴).
 * 도구는 모두 코드라서 날짜 계산·충돌 판단은 틀리지 않고, 일정은 '제안'으로만 돌려줘 사용자가 승인해야 반영된다.
 * AI를 못 쓰면 자주 묻는 요청(일정 요약·빈 날·면접 준비·충돌)은 규칙으로 같은 도구를 써서 답한다.
 */

export type ChatMsg = { role: "user" | "assistant"; content: string };
export type TraceStep = { tool: string; args: string; summary: string; ms: number };
export type AssistantResult = { reply: string; proposals: Proposal[]; trace: TraceStep[]; mode: "ai" | "rule"; provider?: string };

const TOOLS: OpenAI.Chat.Completions.ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "list_events",
      description: "기간 안의 일정 목록(전형·자격증·개인)을 날짜순으로 가져온다. 확정/범위(예상)/추정 여부와 시각 포함.",
      parameters: { type: "object", properties: { from: { type: "string", description: "YYYY-MM-DD" }, to: { type: "string", description: "YYYY-MM-DD" } }, required: ["from", "to"] },
    },
  },
  {
    type: "function",
    function: {
      name: "find_free_days",
      description: "기간 안에서 면접·시험·알바·약속처럼 하루를 쓰는 일정이 없는 날을 찾는다.",
      parameters: { type: "object", properties: { from: { type: "string" }, to: { type: "string" } }, required: ["from", "to"] },
    },
  },
  {
    type: "function",
    function: {
      name: "check_conflicts",
      description: "날짜(또는 구간)에 걸린 일정 충돌과 그 날의 일정을 확인한다. 충돌 판단은 코드가 한다.",
      parameters: { type: "object", properties: { from: { type: "string" }, to: { type: "string" } }, required: ["from"] },
    },
  },
  {
    type: "function",
    function: {
      name: "plan_interview_prep",
      description: "면접 준비 계획의 재료: 대상 면접, 면접 1~7일 전 중 준비할 수 있는 빈 날, 전형별 기본 준비 항목을 돌려준다. company에 회사 이름(없으면 가장 가까운 면접).",
      parameters: { type: "object", properties: { company: { type: "string" } } },
    },
  },
  {
    type: "function",
    function: {
      name: "propose_events",
      description: "새 일정(면접 준비, 개인 일정 등)을 '제안'한다. 캘린더에 바로 넣지 않고 사용자 승인을 기다린다. 기존 일정 삭제·이동은 할 수 없다.",
      parameters: {
        type: "object",
        properties: {
          events: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string", description: "짧은 이름. 면접 준비면 '토스 면접 준비 · 기술 질문'처럼" },
                date: { type: "string", description: "YYYY-MM-DD" },
                time: { type: "string", description: "HH:MM, 모르면 생략" },
                note: { type: "string", description: "할 일 한 줄" },
                for_interview_id: { type: "string", description: "면접 준비 일정이면 plan_interview_prep이 준 면접 id" },
              },
              required: ["title", "date"],
            },
          },
        },
        required: ["events"],
      },
    },
  },
];

type Ctx = { items: CalendarItem[]; today: string; proposals: Proposal[] };

function runTool(name: string, args: Record<string, unknown>, ctx: Ctx): { result: unknown; summary: string } {
  const s = (k: string) => (typeof args[k] === "string" ? (args[k] as string) : "");
  const from = /^\d{4}-\d{2}-\d{2}$/.test(s("from")) ? s("from") : ctx.today;
  const to = /^\d{4}-\d{2}-\d{2}$/.test(s("to")) ? s("to") : addDays(from, 6);
  switch (name) {
    case "list_events": {
      const r = listEvents(ctx.items, from, to);
      return { result: r, summary: `${md(from)}~${md(to)} 일정 ${r.length}건` };
    }
    case "find_free_days": {
      const r = freeDays(ctx.items, from, to, ctx.today);
      return { result: r, summary: r.length ? `빈 날 ${r.length}일: ${r.slice(0, 4).map((d) => md(d.date)).join(", ")}${r.length > 4 ? " …" : ""}` : "빈 날 없음" };
    }
    case "check_conflicts": {
      const r = conflictsOn(ctx.items, from, s("to") ? to : from);
      return { result: r, summary: r.conflicts.length ? `충돌 ${r.conflicts.length}건` : "충돌 없음" };
    }
    case "plan_interview_prep": {
      const iv = findInterview(ctx.items, ctx.today, s("company") || undefined);
      if (!iv) return { result: { error: "다가오는 면접이 없음" }, summary: "다가오는 면접 없음" };
      const days = prepDays(ctx.items, iv, ctx.today);
      return {
        result: {
          interview: { id: iv.id, title: iv.label, company: iv.company, date: iv.start, time: iv.time ?? null, certainty: iv.confidence === "high" ? "확정" : "추정·예상" },
          prep_days: days.map((d) => ({ date: d, weekday: weekday(d) })),
          default_checklist: defaultChecklist(iv),
          suggested_time: "20:00",
        },
        summary: `${iv.label} ${md(iv.start)} · 준비 가능한 날 ${days.length}일`,
      };
    }
    case "propose_events": {
      const evs = Array.isArray(args.events) ? (args.events as Record<string, unknown>[]).slice(0, 6) : [];
      const made: Proposal[] = [];
      const errors: string[] = [];
      evs.forEach((e, i) => {
        const p = makeProposal(ctx.items, ctx.today, e, ctx.proposals.length + i);
        if ("error" in p) errors.push(p.error);
        else made.push(p);
      });
      ctx.proposals.push(...made);
      return { result: { proposed: made.map((p) => ({ title: p.title, date: p.date, time: p.time, warnings: p.warnings })), errors, note: "사용자 승인 대기 중 (아직 캘린더에 없음)" }, summary: `제안 ${made.length}건${errors.length ? ` · 거절 ${errors.length}` : ""}` };
    }
    default:
      return { result: { error: `알 수 없는 도구 ${name}` }, summary: "알 수 없는 도구" };
  }
}

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;

function system(today: string, user: string) {
  return `너는 취업준비생 ${user}님의 일정 비서 '잡도리'다. 오늘은 ${today}(${weekday(today)})이다.
규칙:
- 일정 정보는 반드시 도구로 확인한다. 기억이나 추측으로 날짜를 말하지 않는다. '이번 주'는 오늘부터 6일 뒤까지, '다음 주'는 다음 월요일부터 일요일까지로 계산한다.
- 일정을 만들자는 요청은 propose_events로 '제안'만 한다. 실제 반영은 사용자가 화면에서 승인한다. 기존 일정을 지우거나 옮기는 도구는 없으니, 필요하면 방법을 말로 안내한다.
- 면접 준비 요청은 plan_interview_prep으로 재료를 받은 뒤, prep_days에 기업·전형에 맞는 준비 항목을 하나씩 배치해 propose_events로 제안한다 (for_interview_id 포함, 시각은 suggested_time).
- 범위(예상)·추정 일정은 확정이 아니라고 분명히 말한다.
- 답은 한국어 해요체(~해요, ~있어요)로 4문장 이내, 날짜는 '12/18(금)'처럼 짧게. 요일은 도구 결과의 weekday를 그대로 쓰고 직접 계산하지 않는다. 다른 사람의 이름·연락처를 지어내지 않는다.`;
}

export async function runAssistant(history: ChatMsg[], items: CalendarItem[], today: string, user: string): Promise<AssistantResult> {
  const ctx: Ctx = { items, today, proposals: [] };
  const trace: TraceStep[] = [];
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: system(today, user) },
    ...history.slice(-8).map((m) => ({ role: m.role, content: m.content.slice(0, 2000) })),
  ];
  let provider = "";
  for (let turn = 0; turn < 6; turn++) {
    const t0 = Date.now();
    const { message, provider: pv, model } = await chatTurn(messages, TOOLS);
    provider = `${pv} · ${model}`;
    messages.push(message as OpenAI.Chat.Completions.ChatCompletionMessageParam);
    const calls = message.tool_calls?.filter((c) => c.type === "function") ?? [];
    if (!calls.length) {
      return { reply: (message.content ?? "").trim() || "확인했어요.", proposals: ctx.proposals, trace, mode: "ai", provider };
    }
    const thinkMs = Date.now() - t0;
    calls.forEach((call, i) => {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.function.arguments || "{}");
      } catch {
        /* 잘못된 인자는 빈 값으로 → 도구가 기본값 사용 */
      }
      const t1 = Date.now();
      const { result, summary } = runTool(call.function.name, args, ctx);
      trace.push({ tool: call.function.name, args: compactArgs(args), summary, ms: (i === 0 ? thinkMs : 0) + Date.now() - t1 });
      messages.push({ role: "tool", tool_call_id: call.id, content: JSON.stringify(result).slice(0, 6000) });
    });
  }
  return { reply: "확인할 게 많아 여기까지 정리했어요. 아래 제안을 보고 필요한 것만 추가해 주세요.", proposals: ctx.proposals, trace, mode: "ai", provider };
}

function compactArgs(a: Record<string, unknown>): string {
  if (Array.isArray(a.events)) return `${(a.events as unknown[]).length}건`;
  return Object.entries(a).map(([k, v]) => `${k}=${String(v)}`).join(", ");
}

// ── AI 없이 동작하는 예비 비서 (같은 도구를 규칙으로 호출) ─────────────
function nextMonday(today: string) {
  const w = new Date(today + "T00:00:00Z").getUTCDay();
  return addDays(today, ((8 - w) % 7) || 7);
}

export function ruleAssistant(text: string, items: CalendarItem[], today: string): AssistantResult {
  const ctx: Ctx = { items, today, proposals: [] };
  const trace: TraceStep[] = [];
  const call = (name: string, args: Record<string, unknown>) => {
    const t = Date.now();
    const r = runTool(name, args, ctx);
    trace.push({ tool: name, args: compactArgs(args), summary: r.summary, ms: Date.now() - t });
    return r.result;
  };
  const range = /다음\s*주/.test(text) ? [nextMonday(today), addDays(nextMonday(today), 6)] : [today, addDays(today, 6)];

  if (/준비/.test(text) && /면접|인터뷰/.test(text) || /면접\s*준비/.test(text)) {
    const company = items.find((i) => i.company && (text.includes(i.company) || text.includes(shortName(i.company))))?.company;
    const r = call("plan_interview_prep", company ? { company } : {}) as { interview?: { id: string; title: string; date: string; time: string | null; certainty: string }; prep_days?: { date: string }[]; error?: string };
    if (!r.interview) return { reply: "다가오는 면접이 없어요. 면접이 확정되면 다시 말씀해 주세요.", proposals: [], trace, mode: "rule" };
    const iv = items.find((i) => i.id === r.interview!.id)!;
    const list = defaultChecklist(iv);
    const days = r.prep_days ?? [];
    call("propose_events", { events: days.map((d, i) => ({ title: `${shortName(iv.company ?? "")} 면접 준비 · ${list[i % list.length].title}`, date: d.date, time: "20:00", note: list[i % list.length].detail, for_interview_id: iv.id })) });
    const when = `${md(iv.start)}(${weekday(iv.start)})${iv.time && iv.confidence === "high" ? ` ${iv.time}` : ""}`;
    return {
      reply: days.length
        ? `${iv.label}은 ${when}${iv.confidence === "high" ? "" : "(아직 추정)"}이에요. 그 전에 하루를 쓰는 일정이 없는 ${days.map((d) => md(d.date)).join(", ")}에 준비 시간을 잡아 봤어요. 마음에 드는 것만 추가해 주세요.`
        : `${iv.label}(${when}) 전 일주일은 비는 날이 없어요. 짧게라도 준비할 시간을 직접 정해 주세요.`,
      proposals: ctx.proposals, trace, mode: "rule",
    };
  }
  if (/겹|충돌/.test(text)) {
    const m = text.match(/(\d{1,2})\s*[/.월]\s*(\d{1,2})/);
    const d = m ? `${today.slice(0, 4)}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : null;
    const r = call("check_conflicts", d ? { from: d } : { from: today, to: addDays(today, 30) }) as ReturnType<typeof conflictsOn>;
    if (!r.conflicts.length) return { reply: d ? `${md(d)}에는 겹치는 일정이 없어요.` : "앞으로 한 달 안에 겹치는 일정이 없어요.", proposals: [], trace, mode: "rule" };
    const c = r.conflicts[0];
    return { reply: `${md(c.date)}에 '${c.a}'${josa(c.a, "과/와").slice(c.a.length)} '${c.b}' 일정이 겹쳐요 (${c.severity}). 기업 일정은 바꾸기 어려우니 개인 일정을 옮기는 게 좋아요. 캘린더의 '조정 문구 제안'을 누르면 보낼 메시지를 만들어 드려요.${r.conflicts.length > 1 ? ` 그 밖에도 ${r.conflicts.length - 1}건이 더 있어요.` : ""}`, proposals: [], trace, mode: "rule" };
  }
  if (/비는|빈\s*날|여유|쉬는|시간\s*있/.test(text)) {
    const r = call("find_free_days", { from: range[0], to: range[1] }) as { date: string; weekday: string }[];
    return { reply: r.length ? `${md(range[0])}~${md(range[1])} 중 하루를 쓰는 일정이 없는 날은 ${r.map((d) => `${md(d.date)}(${d.weekday})`).join(", ")}이에요.` : "그 기간엔 비는 날이 없어요.", proposals: [], trace, mode: "rule" };
  }
  if (/일정|요약|정리|알려|뭐\s*있/.test(text)) {
    const r = call("list_events", { from: range[0], to: range[1] }) as ReturnType<typeof listEvents>;
    const fixed = r.filter((e) => e.certainty === "확정" && e.status !== "done");
    const est = r.filter((e) => e.certainty !== "확정");
    return {
      reply: r.length
        ? `${md(range[0])}~${md(range[1])}에 확정 일정 ${fixed.length}건${fixed.length ? `(${fixed.slice(0, 6).map((e) => `${md(e.date.slice(0, 10))} ${e.title}${e.time ? ` ${e.time}` : ""}`).join(", ")})` : ""}이 있어요.${est.length ? ` 아직 날짜가 정해지지 않은 예상·추정 일정도 ${est.length}건 있어요.` : ""}`
        : "그 기간엔 일정이 없어요.",
      proposals: [], trace, mode: "rule",
    };
  }
  return { reply: "지금은 AI 연결이 안 돼 간단한 요청만 도와드릴 수 있어요. '이번 주 일정 정리해줘', '다음 주에 비는 날 알려줘', '면접 준비 일정 잡아줘', '12/18 겹치는 거 어떻게 해?'처럼 말해 주세요.", proposals: [], trace, mode: "rule" };
}
