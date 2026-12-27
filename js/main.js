/* Entry file: starts the opening picture and step players, then swaps in the 3d scenes where they are supported. */
import { start_copy_buttons } from "./contact/start_copy_buttons.js";
import { start_header_name } from "./header/start_header_name.js";
import { start_hero } from "./hero/start_hero.js";
import { create_scroll_player } from "./projects/create_scroll_player.js";
import { create_step_player } from "./projects/create_step_player.js";
import { start_resume_form } from "./resume/start_resume_form.js";
import { prefers_reduced_motion } from "./utils/prefers_reduced_motion.js";

/* Each part starts on its own, so one failure is logged without stopping the others. */
try {
  start_hero(document.getElementById("hero_canvas"));
} catch (error) {
  console.error("main: could not start the opening picture", error);
}

try {
  start_header_name(document.querySelector(".site_name"), document.querySelector(".hero h1"));
} catch (error) {
  console.error("main: could not start the name in the menu", error);
}

try {
  start_copy_buttons(document.querySelectorAll("[data-copy]"));
} catch (error) {
  console.error("main: could not start the copy buttons", error);
}

try {
  start_resume_form(document.getElementById("resume_form"));
} catch (error) {
  console.error("main: could not start the resume form", error);
}

/* Scrolling plays the projects. Visitors who ask for less motion get the finished drawings and step buttons instead. */
const create_player = prefers_reduced_motion() ? create_step_player : create_scroll_player;
for (const project of document.querySelectorAll(".project")) {
  try {
    create_player(project);
  } catch (error) {
    console.error(`main: could not start project '${project.className}'`, error);
  }
}

/* Pinning the projects makes the page longer, so a link such as index.html#contact needs its place found again. */
const linked_section = document.getElementById(window.location.hash.slice(1));
if (linked_section) linked_section.scrollIntoView({ behavior: "instant" });

/* Loaded last and separately: if the 3d library cannot be reached, the flat drawings simply stay. */
try {
  const { start_stages } = await import("./stage/start_stages.js");
  start_stages();
} catch (error) {
  console.error("main: could not load the 3d scenes, keeping the flat drawings", error);
}
