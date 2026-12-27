/* Shows one step: css draws the scene from data-step, and the matching button is marked as current. */
export function show_step(scene, step_buttons, step_index) {
  scene.dataset.step = String(step_index);
  step_buttons.forEach((button, button_index) => {
    if (button_index === step_index) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
}
