import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";

function getDriveClient() {
  // Option 1: OAuth2 (recommended for personal @gmail.com Drive storage quota)
  const {
    GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET,
    GOOGLE_REFRESH_TOKEN,
    GOOGLE_APPLICATION_CREDENTIALS,
  } = process.env;

  if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET && GOOGLE_REFRESH_TOKEN) {
    const oauth2 = new google.auth.OAuth2(GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET);
    oauth2.setCredentials({ refresh_token: GOOGLE_REFRESH_TOKEN });
    return google.drive({ version: "v3", auth: oauth2 });
  }

  // Option 2: Service Account JSON
  if (GOOGLE_APPLICATION_CREDENTIALS) {
    const auth = new google.auth.GoogleAuth({
      keyFile: GOOGLE_APPLICATION_CREDENTIALS,
      scopes: ["https://www.googleapis.com/auth/drive.file"],
    });
    return google.drive({ version: "v3", auth });
  }

  return null;
}

/**
 * Uploads a generated A4 PDF to Google Drive (worksheets by NextSem)
 * and returns a shareable webViewLink.
 * @param {string | null} pdfPath
 */
export async function uploadPdfToDrive(pdfPath) {
  if (!pdfPath) return null;

  const drive = getDriveClient();
  if (!drive) {
    console.log("[Drive] No Google Drive credentials in .env — skipping upload.");
    return null;
  }

  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID || "1f93IwrSrN2geQFw-JMl2UukbKipuM3OM";
  const fileName = path.basename(pdfPath);

  const created = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: folderId ? [folderId] : undefined,
    },
    media: {
      mimeType: "application/pdf",
      body: fs.createReadStream(pdfPath),
    },
    fields: "id, webViewLink",
  });

  const fileId = created.data.id;
  await drive.permissions.create({
    fileId,
    requestBody: { role: "reader", type: "anyone" },
  });

  return created.data.webViewLink || `https://drive.google.com/file/d/${fileId}/view`;
}
