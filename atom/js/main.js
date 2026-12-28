// Connects the sign-in page.
import { start_sign_in } from "./start_sign_in.js";

start_sign_in({
  username_form: document.querySelector("#username_form"),
  code_form: document.querySelector("#code_form"),
  restart_button: document.querySelector("#restart_button"),
  status: document.querySelector("#sign_in_status"),
});
