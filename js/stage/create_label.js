import * as THREE from "three";

const FONT_PX = 72;
const FONT = `600 ${FONT_PX}px -apple-system, "SF Pro Text", Inter, "Segoe UI", Arial, sans-serif`;

/*
  Returns text as an object for the scene. By default it always faces the viewer and is drawn over the
  objects around it. With is_flat it lies on a surface instead, so it tilts with the block it is placed on.
  size is the text height in scene units. The font is redrawn once the web font has loaded.
*/
export function create_label(text, colour, size = 0.42, is_flat = false) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  let label;
  if (is_flat) {
    label = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
  } else {
    label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true }));
    label.renderOrder = 10;
  }

  function draw_text() {
    context.font = FONT;
    canvas.width = Math.ceil(context.measureText(text).width) + 16;
    canvas.height = Math.ceil(FONT_PX * 1.3);
    /* Resizing a canvas clears its settings, so the font is set again. */
    context.font = FONT;
    context.fillStyle = colour;
    context.textBaseline = "middle";
    context.fillText(text, 8, canvas.height / 2);
    texture.dispose();
    texture.needsUpdate = true;
    label.scale.set((size * 1.3 * canvas.width) / canvas.height, size * 1.3, 1);
  }

  draw_text();
  document.fonts.load(FONT).then(draw_text).catch((error) => {
    console.error(`create_label: could not load the font for '${text}', using a system font`, error);
  });
  return label;
}
