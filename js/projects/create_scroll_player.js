import { show_step } from "./show_step.js";

/*
  Pins a project while its steps play, driven by the scroll position. The last step is showing before the
  project is released. Choosing a step scrolls to it.
  Input: the .project element. It is wrapped in a .track, whose height in sections.css sets how long it stays pinned.
  Throws if its drawing, steps or parent is missing.
*/
export function create_scroll_player(project) {
  const scene = project.querySelector(".scene");
  const step_buttons = [...project.querySelectorAll(".steps button")];
  if (!scene || step_buttons.length === 0) {
    throw new Error(`create_scroll_player: '${project.className}' needs .scene and .steps buttons`);
  }

  const track = document.createElement("div");
  track.className = "track";
  track.style.setProperty("--step_count", String(step_buttons.length));
  project.replaceWith(track);
  track.append(project);

  let shown_step = null;

  function read_travel() {
    return track.offsetHeight - project.offsetHeight;
  }

  function update_step() {
    const travel = read_travel();
    /* On very short screens the project is not pinned, so the finished drawing is shown. */
    const progress = travel < 1 ? 1 : Math.min(1, Math.max(0, -track.getBoundingClientRect().top / travel));
    scene.dataset.progress = progress.toFixed(4);
    const step_index = Math.min(step_buttons.length - 1, Math.floor(progress * step_buttons.length));
    if (step_index === shown_step) return;
    shown_step = step_index;
    show_step(scene, step_buttons, step_index);
  }

  step_buttons.forEach((button, button_index) => {
    button.addEventListener("click", () => {
      const track_top = track.getBoundingClientRect().top + window.scrollY;
      const step_middle = (button_index + 0.5) / step_buttons.length;
      window.scrollTo({ top: track_top + read_travel() * step_middle });
    });
  });

  window.addEventListener("scroll", update_step, { passive: true });
  window.addEventListener("resize", update_step);
  update_step();
}
