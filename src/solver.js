import fs from "node:fs/promises";

/**
 * Solves incoming homework (Text, Image, or PDF) using Gemini REST API.
 * Returns structured JSON with subject, summary, and step-by-step Q&A items.
 * @param {{ type: string, text: string, filePath: string | null, mimeType: string }} payload
 */
export async function solveHomework(payload) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing in .env");
  }

  const systemPrompt = [
    "You are a helpful school/college tutor at NextSem Academy.",
    "Read the student's homework (text, image, or PDF) carefully.",
    "Extract every question and write a clear, accurate, step-by-step solution.",
    "Use LaTeX math ($...$ or $$...$$) for formulas where helpful.",
    "Respond ONLY in valid JSON with this exact schema:",
    '{ "subject": "string", "title": "string", "summary": "string", "items": [{ "qNo": "string", "question": "string", "steps": ["string"], "finalAnswer": "string" }] }',
  ].join(" ");

  const parts = [{ text: systemPrompt }];

  if (payload.text) {
    parts.push({ text: `Student note / text:\n${payload.text}` });
  }

  if (payload.filePath) {
    const fileBytes = await fs.readFile(payload.filePath);
    parts.push({
      inline_data: {
        mime_type: payload.mimeType,
        data: fileBytes.toString("base64"),
      },
    });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API failed (${res.status}): ${await res.text()}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  return JSON.parse(rawText);
}
