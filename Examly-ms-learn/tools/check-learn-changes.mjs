import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const argumentsList = process.argv.slice(2);
const writeMarkers = argumentsList.includes("--write");
const limitIndex = argumentsList.indexOf("--limit");
const limit = limitIndex === -1 ? Number.POSITIVE_INFINITY : Number(argumentsList[limitIndex + 1]);
const root = path.resolve(argumentsList.find((argument) => !argument.startsWith("--") && argument !== String(limit)) ?? "source/ai-103");

if (!Number.isFinite(limit) && limit !== Number.POSITIVE_INFINITY) {
  throw new Error("--limit must be followed by a positive number.");
}

async function findManifests(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findManifests(entryPath);
    return entry.name === "manifest.json" ? [entryPath] : [];
  }));
  return nested.flat();
}

async function downloadHtml(url) {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== "learn.microsoft.com") {
    throw new Error("Only public HTTPS pages from learn.microsoft.com can be checked.");
  }
  const powershellUrl = url.replaceAll("'", "''");
  const { stdout } = await run(
    "powershell.exe",
    ["-NoProfile", "-Command", `$ProgressPreference = 'SilentlyContinue'; $client = [System.Net.WebClient]::new(); [Convert]::ToBase64String($client.DownloadData('${powershellUrl}'))`],
    { maxBuffer: 20 * 1024 * 1024, encoding: "utf8" },
  );
  return Buffer.from(stdout.trim(), "base64").toString("utf8");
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

function comparableContent(html) {
  const unit = extractElement(html, /<div\b[^>]*\bid=(?:"module-unit-content"|'module-unit-content')[^>]*>/i, "div") ?? html;
  const textPanel = extractElement(unit, /<div\b[^>]*\bdata-pivot=(?:"text"|'text')[^>]*>/i, "div");
  const assessment = extractElement(html, /<form\b[^>]*\bid=(?:"question-container"|'question-container')[^>]*>/i, "form");
  return (assessment ?? textPanel ?? unit)
    .replace(/<(script|style|svg|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function contentHash(html) {
  return createHash("sha256").update(comparableContent(html)).digest("hex");
}

const checkedAt = new Date().toISOString();
const manifestPaths = (await findManifests(root)).slice(0, limit);
const report = { checkedAt, root, checked: manifestPaths.length, unchanged: 0, changed: 0, errors: 0, units: [] };

for (const manifestPath of manifestPaths) {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  try {
    const archivedHtml = await readFile(path.join(path.dirname(manifestPath), "original.html"), "utf8");
    const currentHtml = await downloadHtml(manifest.sourceUrl);
    const archivedHash = contentHash(archivedHtml);
    const currentHash = contentHash(currentHtml);
    const status = currentHash === archivedHash ? "unchanged" : "changed";
    report[status]++;
    report.units.push({ id: manifest.id, title: manifest.title, sourceUrl: manifest.sourceUrl, status, archivedContentSha256: archivedHash, currentContentSha256: currentHash });

    if (writeMarkers) {
      manifest.lastCheckedAt = checkedAt;
      manifest.lastCheckStatus = status;
      manifest.archivedContentSha256 = archivedHash;
      manifest.currentContentSha256 = currentHash;
      if (status === "changed") manifest.changeDetectedAt ??= checkedAt;
      else delete manifest.changeDetectedAt;
      await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");
    }
  } catch (error) {
    report.errors++;
    report.units.push({ id: manifest.id, title: manifest.title, sourceUrl: manifest.sourceUrl, status: "error", error: error.message });
  }
}

if (writeMarkers) {
  await mkdir(root, { recursive: true });
  await writeFile(path.join(root, "change-report.json"), JSON.stringify(report, null, 2) + "\n", "utf8");
}

console.log(JSON.stringify({ checked: report.checked, unchanged: report.unchanged, changed: report.changed, errors: report.errors, report: writeMarkers ? path.join(root, "change-report.json") : "not written (dry run)" }));
