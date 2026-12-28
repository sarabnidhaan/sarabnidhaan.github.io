/* Settings for the animations. Change timing, density and colours here. */

/* Opening picture: several silver tables are combined into one gold chart */
export const HERO_SILVER_TABLE_COUNT = 3;
export const HERO_ROWS_PER_TABLE = 2;
export const HERO_BAR_COUNT = 6;

/* Opening picture, flat version */
export const HERO_CROSSING_MS = 16000;
export const RECORDS_PER_ROW = 26;
export const RECORD_SIZE_PX = 11;
export const HERO_STILL_TIME_MS = 4000;

/* Resume by email: the web app address from resume/send_resume.gs. While it is empty, the form asks people to email instead. */
export const RESUME_MAILER_URL =
  "https://script.google.com/macros/s/AKfycbxOEVzBzfPlZnzRLFMuztRIfNf5VjQApX0B_USoyB26R9w4r3K_ej5fUqIpFDZJSFEP/exec";
export const RESUME_MAILER_TIMEOUT_MS = 30000;

/* How long a pressed number or email says it was copied */
export const COPY_MESSAGE_MS = 1600;

/* 3d scenes */
export const COLOURS = {
  ink: "#0d2b30",
  board: "#17376b",
  slate: "#4d7680",
  teal_dark: "#17808c",
  teal_light: "#4fd6e3",
  white: "#ffffff",
  bronze: "#c8713f",
  silver: "#d3dde1",
  gold: "#f5b62c",
  fail: "#d32a24",
  pass: "#12876a",
  faded: "#7f9a9e",
};
export const MAX_PIXEL_RATIO = 2;
export const LOAD_MARGIN = "500px";
export const SETTLE_RATE = 5;
export const POINTER_TURN_RADIANS = 0.16;
/* How far a project scene is turned and shrunk before scrolling completes it */
export const SCROLL_TURN_RADIANS = -0.55;
export const SCROLL_START_SIZE = 0.8;

/* Opening picture, 3d version */
export const HERO_DEPTH_COUNT = 2;
export const HERO_RECORDS_PER_ROW = 24;
