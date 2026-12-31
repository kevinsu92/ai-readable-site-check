import { allowCheck } from "./outbound-cap.ts";
import { allow } from "./rate-limit.ts";
import { BlockedError, parseDomain } from "./safe-fetch.ts";
import { runCheck, type CheckResult } from "./check.ts";

/** /check?domain= 를 서버에서 바로 점검한다(JS 가 없어도 결과가 첫 HTML 에 들어가게). /api/check 와 같은 입력 검증·호출 제한을 쓴다. */
export async function serverCheck(raw: string, ip: string, withProbe = true): Promise<{ result?: CheckResult; error?: string; retryable?: boolean; domain: string }> {
  const input = raw.trim();
  if (!input) return { domain: "" };
  let host: string;
  try {
    host = parseDomain(input);
  } catch (e) {
    return { domain: input.slice(0, 120), error: e instanceof BlockedError ? e.message : "올바른 도메인이 아니에요. 예: myshop.co.kr" };
  }
  if (!allow(`ip:${ip}`, 10) || !allowCheck(host)) return { domain: host, error: "요청이 많아요. 1분 뒤에 다시 시도해 주세요.", retryable: true };
  const r = await runCheck(host, { withProbe });
  return "error" in r ? { domain: host, error: r.message, retryable: true } : { domain: host, result: r };
}
