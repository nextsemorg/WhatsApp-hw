# WhatsApp-hw (NextSem 1-to-1 DM Homework Automation)

Automated pipeline using **Official Meta WhatsApp Cloud API** to receive 1-to-1 student/parent homework (Text, Image, or PDF), solve it via Gemini Vision/Text API, render an **A4 Printable Solution Sheet** (Rule #25), and publish via Google Drive (`worksheet.nextsem@gmail.com`) + WhatsApp reply.

## Files
- `src/server.js` — Express webhook server (`GET /webhook` verify, `POST /webhook` 1-to-1 DM receiver).
- `src/whatsapp.js` — Meta Graph API (`v21.0`) client for media download & 1-to-1 replies.
- `src/solver.js` — Gemini Vision/Text homework extractor & step-by-step solver.
- `src/pdf.js` — A4 Portrait (`16mm` left spiral margin) HTML + Playwright PDF generator.
- `src/drive.js` — Google Drive upload hook (`worksheet.nextsem@gmail.com`, Rule #9 & #14).

## Quick Start
1. Copy `.env.example` to `.env` and fill `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, and `GEMINI_API_KEY`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run locally:
   ```bash
   npm run dev
   ```
4. Expose port `3030` with `ngrok http 3030` (or deploy to Vercel/Cloud) and paste `<public-url>/webhook` in Meta Developer Dashboard -> WhatsApp -> Configuration -> Webhook.
