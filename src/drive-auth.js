import "dotenv/config";
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { google } from "googleapis";

const REDIRECT_URI = "http://localhost:3456/oauth2callback";
const ENV_PATH = path.resolve(".env");

async function main() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error("Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env first.");
    process.exit(1);
  }

  const oauth2 = new google.auth.OAuth2(clientId, clientSecret, REDIRECT_URI);
  const authUrl = oauth2.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: ["https://www.googleapis.com/auth/drive.file"],
  });

  const server = http.createServer(async (req, res) => {
    if (!req.url?.startsWith("/oauth2callback")) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const url = new URL(req.url, "http://localhost:3456");
    const code = url.searchParams.get("code");
    if (!code) {
      res.writeHead(400);
      res.end("Missing authorization code.");
      return;
    }

    const { tokens } = await oauth2.getToken(code);
    if (!tokens.refresh_token) {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("No refresh_token returned. Revoke app access and try again.");
      server.close();
      return;
    }

    let envText = await fs.readFile(ENV_PATH, "utf8");
    if (envText.includes("GOOGLE_REFRESH_TOKEN=")) {
      envText = envText.replace(
        /^GOOGLE_REFRESH_TOKEN=.*$/m,
        `GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`
      );
    } else {
      envText += `\nGOOGLE_REFRESH_TOKEN=${tokens.refresh_token}\n`;
    }
    await fs.writeFile(ENV_PATH, envText, "utf8");

    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<h2>Google Drive Connected!</h2><p>You can close this tab and restart npm run qr.</p>");
    console.log("[DriveAuth] GOOGLE_REFRESH_TOKEN saved to .env!");
    server.close();
  });

  server.listen(3456, () => {
    console.log("\nOpen this URL in Chrome and sign in as worksheet.nextsem@gmail.com:\n");
    console.log(authUrl, "\n");
  });
}

main().catch((err) => {
  console.error("[DriveAuth] Failed:", err);
  process.exit(1);
});
