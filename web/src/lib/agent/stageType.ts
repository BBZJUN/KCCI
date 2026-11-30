import type { StageType } from "../schemas";

/** 전형 이름 → 단계 유형 (규칙 추출·수정 기록 학습 공용, 브라우저에서도 쓴다) */
export function stageTypeOf(label: string): StageType | null {
  const l = label.replace(/\s+/g, "");
  const announce = /발표|결과/.test(l);
  if (/최종/.test(l)) return "final_result";
  if (announce && /서류/.test(l)) return "document_result";
  if (announce && /필기|코딩|SKCT|GSAT|인적성|NCS|테스트|과제|역량/.test(l)) return "test_result";
  if (announce && /면접|인터뷰/.test(l)) return /2차|임원/.test(l) ? "final_result" : "interview_1_result";
  if (/접수|지원|원서|마감|입사지원/.test(l)) return "document_deadline";
  if (/AI.?역량|역검/i.test(l)) return "ai_assessment";
  if (/코딩|과제|온라인평가|코딩평가/.test(l)) return "coding_test";
  if (/필기|NCS|인적성|GSAT|SKCT|직업기초/.test(l)) return "written_test";
  if (/2차|임원|컬처/.test(l)) return "interview_2";
  if (/면접|인터뷰/.test(l)) return "interview_1";
  return null;
}
