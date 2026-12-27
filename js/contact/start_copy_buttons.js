import { COPY_MESSAGE_MS } from "../constants.js";

/*
  Makes each button copy its data-copy value, and floats a small "Copied" note above it for a moment.
  If copying fails, first check that the page is on https: browsers refuse to copy on plain http pages.
*/
export function start_copy_buttons(buttons) {
  for (const button of buttons) {
    const note = document.createElement("span");
    note.className = "copy_note";
    note.setAttribute("role", "status");
    button.append(note);
    let hide_timer;

    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        note.textContent = "Copied";
      } catch (error) {
        console.error(`start_copy_buttons: could not copy '${button.dataset.copy}'`, error);
        note.textContent = "Couldn't copy";
      }
      clearTimeout(hide_timer);
      hide_timer = setTimeout(() => { note.textContent = ""; }, COPY_MESSAGE_MS);
    });
  }
}
