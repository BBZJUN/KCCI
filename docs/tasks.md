# 작업 목록 (마감 11/23 월 17:00)

담당: 강재준(PM·AI/백엔드) · 김세헌(웹·확장) · 이영은(데이터·평가·UX)
상태: [ ] 할 일 · [~] 진행 · [x] 완료

## 11/20(금) — 뼈대
- [x] Next.js 16 + 스키마 + 도구 2·3·4·5 골격, 단위 테스트 8개, API 3개
- [x] Supabase 스키마(RLS), 크롬 확장 골격, 평가셋 양식
- [x] (강재준) Gemini 무료 키 발급 → `.env.local` 세팅 (EXTRACT=gemini-3.5-flash-lite, REASON=gemini-3.8-flash)
- [x] 소개서 수정: 04 구조도·기술 스택·별첨의 'OpenAI Responses API' → Google Gemini API(OpenAI 호환). `docs/proposal.pdf` 갱신
- [ ] (강재준) Supabase 프로젝트 생성 → `supabase/migrations/0001_init.sql` 적용

## 11/21(토) — P0 기능
- [x] (김세헌) 월간 캘린더 `/calendar`: 기업 색·선 스타일 3종·현재 전형 테두리·충돌 배지·충돌 경고 바·일정 상세(근거, 확정/정리 버튼)
- [x] (김세헌) 화면 ② 전형 일정 확인 → [N개 일정 캘린더에 추가] (키 없을 땐 '예시 결과로 화면 보기')
- [~] (강재준) 저장소 교체: 서버 쪽(`src/lib/remote.ts`, 행↔CalendarItem 변환 + 테스트) 완료. 남은 것: Supabase 로그인 UI 붙이고 `store.ts`가 로그인 시 API로 동기화
- [x] (강재준) `POST /api/applications`, `GET /api/calendar` (사용자 토큰으로 RLS 적용, 키 없으면 501)
- [x] (강재준) `posting_cache` 공유 캐시 적용 (`src/lib/agent/cache.ts`, Supabase 없으면 메모리)
- [x] (강재준) 화면 ③ `/notices` 안내 반영: 판독 → 변경 제안(점선→실선 / 새 일정 / 불합격 시 이후 일정 정리) → 승인 시 적용. 예시 안내 3종으로 키 없이 시연 가능
- [x] (이영은) 가상 공고 30건(141단계) + 정답, 안내 메일 20건 + 정답, 충돌 시나리오 10건 (`web/scripts/gen-eval.ts`)
- [x] (이영은) 개인·자격증 일정 추가·삭제 UI (`AddEventForm`)
- [ ] (이영은) Q-net 시험일정 API 연동 — `DATA_GO_KR_SERVICE_KEY` 발급 후

## 11/22(일) — P1 + 측정
- [x] (강재준) 화면 ① `/recommend`: `rankJobs`(직무·지역·자격·일정 여유 점수, 충돌 경고) + 'AI로 이유 다듬기'(`/api/recommend/explain`, REASON 모델). 수락 → 화면 ②로 (공유 캐시 결과)
- [ ] (이영은) 추천 후보를 가상 공고 → 잡알리오 API 실데이터로 교체 (`src/lib/postings.ts`)
- [x] (강재준) 충돌 조정 문구 제안 (`/api/conflicts/suggest`, 대상은 코드 규칙, 키 없으면 기본 문구)
- [x] (김세헌) 확장: 웹 주소 설정 + '웹 캘린더에서 확인하고 담기' → `/import` → 화면 ②
- [x] (이영은) 측정 → 소개서 08 반영: 추출 141/141(개선 전 68.8%), 메일 20/20(개선 전 95%), 충돌 10/10, 분석 평균 1.6초
- [x] 시연 데이터 시드 (`src/lib/demo.ts`, 캘린더 '시연 데이터 불러오기')

## 11/23(월) — 제출
- [ ] Vercel 배포 (`docs/deploy.md`). 확장은 `*.vercel.app` 기본 허용 + 설정에서 주소 입력
- [ ] 3분 시연 영상 녹화
- [x] 소개서 07 실제 화면 캡처 3장·저장소 링크, 08 실측값 채우고 PDF 재출력 (배포 URL은 배포 후 추가)
- [x] AI 활용내역 최종본 `docs/ai-usage.md` (모델명 칸만 키 세팅 후 채우기)
- [ ] 제출 링크 업로드 + korcham.careerfair@gmail.com 메일 발송 (제목: `[싸피]_잡도리_AI 해커톤_20261123 / 과제제출`)

## 배포 준비 (2026-11-22)
- [x] AI 예비 경로: 키 없음·오류·한도·혼잡이면 시연 결과 → 규칙 추출·판독 (`src/lib/agent/fallback.ts`, 테스트 포함). 웹 요청은 15초 제한
- [x] IP당 분당 12회 제한 (`src/lib/rateLimit.ts`), 초과 시 예비 경로
- [x] 첫 방문 '시연 데이터로 시작하기' 안내
- [x] Vercel 배포 https://kcci-beta.vercel.app
- [x] 평가셋 보강: 비정형 공고 10건(41단계) — 규칙 0/41 vs AI 41/41, 소개서 03·08 반영

## 고도화 (2026-11-22)
- [x] 캡처 이미지 판독 (`transcribeCapture`, 시연용 캡처 `public/samples/notice-sms.png`)
- [x] 안내 반영 에이전트 + 실행 기록 화면 (`/api/agent/notice`, `noticeAgent.ts`)
- [x] 캘린더 .ics 내보내기 (`src/lib/ics.ts`)

## 본선 준비 (2026-11-30 ~)
- [x] 예비 AI 공급자 자동 전환 + 1분 차단, `/api/health`, 화면 AI 연결 상태
- [x] AI 비서 (도구 호출 에이전트, `/api/assistant`) + 규칙 예비 비서
- [x] 면접 준비 플랜 (`plan_interview_prep` → 빈 날에 준비 일정 제안, 일정 상세 버튼)
- [x] 일정 직접 수정 → 수정 기록으로 다음 공고 추정 간격 보정 (`lib/learn.ts`)
- [x] 폰 화면 날짜별 목록 보기 (`lib/agenda.ts`, 좁은 화면 기본값)
- [x] 오늘의 브리핑 (`/api/briefing`, 코드가 사실 추출 → AI 3줄, 날짜·시각 검증 실패 시 규칙 요약)
- [x] 디자인·디테일 점검: 공통 상단 바, 카드형 패널, Pretendard 내장, 폰 가로 넘침 수정, 404, 조사 처리, 추천 주의 문구 유지, 상위 모델 느림 차단
- [ ] 시연 영상 갱신 (12/3 18:00)
- [ ] 본선 발표자료 Google Slides (12/6 18:00)
