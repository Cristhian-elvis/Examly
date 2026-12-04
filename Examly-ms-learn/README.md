# AI-103 Microsoft Learn source archive

This repository preserves the public English **Text and images** content from the four Microsoft Learn learning paths used for AI-103. Each unit contains:

- `original.html`: the downloaded source page.
- `contenido.md`: the searchable Markdown rendering.
- `manifest.json`: source URL, hashes, capture metadata, and change-check status.

The exam scope is archived separately in [`source/ai-103/00-study-guide-ai-103`](source/ai-103/00-study-guide-ai-103). Use this study guide first to determine the assessed skill and its weighting before choosing learning-path content or generating questions.

## Detect changes in Microsoft Learn

Run a dry check first. It downloads the current public page for every unit and compares a normalized content hash with the archived source; it does not modify any files. This ignores volatile page-shell HTML such as UI state and focuses on the text lesson or assessment.

```powershell
node tools/check-learn-changes.mjs
```

To mark each manifest and write `source/ai-103/change-report.json`:

```powershell
node tools/check-learn-changes.mjs --write
```

For a quick connectivity test, check one unit only:

```powershell
node tools/check-learn-changes.mjs --limit 1
```

`changed` means the live Microsoft Learn HTML differs from the archived source. Review the affected unit before recapturing it with `tools/capture-learn-unit.mjs`; recapturing replaces the archived HTML and Markdown with the current source.

## Generate questions later

An AI should retrieve relevant `contenido.md` sections, generate a question and answer, and retain the unit URL and heading as evidence. It should state when the archive has no supporting source instead of guessing.
