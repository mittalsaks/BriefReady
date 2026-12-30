# BriefReady
Paste a vague website request and get an editable brief: Confirmed, Unclear, Missing and Not included points, each tied to the original words.

## Run
Node 20 or newer.
    npm install
    npm test
    npm run dev      # http://localhost:3000

## Deploy (Render, Web Service)
Build: `npm install && npm run build`  Start: `npm start`

## How it works
`lib/engine.ts` is a rule engine: split into clauses, match topics, check hedging and negation, keep the exact quote. `app/api/analyze` exposes it. No database. The core uses no AI. The optional "Check with AI" button sends the text to Groq; suggestions without an exact quote are dropped and nothing is auto-confirmed. Set `GROQ_API_KEY` (and optionally `GROQ_MODEL`) in `.env.local` or on Render.

## Limits
Website requests in English with very little Hinglish. Rules can misread wording, so every point is editable.

## Disclosure
Built with help from an AI assistant (code and planning).

## Client form
Set `MONGODB_URI` (Atlas), `BREVO_API_KEY` and `MAIL_FROM` (a sender verified in Brevo). Without MongoDB, forms live in memory only. Links expire in 7 days; the database then holds only questions, answers and your email.

## Google sign-in (optional)
Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` before building. It fills in your verified email; the app works without signing in.

## Send from your Gmail
Enable the Gmail API for the same OAuth Web client. Only the `gmail.send` scope is requested and the token stays in the browser.
