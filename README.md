# Essay Class

A focused essay writer that runs on your own Gemini API key. Give it a topic, pick a type, length and tone, and it writes a structured essay in the browser. Advanced tools cover outlining, editing, review and writing stats.

Built with React, TypeScript and Vite. No backend and no build-time secrets.

## Run it

```bash
npm install
npm run dev
```

Open the local URL, press **Add API key**, and paste a key from
[Google AI Studio](https://aistudio.google.com/apikey). The key stays in this
browser and goes only to Google's Gemini API.

```bash
npm run build    # type-check and build to dist/
npm run preview  # serve the built app
```

## What it does

- **Drafting** — argumentative, expository, persuasive, analytical, comparative and narrative essays. Short to extended lengths, four tones, audience and citation style.
- **Outline tool** — builds a section plan, then writes the essay from that plan.
- **Refine tool** — tighten, develop, add reasoning, simplify, raise the register, proofread, or run your own instruction.
- **Review tool** — a rubric-style read with scores for thesis, structure, evidence and clarity, plus concrete fixes.
- **Stats** — words, sentences, paragraphs, average sentence length, reading time, Flesch reading ease and grade level, live as the essay streams.
- **History** — the last 30 drafts stay on this device, ready to restore.
- **Export** — copy, download Markdown or print to PDF.

Everything except the Gemini request stays in the browser. Drafts and settings
use `localStorage`.

## Deploy

The build is a static site, so any static host works.

**Vercel** — import the repository. `vercel.json` sets the framework, build
command and output folder. No environment variables are needed.

**Cloudflare** — either connect the repository in Workers & Pages with build
command `npm run build` and output directory `dist`, or deploy the built assets
with Wrangler:

```bash
npm run build
npx wrangler deploy
```

`wrangler.jsonc` serves `dist/` as static assets with single-page fallback.

## Stack

React 19, TypeScript, Vite. Styling is hand-written CSS with a small design
token set: near-black panels, a single amber accent, Figtree for the interface
and Source Serif 4 for the essay page. Fonts load from Google Fonts.

## Project layout

```
src/
  App.tsx              state, generation flows, persistence
  components/          composer, draft, tools rail, key dialog, icons, markdown
  lib/gemini.ts        streaming and one-shot calls to the Gemini API
  lib/prompts.ts       essay, outline, edit and review prompts
  lib/text.ts          word counts, reading time, readability
  lib/storage.ts       local settings, brief, draft and history
  lib/export.ts        copy, download and print helpers
```
