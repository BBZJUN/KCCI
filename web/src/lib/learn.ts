import type { CalendarItem } from "./calendar";
import type { StageType } from "./schemas";
import { stageTypeOf } from "./agent/stageType";
import { addDays, type GapTable } from "./agent/estimateSchedule";

/**
 * 사용자가 AI 일정을 직접 고친 기록 → 다음 공고의 '규칙 추정' 간격을 보정한다.
 * 수정 내용은 사용자가 입력한 날짜·시각이므로 그대로 확정(high)으로 반영하고,
 * '직전 단계 종료일 → 고친 시작일' 간격을 단계 유형별로 모은다. (전부 코드, LLM 없음)
 */
export type Correction = {
  id: string;
  groupId: string;
  company: string | null;
  label: string;
  stageType: StageType | null;
  /** 같은 공고의 직전 단계 종료일 (간격 계산 기준) */
  prevEnd: string | null;
  before: { start: string; end: string; time: string | null; confidence: CalendarItem["confidence"] };
  after: { start: string; end: string; time: string | null };
  at: string;
};

export type Edit = { start: string; end: string; time: string | null };

export const dayDiff = (from: string, to: string) =>
  Math.round((Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86_400_000);

/** 같은 공고에서 이 일정 바로 앞 단계 */
export function previousStage(items: CalendarItem[], it: CalendarItem): CalendarItem | null {
  const prev = items
    .filter((o) => o.groupId === it.groupId && o.id !== it.id && o.status !== "cancelled" && o.start < it.start)
    .sort((a, b) => (a.end < b.end ? 1 : -1));
  return prev[0] ?? null;
}

export function makeCorrection(items: CalendarItem[], id: string, edit: Edit, at: string): Correction | null {
  const it = items.find((i) => i.id === id);
  if (!it) return null;
  const prev = it.category === "application" ? previousStage(items, it) : null;
  return {
    id,
    groupId: it.groupId,
    company: it.company ?? null,
    label: it.label,
    stageType: it.category === "application" ? stageTypeOf(it.label.replace(it.company ?? "", "")) : null,
    prevEnd: prev?.end ?? null,
    before: { start: it.start, end: it.end, time: it.time ?? null, confidence: it.confidence },
    after: edit,
    at,
  };
}

/**
 * 단계 유형별 실제 간격. 같은 기업 기록이 있으면 그것만, 없으면 전체 기록을 쓴다.
 * 표본 범위에 하루씩 여유를 둬 [최소-1, 최대+1]일로 추정한다.
 */
export function learnedGaps(corrections: Correction[], company?: string | null): GapTable {
  const gaps = new Map<StageType, { all: number[]; same: number[] }>();
  // 같은 일정을 여러 번 고치면 마지막 수정만 센다
  const latest = new Map<string, Correction>();
  for (const c of corrections) latest.set(c.id, c);
  for (const c of latest.values()) {
    if (!c.stageType || !c.prevEnd) continue;
    const g = dayDiff(c.prevEnd, c.after.start);
    if (g < 0 || g > 60) continue;
    const e = gaps.get(c.stageType) ?? { all: [], same: [] };
    e.all.push(g);
    if (company && c.company === company) e.same.push(g);
    gaps.set(c.stageType, e);
  }
  const out: GapTable = {};
  for (const [type, { all, same }] of gaps) {
    const xs = same.length > 0 ? same : all;
    out[type] = { gap: [Math.max(0, Math.min(...xs) - 1), Math.max(...xs) + 1], n: xs.length };
  }
  return out;
}

/** 고친 일정 뒤의 '규칙 추정' 일정들을 같은 날수만큼 옮긴다 (사용자가 체크했을 때만) */
export function shiftLaterEstimates(items: CalendarItem[], id: string, edit: Edit): { id: string; start: string; end: string }[] {
  const it = items.find((i) => i.id === id);
  if (!it) return [];
  const delta = dayDiff(it.start, edit.start);
  if (delta === 0) return [];
  return items
    .filter((o) => o.groupId === it.groupId && o.id !== id && o.confidence === "low" && o.status !== "cancelled" && o.start > it.start)
    .map((o) => ({ id: o.id, start: addDays(o.start, delta), end: addDays(o.end, delta) }));
}

export function laterEstimateCount(items: CalendarItem[], id: string): number {
  const it = items.find((i) => i.id === id);
  if (!it) return 0;
  return items.filter((o) => o.groupId === it.groupId && o.id !== id && o.confidence === "low" && o.status !== "cancelled" && o.start > it.start).length;
}

const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;
const span = (s: string, e: string) => (s === e ? md(s) : `${md(s)}~${md(e)}`);

/** 수정 후 일정에 남기는 근거 (원문이 아니므로 출처를 '사용자 수정'으로 분명히) */
export function editedEvidence(it: CalendarItem, edit: Edit): string {
  const was = `${span(it.start, it.end)}${it.time ? ` ${it.time}` : ""}`;
  const now = `${span(edit.start, edit.end)}${edit.time ? ` ${edit.time}` : ""}`;
  const orig = it.evidence && !it.evidence.startsWith("사용자 수정") ? ` · 원래 근거 “${it.evidence}”` : "";
  return `사용자 수정: ${was} → ${now}${orig}`;
}
