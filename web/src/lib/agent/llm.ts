import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import type { z } from "zod";

/**
 * LLM 호출 공통부 — OpenAI 호환 Chat Completions API 하나로 여러 공급자를 쓴다.
 *   Gemini (무료 등급): LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
 *   Groq   (무료 등급): LLM_BASE_URL=https://api.groq.com/openai/v1
 *   OpenAI          : LLM_BASE_URL 비워 둠
 * 모델명은 하드코딩하지 않는다 (LLM_MODEL_EXTRACT / LLM_MODEL_REASON).
 *
 * 현장 시연 대비: 예비 공급자(LLM_BACKUP_*)를 두면 기본 공급자가 한도·혼잡·장애일 때 자동으로 넘어간다.
 *   LLM_BACKUP_BASE_URL=https://api.groq.com/openai/v1
 *   LLM_BACKUP_API_KEY=...
 *   LLM_BACKUP_MODEL=...   (구조화 출력·도구 호출을 지원하는 모델)
 */
const env = (k: string) => process.env[`LLM_${k}`] || process.env[`OPENAI_${k}`] || "";

type Provider = { id: "primary" | "backup"; name: string; client: OpenAI; extract: string; reason: string };

function providerName(baseURL: string): string {
  if (baseURL.includes("generativelanguage")) return "Gemini";
  if (baseURL.includes("groq")) return "Groq";
  if (!baseURL || baseURL.includes("openai.com")) return "OpenAI";
  return "OpenAI 호환";
}

let cached: Provider[] | null = null;
function providers(): Provider[] {
  if (cached) return cached;
  const list: Provider[] = [];
  const key = env("API_KEY"), extract = env("MODEL_EXTRACT");
  if (key && extract) {
    const baseURL = env("BASE_URL");
    // 무료 등급은 분당 요청 수가 작다 → 429는 SDK가 지수 백오프로 재시도
    list.push({ id: "primary", name: providerName(baseURL), client: new OpenAI({ apiKey: key, baseURL: baseURL || undefined, maxRetries: 4, timeout: 60_000 }), extract, reason: env("MODEL_REASON") || extract });
  }
  const bKey = process.env.LLM_BACKUP_API_KEY, bModel = process.env.LLM_BACKUP_MODEL;
  if (bKey && bModel) {
    const baseURL = process.env.LLM_BACKUP_BASE_URL || "";
    list.push({ id: "backup", name: providerName(baseURL), client: new OpenAI({ apiKey: bKey, baseURL: baseURL || undefined, maxRetries: 1, timeout: 30_000 }), extract: bModel, reason: bModel });
  }
  cached = list;
  return list;
}

export function model(kind: "extract" | "reason"): string {
  const p = providers()[0];
  if (!p) throw new Error(`LLM_MODEL_${kind === "extract" ? "EXTRACT" : "REASON"}가 설정되지 않았습니다 (.env.local)`);
  return kind === "extract" ? p.extract : p.reason;
}

export function llmConfigured(): boolean {
  return providers().length > 0;
}

/** 화면 표시용: 어떤 공급자·모델이 설정돼 있는지 (키 값은 절대 내보내지 않음) */
export function llmInfo() {
  return providers().map((p) => ({ id: p.id, name: p.name, extract: p.extract, reason: p.reason }));
}

/** 마지막으로 응답한 공급자 (실행 기록·상태 표시용) */
let lastUsed: { name: string; model: string; at: number } | null = null;
export const lastProvider = () => lastUsed;

type Budget = { timeout: number; maxRetries: number };
let downUntil = 0;
/** 웹 요청용 시간 제한: 화면이 오래 멈추지 않게 짧게 시도하고, 실패하면 호출한 쪽이 예비 경로로 넘어간다 (eval은 제한 없음) */
export const WEB_BUDGET: Budget = { timeout: 15_000, maxRetries: 1 };

/** 스키마 오류(400/422)가 아니면 다음 공급자로 넘어갈 만한 실패 (한도·혼잡·시간 초과·키 오류) */
const shouldFailover = (e: unknown) => {
  const s = (e as { status?: number }).status;
  return s !== 400 && s !== 422;
};

/**
 * 공급자·모델 순서대로 시도: 기본 공급자(REASON이면 상위 모델 → 경량 모델) → 예비 공급자.
 * 첫 시도 외에는 짧은 예산으로 시도해 전체 대기 시간을 줄인다.
 */
/** 상위(REASON) 모델이 느리거나 실패하면 5분간 경량 모델만 쓴다 — 시연 중 같은 대기를 반복하지 않게 */
let reasonSlowUntil = 0;
const REASON_BUDGET: Budget = { timeout: 8_000, maxRetries: 0 };

async function withFailover<T>(kind: "extract" | "reason", budget: Budget | undefined, run: (p: Provider, model: string, req?: Budget) => Promise<T>): Promise<T> {
  const list = providers();
  if (!list.length) throw new Error("LLM_API_KEY가 설정되지 않았습니다 (.env.local)");
  const attempts: [Provider, string, Budget | undefined][] = [];
  const [p0, ...rest] = list;
  if (kind === "reason" && p0.reason !== p0.extract && Date.now() >= reasonSlowUntil) {
    // 문장 생성은 상위 모델이 혼잡하면 짧게 포기하고 경량 모델로
    attempts.push([p0, p0.reason, REASON_BUDGET], [p0, p0.extract, budget]);
  } else attempts.push([p0, p0.extract, budget]);
  for (const p of rest) attempts.push([p, kind === "reason" ? p.reason : p.extract, budget ? { timeout: budget.timeout, maxRetries: 0 } : undefined]);

  // 방금 실패한 공급자는 1분 동안 건너뛴다 (예비 공급자가 있을 때만) — 매 요청마다 기다리지 않게
  const now = Date.now();
  const ordered = rest.length && downUntil > now ? attempts.filter(([p]) => p.id !== "primary").concat(attempts.filter(([p]) => p.id === "primary")) : attempts;

  let last: unknown;
  for (const [p, m, req] of ordered) {
    const slowCheck = req === REASON_BUDGET;
    const t0 = Date.now();
    try {
      const out = await run(p, m, req);
      if (slowCheck && Date.now() - t0 > 6_000) reasonSlowUntil = Date.now() + 5 * 60_000;
      lastUsed = { name: p.name, model: m, at: Date.now() };
      if (p.id === "primary") downUntil = 0;
      return out;
    } catch (e) {
      last = e;
      if (!shouldFailover(e)) throw e;
      if (slowCheck) {
        // 상위 모델만 막힌 것: 공급자 전체를 내리지 않고 같은 공급자의 경량 모델로
        reasonSlowUntil = Date.now() + 5 * 60_000;
        console.error(`[llm] ${p.name}/${m} 느림·실패 → 5분간 경량 모델`, (e as Error).message?.slice(0, 120));
        continue;
      }
      if (p.id === "primary") downUntil = Date.now() + 60_000;
      console.error(`[llm] ${p.name}/${m} 실패 → 다음 시도`, (e as Error).message?.slice(0, 120));
    }
  }
  throw last;
}

type Opts<S> = { kind: "extract" | "reason"; system: string; user: string; schema: S; name: string; budget?: Budget; images?: string[] };

/**
 * 스키마에 맞는 JSON을 받는다.
 * 1차: json_schema(strict) 구조화 출력. 공급자가 거부하면 2차: JSON 모드 + 스키마를 프롬프트로 전달 후 zod로 검증.
 */
export async function structured<S extends z.ZodType>(opts: Opts<S>): Promise<z.infer<S>> {
  return withFailover(opts.kind, opts.budget, (p, m, req) => callStructured(p.client, m, opts, req));
}

async function callStructured<S extends z.ZodType>(c: OpenAI, modelName: string, opts: Opts<S>, req?: Budget): Promise<z.infer<S>> {
  // 이미지(캡처)는 data URL로 함께 보낸다 — OpenAI 호환 image_url 형식 (Gemini 지원)
  const userContent: OpenAI.Chat.Completions.ChatCompletionContentPart[] | string = opts.images?.length
    ? [{ type: "text", text: opts.user }, ...opts.images.map((url) => ({ type: "image_url" as const, image_url: { url } }))]
    : opts.user;
  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: "system", content: opts.system },
    { role: "user", content: userContent },
  ];
  try {
    const res = await c.chat.completions.parse({ model: modelName, messages, response_format: zodResponseFormat(opts.schema, opts.name) }, req);
    const parsed = res.choices[0]?.message.parsed;
    if (parsed) return parsed as z.infer<S>;
  } catch (e) {
    const status = (e as { status?: number }).status;
    if (status !== 400 && status !== 422) throw e; // 키·한도 오류는 그대로 전달 (→ 다음 공급자)
  }
  const schemaJson = JSON.stringify((zodResponseFormat(opts.schema, opts.name) as { json_schema: { schema: unknown } }).json_schema.schema);
  const res = await c.chat.completions.create(
    {
      model: modelName,
      messages: [{ role: "system", content: `${opts.system}\n\n반드시 아래 JSON Schema를 따르는 JSON 객체 하나만 출력한다.\n${schemaJson}` }, messages[1]],
      response_format: { type: "json_object" },
    },
    req,
  );
  const text = res.choices[0]?.message.content ?? "";
  const json = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  return opts.schema.parse(json);
}

/**
 * 도구 호출(function calling) 한 턴. 비서 에이전트가 어떤 도구를 쓸지 모델이 직접 고른다.
 * 공급자 장애 시 예비 공급자로 넘어간다.
 */
export async function chatTurn(
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  tools: OpenAI.Chat.Completions.ChatCompletionTool[],
  budget: Budget = WEB_BUDGET,
): Promise<{ message: OpenAI.Chat.Completions.ChatCompletionMessage; provider: string; model: string }> {
  let used = { provider: "", model: "" };
  const message = await withFailover("extract", budget, async (p, m, req) => {
    const res = await p.client.chat.completions.create({ model: m, messages, tools, tool_choice: "auto", temperature: 0.2 }, req);
    used = { provider: p.name, model: m };
    const msg = res.choices[0]?.message;
    if (!msg) throw Object.assign(new Error("빈 응답"), { status: 502 });
    return msg;
  });
  return { message, ...used };
}
