import type { Metadata } from "next";
import "./globals.css";
import DemoBanner from "@/components/DemoBanner";
import localFont from "next/font/local";
import SiteHeader from "@/components/SiteHeader";

// Pretendard(OFL) 한글 2350자 부분 집합 — 심사 PC에 폰트가 없어도 같은 모양으로 보이게
const pretendard = localFont({ src: "./fonts/PretendardSubset.woff2", weight: "45 920", variable: "--font-pretendard", display: "swap" });

export const metadata: Metadata = {
  title: "잡도리 — 취준 일정, 단단히 챙기다",
  description: "공고를 수락하면 전형 일정을 캘린더에 자동으로 만들고, 결과와 충돌까지 챙겨 주는 취준 일정관리 AI 에이전트",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${pretendard.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <DemoBanner />
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
