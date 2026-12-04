import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const [url, outputDirectory, learningPath, moduleName, unitOrder] = process.argv.slice(2);

if (!url || !outputDirectory || !learningPath || !moduleName || !unitOrder) {
  throw new Error("Usage: node tools/capture-learn-unit.mjs <url> <output-dir> <learning-path> <module-name> <unit-order>");
}

function decodeHtml(value) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)));
}

function extractElement(html, openingPattern, elementName) {
  const opening = openingPattern.exec(html);
  if (!opening || opening.index === undefined) return null;

  const tags = new RegExp(`<\\/?${elementName}\\b[^>]*>`, "gi");
  tags.lastIndex = opening.index;
  let depth = 0;
  let tag;
  while ((tag = tags.exec(html))) {
    depth += tag[0].startsWith("</") ? -1 : 1;
    if (depth === 0) return html.slice(opening.index, tags.lastIndex);
  }
  return null;
}

function extractDivById(html, id) {
  return extractElement(html, new RegExp(`<div\\b[^>]*\\bid=(['"])${id}\\1[^>]*>`, "i"), "div");
}

function extractTextAndImagesPanel(html) {
  return extractElement(html, /<div\b[^>]*\bdata-pivot=(?:"text"|'text')[^>]*>/i, "div");
}

function extractArticleContent(html) {
  const pattern = /<div\b[^>]*\bclass=(?:"content"|'content')[^>]*>/gi;
  const openings = [...html.matchAll(pattern)];
  const lastOpening = openings.at(-1);
  return lastOpening?.index === undefined ? null : extractElement(html.slice(lastOpening.index), /<div\b[^>]*\bclass=(?:"content"|'content')[^>]*>/i, "div");
}

function extractAssessmentForm(html) {
  return extractElement(html, /<form\b[^>]*\bid=(?:"question-container"|'question-container')[^>]*>/i, "form");
}

function inlineText(html) {
  return decodeHtml(html)
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .replace(/\|/g, "\\|")
    .trim();
}

function tablesToMarkdown(html) {
  return html.replace(/<table\b[^>]*>([\s\S]*?)<\/table>/gi, (_, tableHtml) => {
    const rows = [...tableHtml.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
      .map((row) => [...row[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((cell) => inlineText(cell[1])))
      .filter((row) => row.length > 0);
    if (rows.length === 0) return "";

    const width = Math.max(...rows.map((row) => row.length));
    const normalize = (row) => Array.from({ length: width }, (_, index) => row[index] ?? "");
    const [header, ...body] = rows.map(normalize);
    const line = (row) => `| ${row.join(" | ")} |`;
    return `\n\n${line(header)}\n${line(header.map(() => "---"))}\n${body.map(line).join("\n")}\n\n`;
  });
}

function assessmentToMarkdown(html) {
  const markers = [...html.matchAll(/<div\b[^>]*\bid=(?:"quiz-question-(\d+)"|'quiz-question-(\d+)')[^>]*>/gi)];
  if (markers.length === 0) return "";

  return markers.map((marker, index) => {
    const questionNumber = marker[1] ?? marker[2];
    const end = markers[index + 1]?.index ?? html.length;
    const questionHtml = html.slice(marker.index, end);
    const question = inlineText(questionHtml.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "");
    const choices = [...questionHtml.matchAll(/<label\b[^>]*\bclass=(?:"[^"]*\bquiz-choice\b[^"]*"|'[^']*\bquiz-choice\b[^']*')[^>]*>[\s\S]*?<p\b[^>]*>([\s\S]*?)<\/p>[\s\S]*?<\/label>/gi)]
      .map((choice) => inlineText(choice[1]));
    return `## Question ${questionNumber}\n\n${question}\n\n${choices.map((choice) => `- ${choice}`).join("\n")}`;
  }).join("\n\n") + "\n";
}

function toMarkdown(html) {
  const moduleContent = extractDivById(html, "module-unit-content");
  const articleContent = moduleContent ? null : extractArticleContent(html);
  const unitContent = moduleContent
    ?? articleContent
    ?? html.match(/<main\b[^>]*>[\s\S]*?<\/main>/i)?.[0]
    ?? html;
  const textAndImages = extractTextAndImagesPanel(unitContent);
  const assessment = extractAssessmentForm(html);
  if (assessment) return assessmentToMarkdown(assessment);
  const article = textAndImages ?? unitContent;
  const withoutNonContent = tablesToMarkdown(article)
    .replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<video\b[^>]*>[\s\S]*?<\/video>/gi, "");

  return decodeHtml(withoutNonContent)
    .replace(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi, "# $1\n\n")
    .replace(/<h([2-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (_, level, text) => `${"#".repeat(Number(level))} ${text}\n\n`)
    .replace(/<pre\b[^>]*><code\b[^>]*>([\s\S]*?)<\/code><\/pre>/gi, "```\n$1\n```\n\n")
    .replace(/<li\b[^>]*>([\s\S]*?)<\/li>/gi, "- $1\n")
    .replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, "$1\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim() + "\n";
}

const run = promisify(execFile);
const parsedUrl = new URL(url);
if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "learn.microsoft.com") {
  throw new Error("Only public HTTPS pages from learn.microsoft.com can be captured.");
}
const powershellUrl = url.replaceAll("'", "''");
const localHtmlPath = process.env.LEARN_HTML_PATH;
const renderOnly = process.env.LEARN_RENDER_ONLY === "1";
const originalHtml = localHtmlPath
  ? await readFile(localHtmlPath, "utf8")
  : Buffer.from((await run(
    "powershell.exe",
    [
      "-NoProfile",
      "-Command",
      `$ProgressPreference = 'SilentlyContinue'; $client = [System.Net.WebClient]::new(); [Convert]::ToBase64String($client.DownloadData('${powershellUrl}'))`,
    ],
    { maxBuffer: 20 * 1024 * 1024, encoding: "utf8" },
  )).stdout.trim(), "base64").toString("utf8");
const title = decodeHtml(originalHtml.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "Untitled unit")
  .replace(/<[^>]+>/g, "")
  .trim();
const contentMarkdown = `# ${title}\n\n${toMarkdown(originalHtml)}`;
const capturedAt = new Date().toISOString();
const hash = createHash("sha256").update(originalHtml).digest("hex");
const unitId = parsedUrl.pathname
  .replace(/^\/en-us\/training\/modules\//, "")
  .replace(/^\/+|\/+$/g, "")
  .replaceAll("/", "--");

await mkdir(outputDirectory, { recursive: true });
await writeFile(path.join(outputDirectory, "contenido.md"), contentMarkdown, "utf8");
if (!renderOnly) {
  await writeFile(path.join(outputDirectory, "original.html"), originalHtml, "utf8");
  await writeFile(
    path.join(outputDirectory, "manifest.json"),
    JSON.stringify({
      id: unitId,
      title,
      learningPath,
      module: moduleName,
      unitOrder: Number(unitOrder),
      sourceUrl: url,
      source: "Microsoft Learn",
      language: "en-us",
      capturedAt,
      originalHtmlSha256: hash,
      extraction: "HTML snapshot preserved; Markdown generated from the Text and images panel.",
    }, null, 2) + "\n",
    "utf8",
  );
}

console.log(`Captured: ${title}`);
