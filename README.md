# form-render-site

Documentation site **+ live playground** for [`schema-form-engine`](../form-render), in one
independently-hostable Vite app. The playground is embedded directly in the docs
(the **Playground** section renders a live multi-step form via the shadcn adapter).

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
```

The package source is pulled from the sibling `../form-render/src` via a Vite alias
(see `vite.config.ts`). Edit the library there and the site hot-reloads.

## Build / host

```bash
npm run build      # → dist/  (static, deploy anywhere: Vercel/Netlify/Pages)
npm run preview
```

`dist/` is a self-contained static bundle — the form-render source is compiled in,
so the deployed site has no runtime dependency on the sibling folder.

## Structure

```
src/
├── main.tsx            # entry
├── Docs.tsx            # the documentation page (sidebar, TOC, scrollspy, search, sections)
├── Playground.tsx      # the live form demo, embedded in the docs
├── adapter.tsx         # form-render shadcn adapter (components + slots + field wrapper)
├── schema.ts           # the demo form schema (PostgreSQL connection)
├── content.ts          # nav + TOC + popular-card data
├── CodeBlock.tsx       # code block with copy button
├── useScrollSpy.ts     # active-section tracking
├── app.css / docs.css  # tailwind theme + docs niceties
├── components/ui/*     # shadcn components
└── lib/utils.ts        # cn()
```

## Decoupling from the sibling folder

To host without the `../form-render` source (e.g. once the package is published),
replace the two `schema-form-engine*` aliases in `vite.config.ts` (and the matching
`paths` in `tsconfig.json`) with a normal dependency:

```bash
npm i schema-form-engine
```
