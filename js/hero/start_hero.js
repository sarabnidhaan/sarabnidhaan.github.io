import { HERO_STILL_TIME_MS } from "../constants.js";
import { prefers_reduced_motion } from "../utils/prefers_reduced_motion.js";
import { create_records } from "./create_records.js";
import { draw_hero_frame } from "./draw_hero_frame.js";

/*
  Runs the flat opening picture while it is on screen. Visitors who ask for less motion get a still frame.
  Throws if the canvas or 2d drawing is missing.
*/
export function start_hero(canvas) {
  if (!canvas) throw new Error("start_hero: hero_canvas is missing from index.html");
  const context = canvas.getContext("2d");
  if (!context) throw new Error("start_hero: this browser did not provide a 2d canvas context");

  const records = create_records();
  let elapsed_ms = HERO_STILL_TIME_MS;
  let previous_time = null;
  let frame_id = null;

  function draw() {
    draw_hero_frame(context, canvas.clientWidth, canvas.clientHeight, records, elapsed_ms);
  }

  function run_frame(time) {
    if (previous_time !== null) elapsed_ms += Math.min(time - previous_time, 100);
    previous_time = time;
    draw();
    frame_id = requestAnimationFrame(run_frame);
  }

  const size_observer = new ResizeObserver(() => {
    const pixel_ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.clientWidth * pixel_ratio;
    canvas.height = canvas.clientHeight * pixel_ratio;
    context.setTransform(pixel_ratio, 0, 0, pixel_ratio, 0, 0);
    draw();
  });
  size_observer.observe(canvas);

  if (prefers_reduced_motion()) return;
  const screen_observer = new IntersectionObserver((entries) => {
    cancelAnimationFrame(frame_id);
    previous_time = null;
    if (entries.at(-1).isIntersecting) frame_id = requestAnimationFrame(run_frame);
  });
  screen_observer.observe(canvas);
}
