/*
  Downloads the encrypted page. Always checks for a newer copy, so a changed password works at once.
  Returns its bytes. Throws if the file can't be reached.
*/
export async function fetch_content(url) {
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) throw new Error(`fetch_content: could not load '${url}': status ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}
