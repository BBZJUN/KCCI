"use client";

import { useState } from "react";
import type { CalendarItem } from "@/lib/calendar";
import type { Edit } from "@/lib/learn";

/** AI가 잡은 날짜·시각이 틀렸을 때 직접 고친다. 고친 간격은 다음 공고의 추정에 반영된다. */
export default function EditItemForm({
  item,
  laterCount,
  onSave,
  onClose,
}: {
  item: CalendarItem;
  laterCount: number;
  onSave: (edit: Edit, shiftLater: boolean) => void;
  onClose: () => void;
}) {
  const [start, setStart] = useState(item.start);
  const [end, setEnd] = useState(item.start === item.end || item.confidence !== "high" ? item.start : item.end);
  const [multi, setMulti] = useState(item.confidence === "high" && item.start !== item.end);
  const [time, setTime] = useState(item.time ?? "");
  const [shift, setShift] = useState(true);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(start) && (!multi || end >= start);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSave({ start, end: multi ? end : start, time: time || null }, shift && laterCount > 0);
      }}
      className="space-y-2 rounded-lg border border-navy/30 bg-panel/60 p-3"
    >
      <p className="text-xs font-semibold text-head">실제 일정으로 고치기</p>
      <label className="block text-xs text-muted">
        날짜
        <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-navy" />
      </label>
      <label className="flex items-center gap-1.5 text-xs text-muted">
        <input type="checkbox" checked={multi} onChange={(e) => setMulti(e.target.checked)} /> 여러 날에 걸친 일정
      </label>
      {multi && (
        <label className="block text-xs text-muted">
          끝나는 날
          <input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-navy" />
        </label>
      )}
      <label className="block text-xs text-muted">
        시각 (모르면 비워 두기)
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-sm text-navy" />
      </label>
      {laterCount > 0 && (
        <label className="flex items-start gap-1.5 text-xs text-muted">
          <input type="checkbox" className="mt-0.5" checked={shift} onChange={(e) => setShift(e.target.checked)} />
          뒤에 이어지는 추정 일정 {laterCount}개도 같은 날수만큼 옮기기
        </label>
      )}
      {item.category === "application" && <p className="text-[11px] text-teal-700">고친 간격은 다음에 담는 공고의 &lsquo;추정&rsquo; 일정에 반영돼요.</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={!valid} className="flex-1 rounded-lg bg-navy py-2 font-semibold text-white disabled:opacity-50">
          저장 (확정으로)
        </button>
        <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-3 font-semibold">
          취소
        </button>
      </div>
    </form>
  );
}
