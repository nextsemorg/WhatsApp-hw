# WhatsApp-hw (NextSem Homework Automation)

Automated pipeline to read student/parent homework sent on **WhatsApp** (Images, PDFs, or Text), extract questions, generate accurate step-by-step answers, and publish them in NextSem's A4 Worksheet / Google Drive / Web format.

## Planned Architecture

1. **Ingest (WhatsApp Reader)**
   - **Option A (Recommended — Official & Safe):** WhatsApp Cloud API (Meta Webhook) or a dedicated Node.js listener (`@whiskeysockets/baileys` / `whatsapp-web.js` via QR scan on a secondary number).
   - Downloads incoming homework media (`image/*`, `application/pdf`) + text caption into `inbox/<sender>/<timestamp>/`.
2. **Parse & Solve (AI + OCR)**
   - **Images / Handwritten Photos:** Vision / OCR extraction + question parsing.
   - **PDFs:** Text + page-image extraction.
   - **Answer Generation:** Step-by-step student-friendly solutions (with KaTeX math where needed, following NextSem A4 / Rule #25 & Rule #8 safety standards).
3. **Publish & Deliver**
   - **PDF Generation:** Render clean A4 Solution Sheet (NextSem Academy branding + QR code).
   - **Storage (Rule #9 & #14):** Upload generated PDF to `worksheet.nextsem@gmail.com` Google Drive (`worksheets by NextSem`) — never commit PDFs to GitHub or Firebase Hosting.
   - **Web / WhatsApp Delivery:** Publish link on `worksheet.nextsem.online` (or send Drive link / PDF back on WhatsApp + notify `nextsem.academy@gmail.com`).
