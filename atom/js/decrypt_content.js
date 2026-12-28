import { IV_BYTES } from "./constants.js";

/*
  Opens the encrypted page with the key from the sign-in script. The file holds the iv, then the locked data.
  Returns { css, js, images }. Throws if the key doesn't fit: then content.bin was built with another key than the script has.
*/
export async function decrypt_content(content, key_base64) {
  const key_bytes = Uint8Array.from(atob(key_base64), (character) => character.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", key_bytes, "AES-GCM", false, ["decrypt"]);
  const iv = content.slice(0, IV_BYTES);
  const zipped_data = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, content.slice(IV_BYTES));
  const unzipped_stream = new Blob([zipped_data]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(unzipped_stream).json();
}
