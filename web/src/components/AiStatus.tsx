"use client";

import { useEffect, useState } from "react";

type Health = { configured: boolean; providers: { id: string; name: string; extract: string; ok: boolean }[] };

/** 화면 구석의 AI 연결 상태 (현장 시연 전 확인용). 눌러서 다시 확인. */
export default function AiStatus() {
  const [h, setH] = useState<Health | null>(null);
  const [open, setOpen] = useState(false);

  async function check() {
    try {
      setH(await (await fetch("/api/health", { cache: "no-store" })).json());
    } catch {
      setH({ configured: false, providers: [] });
    }
  }
  useEffect(() => {
    let alive = true;
    fetch("/api/health").then((r) => r.json()).then((d) => alive && setH(d)).catch(() => alive && setH({ configured: false, providers: [] }));
    return () => { alive = false; };
  }, []);

  if (!h) return null;
  const up = h.providers.filter((p) => p.ok);
  const tone = up.length ? "bg-teal-500" : h.configured ? "bg-amber-500" : "bg-slate-400";
  const label = up.length ? `AI 연결됨 · ${up[0].name}${h.providers.length > 1 ? ` (예비 ${h.providers.length - 1})` : ""}` : h.configured ? "AI 응답 없음 · 예비 처리" : "AI 키 없음 · 예비 처리";
  return (
    <div className="fixed bottom-3 left-3 z-40 text-xs print:hidden">
      <button onClick={() => { setOpen(!open); check(); }} className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 font-semibold text-slate-600 shadow-sm backdrop-blur">
        <span className={`h-2 w-2 rounded-full ${tone}`} />
        {label}
      </button>
      {open && (
        <div className="mt-1 w-64 rounded-lg border border-slate-200 bg-white p-2.5 shadow-md">
          {h.providers.length ? h.providers.map((p) => (
            <p key={p.id}>{p.ok ? "✓" : "✕"} {p.id === "primary" ? "기본" : "예비"} {p.name} · {p.extract}</p>
          )) : <p>AI 키가 없어도 시연 데이터·규칙 추출로 모든 화면이 동작해요.</p>}
          <p className="mt-1 text-muted">AI가 안 되면 자동으로 예비 공급자 → 규칙 처리로 넘어가요.</p>
        </div>
      )}
    </div>
  );
}
