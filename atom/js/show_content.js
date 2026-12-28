/*
  Replaces the sign-in page with the opened page. The images only exist in memory, so the css is pointed at them there.
  Throws if the page's script does not run.
*/
export async function show_content({ css, js, images }) {
  let page_css = css;
  for (const [path, base64] of Object.entries(images)) {
    const image = await (await fetch(`data:image/png;base64,${base64}`)).blob();
    page_css = page_css.replaceAll(path, URL.createObjectURL(image));
  }

  const style = document.createElement("style");
  style.textContent = page_css;
  const root = document.createElement("div");
  root.id = "atom_root";
  document.querySelectorAll("link[rel=stylesheet]").forEach((link) => link.remove());
  document.head.append(style);
  document.body.replaceChildren(root);

  const script = document.createElement("script");
  script.src = URL.createObjectURL(new Blob([js], { type: "text/javascript" }));
  await new Promise((resolve, reject) => {
    script.addEventListener("load", resolve);
    script.addEventListener("error", () => reject(new Error("show_content: the opened page's script did not load")));
    document.body.append(script);
  });
}
