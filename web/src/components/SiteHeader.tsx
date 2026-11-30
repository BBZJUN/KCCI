"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AiStatus from "./AiStatus";

const NAV = [
  { href: "/calendar", label: "캘린더" },
  { href: "/", label: "공고 담기" },
  { href: "/notices", label: "안내 반영" },
  { href: "/recommend", label: "추천 공고" },
] as const;

/** 모든 화면 공통 상단 바: 로고 · 메뉴 · AI 연결 상태 */
export default function SiteHeader() {
  const path = usePathname();
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur print:hidden">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-6 px-4 sm:px-6">
        <Link href="/calendar" className="flex h-14 items-center gap-2" aria-label="잡도리 홈">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-sm font-black text-white">잡</span>
          <span className="text-lg font-extrabold tracking-tight">잡도리</span>
        </Link>
        <div className="ml-auto sm:order-last">
          <AiStatus />
        </div>
        <nav aria-label="주 메뉴" className="-mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 pb-2 sm:mx-0 sm:w-auto sm:p-0">
          {NAV.map((n) => {
            const active = path === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${
                  active ? "bg-navy text-white" : "text-muted hover:bg-panel hover:text-navy"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
