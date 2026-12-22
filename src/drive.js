/**
 * Placeholder/Hook for uploading generated A4 PDFs to
 * worksheet.nextsem@gmail.com Google Drive (worksheets by NextSem) per Rule #9 & #14.
 * Returns shareable Drive URL once Google Drive credentials are configured.
 * @param {string | null} pdfPath
 */
export async function uploadPdfToDrive(pdfPath) {
  if (!pdfPath) return null;
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.log("[Drive] GOOGLE_APPLICATION_CREDENTIALS not set — skipping Drive upload.");
    return null;
  }

  // TODO: Wire googleapis Drive v3 upload into GOOGLE_DRIVE_FOLDER_ID
  // (1YEr6b6qGpaRpYBgdItVr1VHmrOFWVgAq) when service account / OAuth is added.
  console.log(`[Drive] Ready to upload ${pdfPath} to folder ${process.env.GOOGLE_DRIVE_FOLDER_ID}`);
  return null;
}
