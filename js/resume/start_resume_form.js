import { RESUME_MAILER_TIMEOUT_MS, RESUME_MAILER_URL } from "../constants.js";
import { request_resume } from "./request_resume.js";

/*
  Runs the "email me your resume" form. Throws if the form or one of its parts is missing.
  If nothing is sent, first check that RESUME_MAILER_URL in constants.js holds the address of the
  deployed script (see resume/send_resume.gs).
*/
export function start_resume_form(form) {
  const button = form?.querySelector("button");
  const status = form?.querySelector("[role=status]");
  if (!button || !status) throw new Error("start_resume_form: the form, its button or its status line is missing from index.html");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!RESUME_MAILER_URL) {
      status.textContent = "Emailing isn't switched on yet. Please use the download link below.";
      return;
    }
    const email = form.elements.email.value.trim();
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      await request_resume(RESUME_MAILER_URL, new FormData(form), RESUME_MAILER_TIMEOUT_MS);
      status.textContent = `Sent to ${email}. If you don't see it, check your spam folder.`;
      form.reset();
    } catch (error) {
      console.error("start_resume_form: could not send the resume", error);
      status.textContent = "Sorry, that didn't send. Please use the download link below.";
    } finally {
      button.disabled = false;
    }
  });
}
