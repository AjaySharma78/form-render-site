# form-render-site

Documentation site **+ live playground** for [`schema-form-engine`](../form-render), in one
independently-hostable Vite app. The docs cover **both engine versions** — switch
v1 ⇄ v2 from the header dropdown (persisted, shareable via `?v=`).

The v2 **Playground** section is a full builder:

- **Preview** — the schema rendered live through the shadcn adapter (arrays,
  computed fields, masks, uploads, review steps all work).
- **JSON** — a Monaco editor with autocomplete/lint from the official JSON
  Schema (`/schema.json`).
- **✨ AI** — generate a validated schema from a description (BYO Anthropic/
  OpenAI key; sent browser → provider directly, kept in sessionStorage only).
- **Templates** dropdown (job application, invoice, event registration,
  onboarding wizard, insurance quote, contact form), **Share** (schema
  compressed into the URL via lz-string), and **Copy as prompt**.

The v1 playground renders through the *real published* `schema-form-engine@0.1.3`
(installed as the `schema-form-engine-v1` npm alias) — the two versions coexist
exactly as documented in the engine's MIGRATION.md.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
```

The site consumes `schema-form-engine` as the **installed package** (currently
the packed `../form-render/schema-form-engine-2.0.0-rc.1.tgz`; the registry
version after publish). After changing the engine, refresh the artifact:

```bash
cd ../form-render && npm run build && npm pack
cd ../form-render-site && npm i ../form-render/schema-form-engine-2.0.0-rc.1.tgz
```

### Optional: hot-reload against the local engine source

For rapid engine development you can alias the package to `../form-render/src`
so edits hot-reload without the build/pack/install cycle. Add to
`vite.config.ts` `resolve`:

```ts
alias: [
  { find: "schema-form-engine/adapters/html", replacement: resolve(ENGINE, "src/adapters/html.tsx") },
  { find: "schema-form-engine/ai", replacement: resolve(ENGINE, "src/ai/index.ts") },
  { find: "schema-form-engine/schema.json", replacement: resolve(ENGINE, "schema.json") },
  { find: /^schema-form-engine$/, replacement: resolve(ENGINE, "src/index.ts") },
  { find: "@", replacement: resolve(__dirname, "src") },
],
dedupe: ["react", "react-dom", "react-hook-form", "zod", "@hookform/resolvers"],
// + server: { fs: { allow: [".", ENGINE] } }  with  const ENGINE = resolve(__dirname, "../form-render")
```

plus the matching `tsconfig.json` `paths`. **Remove the aliases before
deploying** so the shipped site runs the same artifact npm users install.
(`dedupe` is required — the engine repo has its own devDeps and two Reacts
crash hooks.)

## Build / host

```bash
npm run build      # → dist/  (static, deploy anywhere: Vercel/Netlify/Pages)
npm run preview
```

`dist/` is a self-contained static bundle — the engine source is compiled in,
so the deployed site has no runtime dependency on the sibling folder.
`public/schema.json` is the official FormSchema JSON Schema (referenced by
`"$schema"` pragmas and the Monaco editor); re-copy it from `../form-render`
after schema-affecting engine changes.

## Structure

```
src/
├── main.tsx                       # entry (Theme + Version providers)
├── pages/Docs.tsx                 # the documentation page
├── components/version-provider.tsx# v1 ⇄ v2 switch (localStorage + ?v=)
├── components/docs/*              # header, sidebar, TOC, search, sections
│   └── DocsContentV2.tsx          # the "New in v2" sections
├── components/playground/
│   ├── PlaygroundBuilder.tsx      # tabs, templates, share, error boundary
│   ├── SchemaEditor.tsx           # Monaco + JSON-Schema autocomplete
│   └── AiPanel.tsx                # BYO-key AI generation
├── components/Playground.tsx      # v1 demo (runs on published 0.1.3)
├── components/HtmlPlayground.tsx  # unstyled html-adapter demo
├── adapters/shadcn.tsx            # shadcn adapter (incl. v2 Array/Review slots)
├── data/schema.ts                 # v1 demo schema (PostgreSQL connection)
├── data/schema-v2.ts              # v2 demo schema (job application)
├── data/templates.ts              # playground gallery + demo formulas/uploaders/resolvers
└── data/content.ts                # version-aware nav / TOC / popular cards
```

## Decoupling from the sibling folder

To host without the `../form-render` checkout (e.g. once v2 is published),
remove the `schema-form-engine*` aliases from `vite.config.ts` (and the matching
`paths` in `tsconfig.json`) — the installed package (currently the packed
`schema-form-engine-2.0.0-rc.1.tgz`) takes over. Swap that for the registry
version after `npm publish`:

```bash
npm i schema-form-engine@2
```
