"use client";

import { useEffect, useMemo, useState } from "react";
import type { CalendarItem } from "@/lib/calendar";
import { briefFacts, ruleBriefing } from "@/lib/briefing";

type Result = { key: string; lines: string[]; mode: "ai" | "rule" };
const memo = new Map<string, Result>();

/** 캘린더 맨 위 '오늘의 브리핑'. 규칙 요약을 바로 보여주고, AI 요약이 오면 바꿔 끼운다. */
export default function Briefing({ items, today, corrections }: { items: CalendarItem[]; today: string; corrections: number }) {
  const key = useMemo(
    () => today + "|" + items.map((i) => `${i.id}:${i.start}:${i.end}:${i.time ?? ""}:${i.confidence}:${i.status}`).join(","),
    [items, today],
  );
  const rule = useMemo(() => ruleBriefing(briefFacts(items, today)), [items, today]);
  const [ai, setAi] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (memo.has(key)) return;
    let alive = true;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/briefing", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items, today }),
        });
        const data = await res.json();
        if (res.ok && Array.isArray(data.lines)) {
          const r: Result = { key, lines: data.lines, mode: data.mode === "ai" ? "ai" : "rule" };
          memo.set(key, r);
          if (alive) setAi(r);
        }
      } catch {
        /* 규칙 요약 유지 */
      } finally {
        if (alive) setLoading(false);
      }
    }, 500);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [key, items, today]);

  const shown = ai && ai.key === key ? ai : (memo.get(key) ?? null);
  const lines = shown?.lines ?? rule;
  const icons = ["오늘", "이번 주", "겹침"];

  return (
    <section aria-label="오늘의 브리핑" className="rounded-2xl bg-navy p-4 text-white shadow-sm sm:p-5">
      <div className="flex items-center gap-2">
        <h2 className="font-bold">오늘의 브리핑</h2>
        <span className="text-xs text-white/60">{today}</span>
        <span
          className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-semibold ${shown?.mode === "ai" ? "bg-accent text-white" : "bg-white/15 text-white/80"}`}
          title={shown?.mode === "ai" ? "코드가 뽑은 사실을 AI가 3줄로 정리 (날짜·시각 검증 통과)" : "AI 없이 규칙으로 요약"}
        >
          {loading && !shown ? "AI 정리 중…" : shown?.mode === "ai" ? "✦ AI 요약" : "규칙 요약"}
        </span>
      </div>
      <ul className="mt-2 space-y-1 text-sm">
        {lines.map((l, i) => (
          <li key={i} className="flex gap-2">
            <span className="w-12 shrink-0 text-xs font-semibold leading-5 text-[#FFB599]">{icons[i] ?? ""}</span>
            <span className="text-white/95">{l}</span>
          </li>
        ))}
      </ul>
      {corrections > 0 && (
        <p className="mt-3 border-t border-white/10 pt-2 text-xs text-teal-300">내가 고친 일정 {corrections}건 → 다음에 담는 공고의 추정 간격에 반영 중</p>
      )}
    </section>
  );
}
