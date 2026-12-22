import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import pino from "pino";
import qrcode from "qrcode-terminal";
import makeWASocket, {
  Browsers,
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
} from "@whiskeysockets/baileys";
import { processHomeworkPipeline } from "./pipeline.js";

const AUTH_DIR = path.resolve("auth_info");

/**
 * Option A: Local QR-Scan WhatsApp listener using Baileys.
 * Reads 1-to-1 DM homework (Text, Image, PDF) and replies with the solved A4 sheet.
 */
async function startQrClient() {
  const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
  const { version } = await fetchLatestBaileysVersion();

  const sock = makeWASocket({
    version,
    auth: state,
    browser: Browsers.windows("Chrome"),
    logger: pino({ level: "silent" }),
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log("\n[Option A] Scan this QR code in WhatsApp -> Linked Devices:\n");
      qrcode.generate(qr, { small: true });
    }
    if (connection === "open") {
      console.log("[Option A] WhatsApp QR Client connected! Waiting for 1-to-1 DM homework...");
    }
    if (connection === "close") {
      const code = lastDisconnect?.error?.output?.statusCode;
      const reason = lastDisconnect?.error?.message || "unknown";
      if (code !== DisconnectReason.loggedOut) {
        console.log(`[Option A] Reconnecting in 3s (${code || reason})...`);
        setTimeout(() => startQrClient(), 3000);
      } else {
        console.log("[Option A] Logged out. Delete auth_info/ and restart to scan again.");
      }
    }
  });

  sock.ev.on("messages.upsert", async ({ messages, type }) => {
    if (type !== "notify") return;

    for (const msg of messages) {
      if (!msg.message) continue;
      const jid = msg.key.remoteJid || "";
      // Only handle 1-to-1 DMs (both @s.whatsapp.net and @lid; ignore groups/status)
      const isDirectChat =
        jid.endsWith("@s.whatsapp.net") || jid.endsWith("@lid");
      if (!isDirectChat) continue;

      const m = unwrapMessage(msg.message);
      const rawText =
        m.conversation ||
        m.extendedTextMessage?.text ||
        m.imageMessage?.caption ||
        m.documentMessage?.caption ||
        "";

      if (msg.key.fromMe && !rawText.trim().toLowerCase().startsWith("#hw")) {
        continue;
      }

      handleBaileysMessage(sock, msg, m).catch((err) => {
        console.error(`[Option A] Failed for ${jid}:`, err);
      });
    }
  });
}

function unwrapMessage(message) {
  return (
    message?.ephemeralMessage?.message ||
    message?.viewOnceMessage?.message ||
    message?.viewOnceMessageV2?.message ||
    message
  );
}

async function handleBaileysMessage(sock, msg, m) {
  const jid = msg.key.remoteJid;
  const sender = jid.replace(/@(s\.whatsapp\.net|lid)$/, "");
  console.log(`[Option A] Processing DM from ${sender} (fromMe=${Boolean(msg.key.fromMe)})`);

  const textBody = m.conversation || m.extendedTextMessage?.text || "";
  const imageMsg = m.imageMessage;
  const docMsg = m.documentMessage;

  if (!textBody && !imageMsg && !docMsg) return;

  const jobDir = path.resolve("inbox", sender, String(Date.now()));
  await fs.mkdir(jobDir, { recursive: true });

  let inputPayload = { type: "text", text: textBody, filePath: null, mimeType: "" };

  if (imageMsg) {
    const buffer = await downloadMediaMessage(msg, "buffer", {});
    const mime = imageMsg.mimetype || "image/jpeg";
    const ext = mime.split("/")[1] || "jpg";
    const filePath = path.join(jobDir, `homework.${ext}`);
    await fs.writeFile(filePath, buffer);
    inputPayload = {
      type: "image",
      text: imageMsg.caption || "",
      filePath,
      mimeType: mime,
    };
  } else if (docMsg) {
    const mime = docMsg.mimetype || "";
    if (mime !== "application/pdf") {
      await sock.sendMessage(jid, {
        text: "Abhi sirf PDF documents aur Images supported hain. Kripya homework PDF ya photo bhejein.",
      });
      return;
    }
    const buffer = await downloadMediaMessage(msg, "buffer", {});
    const filePath = path.join(jobDir, "homework.pdf");
    await fs.writeFile(filePath, buffer);
    inputPayload = {
      type: "document",
      text: docMsg.caption || "",
      filePath,
      mimeType: "application/pdf",
    };
  }

  const adminPhone = (process.env.ADMIN_WHATSAPP_PHONE || "").replace(/\D/g, "");
  const adminJid = adminPhone ? `${adminPhone}@s.whatsapp.net` : null;

  await processHomeworkPipeline({
    sender,
    inputPayload,
    sendText: (text) => sock.sendMessage(jid, { text }),
    sendDocument: async (filePath, title) => {
      const fileName = path.basename(filePath);
      const isPdf = fileName.endsWith(".pdf");
      const data = await fs.readFile(filePath);
      await sock.sendMessage(jid, {
        document: data,
        mimetype: isPdf ? "application/pdf" : "text/html",
        fileName: isPdf ? `${title}.pdf` : fileName,
      });
    },
    notifyAdmin:
      adminJid && adminJid !== jid
        ? (text) => sock.sendMessage(adminJid, { text })
        : undefined,
  });
}

startQrClient().catch((err) => {
  console.error("[Option A] Fatal error:", err);
  process.exit(1);
});
