"use client";

import Link from "next/link";
import MonthCalendar from "@/components/MonthCalendar";
import AddEventForm from "@/components/AddEventForm";
import AssistantPanel from "@/components/AssistantPanel";
import Briefing from "@/components/Briefing";
import { addItems, clearAll, editItem, removeItem, resetDemo, updateItem, useCalendar, useClientToday } from "@/lib/store";
import { DEMO_USER } from "@/lib/demo";
import { toICS } from "@/lib/ics";
import type { CalendarItem } from "@/lib/calendar";

/** Google 캘린더·iPhone·Outlook에서 가져올 수 있는 .ics 파일로 내려받기 */
function downloadICS(items: CalendarItem[]) {
  const url = URL.createObjectURL(new Blob([toICS(items)], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "jobdori-calendar.ics";
  a.click();
  URL.revokeObjectURL(url);
}

export default function CalendarPage() {
  const { items, today, corrections } = useCalendar();
  const clientToday = useClientToday();
  // 프리렌더 시점(빈 상태)에는 날짜를 만들지 않는다 — Next 16은 프리렌더 중 new Date()를 오류로 본다
  const base = today ?? (items.length > 0 ? new Date().toISOString().slice(0, 10) : "");

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 sm:pb-10 sm:pt-8">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{DEMO_USER}님의 취준 캘린더</h1>
        </div>
        <nav className="flex flex-wrap gap-2 text-sm sm:ml-auto">
          <Link href="/" className="rounded-lg bg-navy px-3 py-2 font-semibold text-white">+ 공고 담기</Link>
          <Link href="/notices" className="rounded-lg bg-accent px-3 py-2 font-semibold text-white">안내 반영</Link>
        </nav>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        {today && <span>시연 인물 {DEMO_USER}(가상) · 기준일 {today} · 기업명은 예시이며 공고·일정은 모두 가상입니다.</span>}
        <span className="flex gap-1 sm:ml-auto">
          <button onClick={resetDemo} className="rounded-md px-2 py-1 font-semibold hover:bg-panel hover:text-navy">↺ 시연 처음 상태로</button>
          {items.length > 0 && (
            <button onClick={() => downloadICS(items)} title="Google 캘린더·iPhone·Outlook에서 가져오기" className="rounded-md px-2 py-1 font-semibold hover:bg-panel hover:text-navy">
              ⤓ .ics 내보내기
            </button>
          )}
          {items.length > 0 && <button onClick={clearAll} className="rounded-md px-2 py-1 hover:bg-panel hover:text-navy">비우기</button>}
        </span>
      </div>

      {items.length > 0 && base && (
        <div className="mt-4">
          <Briefing items={items} today={base} corrections={corrections.length} />
        </div>
      )}

      {(today || clientToday) && (
        <div className="mt-4">
          <AddEventForm key={today ?? clientToday} defaultDate={today ?? clientToday} onAdd={(it) => addItems([it])} />
        </div>
      )}

      <div className="mt-4">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <p className="font-semibold">아직 담은 공고가 없어요.</p>
            <p className="mt-1 text-sm text-muted">공고를 담거나 &lsquo;시연 처음 상태로&rsquo;를 눌러 보세요.</p>
          </div>
        ) : (
          <MonthCalendar
            key={base}
            items={items}
            today={base}
            onConfirm={(id) => updateItem(id, { confidence: "high", status: "confirmed" })}
            onCancel={(id) => updateItem(id, { status: "cancelled" })}
            onRemove={removeItem}
            onEdit={editItem}
          />
        )}
      </div>
      <AssistantPanel />
    </main>
  );
}
