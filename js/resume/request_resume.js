/*
  Asks the mail script to send the resume. Throws if the script cannot be reached, takes longer than
  timeout_ms, or reports a problem. The script always answers with status 200, so its reply is checked too.
*/
export async function request_resume(mailer_url, form_data, timeout_ms) {
  const response = await fetch(mailer_url, {
    method: "POST",
    body: new URLSearchParams(form_data),
    signal: AbortSignal.timeout(timeout_ms),
  });
  if (!response.ok) throw new Error(`request_resume: the mail script answered with status ${response.status}`);
  const reply = await response.json();
  if (!reply.is_sent) throw new Error(`request_resume: the mail script did not send it: ${reply.reason}`);
}
