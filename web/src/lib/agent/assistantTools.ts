import type { CalendarItem } from "../calendar";
import { findConflicts, shortName } from "../calendar";
import { defaultOccupying, detectConflicts } from "./detectConflict";

/**
 * AI 비서가 쓰는 도구 (전부 코드). 모델은 어떤 도구를 쓸지 고르고 결과를 말로 정리할 뿐,
 * 날짜 계산·빈 날 판단·충돌 판단은 여기서 한다. 일정은 '제안'만 만들고 반영은 사용자 승인 후.
 */

export type Proposal = {
  key: string;
  title: string;
  date: string;
  time: string | null;
  note: string;
  /** 면접 준비 일정이면 해당 면접의 그룹·색을 따라간다 */
  groupId: string | null;
  color: string | null;
  warnings: string[];
};

const WD = ["일", "월", "화", "수", "목", "금", "토"];
export const weekday = (d: string) => WD[new Date(d + "T00:00:00Z").getUTCDay()];
export function addDays(d: string, n: number): string {
  const t = new Date(d + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}
const isDate = (s: unknown): s is string => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isTime = (s: unknown): s is string => typeof s === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

const toEvent = (it: CalendarItem) => ({ id: it.id, title: it.label, category: it.category, start: it.start, end: it.end, confidence: it.confidence });
const live = (items: CalendarItem[]) => items.filter((i) => i.status !== "cancelled");
const occupying = (it: CalendarItem) => defaultOccupying(toEvent(it));
const on = (it: CalendarItem, d: string) => it.start <= d && d <= it.end;

function brief(it: CalendarItem) {
  return {
    id: it.id,
    date: it.start === it.end ? it.start : `${it.start}~${it.end}`,
    weekday: it.start === it.end ? weekday(it.start) : `${weekday(it.start)}~${weekday(it.end)}`,
    time: it.confidence === "high" ? it.time ?? null : null,
    title: it.label,
    kind: it.category === "application" ? "전형" : it.category === "certificate" ? "자격증" : "개인",
    certainty: it.confidence === "high" ? "확정" : it.confidence === "mid" ? "범위(예상)" : "추정",
    status: it.status,
  };
}

/** 기간 안의 일정 목록 */
export function listEvents(items: CalendarItem[], from: string, to: string) {
  return live(items)
    .filter((it) => it.start <= to && it.end >= from)
    .sort((a, b) => a.start.localeCompare(b.start) || (a.time ?? "").localeCompare(b.time ?? ""))
    .map(brief);
}

/** 하루를 쓰는 일정(면접·시험·알바·약속)이 없는 날 */
export function freeDays(items: CalendarItem[], from: string, to: string, today: string) {
  const busy = live(items).filter(occupying);
  const out: { date: string; weekday: string; light: string[] }[] = [];
  for (let d = from < today ? today : from; d <= to && out.length < 31; d = addDays(d, 1)) {
    if (busy.some((it) => on(it, d))) continue;
    out.push({ date: d, weekday: weekday(d), light: live(items).filter((it) => on(it, d)).map((it) => it.label).slice(0, 3) });
  }
  return out;
}

/** 날짜(구간)에 걸리는 충돌 + 그 날의 일정 */
export function conflictsOn(items: CalendarItem[], from: string, to = from) {
  const conflicts = findConflicts(live(items))
    .filter((c) => c.overlapStart <= to && c.overlapEnd >= from)
    .map((c) => ({ date: c.overlapStart, a: c.a.title, b: c.b.title, severity: c.severity === "hard" ? "확정끼리 충돌" : "추정 일정과 겹칠 수 있음" }));
  return { conflicts, events: listEvents(items, from, to) };
}

/** 면접 찾기: id 또는 회사 이름, 없으면 오늘 이후 가장 가까운 면접 (확정 우선) */
export function findInterview(items: CalendarItem[], today: string, hint?: string): CalendarItem | null {
  const interviews = live(items)
    .filter((it) => it.category === "application" && /면접|인터뷰/.test(it.label) && !/발표|결과/.test(it.label) && it.end >= today)
    .sort((a, b) => (a.confidence === "high" ? 0 : 1) - (b.confidence === "high" ? 0 : 1) || a.start.localeCompare(b.start));
  if (hint) {
    const h = hint.replace(/\s+/g, "").toLowerCase();
    const hit = interviews.find((it) => it.id === hint) ?? interviews.find((it) => [it.company ?? "", shortName(it.company ?? ""), it.label].some((s) => s && (h.includes(s.replace(/\s+/g, "").toLowerCase()) || s.replace(/\s+/g, "").toLowerCase().includes(h))));
    if (hit) return hit;
  }
  return interviews[0] ?? null;
}

/** 면접 전 준비할 수 있는 날: 면접 1~7일 전 중 하루를 쓰는 일정이 없는 날, 가까운 날부터 n개 → 날짜순 */
export function prepDays(items: CalendarItem[], interview: CalendarItem, today: string, n = 3): string[] {
  const busy = live(items).filter((it) => it.id !== interview.id && occupying(it));
  const out: string[] = [];
  for (let k = 1; k <= 7 && out.length < n; k++) {
    const d = addDays(interview.start, -k);
    if (d < today) break;
    if (!busy.some((it) => on(it, d))) out.push(d);
  }
  return out.sort();
}

/** 전형 종류별 기본 준비 항목 (AI가 없을 때·AI가 참고할 기본값) */
export function defaultChecklist(interview: CalendarItem): { title: string; detail: string }[] {
  const co = shortName(interview.company ?? "");
  if (/2차|임원|컬처/.test(interview.label))
    return [
      { title: "인재상·최근 이슈", detail: `${co} 비전·최근 기사 3개를 내 경험과 연결해 정리` },
      { title: "1차 면접 복기", detail: "1차에서 받은 질문과 아쉬웠던 답을 다시 쓰기" },
      { title: "인성 질문 답변", detail: "지원 동기·갈등 해결·입사 후 포부 1분 답변 연습" },
    ];
  return [
    { title: "기업·직무 분석", detail: `${co} 사업 구조, 지원 직무가 쓰는 기술, 최근 서비스 정리` },
    { title: "기술 예상 질문", detail: "프로젝트 기술 선택 이유·트러블슈팅을 질문 10개로 정리" },
    { title: "모의 면접·복장 점검", detail: "자기소개 1분, 예상 질문 소리 내어 답하기, 이동 경로 확인" },
  ];
}

/** 일정 제안 검증: 날짜·시각 형식, 지난 날짜, 그날 하루를 쓰는 일정과의 겹침 경고 */
export function makeProposal(items: CalendarItem[], today: string, raw: { title?: unknown; date?: unknown; time?: unknown; note?: unknown; for_interview_id?: unknown }, idx: number): Proposal | { error: string } {
  const title = typeof raw.title === "string" ? raw.title.trim().slice(0, 40) : "";
  if (!title) return { error: "title이 비어 있음" };
  if (!isDate(raw.date)) return { error: `date 형식 오류: ${String(raw.date)}` };
  if (raw.date < today) return { error: `지난 날짜: ${raw.date}` };
  const time = isTime(raw.time) ? raw.time : null;
  const interview = typeof raw.for_interview_id === "string" ? live(items).find((i) => i.id === raw.for_interview_id) ?? null : null;
  const prep = /준비/.test(title) || !!interview;
  const draft = { id: `p${idx}`, title, category: "personal" as const, start: raw.date, end: raw.date, confidence: "high" as const };
  // 준비 일정은 하루를 막지 않으므로, 하루를 쓰는 일정이 같은 날 있는지만 알려 준다
  const warnings = prep
    ? live(items).filter((it) => occupying(it) && on(it, raw.date as string)).map((it) => `같은 날 ${it.label}`)
    : detectConflicts([draft, ...live(items).map(toEvent)]).filter((c) => c.a.id === draft.id || c.b.id === draft.id).map((c) => `겹침: ${c.a.id === draft.id ? c.b.title : c.a.title}`);
  return {
    key: `${raw.date}-${idx}-${title}`,
    title,
    date: raw.date,
    time,
    note: typeof raw.note === "string" ? raw.note.slice(0, 120) : "",
    groupId: interview ? `prep-${interview.groupId}` : null,
    color: interview?.color ?? null,
    warnings,
  };
}

/** 승인된 제안 → 캘린더 일정 (개인 일정, 확정) */
export function proposalToItem(p: Proposal, stamp: string): CalendarItem {
  const id = `ai-${stamp}-${p.key}`.replace(/\s+/g, "-");
  return {
    id,
    groupId: p.groupId ?? id,
    label: p.title,
    company: null,
    color: p.color ?? "#0F766E",
    category: "personal",
    start: p.date,
    end: p.date,
    time: p.time,
    confidence: "high",
    evidence: p.note ? `AI 비서 제안: ${p.note}` : "AI 비서 제안 (사용자 승인)",
    status: "confirmed",
  };
}
