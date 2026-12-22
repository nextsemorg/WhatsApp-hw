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
import { processHomeworkPipeline } from "./pipeline.js";

const app = express();
app.use(express.json({ limit: "10mb" }));

const PORT = Number(process.env.PORT || 3030);
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "nextsem_hw_verify_2026";
const processedMessageIds = new Set();

app.get("/", (_req, res) => {
  res.json({
    service: "WhatsApp-hw (Option B: Meta Cloud API)",
    status: "ok",
    webhookPath: "/webhook",
  });
});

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

        handleCloudMessage(message).catch((err) => {
          console.error(`[CloudAPI] Failed for ${message.from}:`, err);
        });
      }
    }
  }
});

async function handleCloudMessage(message) {
  const sender = message.from;
  const msgType = message.type;

  if (!["text", "image", "document"].includes(msgType)) {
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
    const mediaInfo = await getMediaUrl(message.image?.id);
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

  await processHomeworkPipeline({
    sender,
    inputPayload,
    sendText: (text) => sendTextMessage(sender, text),
  });
}

app.listen(PORT, () => {
  console.log(`[WhatsApp-hw] Option B (Cloud API) listening on http://localhost:${PORT}`);
});
