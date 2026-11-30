/** 받침에 따라 조사를 고른다: josa("토스 1차면접", "은/는") → "토스 1차면접은" */
export function josa(word: string, pair: "은/는" | "이/가" | "을/를" | "과/와"): string {
  const [withBatchim, without] = pair.split("/");
  const last = word.trim().replace(/[\s'")\]]+$/, "").at(-1) ?? "";
  const code = last.charCodeAt(0);
  let has: boolean;
  if (code >= 0xac00 && code <= 0xd7a3) has = (code - 0xac00) % 28 !== 0;
  else if (/[0-9]/.test(last)) has = /[013678]/.test(last); // 영(0)·일·삼·육·칠·팔
  else if (/[a-z]/i.test(last)) has = /[lmnr]/i.test(last);
  else has = false;
  return word + (has ? withBatchim : without);
}
