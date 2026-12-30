<div align="center">

# 📝 BriefReady

**Turn a vague client message into a clear, editable project brief.** Paste what your client sent, see what is confirmed, unclear or missing, ask only the open questions, and get a brief you can copy or download.

![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![Groq](https://img.shields.io/badge/AI-Groq%20(optional)-f55036)

[**🚀 Live App**](YOUR_RENDER_LINK)

<img src="docs/screenshots/01-paste.png" width="850" alt="Paste the client message" />

</div>

---

## 🧭 What this is

Freelancers often receive requests like *"Need a modern site for my bakery, ASAP"*. Starting work on that means guessing. BriefReady shows the guesses before they become rework. Built for website projects, in the CodeOfDuty Hackathon, Round 2.

## ✨ Features

- **Rule engine** splits a request into Confirmed, Unclear, Missing and Not included, quoting the client's own words.
- **Contradiction warnings**, such as "single page" together with "add a contact page".
- **One question at a time** with tap-to-answer options, and a live website plan.
- **Live 3D preview** of the site, with an "Explode" view.
- **Client form by email** (link valid for 7 days). Replies update the brief automatically.
- **Editable brief** with a deliverables checklist, copy, PDF download and browser save.
- **Copy as WhatsApp message** and confirmation message.
- **Optional AI check** (Groq) that keeps only points backed by a real quote.
- Voice typing, dark and light themes, animated 3D loader.

## 🏗️ Architecture

```mermaid
flowchart TD
    U["👤 Freelancer (browser)"] --> A["/api/analyze<br/>rule engine"]
    U -. optional .-> S["/api/suggest"] -.-> G{{"Groq"}}
    U --> F["/api/share"]
    F --> DB[("MongoDB Atlas<br/>forms expire in 7 days")]
    F --> M{{"Google Apps Script<br/>sends email"}}
    M --> C["🙋 Client answer page<br/>/answer/[token]"]
    C --> T["/api/share/[token]"] --> DB
    U -->|"checks for the reply"| T
```

**Design rule:** the core brief comes from deterministic code, so it works without AI.

## 🖼️ Product Walkthrough

### 1. Fill the gaps
<img src="docs/screenshots/02-gaps.png" width="850" alt="Question card with contradiction warning" />
<img src="docs/screenshots/03-plan.png" width="850" alt="Website plan tiles" />

### 2. See it in 3D
<img src="docs/screenshots/04-preview.png" width="850" alt="3D website preview" />

### 3. Ask the client
<img src="docs/screenshots/05-email.png" width="850" alt="Email sent to the client" />
<img src="docs/screenshots/06-client-form.png" width="700" alt="Client answer form" />

### 4. Get the brief
<img src="docs/screenshots/07-brief.png" width="850" alt="Editable project brief" />

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| App | Next.js 15 (App Router, API routes), React, TypeScript |
| Styling | Plain CSS with 3D transforms and animations |
| Database | MongoDB Atlas (client forms only) |
| Email | Google Apps Script web app |
| AI (optional) | Groq |
| PDF | jsPDF |
| Hosting | Render |

## 📁 Project Structure

```
app/
  api/          analyze, suggest, share, share/[token]
  answer/       client form page
  page.tsx      3-step main screen
  preview.tsx   3D preview
  fx.tsx        theme, loader, confetti, voice
lib/            engine.ts (rules), share.ts (database and mail), gmail.ts
docs/           screenshots, mail-script.gs
```

## 🚀 Getting Started

```bash
git clone https://github.com/mittalsaks/BriefReady.git
cd BriefReady
npm install
npm run dev      # http://localhost:3000
```

### Environment variables (`.env.local`)

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Stores client forms. Without it, forms stay in memory and are lost on restart. |
| `MAIL_URL` | Apps Script web app URL (ends in `/exec`) |
| `MAIL_SECRET` | Must match the script's `SECRET` property |
| `GROQ_API_KEY` | Optional AI check |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Optional Google sign-in and Gmail send |
| `APP_URL` | Optional public URL. Render sets `RENDER_EXTERNAL_URL` itself. |

### Email setup

1. Create a project at script.google.com and paste `docs/mail-script.gs`.
2. In Project Settings, add the script property `SECRET`.
3. Deploy as a Web app: Execute as **Me**, access **Anyone**.
4. Put the URL in `MAIL_URL`.

## ☁️ Deployment (Render)

- Type: Web Service
- Build: `npm install && npm run build`
- Start: `npm start`
- Add the environment variables, and allow Render to reach MongoDB in Atlas Network Access.

## ⚠️ Known Limitations

- No accounts or client dashboard. Saved briefs stay in one browser.
- Only one pending client reply is tracked per browser.
- The rules can miss unusual wording; such lines appear under "Needs review".
- A detected contradiction is shown as a warning, but the Pages point may still say Confirmed.
- Hindi script and emoji show as `?` in the PDF.
- Voice typing needs a supported browser such as Chrome.
- On Render's free plan the first load can be slow.

## 🔭 Round 3 Plan

1. Accounts and a dashboard for multiple freelancers and their clients.
2. Follow-up question rounds that merge replies, with history.
3. Better Hindi and Hinglish understanding, with questions in the client's language.
