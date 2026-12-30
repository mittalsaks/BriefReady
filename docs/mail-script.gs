// Google Apps Script mail relay. Add a Script Property named SECRET (same value as MAIL_SECRET).
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.secret !== PropertiesService.getScriptProperties().getProperty("SECRET")) return ContentService.createTextOutput("no");
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const link = (d.text.match(/https?:\/\/\S+/) || [""])[0];
  const msg = esc(d.text.replace(link, "").trim()).replace(/\n/g, "<br>");
  const html = '<div style="background:#14050a;padding:32px 12px;font-family:Arial,sans-serif">'
    + '<div style="max-width:520px;margin:auto;background:#fff;border-radius:16px;overflow:hidden">'
    + '<div style="background:#ff1f3d;color:#fff;padding:24px;font-size:28px;font-weight:900">BriefReady</div>'
    + '<div style="padding:28px;color:#222;font-size:16px;line-height:1.6">' + msg
    + (link ? '<p style="text-align:center;margin:28px 0"><a href="' + esc(link) + '" style="background:#ff1f3d;color:#fff;padding:14px 30px;border-radius:30px;text-decoration:none;font-weight:bold">Open →</a></p>' : '')
    + '</div></div></div>';
  MailApp.sendEmail({ to: d.to, subject: d.subject, body: d.text, htmlBody: html, name: d.name, replyTo: d.replyTo || "" });
  return ContentService.createTextOutput("ok");
}
