declare global { interface Window { google?: any } }
export const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
export function loadGoogle() {
  if (!CLIENT_ID || document.querySelector('script[src="https://accounts.google.com/gsi/client"]')) return;
  const s = document.createElement("script");
  s.id = "gsi"; s.src = "https://accounts.google.com/gsi/client";
  document.head.appendChild(s);
}
// Must be called directly from a click, or the browser blocks the popup.
export function googleToken() {
  return new Promise<string>((resolve, reject) => {
    if (!window.google) return reject(new Error("Google is still loading. Try again."));
    window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: "https://www.googleapis.com/auth/gmail.send",
      callback: (r: any) => r.access_token && window.google.accounts.oauth2.hasGrantedAllScopes(r, "https://www.googleapis.com/auth/gmail.send") ? resolve(r.access_token) : reject(new Error("Gmail permission was not given.")),
      error_callback: () => reject(new Error("Google sign-in was closed.")),
    }).requestAccessToken();
  });
}
export async function sendGmail(token: string, to: string, subject: string, body: string) {
  const mime = `To: ${to}\r\nSubject: ${subject}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${body}`;
  const raw = btoa(String.fromCharCode(...new TextEncoder().encode(mime))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ raw }),
  });
  if (!res.ok) throw new Error("Gmail could not send the email. Use Copy link instead.");
}
