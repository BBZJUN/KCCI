import { llmConfigured, llmInfo } from "@/lib/agent/llm";
import OpenAI from "openai";

/**
 * AI 연결 상태 (발표·시연 전 확인용). 키 값은 내보내지 않는다.
 * 공급자마다 모델 목록을 5초 안에 받아오면 '연결됨'. 결과는 60초 캐시.
 */
let cache: { at: number; body: unknown } | null = null;

async function ping(baseURL: string | undefined, apiKey: string): Promise<boolean> {
  try {
    const c = new OpenAI({ apiKey, baseURL: baseURL || undefined, maxRetries: 0, timeout: 5_000 });
    await c.models.list();
    return true;
  } catch {
    return false;
  }
}

export async function GET() {
  if (cache && Date.now() - cache.at < 60_000) return Response.json(cache.body);
  if (!llmConfigured()) {
    const body = { configured: false, providers: [] };
    cache = { at: Date.now(), body };
    return Response.json(body);
  }
  const info = llmInfo();
  const keys = { primary: [process.env.LLM_BASE_URL || process.env.OPENAI_BASE_URL, process.env.LLM_API_KEY || process.env.OPENAI_API_KEY], backup: [process.env.LLM_BACKUP_BASE_URL, process.env.LLM_BACKUP_API_KEY] } as const;
  const providers = await Promise.all(info.map(async (p) => ({ ...p, ok: await ping(keys[p.id][0], keys[p.id][1] ?? "") })));
  const body = { configured: true, providers };
  cache = { at: Date.now(), body };
  return Response.json(body);
}
