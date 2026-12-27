/*
  Shows the name in the menu bar only while the large name in the opening is off screen,
  so it is always visible once. Throws if either name is missing.
*/
export function start_header_name(header_name, large_name) {
  if (!header_name || !large_name) throw new Error("start_header_name: the menu name or the opening name is missing from index.html");

  /* The menu covers the top of the page, so a name hidden behind it counts as off screen. */
  const menu_height = header_name.closest("header").offsetHeight;
  const observer = new IntersectionObserver(
    ([entry]) => header_name.classList.toggle("is_hidden", entry.isIntersecting),
    { rootMargin: `-${menu_height}px 0px 0px 0px` },
  );
  observer.observe(large_name);
}
