# 잡도리 — 취준 일정, 단단히 챙기다

> **Job + 도리** · 2026 대한민국 청년 CAREER FAIR AI 해커톤 본선 진출작 · 팀 싸피

공고를 수락하면 **AI 에이전트**가 서류 마감부터 최종 발표까지 전형 일정을 캘린더에 만들어 줍니다.
합격 메일이나 문자 캡처를 넘기면 다음 전형을 확정하고, 면접·자격증 시험·알바·약속이 겹치기 전에 알려 주며, 면접 준비 시간까지 잡아 줍니다.

| 바로 해보기 | 소개서 | AI 활용내역 | 개발 설명 | 시연 영상 |
|---|---|---|---|---|
| **[kcci-beta.vercel.app](https://kcci-beta.vercel.app)** (로그인 없음) | [`docs/proposal.pdf`](docs/proposal.pdf) | [`docs/ai-usage.txt`](docs/ai-usage.txt) | [아래 개발 설명](#개발-설명) | _업로드 후 링크_ |

![내 캘린더](docs/images/calendar.jpg)

---

## 왜 만들었나

취준생은 보통 5~10곳에 동시에 지원합니다. 지원할 때마다 서류 마감, AI 역량검사, 코딩테스트, 필기, 1·2차 면접, 발표일이 생기는데, 이 일정은 공고문·메일·문자에 흩어져 있고 대부분 **"추후 안내"** 입니다.
그래서 면접이 친구 약속이나 자격증 시험과 겹친 걸 전날에야 알게 됩니다. 잡도리는 이 일을 에이전트에게 맡깁니다.

## 주요 기능

| 기능 | 하는 일 |
|---|---|
| **공고 담기** | 공고 원문(또는 크롬 확장으로 지금 보는 공고)을 넣으면 AI가 전형 단계·날짜·원문 근거를 뽑고, 날짜가 없는 단계는 추정해 둡니다 |
| **확정·범위·추정을 선으로** | 확정은 실선과 시각, 범위는 점선, 규칙 추정은 점점선과 "시간 미정" |
| **안내 반영 에이전트** | 합격 메일·문자 캡처를 읽어 다음 전형을 확정하고, 반영하면 새로 겹치는 일정과 조정 문구까지 준비. 반영은 승인할 때만 |
| **AI 비서** | "현대차 면접 준비 일정 잡아줘"처럼 말하면 AI가 쓸 도구를 직접 골라 빈 날에 준비 일정을 제안 |
| **오늘의 브리핑** | 오늘·이번 주·겹침을 캘린더 맨 위에 3줄로. AI 문장에 없는 날짜가 섞이면 버리고 규칙 요약으로 |
| **직접 고치기 → 학습** | AI가 잡은 날짜가 틀리면 고치고, 고친 간격으로 다음 공고의 추정을 보정 |
| **맞춤 공고 추천** | 관심 직무·지역·자격과 캘린더 여유로 추천하고, 내 일정과 겹칠 공고는 미리 경고 |
| **폰 · 내보내기** | 좁은 화면은 날짜별 목록(D-day)으로, `.ics`로 Google·iPhone 캘린더에 가져오기 |

---

## 시연 순서

처음 열면 시연 인물 **홍길동**(가상)의 12월 일정이 들어 있습니다. 지원 5곳(토스뱅크·현대자동차·삼성전자·SK하이닉스·LG CNS), 정보처리기사·ADsP, 카페 알바·스터디·가족 모임·고등학교 친구 술약속·동아리 송년회가 있고, 기준일은 2026-12-07입니다. 기업명은 예시이며 공고·일정은 모두 가상입니다.

| # | 화면 | 해볼 것 | 보이는 것 |
|---|---|---|---|
| 1 | **캘린더** | 맨 위 브리핑, 일정 누르기 | AI 3줄 요약, 확정·범위·추정 선, 일정마다 원문 근거 |
| 2 | **캘린더** | '다음 달' → 'LG CNS 1차면접'(추정) → '날짜·시각 직접 고치기' → 2027-01-04 | 확정(실선)으로 바뀌고 근거에 '사용자 수정'이 남음 |
| 3 | **공고 담기** | 들어 있는 신한은행 공고로 '수락하고 전형 일정 만들기' → '캘린더에 추가' | 전형 5단계와 원문 근거, 미정인 1차 면접은 "내 수정 기록 1건으로 보정" |
| 4 | **안내 반영** | 예시 '토스뱅크 서류 합격' → '에이전트에게 맡기기' → 승인 | 실행 기록, 12/18 18:00 면접 확정 시 19:00 술약속과 겹침, 약속 옮기기 메시지 |
| 5 | **안내 반영** | '캡처 올리기' → 예시 'SK하이닉스 면접 문자' → 승인 | 캡처에서 글자를 옮기며 이름·연락처 가림, 12/22 10:00 확정 |
| 6 | **캘린더** | 'AI 비서에게 말하기' → "현대차 면접 준비 일정 잡아줘" → 추가 | 도구 2개 사용 기록, 면접 전 빈 날 3일에 준비 일정 |
| 7 | **폰** | 같은 주소를 폰으로 열기 | 날짜별 목록(D-day · 시각 · 선 모양) |

다시 처음부터 하려면 캘린더의 **'↺ 시연 처음 상태로'** 를 누르면 됩니다.

<table>
<tr>
<td width="50%"><img src="docs/images/learn.jpg" alt="직접 고치기와 추정 보정"><br><sub>② ③ 틀린 추정을 고치면 다음 공고의 추정에 반영</sub></td>
<td width="50%"><img src="docs/images/agent.jpg" alt="안내 반영 에이전트 실행 기록"><br><sub>④ 안내 반영 에이전트: 실행 기록 → 겹침 → 조정 메시지 → 승인</sub></td>
</tr>
<tr>
<td><img src="docs/images/capture.jpg" alt="문자 캡처 판독"><br><sub>⑤ 문자 캡처 판독: 이름·연락처 가림 → 면접 확정 제안</sub></td>
<td><img src="docs/images/assistant.jpg" alt="AI 비서"><br><sub>⑥ AI 비서: 도구를 골라 면접 준비 일정 제안</sub></td>
</tr>
<tr>
<td><img src="docs/images/recommend.jpg" alt="맞춤 공고 추천"><br><sub>맞춤 공고 추천과 일정 겹침 경고</sub></td>
<td align="center"><img src="docs/images/mobile.jpg" alt="폰 화면" width="70%"><br><sub>⑦ 폰에서는 날짜별 목록</sub></td>
</tr>
</table>

---

## 에이전트 구조

**AI는 읽고 문장을 쓰고, 판단은 코드가, 확정은 사용자가 합니다.**

- **AI (Gemini)**: 공고·안내·캡처에서 전형·날짜·근거 추출, 쓸 도구 고르기(함수 호출), 조정 문구·브리핑·추천 이유 문장
- **코드**: 미정 일정 추정, 충돌·빈 날 판단, 조정 대상 선정, AI 문장의 날짜·시각 검증, 수정 기록으로 간격 보정, 개인정보 가림
- **사용자**: 모든 변경은 제안 → 승인. 에이전트와 AI 비서에는 기존 일정을 지우거나 옮기는 도구가 없습니다

안내 하나를 받으면 에이전트가 도구를 차례로 호출하고, 단계마다 **누가(AI·코드·예비) 했는지와 걸린 시간**을 화면에 남깁니다.

```mermaid
flowchart LR
  U([안내 메일·문자 캡처]) --> T[transcribe_capture<br/>AI · 이름·연락처 가림]
  T --> R[read_notice<br/>AI · 합격 여부·다음 전형]
  U -. 글 붙여넣기 .-> R
  R --> P[plan_changes<br/>코드 · 확정/추가/정리]
  P --> D[detect_conflict<br/>코드 · 반영 후 새 충돌]
  D --> S[suggest_adjustment<br/>대상=코드, 문구=AI]
  S --> A{{사용자 승인}}
  A -->|승인| C[(캘린더)]
```

### 결과를 믿을 수 있게
- **원문 근거**: 모든 날짜에 근거 문장을 붙입니다. 근거가 원문에 없으면 '근거 확인 필요', 사용자가 고친 일정은 '사용자 수정'과 원래 근거를 함께 남깁니다.
- **AI 문장 검증**: 브리핑처럼 AI가 쓴 문장에 사실 목록에 없는 날짜·시각이 있으면 버리고 규칙 요약을 씁니다. 추천 이유를 AI로 다듬어도 겹침 경고는 규칙 문구 그대로 둡니다.
- **개인정보**: AI에 보내기 전에 이름·이메일·전화번호를 가립니다. 안내 원문과 캡처 이미지는 저장하지 않습니다.
- **AI가 안 될 때**: 예비 공급자로 넘어가고, 그래도 안 되면 미리 분석한 시연 결과나 규칙 처리로 응답합니다. 화면에 어떤 경로로 처리했는지 표시하고, 상단 바에서 AI 연결 상태를 볼 수 있습니다.
- **비용**: 같은 공고는 원문 해시로 한 번만 분석하고(공유 캐시), 브리핑은 같은 내용이면 서버 캐시를 씁니다. IP당 분당 12회로 요청을 제한합니다. 민간 플랫폼은 크롤링하지 않고, 사용자가 연 페이지만 크롬 확장으로 읽습니다.

---

## 기술 스택

| 영역 | 사용 |
|---|---|
| 웹 | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Pretendard |
| AI | Google Gemini API (OpenAI 호환 엔드포인트) — `gemini-3.5-flash-lite`(추출·판독·비서), `gemini-3.8-flash`(문장 생성, 8초 안에 답하지 않으면 Flash-Lite) |
| 구조화 출력·도구 | OpenAI SDK `chat.completions.parse` + Zod 스키마, 함수 호출(AI 비서), 이미지 입력(캡처). 공급자는 `LLM_BASE_URL`로 교체: Gemini·Groq·OpenAI |
| 저장 | 브라우저 저장소 (MVP). Supabase 스키마·RLS·서버 API는 구현해 둠 |
| 확장 | Chrome Extension MV3 (빌드 없는 JS) |
| 테스트·배포 | Vitest, Playwright (화면 점검·시연 영상), Vercel |

---

## 개발 설명

### 전체 구조

```mermaid
flowchart LR
  subgraph Client["브라우저"]
    UI["Next.js 화면<br/>공고 담기 · 캘린더 · 안내 반영 · 추천"]
    LS[("브라우저 저장소<br/>일정·프로필")]
    UI <--> LS
  end
  EXT["크롬 확장<br/>열린 공고 페이지 읽기"] -->|"공고 원문 전달"| UI
  UI -->|fetch| API
  subgraph Server["Vercel · Route Handlers"]
    API["Agent API<br/>/api/postings/parse<br/>/api/agent/notice<br/>/api/assistant<br/>/api/briefing<br/>/api/conflicts/suggest<br/>/api/recommend/explain"]
    TOOLS["도구 (코드)<br/>estimateSchedule · normalizeStages<br/>planNoticeChanges · detectConflict<br/>assistantTools · briefing · learn<br/>pickTarget · rankJobs"]
    LLM["structured() · chatTurn()<br/>Zod 검증 · 시간 제한 · 예비 공급자"]
    FB["예비 경로<br/>시연 결과 · 규칙 추출"]
    CACHE[("공유 캐시<br/>메모리 / Supabase")]
    API --> TOOLS
    API --> LLM
    API --> FB
    API <--> CACHE
  end
  LLM -->|"OpenAI 호환 API"| G["Google Gemini<br/>Flash-Lite · Flash"]
```

- 화면과 API를 Next.js 앱 하나에 두고 Vercel에 배포합니다. 로그인 없이 바로 써 볼 수 있도록 MVP는 일정을 브라우저 저장소에 둡니다.
- AI 호출은 `src/lib/agent/llm.ts`의 `structured()`(구조화 출력)와 `chatTurn()`(AI 비서 함수 호출)으로만 합니다. 공급자와 모델은 환경변수(`LLM_BASE_URL`, `LLM_MODEL_*`)로 바꿉니다.
- AI가 답하지 못하면(키 없음, 한도, 시간 초과) 같은 API가 예비 경로로 응답하고, 응답에 `mode`(ai · cache · demo · rule)를 붙여 화면에 출처를 표시합니다.

### 요청 흐름

**공고 → 전형 일정** (`POST /api/postings/parse`)
1. 원문을 정규화한 뒤 sha256을 구해 공유 캐시를 찾습니다. 있으면 AI를 다시 부르지 않습니다.
2. `parsePosting`: Gemini가 `PostingExtraction`(회사, 공고명, 단계별 유형·날짜 종류·시작/끝·시각·근거 문장)을 구조화 출력으로 돌려줍니다.
3. `normalizeStages`(코드): 서비스 규칙을 적용합니다. 접수 기간은 마감일 하루로, 'N월 중'은 그 달 전체로, 날짜가 둘 다 적힌 기간은 확정으로 정리합니다.
4. `estimateSchedule`(코드): 날짜가 없는 단계를 앞 단계 날짜와 기본 간격(`DEFAULT_GAP`)으로 추정하고 신뢰도(high · mid · low)를 붙입니다. 근거가 원문에 없으면 `evidence_missing`으로 표시합니다.
5. 사용자가 화면에서 확인하고 '캘린더에 추가'를 누를 때만 저장합니다.

**안내 → 캘린더 반영** (`POST /api/agent/notice`)

| 순서 | 도구 | 담당 | 출력 |
|---|---|---|---|
| 1 | `transcribe_capture` | AI (이미지) | 캡처 속 안내 글, 이름·연락처는 가림 → `maskPII`로 한 번 더 |
| 2 | `read_notice` | AI | 합격·불합격·일정 안내, 다음 전형 유형·날짜·시각·방식, 근거 |
| 3 | `plan_changes` | 코드 | 확정(점선→실선) · 추가 · 이후 일정 정리 변경안 |
| 4 | `detect_conflict` | 코드 | 변경안을 적용해 보았을 때 새로 생기는 충돌 |
| 5 | `suggest_adjustment` | 코드 + AI | 옮길 일정 선정(코드), 채용담당자 문의 문구(AI) 또는 약속 조정 기본 문구 |
| 6 | `await_approval` | 사용자 | 승인하면 브라우저 저장소에 반영 |

단계마다 담당·소요 시간·요약을 `trace`로 돌려주고, 화면의 '에이전트 실행 기록'에 그대로 보여 줍니다.

**말로 부탁하기 — AI 비서** (`POST /api/assistant`)

캘린더 화면의 'AI 비서에게 말하기'에서 "현대차 면접 준비 일정 잡아줘", "다음 주에 비는 날 알려줘", "12/18에 겹치는 거 어떻게 해?"처럼 말하면, 모델이 **어떤 도구를 쓸지 직접 고릅니다**(function calling, 최대 6턴).

| 도구 | 하는 일 (전부 코드) |
|---|---|
| `list_events` | 기간 안의 일정, 확정/예상/추정, 시각·요일 |
| `find_free_days` | 면접·시험·알바·약속이 없는 날 |
| `check_conflicts` | 날짜에 걸린 충돌 |
| `plan_interview_prep` | 대상 면접, 면접 1~7일 전 빈 날, 전형별 기본 준비 항목 |
| `propose_events` | 새 일정 **제안** (날짜 검증·겹침 경고). 캘린더에는 사용자가 골라 승인할 때만 추가 |

날짜 계산과 빈 날·충돌 판단은 도구(코드)가 하고, 모델은 도구 선택과 설명만 합니다. 기존 일정을 지우거나 옮기는 도구는 일부러 두지 않았습니다. AI를 못 쓰면 같은 도구를 규칙으로 호출하는 예비 비서가 답합니다. 일정 상세의 '이 면접 준비 일정 AI에게 맡기기' 버튼도 같은 비서를 부릅니다.

**틀린 일정 고치기 → 다음 추정에 반영** (화면에서, AI 없음)

AI나 규칙이 잡은 날짜·시각이 실제와 다르면 일정 상세의 '날짜·시각 직접 고치기'로 고칩니다. 고친 일정은 확정(실선)이 되고 근거에 `사용자 수정: 12/21 → 12/22 14:00 · 원래 근거 “…”`가 남습니다. 같은 공고의 뒤 추정 일정도 같은 날수만큼 옮길지 고를 수 있습니다. 이때 '직전 단계 → 고친 날짜' 간격을 단계 유형별로 기록해, 다음에 담는 공고의 미정 단계는 기본 간격 대신 이 기록으로 추정합니다(같은 기업 기록 우선, "내 수정 기록 n건으로 보정" 표시).

**오늘의 브리핑** (`POST /api/briefing`)

캘린더 맨 위 3줄 요약(오늘 / 이번 주·3일 안 마감 / 겹침). 사실은 코드가 뽑고, AI는 문장만 다듬습니다. AI 문장에 사실 목록에 없는 날짜·시각이 하나라도 있으면 버리고 규칙 요약을 보여줍니다. 규칙 요약을 먼저 띄우고 AI 요약이 오면 바꿔 끼워, 화면이 기다리지 않습니다.

**폰에서는 목록 보기**: 화면 폭이 좁으면 처음부터 날짜별 목록(D-day·시각·확정/범위/추정 선)으로 보여주고, 달력과 목록을 언제든 바꿀 수 있습니다.

### 코드 구조

| 위치 | 역할 |
|---|---|
| `web/src/lib/agent/llm.ts` | `structured()` — 구조화 출력(`chat.completions.parse` + Zod), 미지원 공급자는 JSON 모드로 대체, 이미지 입력, 웹 요청 시간 제한, REASON 모델이 8초 안에 답하지 않거나 실패하면 5분간 경량 모델만 사용 |
| `parsePosting.ts` · `normalizeStages.ts` · `estimateSchedule.ts` | 공고 추출 → 규칙 정리 → 미정 일정 추정 |
| `readNotice.ts` · `transcribeCapture.ts` · `pii.ts` · `evidence.ts` | 안내·캡처 판독, 개인정보 가림, 근거 확인 |
| `noticeAgent.ts` | 안내 반영 에이전트 (도구 순차 호출 + 실행 기록) |
| `detectConflict.ts` · `conflictAdvice.ts` · `suggestAdjustment.ts` | 충돌 판단(하루를 쓰는 일정만), 조정 대상 선정, 조정 문구 |
| `assistant.ts` · `assistantTools.ts` | AI 비서 (도구 호출 루프 + 규칙 예비 비서), 비서용 도구 |
| `web/src/lib/learn.ts` · `agenda.ts` · `briefing.ts` | 수정 기록 → 추정 간격 보정, 날짜별 목록, 브리핑 사실 추출·규칙 요약·AI 문장 검증 |
| `fallback.ts` · `cache.ts` | AI 예비 경로(시연 결과·규칙 추출·규칙 판독), 공유 캐시 |
| `web/src/lib/calendar.ts` · `notice.ts` · `recommend.ts` · `ics.ts` | 캘린더 모델·칩 표시, 변경안 계산, 추천 점수, `.ics` 내보내기 |
| `web/src/lib/store.ts` | 브라우저 저장소 (`useSyncExternalStore`), 첫 방문 시 시연 데이터 |
| `web/src/lib/remote.ts` · `supabase/migrations/` | Supabase 행 ↔ 캘린더 변환, 스키마 + RLS (로그인 연동용) |
| `web/src/app/` · `web/src/components/` | 화면: `/` 공고 담기 · `/calendar` · `/notices` 안내 반영 · `/recommend` · `/import`(확장 연결), 공통 상단 바 · 브리핑 · 목록 보기 · AI 비서 패널 |
| `extension/` | 크롬 확장 MV3 — 현재 탭 텍스트 → 분석 → 웹 캘린더에서 확인 후 담기 |
| `eval/` · `web/scripts/` | 가상 평가셋(공고 40 · 메일 20 · 충돌 10)과 측정·생성 스크립트 |

### API

| 메서드·경로 | 입력 | 출력 | AI |
|---|---|---|---|
| `POST /api/postings/parse` | 공고 원문, 기준일, 출처 URL | 추출 결과, 신뢰도 붙은 일정, `mode` | 추출 |
| `POST /api/agent/notice` | 안내 글 또는 캡처 이미지(data URL), 현재 일정 | 실행 기록, 판독, 변경안, 새 충돌과 조정 문구 | 캡처·판독·문구 |
| `POST /api/assistant` | 대화 기록, 현재 일정 | 답변, 일정 제안, 도구 실행 기록, `mode` | 도구 선택·답변 |
| `POST /api/briefing` | 현재 일정, 기준일 | 3줄 요약, `mode`(ai·rule), 뽑은 사실 | 문장만 (날짜·시각 검증) |
| `GET /api/health` | — | 공급자별 연결 상태 (키 미노출) | — |
| `POST /api/notices/read` | 안내 글 | 판독 결과 (단독 호출용) | 판독 |
| `POST /api/conflicts` · `/suggest` | 일정 목록 / 충돌 1건 | 충돌 목록 / 조정 대상·이유·문구 | 문구만 |
| `POST /api/recommend/explain` | 공고, 프로필, 규칙 근거 | 추천 이유 문장 | 문장만 |
| `POST /api/applications` · `GET /api/calendar` | 사용자 토큰 | Supabase 저장·조회 (키 없으면 501) | — |

### 데이터 모델

- **CalendarItem**: `id`, `groupId`(지원 건), `label`, `company`, `category`(지원·개인·자격증), `start`/`end`, `time`, `confidence`, `evidence`, `status`(예정·확정·완료·정리)
- **신뢰도와 선 스타일**: high = 실선·시각 표시, mid = 점선(범위), low = 점점선(규칙 추정)·"시간 미정"
- **Supabase**: `posting_cache`(원문 해시 → 추출 결과), `applications`, `stages`(근거 문장만 저장), `personal_events`, `notice_logs`(원문 없이 결과·근거만). 모든 사용자 테이블에 본인만 읽고 쓰는 RLS 정책이 걸려 있습니다.

### 설계 원칙
- **AI는 제안, 사용자가 확정**: 일정 추가·확정·삭제는 모두 사용자 승인 뒤에 반영합니다.
- **판단은 코드**: 충돌 여부, 조정 대상, 추천 점수, 미정 일정 추정은 코드가 정하고 테스트합니다. AI는 형식이 제각각인 글을 읽고 문장을 쓰는 일만 합니다.
- **구조화 출력**: LLM 출력은 Zod 스키마로 받습니다. strict 모드 호환을 위해 선택 값은 `optional` 대신 `nullable`로 둡니다.
- **근거와 개인정보**: 날짜마다 원문 근거를 저장하고, AI에 보내기 전 개인정보를 가리며, 안내 원문과 이미지는 저장하지 않습니다.
- **비용과 장애**: 공유 캐시로 같은 공고는 한 번만 분석하고, IP당 분당 12회로 요청을 제한합니다. 기본 공급자가 막히면 예비 공급자(`LLM_BACKUP_*`)로 넘어가고(실패한 공급자는 1분간 건너뜀), 그래도 안 되면 규칙 예비 경로로 응답해 화면이 멈추지 않습니다. 상단 바에서 AI 연결 상태를 볼 수 있습니다.
- **크롤링 금지**: 민간 채용 플랫폼은 긁어오지 않고, 사용자가 연 페이지만 확장으로 읽습니다.

### 테스트

```bash
cd web
npm test                   # Vitest 71개: 추정·정리 규칙, 수정 학습, 충돌 시나리오 10건, 에이전트, 브리핑 검증, 예비 경로, .ics, 캐시 해시
npm run lint && npm run build
npm run eval -- postings   # 정형 공고 30건 (키 필요)
npm run eval -- hard       # 비정형 공고 10건
npm run eval -- rule       # 같은 공고를 규칙 추출만으로 (비교 기준)
npm run eval -- notices    # 안내 메일 20건
```
화면 흐름은 Playwright로 키 없음 / 잘못된 키 / 정상 키 세 가지 조건에서 처음부터 끝까지 확인했습니다.

### 한계와 다음 단계
- 로그인을 붙여 브라우저 저장소 대신 Supabase로 동기화 (서버 API와 스키마는 구현됨)
- 잡알리오 공공기관 채용정보·Q-net 시험 일정 API 연동 (현재 시연은 가상 데이터)
- 충돌을 날짜 단위가 아니라 시각·이동 시간 단위로 판단
- 실제 공고와 사용자 수정 내역으로 평가셋을 늘려 정확도를 계속 측정 (수정 기록은 지금 브라우저에만 저장, 로그인 후 사용자 간 익명 집계 가능)

---

## 로컬 실행

```bash
cd web
cp .env.example .env.local   # 아래 값 입력
npm install
npm run dev                  # http://localhost:3000
```

```dotenv
LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai/
LLM_API_KEY=                 # aistudio.google.com 무료 키
LLM_MODEL_EXTRACT=gemini-3.5-flash-lite
LLM_MODEL_REASON=gemini-3.8-flash
```

키가 없어도 모든 화면이 동작합니다. 이때는 시연 데이터, 미리 분석한 결과, 규칙 추출, 기본 문구로 처리합니다.
배포 방법은 [`docs/deploy.md`](docs/deploy.md)에 있습니다 (Vercel Root Directory는 `web`).

**크롬 확장**: `chrome://extensions` → 개발자 모드 → '압축해제된 확장 프로그램 로드' → `extension/` 폴더 선택. 팝업의 '설정'에서 웹 주소를 바꿀 수 있습니다.
