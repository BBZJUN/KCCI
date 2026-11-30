"use client";

import { useMemo, useState } from "react";
import { CONFIDENCE_LABEL, type CalendarItem } from "@/lib/calendar";
import { agendaDays } from "@/lib/agenda";

const WD = ["일", "월", "화", "수", "목", "금", "토"];
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;
const BORDER: Record<CalendarItem["confidence"], string> = { high: "solid", mid: "dashed", low: "dotted" };

/** 폰 화면용 날짜별 일정 목록: D-day · 시각 · 확정/범위/추정 선 모양을 그대로 보여준다 */
export default function AgendaList({
  items,
  today,
  badDates,
  selected,
  onSelect,
}: {
  items: CalendarItem[];
  today: string;
  badDates: Set<string>;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const [limit, setLimit] = useState(10);
  const days = useMemo(() => agendaDays(items, today), [items, today]);

  if (days.length === 0) return <p className="py-8 text-center text-sm text-muted">오늘 이후 일정이 없어요.</p>;

  return (
    <div>
      <ol className="space-y-3">
        {days.slice(0, limit).map((day) => {
          const wd = WD[new Date(day.date + "T00:00:00Z").getUTCDay()];
          return (
            <li key={day.date}>
              <div className="flex items-center gap-2 border-b border-slate-200 pb-1">
                <b className={day.dday === 0 ? "text-accent" : wd === "일" ? "text-red-500" : ""}>
                  {md(day.date)}({wd})
                </b>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${day.dday === 0 ? "bg-accent text-white" : "bg-panel text-head"}`}>
                  {day.dday === 0 ? "오늘" : `D-${day.dday}`}
                </span>
                {badDates.has(day.date) && <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">일정 충돌</span>}
              </div>
              <ul className="mt-1.5 space-y-1.5">
                {day.entries.map(({ item: it, note }) => (
                  <li key={it.id}>
                    <button
                      onClick={() => onSelect(it.id)}
                      className={`flex w-full items-center gap-2 rounded-lg bg-white px-2.5 py-2 text-left text-sm ${selected === it.id ? "ring-2 ring-navy" : ""}`}
                      style={{ border: `1.5px ${BORDER[it.confidence]} ${it.color}`, opacity: it.status === "done" ? 0.55 : 1 }}
                    >
                      <span className="w-14 shrink-0 text-xs font-semibold text-head">
                        {it.confidence === "high" ? it.time ?? "종일" : "시간 미정"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{it.label}</span>
                        {note && <span className="block text-[11px] text-muted">{note}</span>}
                      </span>
                      <span
                        className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={it.confidence === "high" ? { background: it.color, color: "#fff" } : { color: it.color, border: `1px ${BORDER[it.confidence]} ${it.color}` }}
                      >
                        {CONFIDENCE_LABEL[it.confidence]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
      {days.length > limit && (
        <button onClick={() => setLimit((l) => l + 10)} className="mt-3 w-full rounded-lg border border-slate-300 py-2 text-sm font-semibold">
          다음 일정 더 보기 ({days.length - limit}일)
        </button>
      )}
    </div>
  );
}
