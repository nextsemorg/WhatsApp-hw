import path from "node:path";
import { solveHomework } from "./solver.js";
import { generateSolutionPdf } from "./pdf.js";
import { uploadPdfToDrive } from "./drive.js";

/**
 * Shared homework-solving and publishing pipeline used by both
 * Option A (QR Scan) and Option B (Meta Cloud API).
 */
export async function processHomeworkPipeline({
  sender,
  inputPayload,
  sendText,
  sendDocument,
  notifyAdmin,
}) {
  await sendText(
    "Homework mil gaya hai! NextSem Academy isko solve karke A4 Worksheet PDF taiyaar kar raha hai..."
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
    replyLines.push("", `Google Drive PDF Link: ${driveLink}`);
  } else {
    replyLines.push("", `Solution file: ${path.basename(pdfPath || htmlPath)}`);
  }

  const summaryText = replyLines.join("\n");
  await sendText(summaryText);

  const attachmentPath = pdfPath || htmlPath;
  if (sendDocument && attachmentPath) {
    await sendDocument(attachmentPath, solved.title || "NextSem-Solution");
  }

  if (notifyAdmin && driveLink) {
    await notifyAdmin(
      `*Homework PDF Saved to Drive*\nFrom: ${sender}\nSubject: ${solved.subject || "General"}\nLink: ${driveLink}`
    );
  }
}
