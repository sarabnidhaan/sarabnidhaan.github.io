import { settle } from "../utils/settle.js";

/* Grows an object in when it should be visible and shrinks it away when not. Call it every frame. */
export function show_amount(object, is_visible, delta_s) {
  const amount = settle(object.userData.amount ?? 0, is_visible ? 1 : 0, delta_s);
  object.userData.amount = amount;
  object.visible = amount > 0.01;
  object.scale.setScalar(Math.max(amount, 0.001));
}
