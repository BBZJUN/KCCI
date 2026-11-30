"use client";

import { useEffect, useRef, useState } from "react";
import type { AssistantResult, ChatMsg } from "@/lib/agent/assistant";
import { proposalToItem, type Proposal } from "@/lib/agent/assistantTools";
import { addItems, useCalendar } from "@/lib/store";

type Turn = { role: "user"; content: string } | ({ role: "assistant"; content: string } & Omit<AssistantResult, "reply"> & { added: string[] });

const EXAMPLES = ["이번 주 일정 정리해줘", "현대차 면접 준비 일정 잡아줘", "다음 주에 비는 날 알려줘", "12/18에 겹치는 거 어떻게 해?"];

const TOOL_LABEL: Record<string, string> = {
  list_events: "일정 조회",
  find_free_days: "빈 날 찾기",
  check_conflicts: "충돌 확인",
  plan_interview_prep: "면접 준비 재료",
  propose_events: "일정 제안",
};

/** 다른 화면(일정 상세 등)에서 비서에게 바로 물어볼 때 */
export function askAssistant(text: string) {
  window.dispatchEvent(new CustomEvent("jobdori:ask", { detail: text }));
}

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;

/**
 * AI 비서 패널: 말로 요청 → 모델이 도구를 골라 실행(실행 기록 표시) → 일정 제안 카드 → 사용자가 골라서 추가.
 */
export default function AssistantPanel() {
  const { items, today } = useCalendar();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const endRef = useRef<HTMLDivElement>(null);
  const sendRef = useRef<(t: string) => void>(() => {});

  async function send(text: string) {
    const q = text.trim();
    if (!q || loading) return;
    setOpen(true);
    setInput("");
    const history: ChatMsg[] = [...turns.map((t) => ({ role: t.role, content: t.content })), { role: "user", content: q }];
    setTurns((t) => [...t, { role: "user", content: q }]);
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-10), items, today: today ?? undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const r = data as AssistantResult;
      setPicked((p) => ({ ...p, ...Object.fromEntries(r.proposals.map((x) => [x.key, true])) }));
      setTurns((t) => [...t, { role: "assistant", content: r.reply, proposals: r.proposals, trace: r.trace, mode: r.mode, provider: r.provider, added: [] }]);
    } catch (e) {
      setTurns((t) => [...t, { role: "assistant", content: `요청을 처리하지 못했어요: ${(e as Error).message}`, proposals: [], trace: [], mode: "rule", added: [] }]);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    sendRef.current = send;
  });
  useEffect(() => {
    const h = (e: Event) => sendRef.current((e as CustomEvent<string>).detail);
    window.addEventListener("jobdori:ask", h);
    return () => window.removeEventListener("jobdori:ask", h);
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns, loading]);

  function addPicked(turnIdx: number, proposals: Proposal[]) {
    const chosen = proposals.filter((p) => picked[p.key]);
    if (!chosen.length) return;
    const stamp = Date.now().toString(36);
    addItems(chosen.map((p) => proposalToItem(p, stamp)));
    setTurns((ts) => ts.map((t, i) => (i === turnIdx && t.role === "assistant" ? { ...t, added: chosen.map((p) => p.key) } : t)));
  }

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-navy px-5 py-3 font-semibold text-white shadow-lg">
          <span className="text-lg">✦</span> AI 비서에게 말하기
        </button>
      )}
      {open && (
        <aside className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col border-l border-slate-200 bg-white shadow-2xl">
          <header className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
            <span className="text-lg text-accent">✦</span>
            <div className="min-w-0 flex-1">
              <p className="font-bold">잡도리 AI 비서</p>
              <p className="truncate text-xs text-muted">캘린더를 보고 도구를 골라 써요 · 일정은 승인해야 들어가요</p>
            </div>
            <button onClick={() => setOpen(false)} className="rounded-md px-2 py-1 text-muted" aria-label="닫기">✕</button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
            {turns.length === 0 && (
              <div className="rounded-lg bg-panel p-3 text-muted">
                <p className="font-semibold text-head">무엇을 도와드릴까요?</p>
                <p className="mt-1">일정 요약, 빈 날 찾기, 면접 준비 시간 잡기, 겹치는 일정 정리를 말로 부탁해 보세요.</p>
              </div>
            )}
            {turns.map((t, i) =>
              t.role === "user" ? (
                <div key={i} className="ml-10 rounded-2xl rounded-br-sm bg-navy px-3 py-2 text-white">{t.content}</div>
              ) : (
                <div key={i} className="mr-4 space-y-2">
                  {t.trace.length > 0 && (
                    <details className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs" open={i === turns.length - 1}>
                      <summary className="cursor-pointer font-semibold text-muted">
                        도구 {t.trace.length}개 사용 · {t.mode === "ai" ? `AI가 선택${t.provider ? ` (${t.provider})` : ""}` : "예비 비서(규칙)"}
                      </summary>
                      <ol className="mt-1.5 space-y-1">
                        {t.trace.map((s, k) => (
                          <li key={k} className="flex gap-1.5">
                            <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                            <span>
                              <b>{TOOL_LABEL[s.tool] ?? s.tool}</b> <code className="text-[10px] text-muted">{s.tool}({s.args})</code>
                              <span className="block text-muted">→ {s.summary}</span>
                            </span>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                  <div className="whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-panel px-3 py-2 leading-6">{t.content}</div>
                  {t.proposals.length > 0 && (
                    <div className="rounded-lg border border-accent/40 bg-accent/5 p-2.5">
                      <p className="text-xs font-bold text-accent">일정 제안 {t.proposals.length}건 · 아직 캘린더에 없어요</p>
                      <ul className="mt-1.5 space-y-1.5">
                        {t.proposals.map((p) => {
                          const done = t.added.includes(p.key);
                          return (
                            <li key={p.key}>
                              <label className="flex cursor-pointer items-start gap-2 rounded-md bg-white p-2">
                                <input type="checkbox" disabled={done || t.added.length > 0} checked={done || !!picked[p.key]} onChange={(e) => setPicked((x) => ({ ...x, [p.key]: e.target.checked }))} className="mt-1" />
                                <span className="min-w-0">
                                  <b className="block">{md(p.date)} {p.time ?? ""} · {p.title}</b>
                                  {p.note && <span className="block text-xs text-muted">{p.note}</span>}
                                  {p.warnings.map((w) => <span key={w} className="block text-xs text-amber-700">⚠ {w}</span>)}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                      {t.added.length > 0 ? (
                        <p className="mt-2 text-xs font-semibold text-teal-700">✓ {t.added.length}건을 캘린더에 추가했어요</p>
                      ) : (
                        <button onClick={() => addPicked(i, t.proposals)} className="mt-2 w-full rounded-lg bg-accent py-2 text-sm font-semibold text-white">
                          고른 일정 캘린더에 추가
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ),
            )}
            {loading && <div className="mr-10 animate-pulse rounded-2xl bg-panel px-3 py-2 text-muted">캘린더를 확인하는 중…</div>}
            <div ref={endRef} />
          </div>

          <div className="border-t border-slate-200 p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {EXAMPLES.map((e) => (
                <button key={e} onClick={() => send(e)} disabled={loading} className="rounded-full bg-panel px-2.5 py-1 text-xs font-semibold text-head disabled:opacity-50">{e}</button>
              ))}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2">
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="예: 토스 면접 전에 준비 시간 잡아줘" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <button disabled={loading || !input.trim()} className="rounded-lg bg-navy px-4 font-semibold text-white disabled:opacity-50">보내기</button>
            </form>
          </div>
        </aside>
      )}
    </>
  );
}
