"use client";

import { useMemo, useRef, useState } from "react";
import {
  CONFIDENCE_LABEL,
  type CalendarItem,
  conflictDates,
  currentStageIds,
  findConflicts,
  chipsOn,
  isLongRange,
  monthGrid,
} from "@/lib/calendar";
import ConflictAdviceButton from "./ConflictAdviceButton";
import { askAssistant } from "./AssistantPanel";
import AgendaList from "./AgendaList";
import EditItemForm from "./EditItemForm";
import { laterEstimateCount, type Edit } from "@/lib/learn";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const MAX_CHIPS = 3;
const fmtDay = (d: string) => `${d.slice(0, 4)}. ${Number(d.slice(5, 7))}. ${Number(d.slice(8))}.(${WEEKDAYS[new Date(d + "T00:00:00Z").getUTCDay()]})`;

function chipStyle(it: CalendarItem, current: boolean): React.CSSProperties {
  // 면접 준비처럼 AI 비서가 만든 준비 일정: 연한 배경 + 실선 (면접 자체와 구분)
  if (it.category === "personal" && /준비/.test(it.label))
    return { background: `${it.color}1F`, color: "#1F2A44", border: `1.5px solid ${it.color}`, boxShadow: current ? "0 0 0 2px #1F2A44" : undefined, opacity: it.status === "done" ? 0.55 : 1 };
  const solid = it.confidence === "high";
  return {
    background: solid ? it.color : "#fff",
    color: solid ? "#fff" : it.color,
    border: `1.5px ${it.confidence === "low" ? "dotted" : solid ? "solid" : "dashed"} ${it.color}`,
    boxShadow: current ? "0 0 0 2px #1F2A44" : undefined,
    opacity: it.status === "done" ? 0.55 : 1,
  };
}

type Props = {
  items: CalendarItem[];
  today: string;
  onConfirm?: (id: string) => void;
  onCancel?: (id: string) => void;
  onRemove?: (id: string) => void;
  onEdit?: (id: string, edit: Edit, shiftLater: boolean) => void;
};

/** 폰처럼 좁은 화면이면 처음부터 목록 보기 (MonthCalendar는 클라이언트에서만 그려진다) */
const narrow = () => typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;

export default function MonthCalendar({ items, today, onConfirm, onCancel, onRemove, onEdit }: Props) {
  const [ym, setYm] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) }));
  const [selected, setSelectedRaw] = useState<string | null>(null);
  const [view, setView] = useState<"month" | "list">(() => (narrow() ? "list" : "month"));
  const [editing, setEditing] = useState<string | null>(null);
  const detailRef = useRef<HTMLElement>(null);
  const setSelected = (id: string) => {
    setSelectedRaw(id);
    setEditing(null);
    // 좁은 화면에서는 상세가 아래에 있으니 그쪽으로 스크롤
    if (narrow()) requestAnimationFrame(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const grid = useMemo(() => monthGrid(ym.y, ym.m), [ym]);
  const conflicts = useMemo(() => findConflicts(items), [items]);
  const badDates = useMemo(() => conflictDates(conflicts), [conflicts]);
  const current = useMemo(() => currentStageIds(items, today), [items, today]);
  const monthPrefix = `${ym.y}-${String(ym.m).padStart(2, "0")}`;
  // 확정끼리 겹침(hard)은 모두, 추정이 낀 겹침(soft)은 2건만 먼저 보여주고 나머지는 접어 둔다
  const monthAll = conflicts
    .filter((c) => c.overlapStart.startsWith(monthPrefix))
    .sort((x, y) => (x.severity === y.severity ? x.overlapStart.localeCompare(y.overlapStart) : x.severity === "hard" ? -1 : 1));
  const [showAllSoft, setShowAllSoft] = useState(false);
  const hardCount = monthAll.filter((c) => c.severity === "hard").length;
  const monthConflicts = showAllSoft ? monthAll : monthAll.slice(0, hardCount + 2);
  const hiddenSoft = monthAll.length - monthConflicts.length;
  const sel = items.find((i) => i.id === selected) ?? null;
  const legend = useMemo(() => {
    const seen = new Map<string, string>();
    for (const it of items) seen.set(it.company ?? (it.category === "certificate" ? "자격증" : "개인"), it.color);
    return [...seen.entries()];
  }, [items]);

  const move = (d: number) => setYm(({ y, m }) => (m + d < 1 ? { y: y - 1, m: 12 } : m + d > 12 ? { y: y + 1, m: 1 } : { y, m: m + d }));

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_300px] [&>*]:min-w-0">
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4">
        <header className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="보기 방식" className="flex rounded-lg bg-panel p-0.5 text-xs font-semibold">
            {(["month", "list"] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={`rounded-md px-2.5 py-1 ${view === v ? "bg-white text-navy shadow-sm" : "text-muted"}`}
              >
                {v === "month" ? "달력" : "목록"}
              </button>
            ))}
          </div>
          {view === "list" && <h2 className="text-xl font-bold">다가오는 일정</h2>}
          {view === "month" && (<>
          <button aria-label="이전 달" onClick={() => move(-1)} className="rounded-md px-2 py-1 hover:bg-panel">‹</button>
          <h2 className="text-xl font-bold">{ym.y}년 {ym.m}월</h2>
          <button aria-label="다음 달" onClick={() => move(1)} className="rounded-md px-2 py-1 hover:bg-panel">›</button>
          </>)}
          <ul className="ml-auto flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {legend.map(([name, color]) => (
              <li key={name} className="flex items-center gap-1">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
                {name}
              </li>
            ))}
          </ul>
        </header>

        {view === "list" && (
          <div className="mt-3">
            <AgendaList items={items} today={today} badDates={badDates} selected={selected} onSelect={setSelected} />
          </div>
        )}
        {view === "month" && (<>
        <div className="mt-3 grid grid-cols-7 text-center text-xs font-semibold text-muted">
          {WEEKDAYS.map((w, i) => (
            <div key={w} className={i === 0 ? "text-red-500" : ""}>{w}</div>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 border-l border-t border-slate-200">
          {grid.map(({ date, inMonth }) => {
            const list = chipsOn(items, date, grid[0].date);
            const isToday = date === today;
            const sunday = new Date(date + "T00:00:00Z").getUTCDay() === 0;
            return (
              <div key={date} className={`relative min-h-24 border-b border-r border-slate-200 p-1 ${inMonth ? "bg-white" : "bg-slate-50"}`}>
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                      isToday ? "bg-navy font-bold text-white" : !inMonth ? "text-slate-300" : sunday ? "text-red-500" : "text-slate-600"
                    }`}
                  >
                    {Number(date.slice(8))}
                  </span>
                  {badDates.has(date) && (
                    <span title="일정 충돌" className="flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">!</span>
                  )}
                </div>
                <ul className="mt-1 space-y-0.5">
                  {list.slice(0, MAX_CHIPS).map((it) => (
                    <li key={it.id}>
                      <button
                        onClick={() => setSelected(it.id)}
                        style={chipStyle(it, current.has(it.id))}
                        className="block w-full rounded px-1 py-px text-left text-[10.5px] font-semibold leading-4"
                        title={`${it.label} · ${CONFIDENCE_LABEL[it.confidence]}${it.time ? ` · ${it.time}` : it.confidence !== "high" ? " · 시간 미정" : ""}`}
                      >
                        <span className="block truncate">
                          {it.confidence !== "high" && <span className="mr-0.5 font-normal">{it.confidence === "mid" ? "범위" : "추정"}</span>}
                          {it.label}
                          {current.has(it.id) && " · 현재"}
                        </span>
                        {/* 둘째 줄: 확정은 시각, 범위·추정은 '시간 미정' (긴 구간은 끝날짜) */}
                        <span className="block truncate text-[9.5px] font-normal leading-3 opacity-90">
                          {it.confidence === "high" ? it.time ?? "" : isLongRange(it) ? `~${Number(it.end.slice(5, 7))}/${Number(it.end.slice(8))} · 시간 미정` : "시간 미정"}
                        </span>
                      </button>
                    </li>
                  ))}
                  {list.length > MAX_CHIPS && <li className="text-[10px] text-muted">+{list.length - MAX_CHIPS}개</li>}
                </ul>
              </div>
            );
          })}
        </div>

        </>)}

        {view === "month" && monthConflicts.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {monthConflicts.map((c) => (
              <li
                key={c.a.id + c.b.id}
                className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border px-3 py-2 text-sm ${c.severity === "hard" ? "border-red-300 bg-red-50" : "border-amber-300 bg-amber-50"}`}
              >
                <span className="min-w-0 flex-1">
                <b className={c.severity === "hard" ? "text-red-600" : "text-amber-700"}>일정 충돌</b>{" "}
                {Number(c.overlapStart.slice(5, 7))}/{Number(c.overlapStart.slice(8))} {c.a.title}({CONFIDENCE_LABEL[c.a.confidence]}) ↔ {c.b.title}({CONFIDENCE_LABEL[c.b.confidence]})
                <span className="ml-1 text-muted">
                  {c.severity === "hard" ? "· 두 일정 모두 확정이라 한쪽 조정이 필요해요" : "· 추정 일정이 확정되면 바로 조정 문의를 준비하세요"}
                </span>
                </span>
                <ConflictAdviceButton conflict={c} />
              </li>
            ))}
            {hiddenSoft > 0 && (
              <li>
                <button onClick={() => setShowAllSoft(true)} className="w-full rounded-lg border border-dashed border-amber-400 py-1.5 text-sm font-semibold text-amber-700">
                  추정 일정과 겹칠 수 있는 일정 {hiddenSoft}건 더 보기
                </button>
              </li>
            )}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted">실선 = 확정 · 점선 = 범위 추정 · 점점선 = 규칙 추정 · 테두리 강조 = 현재 진행 중인 전형</p>
      </section>

      <aside ref={detailRef} className="scroll-mt-20 self-start rounded-2xl lg:sticky lg:top-20 border border-slate-200 bg-white shadow-sm p-4">
        <h3 className="font-semibold">일정 상세</h3>
        {!sel && <p className="mt-2 text-sm text-muted">캘린더의 일정을 누르면 원문 근거와 신뢰도를 볼 수 있어요.</p>}
        {sel && (
          <div className="mt-3 space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: sel.color }} />
              <b>{sel.label}</b>
              <span className="ml-auto rounded-full bg-panel px-2 py-0.5 text-xs font-semibold text-head">{CONFIDENCE_LABEL[sel.confidence]}</span>
            </div>
            <p>
              {sel.start === sel.end ? fmtDay(sel.start) : `${fmtDay(sel.start)} ~ ${fmtDay(sel.end)}`}
              <span className="ml-2 text-muted">{sel.confidence === "high" && sel.time ? sel.time : sel.confidence === "high" ? "종일" : "시간 미정"}</span>
            </p>
            <p className="rounded-md bg-panel p-2 text-xs italic text-muted">근거 “{sel.evidence || "없음"}”</p>
            {onEdit && sel.status !== "cancelled" && (editing === sel.id ? (
              <EditItemForm
                key={sel.id}
                item={sel}
                laterCount={laterEstimateCount(items, sel.id)}
                onClose={() => setEditing(null)}
                onSave={(edit, shift) => {
                  onEdit(sel.id, edit, shift);
                  setEditing(null);
                }}
              />
            ) : (
              <button onClick={() => setEditing(sel.id)} className="w-full rounded-lg border border-slate-300 py-2 font-semibold">
                ✎ 날짜·시각 직접 고치기
              </button>
            ))}
            {sel.confidence !== "high" && sel.status !== "cancelled" && onConfirm && (
              <button onClick={() => onConfirm(sel.id)} className="w-full rounded-lg bg-accent py-2 font-semibold text-white">
                이 날짜로 확정 (실선으로 변경)
              </button>
            )}
            {sel.category === "application" && sel.status !== "cancelled" && sel.status !== "done" && onCancel && (
              <button onClick={() => onCancel(sel.id)} className="w-full rounded-lg border border-slate-300 py-2 font-semibold">
                이 일정 정리하기
              </button>
            )}
            {sel.category === "application" && /면접|인터뷰/.test(sel.label) && !/발표|결과/.test(sel.label) && sel.end >= today && (
              <button onClick={() => askAssistant(`${sel.label} 준비 일정 잡아줘`)} className="w-full rounded-lg border border-navy py-2 font-semibold text-navy">
                ✦ 이 면접 준비 일정 AI에게 맡기기
              </button>
            )}
            {sel.category !== "application" && onRemove && (
              <button onClick={() => { onRemove(sel.id); setSelectedRaw(null); }} className="w-full rounded-lg border border-slate-300 py-2 font-semibold">
                이 일정 삭제
              </button>
            )}
            <p className="text-xs text-muted">AI는 제안만 하고, 확정·정리는 직접 누를 때만 반영돼요.</p>
          </div>
        )}
      </aside>
    </div>
  );
}
