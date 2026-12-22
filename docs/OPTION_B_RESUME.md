# Option B (Meta WhatsApp Cloud API) — Resume Point

Saved state as of `2026-12-22`:
- **Business Portfolio:** `NextSem Academy` (ID: `4746167795627274`)
- **Meta App:** `NextSem-HW-Bot` (ID: `2678760309236592`)
- **Phone Number ID:** `1529240110272133` (Test Number: `+1 (555) 204-9283`)
- **Messaging Account ID:** `1900385980975443`
- **Local `.env`:** `WHATSAPP_PHONE_NUMBER_ID` & `WHATSAPP_TOKEN` saved.

## Where We Paused
- Meta Business Verification -> **Upload documents** (Step 22/23 in `docs/screenshots/`).
- **To Resume Later:**
  1. Prepare an official document with **`NextSem Academy`** + address/phone (`Udyam MSME Certificate` / `GST` / `Shop Act` / `Business Bank Statement`).
  2. Open `business.facebook.com/latest/settings/security_center/` -> **Business Verification -> Start verification** -> upload document & verify OTP.
  3. Once approved, run `npm run dev` + `ngrok http 3030` (or deploy `src/server.js`) and register `<public-url>/webhook` in Meta App Dashboard.
