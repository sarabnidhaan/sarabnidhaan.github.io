import { show_step } from "./show_step.js";

/*
  Still version of a project for visitors who ask for less motion: it opens on the finished drawing,
  and choosing a step shows it. Nothing moves on its own.
  Input: the .project element. Throws if its drawing or steps are missing.
*/
export function create_step_player(project) {
  const scene = project.querySelector(".scene");
  const step_buttons = [...project.querySelectorAll(".steps button")];
  if (!scene || step_buttons.length === 0) {
    throw new Error(`create_step_player: '${project.className}' needs .scene and .steps buttons`);
  }

  step_buttons.forEach((button, button_index) => {
    button.addEventListener("click", () => show_step(scene, step_buttons, button_index));
  });
  show_step(scene, step_buttons, step_buttons.length - 1);
}
