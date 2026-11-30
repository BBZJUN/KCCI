import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <p className="text-5xl font-black text-accent">404</p>
      <h1 className="mt-3 text-xl font-bold">찾는 화면이 없어요</h1>
      <p className="mt-1 text-sm text-muted">주소가 바뀌었거나 잘못 입력됐을 수 있어요.</p>
      <Link href="/calendar" className="mt-6 rounded-lg bg-navy px-4 py-2 font-semibold text-white">내 캘린더로 가기</Link>
    </main>
  );
}
