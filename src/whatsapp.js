const API_VERSION = process.env.WHATSAPP_API_VERSION || "v21.0";
const BASE_URL = `https://graph.facebook.com/${API_VERSION}`;

function getAuthHeaders() {
  const token = process.env.WHATSAPP_TOKEN;
  if (!token) throw new Error("WHATSAPP_TOKEN is missing in .env");
  return { Authorization: `Bearer ${token}` };
}

/**
 * Fetches temporary media download metadata from Meta Graph API.
 * @param {string} mediaId
 */
export async function getMediaUrl(mediaId) {
  const res = await fetch(`${BASE_URL}/${mediaId}`, {
    headers: getAuthHeaders(),
  });
  if (!res.ok) {
    throw new Error(`getMediaUrl failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}

/**
 * Downloads media binary from Meta's temporary URL to disk.
 * @param {string} url
 * @param {string} destPath
 */
export async function downloadMedia(url, destPath) {
  const fs = await import("node:fs/promises");
  const res = await fetch(url, { headers: getAuthHeaders() });
  if (!res.ok) {
    throw new Error(`downloadMedia failed (${res.status}): ${await res.text()}`);
  }
  const buffer = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(destPath, buffer);
  return destPath;
}

/**
 * Marks an incoming WhatsApp message as read.
 * @param {string} messageId
 */
export async function markMessageAsRead(messageId) {
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!phoneId || !process.env.WHATSAPP_TOKEN) return;

  await fetch(`${BASE_URL}/${phoneId}/messages`, {
    method: "POST",
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      status: "read",
      message_id: messageId,
    }),
  });
}

/**
 * Sends a 1-to-1 text reply via WhatsApp Cloud API.
 * @param {string} to - Recipient phone number with country code (no +).
 * @param {string} body - Message text.
 */
export async function sendTextMessage(to, body) {
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!phoneId || !process.env.WHATSAPP_TOKEN) {
    console.log(`[WhatsApp DryRun -> ${to}]: ${body}`);
    return null;
  }

  const res = await fetch(`${BASE_URL}/${phoneId}/messages`, {
    method: "POST",
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body },
    }),
  });

  if (!res.ok) {
    throw new Error(`sendTextMessage failed (${res.status}): ${await res.text()}`);
  }
  return res.json();
}
