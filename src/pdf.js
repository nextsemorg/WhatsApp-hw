import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
].filter(Boolean);

function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

async function findChrome() {
  for (const candidate of CHROME_CANDIDATES) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // try next
    }
  }
  return null;
}

/**
 * Builds NextSem A4 Portrait Worksheet HTML (16mm left spiral margin per Rule #25,
 * KaTeX math support, NS Academy header/footer) and exports a real PDF via local Chrome.
 */
export async function generateSolutionPdf({ sender, solved, outputDir }) {
  const absDir = path.resolve(outputDir);
  await fs.mkdir(absDir, { recursive: true });
  const stamp = Date.now();
  const htmlPath = path.join(absDir, `worksheet-solution-${stamp}.html`);
  const pdfPath = path.join(absDir, `worksheet-solution-${stamp}.pdf`);

  const itemsHtml = (solved.items || [])
    .map(
      (item, idx) => `
      <div class="qa-card">
        <div class="q-row">
          <span class="q-badge">${escapeHtml(item.qNo || `Q${idx + 1}`)}</span>
          <div class="q-text">${escapeHtml(item.question)}</div>
        </div>
        <div class="notebook-body">
          <ol class="steps">
            ${(item.steps || []).map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
          </ol>
          <div class="final-ans">
            <span class="ans-label">Final Answer:</span> ${escapeHtml(item.finalAnswer)}
          </div>
        </div>
      </div>`
    )
    .join("\n");

  const today = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(solved.title || "NextSem Worksheet Solution")}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"
    onload="renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}]});"></script>
  <style>
    @page { size: A4 portrait; margin: 12mm 12mm 14mm 16mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      font-size: 12.5px;
      line-height: 1.55;
      margin: 0;
    }
    .ws-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2.5px solid #0f172a;
      padding-bottom: 8px;
      margin-bottom: 12px;
    }
    .brand-row { display: flex; align-items: center; gap: 10px; }
    .ns-badge {
      background: #0f172a;
      color: #fff;
      font-weight: 900;
      font-size: 14px;
      padding: 5px 9px;
      border-radius: 6px;
      letter-spacing: 0.5px;
    }
    .brand-title { font-weight: 800; font-size: 15px; color: #0f172a; }
    .brand-sub { font-size: 11px; color: #475569; }
    .pill {
      background: #fef3c7;
      border: 1px solid #f59e0b;
      color: #92400e;
      font-weight: 700;
      font-size: 10.5px;
      padding: 3px 9px;
      border-radius: 999px;
    }
    .ws-title {
      font-size: 16px;
      font-weight: 800;
      margin: 0 0 10px 0;
      color: #1e293b;
    }
    .qa-card {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      margin-bottom: 12px;
      overflow: hidden;
      page-break-inside: avoid;
    }
    .q-row {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      background: #f8fafc;
      border-bottom: 1px solid #e2e8f0;
      padding: 8px 11px;
    }
    .q-badge {
      background: #0f172a;
      color: #fff;
      font-weight: 800;
      font-size: 11px;
      padding: 2px 8px;
      border-radius: 999px;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .q-text { font-weight: 700; color: #0f172a; }
    .notebook-body {
      padding: 8px 12px 10px 18px;
      border-left: 3px solid #ef4444;
      background: repeating-linear-gradient(
        to bottom,
        #ffffff 0px,
        #ffffff 21px,
        #eef2ff 22px
      );
    }
    .steps { margin: 2px 0 8px 16px; padding: 0; color: #12224d; }
    .steps li { margin-bottom: 4px; }
    .final-ans {
      background: #eff6ff;
      border: 1px solid #93c5fd;
      border-left: 4px solid #2563eb;
      border-radius: 4px;
      padding: 5px 10px;
      color: #1e3a8a;
      font-weight: 600;
    }
    .ans-label { font-weight: 800; color: #1d4ed8; }
    .ws-footer {
      margin-top: 14px;
      padding-top: 6px;
      border-top: 1px solid #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 10.5px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="ws-header">
    <div class="brand-row">
      <div class="ns-badge">NS</div>
      <div>
        <div class="brand-title">NextSem Academy • Homework Worksheet</div>
        <div class="brand-sub">Subject: ${escapeHtml(solved.subject || "General")} | Student: ${escapeHtml(sender)} | ${today}</div>
      </div>
    </div>
    <div class="pill">A4 SOLUTION SHEET</div>
  </div>
  <h1 class="ws-title">${escapeHtml(solved.title || "Step-by-Step Solutions")}</h1>
  ${itemsHtml || "<p>No questions extracted.</p>"}
  <div class="ws-footer">
    <span>NextSem Academy • Er. Manoj Kumar</span>
    <span>worksheet.nextsem.online</span>
  </div>
</body>
</html>`;

  await fs.writeFile(htmlPath, html, "utf8");

  const chromePath = await findChrome();
  if (chromePath) {
    try {
      const profileDir = path.join(os.tmpdir(), "nextsem-chrome-pdf");
      await execFileAsync(chromePath, [
        "--headless=new",
        "--disable-gpu",
        "--no-pdf-header-footer",
        `--user-data-dir=${profileDir}`,
        "--virtual-time-budget=3000",
        `--print-to-pdf=${pdfPath}`,
        pathToFileURL(htmlPath).href,
      ]);
      await fs.access(pdfPath);
      return { htmlPath, pdfPath };
    } catch (err) {
      console.warn("[PDF] Chrome headless failed:", err.message);
    }
  }

  return { htmlPath, pdfPath: null };
}
