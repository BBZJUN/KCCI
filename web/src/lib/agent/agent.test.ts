import { describe, expect, it } from "vitest";
import { estimateSchedule, addDays } from "./estimateSchedule";
import { detectConflicts } from "./detectConflict";
import { evidenceInSource } from "./evidence";
import { maskPII } from "./readNotice";
import type { ExtractedStage, CalendarEvent } from "../schemas";

const SRC = `접수기간: 11.20(금)~12.2(수) 17:00
AI역량검사: 12.7~12.8 (온라인)
서류전형 발표: 12월 중순 예정
면접 일정은 추후 개별 안내`;

const stages: ExtractedStage[] = [
  { stage_name: "서류 마감", stage_type: "document_deadline", kind: "fixed", start: "2026-12-02", end: null, time: "17:00", evidence: "접수기간: 11.20(금)~12.2(수) 17:00" },
  { stage_name: "AI역량검사", stage_type: "ai_assessment", kind: "fixed", start: "2026-12-07", end: "2026-12-08", time: null, evidence: "AI역량검사: 12.7~12.8 (온라인)" },
  { stage_name: "서류 발표", stage_type: "document_result", kind: "range", start: "2026-12-11", end: "2026-12-20", time: null, evidence: "서류전형 발표: 12월 중순 예정" },
  { stage_name: "1차 면접", stage_type: "interview_1", kind: "tbd", start: null, end: null, time: null, evidence: "면접 일정은 추후 개별 안내" },
];

describe("estimateSchedule", () => {
  const plan = estimateSchedule(stages, SRC);
  it("확정·범위·추정 신뢰도를 실선/점선/점점선 기준으로 매긴다", () => {
    expect(plan.map((p) => p.confidence)).toEqual(["high", "high", "mid", "low"]);
    expect(plan[3].basis).toBe("rule");
  });
  it("미정 단계는 앞 단계 종료일 + 기본 간격으로 추정한다", () => {
    expect(plan[3].start).toBe(addDays("2026-12-20", 5));
    expect(plan[3].end).toBe(addDays("2026-12-20", 10));
  });
  it("원문에 없는 근거는 evidence_missing으로 표시하고 신뢰도를 낮춘다", () => {
    const fake = [{ ...stages[0], evidence: "서류 마감은 12월 2일입니다" }];
    const p = estimateSchedule(fake, SRC)[0];
    expect(p.evidence_missing).toBe(true);
    expect(p.confidence).toBe("mid");
  });
});

describe("detectConflicts", () => {
  const ev = (id: string, title: string, d: string, confidence: CalendarEvent["confidence"], category: CalendarEvent["category"] = "application"): CalendarEvent =>
    ({ id, title, category, start: d, end: d, confidence });
  it("확정 면접과 추정 면접이 겹치면 soft 충돌", () => {
    const c = detectConflicts([ev("1", "현대자동차 1차 면접", "2026-12-17", "high"), ev("2", "신한은행 1차 면접", "2026-12-17", "low")]);
    expect(c).toHaveLength(1);
    expect(c[0].severity).toBe("soft");
  });
  it("확정 면접과 자격증 시험이 겹치면 hard 충돌", () => {
    const c = detectConflicts([ev("1", "토스뱅크 1차 면접", "2026-12-18", "high"), ev("2", "자격증 시험", "2026-12-18", "high", "certificate")]);
    expect(c[0].severity).toBe("hard");
  });
  it("서류 마감처럼 하루를 점유하지 않는 일정은 충돌로 보지 않는다", () => {
    expect(detectConflicts([ev("1", "삼성전자 서류 마감", "2026-12-03", "high"), ev("2", "가족 모임", "2026-12-03", "high", "personal")])).toHaveLength(0);
  });
});

describe("guards", () => {
  it("근거 확인은 공백·구두점 차이를 무시한다", () => {
    expect(evidenceInSource("AI역량검사 : 12.7 ~ 12.8 ( 온라인 )", SRC)).toBe(true);
  });
  it("LLM 전달 전 개인정보를 마스킹한다", () => {
    const m = maskPII("강재준님, 문의는 010-1234-5678 또는 hr@example.com");
    expect(m).not.toMatch(/010-1234-5678|hr@example\.com|강재준/);
  });
});

import { memoryCache, normalizePosting, postingHash } from "./cache";

describe("posting_cache 해시", () => {
  it("공백·줄바꿈·전각 공백 차이는 같은 공고로 본다", () => {
    const a = "  접수기간: 11.20~12.2\r\n\r\n면접　추후 안내 ";
    const b = "접수기간: 11.20~12.2\n면접 추후 안내";
    expect(normalizePosting(a)).toBe(normalizePosting(b));
    expect(postingHash(a)).toBe(postingHash(b));
  });
  it("글자가 다르면 다른 공고로 본다", () => {
    expect(postingHash("접수기간: 11.20~12.2")).not.toBe(postingHash("접수기간: 11.20~12.3"));
  });
  it("메모리 캐시는 저장한 결과를 그대로 돌려준다", async () => {
    const c = memoryCache();
    const h = postingHash(SRC);
    expect(await c.get(h)).toBeNull();
    await c.set(h, { extraction: { company: "가상", title: "t", stages }, model: "m", createdAt: "2026-11-20" });
    expect((await c.get(h))?.extraction.stages).toHaveLength(4);
  });
});

import { pickTarget, templateAdvice } from "./conflictAdvice";

describe("충돌 조정 대상 (코드 규칙)", () => {
  const ev = (id: string, category: CalendarEvent["category"], confidence: CalendarEvent["confidence"], start = "2026-12-17"): CalendarEvent => ({ id, title: `${id} 1차 면접`, category, start, end: start, confidence });
  it("추정 일정 쪽을 조정 대상으로 고른다", () => {
    expect(pickTarget({ a: ev("현대", "application", "high"), b: ev("신한", "application", "low") }).target.id).toBe("신한");
  });
  it("신뢰도가 같으면 개인 일정을 옮긴다", () => {
    expect(pickTarget({ a: ev("알바", "personal", "high"), b: ev("토스", "application", "high") }).target.id).toBe("알바");
  });
  it("템플릿 문구는 다른 기업명을 드러내지 않는다", () => {
    const adv = templateAdvice({ a: ev("현대차", "application", "high"), b: ev("신한", "application", "low"), overlapStart: "2026-12-17" });
    expect(adv.target_id).toBe("신한");
    expect(adv.message).not.toContain("현대차");
    expect(adv.message).toContain("12월 17일");
  });
});

import { normalizeStages } from "./normalizeStages";

describe("추출 결과 정리 규칙", () => {
  const st = (p: Partial<ExtractedStage>): ExtractedStage => ({ stage_name: "s", stage_type: "other", kind: "range", start: null, end: null, time: null, evidence: "", ...p });
  it("서류 접수 기간은 마감일 하루(확정)로 올린다", () => {
    const [s] = normalizeStages([st({ stage_type: "document_deadline", start: "2026-11-20", end: "2026-12-02", evidence: "접수기간: 11.20(금)~12.2(수) 17:00" })]);
    expect([s.kind, s.start, s.end]).toEqual(["fixed", "2026-12-02", "2026-12-02"]);
  });
  it("'1월 중'은 그 달 전체, '1월 중순'은 그대로", () => {
    expect(normalizeStages([st({ start: "2027-01-11", end: "2027-01-20", evidence: "최종 합격자 발표: 1월 중" })])[0]).toMatchObject({ start: "2027-01-01", end: "2027-01-31" });
    expect(normalizeStages([st({ start: "2027-01-11", end: "2027-01-20", evidence: "최종 발표: 1월 중순 예정" })])[0]).toMatchObject({ start: "2027-01-11", end: "2027-01-20" });
  });
  it("날짜가 둘 다 적힌 기간은 확정, '12월 중순'은 범위 유지", () => {
    expect(normalizeStages([st({ start: "2026-12-07", end: "2026-12-08", evidence: "AI역량검사: 12.7(월) ~ 12.8(화)" })])[0].kind).toBe("fixed");
    expect(normalizeStages([st({ start: "2026-12-22", end: "2026-12-23", evidence: "1차 면접: 12월 22일 ~ 12월 23일" })])[0].kind).toBe("fixed");
    expect(normalizeStages([st({ start: "2026-12-11", end: "2026-12-20", evidence: "서류전형 발표: 12월 중순 예정" })])[0].kind).toBe("range");
  });
});

import { knownPosting, ruleExtract, ruleNotice, timeIn } from "./fallback";
import { SAMPLE_POSTING_TEXT } from "../demo";
import { POSTINGS } from "../postings";

describe("AI 예비 경로 (키 없음·한도·혼잡)", () => {
  it("시연용 공고는 미리 분석한 결과를 쓴다", () => {
    expect(knownPosting(SAMPLE_POSTING_TEXT)?.company).toBe("신한은행");
    expect(knownPosting(POSTINGS[2].text + "\n\n")?.company).toBe(POSTINGS[2].extraction.company);
    expect(knownPosting("[가상] 다른 공고\n서류 접수: 12.1~12.5")).toBeNull();
  });
  it("규칙 추출: 접수 마감·확정·범위·미정을 구분한다", () => {
    const ex = ruleExtract("[가상은행] IT 신입\n■ 서류 접수: 11.20(금) ~ 12.2(수) 17:00까지\n■ AI역량검사: 12.7~12.8\n■ 1차 면접: 12월 중순\n■ 최종 발표: 추후 안내", "2026-11-20");
    expect(ex.company).toBe("가상은행");
    expect(ex.stages.map((s) => [s.stage_type, s.kind, s.start, s.end])).toEqual([
      ["document_deadline", "fixed", "2026-12-02", "2026-12-02"],
      ["ai_assessment", "fixed", "2026-12-07", "2026-12-08"],
      ["interview_1", "range", "2026-12-11", "2026-12-20"],
      ["final_result", "tbd", null, null],
    ]);
    expect(ex.stages[0].time).toBe("17:00");
  });
  it("규칙 추출: 해가 바뀌는 날짜는 다음 해로", () => {
    expect(ruleExtract("[가상] 공고\n면접: 1월 6일", "2026-11-20").stages[0].start).toBe("2027-01-06");
  });
  it("규칙 판독: 합격·불합격·다음 전형 날짜와 시각", () => {
    const pass = ruleNotice("[가상] 서류 합격 안내\n1차 면접은 12월 18일(금) 오후 2시, 화상으로 진행됩니다.", "2026-12-14");
    expect([pass.result, pass.next_stage?.stage_type, pass.next_stage?.date, pass.next_stage?.time, pass.next_stage?.mode]).toEqual(["pass", "interview_1", "2026-12-18", "14:00", "화상"]);
    expect(ruleNotice("[가상] 결과 안내\n아쉽게도 이번에는 함께하지 못하게 되었습니다.", "2026-12-14")).toMatchObject({ result: "fail", next_stage: null });
    expect(timeIn("오전 9시 30분")).toBe("09:30");
  });
});

import { readFileSync as readFileSync2 } from "node:fs";
import { join as join2 } from "node:path";
import { runNoticeAgent } from "./noticeAgent";
import { DEMO_ITEMS as SEEDED, SAMPLE_NOTICES as NOTICES } from "../demo";

describe("안내 반영 에이전트 (AI 없이 예비 경로)", () => {
  it("토스 합격 메일 → 12/18 면접 확정 → 친구 술약속과 새 충돌 → 약속 조정 문구", async () => {
    const r = await runNoticeAgent({ text: NOTICES[0].text, items: SEEDED, today: "2026-12-07", useAI: false });
    expect(r.trace.map((s) => s.tool)).toEqual(["read_notice", "plan_changes", "detect_conflict", "suggest_adjustment", "await_approval"]);
    expect(r.plan.changes[0]).toMatchObject({ type: "confirm", after: { start: "2026-12-18", time: "18:00", confidence: "high" } });
    expect(r.conflicts).toHaveLength(1);
    expect(r.conflicts[0].conflict.severity).toBe("hard");
    const target = r.conflicts[0].advice.target_id;
    expect(SEEDED.find((i) => i.id === target)?.label).toContain("술약속");
  });
  it("시연용 캡처는 AI 없이도 미리 옮긴 글로 판독한다", async () => {
    const png = readFileSync2(join2(__dirname, "../../../public/samples/notice-sms.png"));
    const r = await runNoticeAgent({ image: "data:image/png;base64," + png.toString("base64"), items: SEEDED, today: "2026-12-07", useAI: false });
    expect(r.trace[0]).toMatchObject({ tool: "transcribe_capture", by: "예비" });
    expect(r.transcript).not.toContain("홍길동");
    expect(r.reading.next_stage).toMatchObject({ date: "2026-12-22", time: "10:00" });
  });
});

import { freeDays, prepDays, findInterview, makeProposal, proposalToItem } from "./assistantTools";
import { ruleAssistant } from "./assistant";
import { findConflicts as findConflicts2 } from "../calendar";

describe("AI 비서 도구 (코드)", () => {
  const T = "2026-12-07";
  it("빈 날: 면접·시험·알바·약속이 있는 날은 빠지고, 발표·준비 일정은 하루를 막지 않는다", () => {
    const days = freeDays(SEEDED, "2026-12-07", "2026-12-13", T).map((d) => d.date);
    expect(days).toEqual(["2026-12-07", "2026-12-08"]);
  });
  it("면접 준비 날: 현대차 12/17 면접 전 1~7일 중 빈 날을 가까운 순 3개 → 날짜순", () => {
    const iv = findInterview(SEEDED, T, "현대차")!;
    expect(iv.label).toBe("현대차 1차면접");
    expect(prepDays(SEEDED, iv, T)).toEqual(["2026-12-14", "2026-12-15", "2026-12-16"]);
  });
  it("제안 검증: 지난 날짜·형식 오류는 거절, 준비 일정은 같은 날 일정만 경고", () => {
    expect(makeProposal(SEEDED, T, { title: "x", date: "2026-12-01" }, 0)).toEqual({ error: "지난 날짜: 2026-12-01" });
    expect(makeProposal(SEEDED, T, { title: "x", date: "12/20" }, 0)).toHaveProperty("error");
    const p = makeProposal(SEEDED, T, { title: "토스 면접 준비 · 기술 질문", date: "2026-12-11", time: "20:00", for_interview_id: "t3" }, 0);
    expect("error" in p).toBe(false);
    if (!("error" in p)) {
      expect(p.warnings).toEqual(["같은 날 토스 코딩테스트"]);
      // 승인해 추가해도 준비 일정은 충돌을 만들지 않는다
      expect(findConflicts2([...SEEDED, proposalToItem(p, "s")]).length).toBe(findConflicts2(SEEDED).length);
    }
  });
  it("예비 비서: 면접 준비 요청 → 준비 일정 3건 제안, 겹침 질문 → 충돌 설명", () => {
    const r = ruleAssistant("현대차 면접 준비 일정 잡아줘", SEEDED, T);
    expect(r.proposals.map((p) => p.date)).toEqual(["2026-12-14", "2026-12-15", "2026-12-16"]);
    expect(r.trace.map((t) => t.tool)).toEqual(["plan_interview_prep", "propose_events"]);
    expect(ruleAssistant("12/18에 겹치는 거 어떻게 해?", SEEDED, T).reply).toContain("고등학교 친구들 술약속");
    expect(ruleAssistant("다음 주에 비는 날 알려줘", SEEDED, T).reply).toContain("12/14(월)");
  });
});

// ── 일정 직접 수정 → 추정 간격 학습 · 목록 보기 · 오늘의 브리핑 ─────────────
import { learnedGaps, makeCorrection, shiftLaterEstimates, editedEvidence } from "../learn";
import { agendaDays } from "../agenda";
import { briefFacts, briefingGrounded, ruleBriefing } from "../briefing";
import { DEMO_ITEMS, SAMPLE_EXTRACTION } from "../demo";

describe("일정 수정 학습", () => {
  const fix = makeCorrection(DEMO_ITEMS, "k2", { start: "2026-12-22", end: "2026-12-22", time: "14:00" }, "t")!;

  it("수정 기록에 단계 유형과 직전 단계 종료일을 남긴다", () => {
    expect(fix.stageType).toBe("interview_1");
    expect(fix.prevEnd).toBe("2026-12-12"); // SKCT
    expect(fix.before.confidence).toBe("low");
  });

  it("고친 간격(10일)으로 다음 공고의 1차 면접 추정을 보정한다", () => {
    const gaps = learnedGaps([fix]);
    expect(gaps.interview_1).toEqual({ gap: [9, 11], n: 1 });
    const plan = estimateSchedule(SAMPLE_EXTRACTION.stages, SAMPLE_POSTING_TEXT, gaps);
    const iv = plan.find((s) => s.stage_type === "interview_1")!;
    expect([iv.start, iv.end, iv.learned]).toEqual(["2026-12-29", "2026-12-31", 1]);
    // 기록 없으면 기본 간격 그대로
    const base = estimateSchedule(SAMPLE_EXTRACTION.stages, SAMPLE_POSTING_TEXT).find((s) => s.stage_type === "interview_1")!;
    expect(base.learned).toBeUndefined();
  });

  it("같은 기업 기록이 있으면 그 기업 기록만 쓴다", () => {
    const other = { ...fix, id: "x", company: "신한은행", after: { start: "2026-12-15", end: "2026-12-15", time: null } }; // 3일
    expect(learnedGaps([fix, other], "신한은행").interview_1).toEqual({ gap: [2, 4], n: 1 });
    expect(learnedGaps([fix, other], "토스뱅크").interview_1?.n).toBe(2);
  });

  it("같은 일정을 여러 번 고치면 마지막만 센다", () => {
    const again = { ...fix, after: { start: "2026-12-19", end: "2026-12-19", time: null } };
    expect(learnedGaps([fix, again]).interview_1).toEqual({ gap: [6, 8], n: 1 });
  });

  it("뒤 규칙 추정 일정을 같은 날수만큼 옮긴다", () => {
    const moves = shiftLaterEstimates(DEMO_ITEMS, "t3", { start: "2026-12-21", end: "2026-12-21", time: null });
    expect(moves).toEqual([
      { id: "t4", start: "2026-12-31", end: "2027-01-03" },
      { id: "t5", start: "2027-01-14", end: "2027-01-18" },
    ]);
  });

  it("수정 근거에 이전 값과 원래 근거를 함께 남긴다", () => {
    const k2 = DEMO_ITEMS.find((i) => i.id === "k2")!;
    expect(editedEvidence(k2, { start: "2026-12-22", end: "2026-12-22", time: "14:00" })).toBe(
      "사용자 수정: 12/21 → 12/22 14:00 · 원래 근거 “면접 일정 추후 안내 (기본 간격 추정)”",
    );
  });
});

describe("목록 보기", () => {
  const days = agendaDays(DEMO_ITEMS, "2026-12-07");
  it("오늘 이후만, 날짜순, D-day 포함", () => {
    expect(days[0].date).toBe("2026-12-09"); // 12/7~8은 비어 있음
    expect(days[0].dday).toBe(2);
    expect(days.every((d, i) => i === 0 || days[i - 1].date < d.date)).toBe(true);
    expect(days.flatMap((d) => d.entries).some((e) => e.item.end < "2026-12-07")).toBe(false);
  });
  it("여러 날 일정은 한 번만, 끝날짜를 덧붙인다", () => {
    const m4 = days.flatMap((d) => d.entries.map((e) => ({ d: d.date, ...e }))).filter((e) => e.item.id === "m4");
    expect(m4).toHaveLength(1);
    expect(m4[0].note).toBe("12/21~12/31 중 (날짜 미정)");
  });
});

describe("오늘의 브리핑", () => {
  const f = briefFacts(DEMO_ITEMS, "2026-12-07");
  it("이번 주 확정 일정과 겹침을 코드로 뽑는다", () => {
    expect(f.week.slice(0, 3)).toEqual(["12/11(금) 토스 코딩테스트 14:00", "12/12(토) SK하이닉스 SKCT 10:00", "12/13(일) 삼성 GSAT 09:00"]);
    expect(f.week.at(-1)).toBe("12/10(목) 카페 아르바이트 13:00"); // 개인 일정은 뒤로
    expect(ruleBriefing(f)).toHaveLength(3);
  });
  it("AI 문장에 없는 날짜·시각이 있으면 거른다", () => {
    expect(briefingGrounded(["오늘은 일정이 없어요.", "12/11(금) 토스 코딩테스트 14:00이 있어요.", "겹침은 없어요."], f)).toBe(true);
    expect(briefingGrounded(["오늘은 일정이 없어요.", "12/12 토스 코딩테스트 15:00", "겹침은 없어요."], f)).toBe(false);
  });
});

import { josa } from "../josa";
describe("조사", () => {
  it("받침에 맞게 고른다", () => {
    expect(josa("토스 1차면접", "은/는")).toBe("토스 1차면접은");
    expect(josa("고등학교 친구들 술약속", "이/가")).toBe("고등학교 친구들 술약속이");
    expect(josa("가족 모임 (크리스마스 이브)", "과/와")).toBe("가족 모임 (크리스마스 이브)와");
    expect(josa("SK하이닉스 SKCT", "은/는")).toBe("SK하이닉스 SKCT는");
    expect(josa("삼성 GSAT", "을/를")).toBe("삼성 GSAT를");
  });
});

import { pickCompanyColor, PERSONAL_COLORS } from "../calendar";
describe("지원 건 색", () => {
  it("이미 쓰는 색·자격증 색과 겹치지 않는다", () => {
    const c = pickCompanyColor(DEMO_ITEMS);
    expect(DEMO_ITEMS.some((i) => i.color.toLowerCase() === c.toLowerCase())).toBe(false);
    expect(c).not.toBe(PERSONAL_COLORS.certificate);
  });
});
