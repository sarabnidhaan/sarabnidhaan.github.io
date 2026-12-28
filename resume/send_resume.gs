/*
  Emails the resume, as an attachment, to the address typed on the website.
  The resume is stored privately inside the script project, in resume_pdf.gs, so it is not on the website
  and the script needs no access to Google Drive. Never add resume_pdf.gs to this public repository.
  It runs in Google Apps Script under the site owner's Google account, so the email comes from their Gmail.
  Everything else is kept in this one file because it is pasted into script.google.com.

  Setup:
  1. At script.google.com choose New project, paste this file and save. In Project Settings, show
     appsscript.json, and add to it: "oauthScopes": ["https://www.googleapis.com/auth/script.send_mail"]
  2. Add a script file named resume_pdf with one line, the resume as base64 text:
     const RESUME_PDF_BASE64 = "...";
  3. Choose Deploy, New deployment, Web app. Execute as: Me. Who has access: Anyone. Allow the permissions.
  4. Copy the web app address into RESUME_MAILER_URL in js/constants.js.

  To change the resume, replace the text in resume_pdf.gs, then choose Deploy, Manage deployments, Edit,
  New version. The web app address stays the same.
  If emails stop, open Executions in the same project: every failure is logged there.
*/
const RESUME_FILE_NAME = "Sarab_Nidhaan_Singh_Resume.pdf";
const SENDER_NAME = "Sarab Nidhaan Singh";
const SUBJECT = "Resume: Sarab Nidhaan Singh, Senior Data Engineer";
const MESSAGE = [
  "Hello,",
  "",
  "Thank you for your interest. My resume is attached, as you asked on my website.",
  "",
  "If you'd like to talk about a data problem or a role, just reply to this email or call me on +1 236 338 3054.",
  "",
  "Sarab Nidhaan Singh",
  "Senior Data Engineer",
  "",
  "You received this because your address was entered on my website. If that wasn't you, please ignore it.",
].join("\n");
/* Google allows a personal account about 100 emails a day. This leaves most of them for other use. */
const MAX_EMAILS_PER_DAY = 40;
const REPEAT_WAIT_SECONDS = 6 * 60 * 60;
const MAX_EMAIL_LENGTH = 254;
const EMAIL_PATTERN = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

/* Google calls this for each form sent from the website, so the name cannot change. */
function doPost(event) {
  try {
    const email = String(event.parameter.email || "").trim().toLowerCase();
    /* People never see the website field. Only automated spam fills it in. */
    if (event.parameter.website) return create_reply(false, "the request looked automated");
    if (email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) return create_reply(false, "the email address is not valid");
    return send_within_limits(email);
  } catch (error) {
    console.error("doPost: could not send the resume", error);
    return create_reply(false, "the email could not be sent");
  }
}

/* Sends once per address every few hours, up to the daily limit, so strangers cannot use the form to flood anyone. */
function send_within_limits(email) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    if (cache.get(email)) return create_reply(true, "already sent recently");

    const properties = PropertiesService.getScriptProperties();
    const today = Utilities.formatDate(new Date(), "UTC", "yyyy-MM-dd");
    const sent_today = properties.getProperty("sent_date") === today ? Number(properties.getProperty("sent_count")) : 0;
    if (sent_today >= MAX_EMAILS_PER_DAY) {
      console.warn(`send_within_limits: daily limit of ${MAX_EMAILS_PER_DAY} reached`);
      return create_reply(false, "the daily limit was reached");
    }

    const resume = Utilities.newBlob(Utilities.base64Decode(RESUME_PDF_BASE64), "application/pdf", RESUME_FILE_NAME);
    MailApp.sendEmail({ to: email, subject: SUBJECT, body: MESSAGE, name: SENDER_NAME, attachments: [resume] });
    cache.put(email, "sent", REPEAT_WAIT_SECONDS);
    properties.setProperties({ sent_date: today, sent_count: String(sent_today + 1) });
    return create_reply(true, "sent");
  } finally {
    lock.releaseLock();
  }
}

/* Returns the answer the website reads. Google always sends status 200, so the result is in the text. */
function create_reply(is_sent, reason) {
  return ContentService.createTextOutput(JSON.stringify({ is_sent, reason })).setMimeType(ContentService.MimeType.JSON);
}
