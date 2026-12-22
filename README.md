# WhatsApp-hw (NextSem 1-to-1 DM Homework Automation)

Automated pipeline supporting **both** WhatsApp connection modes:
- **Option A (`npm run qr`)** — Instant local QR-scan client (`@whiskeysockets/baileys`) for 1-to-1 DM homework (works immediately without Meta Business Verification).
- **Option B (`npm run start`)** — Official Meta WhatsApp Cloud API webhook server (`src/server.js`).

Both options share the exact same solving & publishing pipeline (`src/pipeline.js` -> `src/solver.js` -> `src/pdf.js` -> `src/drive.js`).

## Setup
1. Copy `.env.example` to `.env` and fill `GEMINI_API_KEY` (required for both Option A & Option B) plus Meta keys (for Option B).
2. Install dependencies:
   ```bash
   npm install --omit=dev
   ```
3. **Run Option A (QR Scan):**
   ```bash
   npm run qr
   ```
4. **Run Option B (Official Meta Cloud API):**
   ```bash
   npm run dev
   ```
