import type { CalendarItem } from "./calendar";
import { findConflicts } from "./calendar";
import { addDays, weekday } from "./agent/assistantTools";
import { defaultOccupying } from "./agent/detectConflict";

/**
 * 오늘의 브리핑 재료 (전부 코드로 계산). AI는 이 사실만 3줄로 다듬고, 날짜·시각은 바꾸지 못한다.
 */
export type BriefFacts = {
  today: string;
  todayEvents: string[];
  week: string[];
  deadlines: string[];
  conflicts: string[];
  pending: string[];
};

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}(${weekday(d)})`;
const at = (it: CalendarItem) => (it.confidence === "high" && it.time ? ` ${it.time}` : "");
const live = (items: CalendarItem[]) => items.filter((i) => i.status !== "cancelled" && i.status !== "done");
const toEvent = (it: CalendarItem) => ({ id: it.id, title: it.label, category: it.category, start: it.start, end: it.end, confidence: it.confidence });
const isDeadline = (it: CalendarItem) => /마감|접수/.test(it.label);
const byStart = (a: CalendarItem, b: CalendarItem) => (a.start + (a.time ?? "")).localeCompare(b.start + (b.time ?? ""));

export function briefFacts(all: CalendarItem[], today: string): BriefFacts {
  const items = live(all);
  const weekEnd = addDays(today, 6);
  const todayEvents = items
    .filter((it) => it.start <= today && today <= it.end && (it.start === it.end || it.confidence === "high"))
    .sort(byStart)
    .map((it) => `${it.label}${at(it)}`);
  // 이번 주 핵심: 확정된 면접·시험·약속처럼 하루를 쓰는 일정 (오늘 제외)
  const week = items
    .filter((it) => it.confidence === "high" && it.start > today && it.start <= weekEnd && !isDeadline(it) && defaultOccupying(toEvent(it)))
    // 전형·시험을 먼저, 개인 일정은 뒤로
    .sort((a, b) => Number(a.category === "personal") - Number(b.category === "personal") || byStart(a, b))
    .map((it) => `${md(it.start)} ${it.label}${at(it)}`);
  const deadlines = items
    .filter((it) => isDeadline(it) && it.end >= today && it.end <= addDays(today, 3))
    .sort(byStart)
    .map((it) => `${md(it.end)} ${it.label}${at(it)}${it.end === today ? " (오늘)" : ""}`);
  const conflicts = findConflicts(items)
    .filter((c) => c.overlapStart <= weekEnd && c.overlapEnd >= today)
    .sort((x, y) => (x.severity === y.severity ? x.overlapStart.localeCompare(y.overlapStart) : x.severity === "hard" ? -1 : 1))
    .map((c) => `${md(c.overlapStart < today ? today : c.overlapStart)} ${c.a.title} ↔ ${c.b.title}${c.severity === "hard" ? " (확정끼리)" : " (추정 포함)"}`);
  // 이번 주 안에 열리는데 아직 날짜가 확정 안 된 전형
  const pending = items
    .filter((it) => it.category === "application" && it.confidence !== "high" && it.start <= weekEnd && it.end >= today)
    .sort(byStart)
    .map((it) => it.label);
  return { today, todayEvents, week, deadlines, conflicts, pending };
}

const join = (xs: string[], n: number) => xs.slice(0, n).join(", ") + (xs.length > n ? ` 외 ${xs.length - n}건` : "");

/** AI 없이 쓰는 3줄 요약 */
export function ruleBriefing(f: BriefFacts): string[] {
  const l1 = f.todayEvents.length > 0 ? `오늘은 ${join(f.todayEvents, 2)} 일정이 있어요.` : "오늘은 잡힌 일정이 없어요. 다가오는 전형 준비에 쓰기 좋은 날이에요.";
  const l2 =
    f.deadlines.length > 0
      ? `마감 임박: ${join(f.deadlines, 2)}${f.week.length > 0 ? ` · 이번 주 ${join(f.week, 1)}` : ""}`
      : f.week.length > 0
        ? `이번 주 핵심 일정: ${join(f.week, 2)}`
        : f.pending.length > 0
          ? `이번 주는 확정 일정 없이 ${join(f.pending, 2)} 안내를 기다리는 중이에요.`
          : "이번 주에 확정된 면접·시험은 없어요.";
  const l3 = f.conflicts.length > 0 ? `겹침 주의: ${join(f.conflicts, 1)} — 미리 조정 방법을 확인해 두세요.` : "이번 주에 겹치는 일정은 없어요.";
  return [l1, l2, l3];
}

/** AI가 쓴 줄의 날짜(M/D)·시각(HH:MM)이 모두 사실 목록에 있는지 확인 — 하나라도 지어내면 규칙 요약으로 */
export function briefingGrounded(lines: string[], f: BriefFacts): boolean {
  const src = [f.todayEvents, f.week, f.deadlines, f.conflicts, f.pending].flat().join(" ") + " " + md(f.today);
  for (const line of lines) {
    for (const m of line.matchAll(/\b(\d{1,2})\/(\d{1,2})\b/g)) if (!new RegExp(`(^|[^\\d])${m[1]}/${m[2]}\\(`).test(src)) return false;
    for (const m of line.matchAll(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g)) if (!src.includes(`${m[1].padStart(2, "0")}:${m[2]}`)) return false;
  }
  return lines.length === 3 && lines.every((l) => l.trim().length > 0 && l.length <= 120);
}
