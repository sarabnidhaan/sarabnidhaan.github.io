import { CONTENT_URL } from "./constants.js";
import { decrypt_content } from "./decrypt_content.js";
import { fetch_content } from "./fetch_content.js";
import { request_sign_in } from "./request_sign_in.js";
import { show_content } from "./show_content.js";

const PROBLEM_MESSAGES = {
  wrong_code: "That code isn't right. Check the newest email and try again.",
  expired: "That code no longer works. Send a new one.",
  daily_limit: "Too many codes were sent today. Please try again tomorrow.",
};

/*
  Runs the two steps of signing in: ask for a code by email, then swap the code for the page.
  Throws if part of the page is missing. If signing in fails, the reason is in the console.
*/
export function start_sign_in({ username_form, code_form, restart_button, status }) {
  if (!username_form || !code_form || !restart_button || !status) throw new Error("start_sign_in: part of the sign-in page is missing from index.html");
  let session_id = "";

  function show_step(form) {
    username_form.hidden = form !== username_form;
    code_form.hidden = form !== code_form;
    form.querySelector("input").focus();
  }

  // Runs one step with its button switched off. Shows any problem under the form.
  async function run_step(form, waiting_message, step) {
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    status.textContent = waiting_message;
    try {
      await step();
    } catch (error) {
      console.error("start_sign_in: could not sign in", error);
      status.textContent = "Sorry, that didn't work. Check your connection and try again.";
    } finally {
      button.disabled = false;
    }
  }

  async function ask_for_code() {
    const answer = await request_sign_in({ action: "send_code", username: username_form.elements.username.value });
    if (answer.problem) {
      status.textContent = PROBLEM_MESSAGES[answer.problem];
      return;
    }
    session_id = answer.session_id;
    code_form.reset();
    show_step(code_form);
    status.textContent = "If that username is right, a code is in your email. It works for 10 minutes. Check spam if you don't see it.";
  }

  async function open_page() {
    // Downloaded first, so a lost connection doesn't use up the code.
    const encrypted_content = await fetch_content(CONTENT_URL);
    const answer = await request_sign_in({ action: "check_code", session_id, code: code_form.elements.code.value });
    if (answer.problem) {
      status.textContent = PROBLEM_MESSAGES[answer.problem];
      code_form.elements.code.select();
      return;
    }
    await show_content(await decrypt_content(encrypted_content, answer.key));
  }

  username_form.addEventListener("submit", (event) => {
    event.preventDefault();
    run_step(username_form, "Sending…", ask_for_code);
  });
  code_form.addEventListener("submit", (event) => {
    event.preventDefault();
    run_step(code_form, "Signing in…", open_page);
  });
  restart_button.addEventListener("click", () => {
    status.textContent = "";
    show_step(username_form);
  });
}
