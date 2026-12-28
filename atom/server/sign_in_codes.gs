/*
  Signs people in to the atom page with a 6-digit code sent by email. There is no password.
  send_code emails a code. check_code swaps the right code for the key that opens content.bin.
  It runs in Google Apps Script under the site owner's Google account.
  Everything is kept in this one file because it is pasted into script.google.com.

  Setup:
  1. At script.google.com choose New project, paste this file and save. In Project Settings, show
     appsscript.json, and add to it: "oauthScopes": ["https://www.googleapis.com/auth/script.send_mail"]
  2. Add a script file named private_settings and paste the owner's private_settings.gs into it. It holds
     ATOM_KEY and SIGN_IN_EMAILS (username: email address). Never add that file to this public repository.
  3. Choose Deploy, New deployment, Web app. Execute as: Me. Who has access: Anyone. Allow the permissions.
  4. Copy the web app address into SIGN_IN_URL in atom/js/constants.js.

  If codes stop arriving, open Executions in the same project: every failure is logged there.
*/
const SENDER_NAME = "Atom";
const CODE_LIFETIME_SECONDS = 10 * 60;
const MAX_TRIES = 5;
/* Shared by everyone. It keeps strangers from flooding the inbox, and from getting many chances to guess. */
const MAX_CODES_PER_DAY = 30;

/* Google calls this for each request from the sign-in page, so the name cannot change. */
function doPost(event) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const { action, username, session_id, code } = event.parameter;
    if (action === "send_code") return create_reply(send_code(String(username || "")));
    if (action === "check_code") return create_reply(check_code(String(session_id || ""), String(code || "")));
    return create_reply({ problem: "unknown_action" });
  } catch (error) {
    console.error("doPost: could not handle the sign-in request", error);
    return create_reply({ problem: "failed" });
  } finally {
    lock.releaseLock();
  }
}

/*
  Emails a new code if the username exists. Returns a session id either way, so strangers can't find out which usernames are real.
  A code only works with its own session id. That way a stranger's wrong tries never use up the owner's.
*/
function send_code(username) {
  const session_id = Utilities.getUuid();
  const email = new Map(Object.entries(SIGN_IN_EMAILS)).get(username.trim().toLowerCase());
  if (!email) return { session_id };

  const properties = PropertiesService.getScriptProperties();
  const today = Utilities.formatDate(new Date(), "UTC", "yyyy-MM-dd");
  const sent_today = properties.getProperty("sent_date") === today ? Number(properties.getProperty("sent_count")) : 0;
  if (sent_today >= MAX_CODES_PER_DAY) {
    console.warn(`send_code: daily limit of ${MAX_CODES_PER_DAY} reached`);
    return { problem: "daily_limit" };
  }
  properties.setProperties({ sent_date: today, sent_count: String(sent_today + 1) });

  const code = create_code();
  const session = { code_hash: hash_text(session_id + code), tries: 0, expires_at: Date.now() + CODE_LIFETIME_SECONDS * 1000 };
  save_session(session_id, session);
  const message = [
    `Your sign-in code is ${code}`,
    "",
    `It works once, for ${CODE_LIFETIME_SECONDS / 60} minutes. Never share it.`,
    "If you didn't ask for it, ignore this email. Nobody can sign in without the code.",
  ].join("\n");
  MailApp.sendEmail({ to: email, subject: `${code} is your sign-in code`, body: message, name: SENDER_NAME });
  return { session_id };
}

/* Returns the key for the right code, once. Otherwise counts the try and returns wrong_code, or expired when a new code is needed. */
function check_code(session_id, code) {
  const cache = CacheService.getScriptCache();
  const saved_session = session_id ? cache.get(session_id) : null;
  /* An unknown username gets the same answer as a mistyped code, so it gives nothing away. */
  if (!saved_session) return { problem: "wrong_code" };

  const session = JSON.parse(saved_session);
  if (session.tries >= MAX_TRIES || Date.now() > session.expires_at) return { problem: "expired" };
  if (hash_text(session_id + code.trim()) === session.code_hash) {
    cache.remove(session_id);
    return { key: ATOM_KEY };
  }
  session.tries += 1;
  save_session(session_id, session);
  return { problem: session.tries >= MAX_TRIES ? "expired" : "wrong_code" };
}

/* Keeps a sign-in in Google's short-term storage. Only a hash of the code is stored, never the code. */
function save_session(session_id, session) {
  CacheService.getScriptCache().put(session_id, JSON.stringify(session), CODE_LIFETIME_SECONDS);
}

/* Returns 6 random digits. Uses random ids because Math.random can be predicted. */
function create_code() {
  const random_hash = hash_text(Utilities.getUuid() + Utilities.getUuid());
  return String(parseInt(random_hash.slice(0, 12), 16) % 1000000).padStart(6, "0");
}

/* Returns the SHA-256 hash of a text as hexadecimal. */
function hash_text(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text);
  return bytes.map((byte) => (byte & 255).toString(16).padStart(2, "0")).join("");
}

/* Returns the answer the page reads. Google always sends status 200, so any problem is named in the text. */
function create_reply(reply) {
  return ContentService.createTextOutput(JSON.stringify(reply)).setMimeType(ContentService.MimeType.JSON);
}
