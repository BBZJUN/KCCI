import { z } from "zod";

/** 클라이언트가 보내는 캘린더 일정 (API 입력 검증용) */
export const CalendarItemInput = z.object({
  id: z.string(),
  groupId: z.string(),
  label: z.string(),
  company: z.string().nullable(),
  color: z.string(),
  category: z.enum(["application", "personal", "certificate"]),
  start: z.string(),
  end: z.string(),
  time: z.string().nullable().optional(),
  confidence: z.enum(["high", "mid", "low"]),
  evidence: z.string(),
  status: z.enum(["planned", "confirmed", "done", "cancelled"]),
});
