import { SIGN_IN_TIMEOUT_MS, SIGN_IN_URL } from "./constants.js";

/*
  Sends one request to the sign-in script, for example { action: "send_code", username }. Returns its answer.
  The answer has a problem field when the script says no. Throws if the script can't be reached or itself failed.
*/
export async function request_sign_in(fields) {
  if (!SIGN_IN_URL) throw new Error("request_sign_in: SIGN_IN_URL in constants.js is empty, set up server/sign_in_codes.gs first");
  const response = await fetch(SIGN_IN_URL, {
    method: "POST",
    body: new URLSearchParams(fields),
    signal: AbortSignal.timeout(SIGN_IN_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`request_sign_in: '${fields.action}' was answered with status ${response.status}`);
  const answer = await response.json();
  if (answer.problem === "failed" || answer.problem === "unknown_action") {
    throw new Error(`request_sign_in: the script could not do '${fields.action}': ${answer.problem}`);
  }
  return answer;
}
