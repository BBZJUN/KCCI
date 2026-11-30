import type { CalendarItem } from "./calendar";
import { dayDiff } from "./learn";

export type AgendaDay = { date: string; dday: number; entries: { item: CalendarItem; note: string | null }[] };

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;

/**
 * 날짜별 목록(폰 화면). 오늘 이후 일정만, 여러 날에 걸친 일정은 한 번만(시작일 또는 오늘) 놓고
 * '~끝날짜'를 덧붙인다. 같은 날 안에서는 시각 있는 일정 → 시간 미정 순.
 */
export function agendaDays(items: CalendarItem[], today: string): AgendaDay[] {
  const byDate = new Map<string, AgendaDay["entries"]>();
  for (const it of items) {
    if (it.status === "cancelled" || it.end < today) continue;
    const date = it.start < today ? today : it.start;
    const note =
      it.start === it.end ? null : it.start < today ? `진행 중 · ~${md(it.end)}` : `${md(it.start)}~${md(it.end)} 중 (${it.confidence === "high" ? "기간" : "날짜 미정"})`;
    const list = byDate.get(date) ?? [];
    list.push({ item: it, note });
    byDate.set(date, list);
  }
  const rank = (it: CalendarItem) => (it.confidence === "high" && it.time ? it.time : it.confidence === "high" ? "98" : "99");
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, entries]) => ({
      date,
      dday: dayDiff(today, date),
      entries: entries.sort((x, y) => rank(x.item).localeCompare(rank(y.item))),
    }));
}
