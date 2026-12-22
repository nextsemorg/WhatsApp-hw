import "dotenv/config";
import express from "express";
import fs from "node:fs/promises";
import path from "node:path";
import {
  downloadMedia,
  getMediaUrl,
  markMessageAsRead,
  sendTextMessage,
} from "./whatsapp.js";
import { solveHomework } from "./solver.js";
import { generateSolutionPdf } from "./pdf.js";
import { uploadPdfToDrive } from "./drive.js";

const app = express();
app.use(express.json({ limit: "10mb" }));

const PORT = Number(process.env.PORT || 3030);
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "nextsem_hw_verify_2026";

// Deduplicate Meta webhook retries for the same message ID
const processedMessageIds = new Set();

app.get("/", (_req, res) => {
  res.json({
    service: "WhatsApp-hw (NextSem Cloud API)",
    status: "ok",
    webhookPath: "/webhook",
  });
});

/**
 * Meta Webhook Verification (GET /webhook).
 */
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("[Webhook] Verified successfully.");
    return res.status(200).send(challenge);
  }
  console.warn("[Webhook] Verification failed: token mismatch.");
  return res.sendStatus(403);
});

/**
 * Incoming WhatsApp 1-to-1 DM Receiver (POST /webhook).
 * Responds 200 OK immediately to prevent Meta retries, then processes asynchronously.
 */
app.post("/webhook", (req, res) => {
  res.sendStatus(200);

  const entries = req.body?.entry || [];
  for (const entry of entries) {
    for (const change of entry.changes || []) {
      const messages = change.value?.messages || [];
      for (const message of messages) {
        if (!message?.id || processedMessageIds.has(message.id)) continue;
        processedMessageIds.add(message.id);
        if (processedMessageIds.size > 1000) {
          const oldest = processedMessageIds.values().next().value;
          processedMessageIds.delete(oldest);
        }

        handleIncomingMessage(message).catch((err) => {
          console.error(`[Homework] Failed for ${message.from}:`, err);
        });
      }
    }
  }
});

/**
 * Processes a single incoming 1-to-1 homework message (text, image, or PDF).
 * @param {object} message - Meta WhatsApp webhook message object.
 */
async function handleIncomingMessage(message) {
  const sender = message.from;
  const msgType = message.type;
  const supported = ["text", "image", "document"];

  if (!supported.includes(msgType)) {
    await sendTextMessage(
      sender,
      "Namaste! Kripya apna homework Text, Photo (Image), ya PDF format me bhejein."
    );
    return;
  }

  await markMessageAsRead(message.id);

  const jobDir = path.resolve("inbox", sender, String(Date.now()));
  await fs.mkdir(jobDir, { recursive: true });

  let inputPayload = { type: msgType, text: "", filePath: null, mimeType: "" };

  if (msgType === "text") {
    inputPayload.text = message.text?.body || "";
  } else if (msgType === "image") {
    const mediaId = message.image?.id;
    const mediaInfo = await getMediaUrl(mediaId);
    const ext = mediaInfo.mime_type?.split("/")[1] || "jpg";
    const filePath = path.join(jobDir, `homework.${ext}`);
    await downloadMedia(mediaInfo.url, filePath);
    inputPayload = {
      type: "image",
      text: message.image?.caption || "",
      filePath,
      mimeType: mediaInfo.mime_type || "image/jpeg",
    };
  } else if (msgType === "document") {
    const mime = message.document?.mime_type || "";
    if (mime !== "application/pdf") {
      await sendTextMessage(
        sender,
        "Abhi sirf PDF documents aur Images supported hain. Kripya homework PDF ya photo bhejein."
      );
      return;
    }
    const mediaInfo = await getMediaUrl(message.document.id);
    const filePath = path.join(jobDir, "homework.pdf");
    await downloadMedia(mediaInfo.url, filePath);
    inputPayload = {
      type: "document",
      text: message.document?.caption || "",
      filePath,
      mimeType: "application/pdf",
    };
  }

  await sendTextMessage(
    sender,
    "Homework mil gaya hai! NextSem Academy isko solve karke A4 Solution Sheet taiyaar kar raha hai..."
  );

  const solved = await solveHomework(inputPayload);
  const { pdfPath, htmlPath } = await generateSolutionPdf({
    sender,
    solved,
    outputDir: path.resolve("output", sender),
  });

  const driveLink = await uploadPdfToDrive(pdfPath);

  const replyLines = [
    `*NextSem Academy — Homework Solution Ready*`,
    `Subject: ${solved.subject || "General"}`,
    ``,
    solved.summary || "Saare questions step-by-step solve kar diye gaye hain.",
  ];

  if (driveLink) {
    replyLines.push("", `A4 Solution PDF Link: ${driveLink}`);
  } else {
    replyLines.push("", `Solution file saved locally: ${path.basename(pdfPath || htmlPath)}`);
  }

  await sendTextMessage(sender, replyLines.join("\n"));
}

app.listen(PORT, () => {
  console.log(`[WhatsApp-hw] Cloud API server listening on http://localhost:${PORT}`);
});
