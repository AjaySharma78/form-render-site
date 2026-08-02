# form-render-site

Documentation site **+ live playground** for [`schema-form-engine`](../form-render), in one
independently-hostable Vite app. The docs cover **both engine versions** — switch
v1 ⇄ v2 from the header dropdown (persisted, shareable via `?v=`).

The v2 **Playground** (`/playground`) is a full builder:

- **Build** — a drag-and-drop visual builder: palette + sortable canvas, a property
  panel (name/label/validation/options), a full condition-tree editor for
  `visibleWhen`/`requiredWhen`/`disabledWhen` (all/any nesting, every operator, `$field`
  refs), and step management (reorder/rename/delete, a review-step toggle, and
  single-page ⇄ multi-step conversion that **remembers your step layout in
  `localStorage`** so converting back restores it instead of collapsing everything
  into one step). Mobile opens the property panel in a Sheet instead of a stacked
  column. Every edit is just a rewrite of the same schema text the JSON tab shows —
  no separate builder-only state.
- **Preview** — the schema rendered live through the shadcn adapter (arrays,
  computed fields, masks, uploads, review steps all work).
- **JSON** — a Monaco editor with autocomplete/lint from the official JSON
  Schema (`/schema.json`).
- **✨ AI** — generate a validated schema from a description or a screenshot (BYO
  Anthropic/OpenAI/Google key; sent browser → provider directly, kept in
  sessionStorage only, scoped per provider).
- **Templates** dropdown (job application, invoice, event registration,
  onboarding wizard, insurance quote, contact form), **Share** (schema
  compressed into the URL via lz-string), and **Copy as prompt**.

Crash isolation: every tab (Build/JSON/AI/Preview) has its own error boundary, plus a
root boundary in `main.tsx` — a broken render shows a message, not a white page.

The v1 playground renders through the *real published* `schema-form-engine@0.1.3`
(installed as the `schema-form-engine-v1` npm alias) — the two versions coexist
exactly as documented in the engine's MIGRATION.md.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm test            # vitest — pure builder/condition-tree logic (model.ts, conditions.ts)
```

The site consumes `schema-form-engine` as a normal npm dependency (currently `^2.0.0`
from the registry). After an engine release, bump it the usual way:

```bash
cd form-render-site
npm i schema-form-engine@latest   # or @next while testing a pre-release
```

### Optional: hot-reload against the local engine source

For rapid engine development (editing `../form-render/src` and seeing it live here
without a build/pack/install cycle), add aliases to `vite.config.ts`'s `resolve`:

```ts
const ENGINE = resolve(__dirname, "../form-render");
// ...
resolve: {
  alias: [
    { find: "schema-form-engine/adapters/html", replacement: resolve(ENGINE, "src/adapters/html.tsx") },
    { find: "schema-form-engine/ai", replacement: resolve(ENGINE, "src/ai/index.ts") },
    { find: "schema-form-engine/schema.json", replacement: resolve(ENGINE, "schema.json") },
    { find: /^schema-form-engine$/, replacement: resolve(ENGINE, "src/index.ts") },
    { find: "@", replacement: resolve(__dirname, "src") },
  ],
  dedupe: ["react", "react-dom", "react-hook-form", "zod", "@hookform/resolvers"],
},
server: { fs: { allow: [".", ENGINE] } },
```

plus matching `paths` in `tsconfig.json`. **Remove these before deploying** — the
shipped site should run the same published package npm users install, not a local
checkout. (`dedupe` matters: the engine repo has its own devDeps, and two copies of
React crash hooks.)

## Build / host

```bash
npm run build      # → dist/  (static, deploy anywhere: Vercel/Netlify/Pages)
npm run preview
```

`dist/` is a self-contained static bundle — the engine is compiled in as a normal
dependency, so the deployed site has no runtime dependency on the sibling folder.
`public/schema.json` is the official FormSchema JSON Schema (referenced by
`"$schema"` pragmas and the Monaco editor); re-copy it from `../form-render/schema.json`
after schema-affecting engine changes, or just bump the `schema-form-engine` dependency
and re-run `npm run build` (nothing here reads from the sibling folder directly).

## Structure

```
src/
├── main.tsx                        # entry: root ErrorBoundary + Theme/Version providers + 2-route micro-router
├── pages/
│   ├── Docs.tsx                    # the documentation page ("/")
│   └── PlaygroundPage.tsx          # the full-page playground ("/playground")
├── components/version-provider.tsx # v1 ⇄ v2 switch (localStorage + ?v=)
├── components/ErrorBoundary.tsx    # shared crash boundary (used per-tab + wraps Preview)
├── components/docs/*               # header, sidebar, TOC, search, sections
│   └── DocsContentV2.tsx           # the "New in v2" sections
├── components/playground/
│   ├── PlaygroundBuilder.tsx       # tabs (Build/Preview/JSON/AI), templates, share, dirty-check
│   ├── SchemaEditor.tsx            # Monaco + JSON-Schema autocomplete
│   └── AiPanel.tsx                 # BYO-key AI generation (anthropic/openai/google, abortable)
├── components/builder/
│   ├── model.ts                    # pure schema ops (add/move/rename/remove field & step,
│   │                                #   flat⇄step conversion, step-layout snapshot/restore)
│   ├── conditions.ts               # pure Visibility-tree ops (the condition editor's core)
│   ├── BuilderTab.tsx               # canvas, toolbar, dnd-kit sortable, dialogs
│   ├── PropertyPanel.tsx           # field inspector (validation, options, conditions)
│   ├── ConditionEditor.tsx         # visibleWhen/requiredWhen/disabledWhen tree UI
│   └── *.test.ts                   # vitest — run via `npm test`
├── components/Playground.tsx       # v1 demo (runs on published 0.1.3)
├── components/HtmlPlayground.tsx   # unstyled html-adapter demo
├── adapters/shadcn.tsx             # shadcn adapter (incl. v2 Array/Review slots)
├── lib/safe-storage.ts             # localStorage/sessionStorage that never throws
├── data/schema.ts                  # v1 demo schema (PostgreSQL connection)
├── data/schema-v2.ts               # v2 demo schema (job application)
├── data/templates.ts               # playground gallery + demo formulas/uploaders/resolvers
└── data/content.ts                 # version-aware nav / TOC / popular cards
```
