import { Section, Pill } from "./Section";
import { CodeBlock as Code } from "@/components/CodeBlock";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/** The "New in v2" documentation sections (rendered only when v2 is selected). */
export function DocsContentV2() {
  return (
    <>
      <Section id="v2-overview" title="What's new in v2">
        <p>
          v2 keeps the v1 contract (your schemas keep working) and adds the pieces that make the
          engine complete — plus an AI story built on the fact that the whole form is just JSON.
        </p>
        <ScrollArea className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Feature</TableHead>
                <TableHead>Schema / API</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow><TableCell>Repeatable groups</TableCell><TableCell><Pill>type: "array"</Pill> + <Pill>item.fields</Pill>, min/max rows, reorder</TableCell></TableRow>
              <TableRow><TableCell>Computed values & reactions</TableCell><TableCell><Pill>computed</Pill> + <Pill>formulas</Pill> prop; <Pill>effects</Pill></TableCell></TableRow>
              <TableRow><TableCell>Typed schemas</TableCell><TableCell><Pill>defineSchema</Pill>, <Pill>InferValues</Pill>, <Pill>{"FormRender<TValues>"}</Pill></TableCell></TableRow>
              <TableRow><TableCell>Async validation, fixed</TableCell><TableCell>re-checked at submit; <Pill>validating</Pill> gates the button</TableCell></TableRow>
              <TableRow><TableCell>Uploads</TableCell><TableCell><Pill>upload</Pill> + <Pill>uploaders</Pill> — progress, gating, File→URL swap</TableCell></TableRow>
              <TableRow><TableCell>Richer conditions</TableCell><TableCell><Pill>isEmpty</Pill>, <Pill>matches</Pill>, <Pill>contains</Pill>, <Pill>{"{ $field }"}</Pill> comparisons</TableCell></TableRow>
              <TableRow><TableCell>Wizard upgrades</TableCell><TableCell>clickable stepper, controlled <Pill>step</Pill>, <Pill>review</Pill> steps</TableCell></TableRow>
              <TableRow><TableCell>Polish</TableCell><TableCell>input <Pill>mask</Pill>, <Pill>tooltip</Pill>, <Pill>settings.columns</Pill>, <Pill>hiddenValues: "keep"</Pill>, a11y wiring</TableCell></TableRow>
              <TableRow><TableCell>AI generation</TableCell><TableCell><Pill>schema-form-engine/ai</Pill>, CLI <Pill>generate</Pill>/<Pill>validate</Pill>, official JSON Schema</TableCell></TableRow>
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <p>
          Everything below is live in the <a className="underline" href="#playground">playground</a>.
        </p>
      </Section>

      <Section id="v2-arrays" title="Repeatable Groups">
        <p>
          <Pill>type: "array"</Pill> renders <Pill>item.fields</Pill> once per row with
          add/remove/reorder controls. Conditions inside rows address <strong>row siblings</strong>{" "}
          by bare name; prefix <Pill>$.</Pill> to reference a root field. Arrays nest to 3 levels.
        </p>
        <Code lang="jsonc">{`{
  "name": "roles", "type": "array", "label": "Work experience",
  "addText": "Add role", "defaultItems": 1, "sortable": true,
  "item": {
    "fields": [
      { "name": "company", "type": "text",
        "validation": { "required": { "message": "Required" } } },
      { "name": "current", "type": "switch", "label": "Current role" },
      { "name": "reasonForLeaving", "type": "text",
        "visibleWhen": { "field": "current", "not": true } }   // per-row
    ],
    "layout": [["company"], ["current"], ["reasonForLeaving"]]
  },
  "validation": {
    "minItems": { "value": 1, "message": "Add at least one role." },
    "maxItems": { "value": 5, "message": "Five max." }
  }
}`}</Code>
        <p>
          Rows submit as nested JSON (<Pill>{`roles: [{ company, current, … }]`}</Pill>); row-level
          errors land on the exact row input. The Add/Remove/Move chrome renders through two new
          slots, <Pill>ArrayField</Pill> and <Pill>ArrayItem</Pill>.
        </p>
      </Section>

      <Section id="v2-computed" title="Computed Values & Reactions">
        <p>
          Derived fields live in the schema; the math is injected so JSON stays serializable.
          Computed fields derive on mount and whenever an input changes, render read-only (unless{" "}
          <Pill>editable</Pill>), and work <strong>per row</strong> inside arrays — a whole array can
          be an input for grand totals.
        </p>
        <Code>{`// schema
{ "name": "totalYears", "type": "number",
  "computed": { "formula": "totalYears", "inputs": ["roles"] } }

// app
<FormRender
  formulas={{
    totalYears: ({ roles }) => roles.reduce((s, r) => s + (r.years || 0), 0),
  }}
  …
/>`}</Code>
        <p>
          Reactions are static writes declared on the field that triggers them — no code at all:
        </p>
        <Code lang="jsonc">{`{ "name": "country", "type": "select", "options": [...],
  "effects": [
    { "when": { "field": "country", "notEmpty": true }, "set": { "state": "" } },
    { "when": { "field": "country", "is": "US" }, "set": { "currency": "USD" } }
  ] }`}</Code>
        <p>
          Effects fire on change (never on mount), and <Pill>validateSchema</Pill> rejects
          computed/effect cycles at dev time.
        </p>
      </Section>

      <Section id="v2-typed" title="Typed Values">
        <p>
          Author the schema with <Pill>defineSchema</Pill> (preserves literals) and derive the
          submitted-values type — required fields non-optional, options narrowed to their literal
          values, array rows recursive:
        </p>
        <Code>{`import { defineSchema, FormRender, type InferValues } from "schema-form-engine";

const schema = defineSchema({
  id: "signup", version: 1,
  fields: [
    { name: "email", type: "email",
      validation: { required: { message: "Required" } } },
    { name: "plan", type: "select",
      options: [{ value: "free", label: "Free" }, { value: "pro", label: "Pro" }] },
  ],
});

type Values = InferValues<typeof schema>;
// → { email: string; plan?: "free" | "pro" }

<FormRender<Values> schema={schema} onSubmit={(v) => v.email} … />`}</Code>
      </Section>

      <Section id="v2-uploads" title="Uploaders">
        <p>
          Name an uploader on a file field and inject the function — the engine uploads on
          selection with per-file progress, aborts removed files, <strong>disables submit while
          anything is in flight</strong>, and swaps <Pill>File → URL</Pill> in the payload before{" "}
          <Pill>onSubmit</Pill>. Zod still validates the real Files.
        </p>
        <Code>{`// schema: { "name": "resume", "type": "file", "upload": "s3" }
<FormRender
  uploaders={{
    s3: async (file, { signal, onProgress }) => {
      const { uploadUrl, publicUrl } = await presign(file, { signal });
      await putWithProgress(uploadUrl, file, { signal, onProgress });
      return publicUrl;             // ← what onSubmit receives
    },
  }}
  onSubmit={(values) => save(values)}   // values.resume is a URL string
/>`}</Code>
      </Section>

      <Section id="v2-ai" title="AI Generation">
        <p>
          The schema was designed to be LLM-generatable: flat JSON, declarative everything, code
          referenced by name. v2 packages that — describe a form (or paste a screenshot), get
          validated JSON. Try it with zero code in the{" "}
          <a className="font-medium underline underline-offset-4" href="#playground">
            Playground
          </a>
          's ✨ AI tab — attach or paste a screenshot of any form to recreate it. The full CLI
          flow, step by step:
        </p>

        <h3 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Step 1 — Install
        </h3>
        <p>
          The CLI ships inside the package — no separate install. (No project?{" "}
          <Pill>npx schema-form-engine@2 generate "…"</Pill> works in an empty directory too.)
        </p>
        <Code lang="bash">{`npm i schema-form-engine`}</Code>

        <h3 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Step 2 — Provide an API key
        </h3>
        <p>
          Anthropic, OpenAI, and Google all work; the CLI picks whichever key is set (several set →
          Anthropic wins). The key goes <strong>directly to the provider</strong> — no middleman.
        </p>
        <Code lang="bash">{`# macOS / Linux — set one of:
export ANTHROPIC_API_KEY=sk-ant-…
export OPENAI_API_KEY=sk-…
export GOOGLE_API_KEY=AIza…            # GEMINI_API_KEY works too

# Windows PowerShell
$env:ANTHROPIC_API_KEY = "sk-ant-…"`}</Code>

        <h3 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Step 3 — Describe the form
        </h3>
        <Code lang="bash">{`npx schema-form-engine generate "a job application form with personal \\
  details, a repeatable work experience section, resume upload (pdf, \\
  max 5MB) and a review step"`}</Code>
        <p>
          That writes <Pill>form.json</Pill> — already run through <Pill>validateSchema</Pill>{" "}
          (invalid first attempts get one automatic repair round with the errors fed back), and
          stamped with <Pill>"$schema"</Pill> so your editor lints and autocompletes it.
        </p>

        <h3 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Options
        </h3>
        <ScrollArea className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Flag</TableHead>
                <TableHead>Effect</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow><TableCell><Pill>--out quote.json</Pill></TableCell><TableCell className="text-muted-foreground">output path (default form.json)</TableCell></TableRow>
              <TableRow><TableCell><Pill>--provider anthropic | openai | google</Pill></TableCell><TableCell className="text-muted-foreground">override the auto-detected provider</TableCell></TableRow>
              <TableRow><TableCell><Pill>--model &lt;id&gt;</Pill></TableCell><TableCell className="text-muted-foreground">override the defaults (claude-sonnet-5 / gpt-5.1 / gemini-2.5-flash)</TableCell></TableRow>
              <TableRow><TableCell><Pill>--image screenshot.png</Pill></TableCell><TableCell className="text-muted-foreground">replicate an existing form from a picture (png/jpg/webp/gif)</TableCell></TableRow>
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>

        <h3 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Step 4 — Check it (optional, CI-friendly)
        </h3>
        <Code lang="bash">{`npx schema-form-engine validate form.json   # exit 0 = valid, exit 1 + problem list`}</Code>

        <h3 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Step 5 — Render it
        </h3>
        <Code>{`import { FormRender } from "schema-form-engine";
import { shadcnComponents, shadcnSlots } from "./lib/form-render-shadcn";
import schema from "./form.json";

<FormRender schema={schema} components={shadcnComponents}
  slots={shadcnSlots} onSubmit={save} />;`}</Code>
        <p>
          Heads-up: if the generated schema references injected code — a <Pill>computed</Pill>{" "}
          formula, <Pill>optionsSource</Pill> loader, or <Pill>asyncValidation</Pill> resolver —
          those names are the model's suggestions; supply them via the{" "}
          <Pill>formulas</Pill> / <Pill>loaders</Pill> / <Pill>resolvers</Pill> props or remove
          them. (The system prompt tells the model to avoid these unless you ask.)
        </p>

        <h3 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Programmatic &amp; your own agent
        </h3>
        <p>Server-side (plain fetch, no SDK deps, safe in server actions):</p>
        <Code>{`import { generateFormSchema } from "schema-form-engine/ai";

const { schema, repaired } = await generateFormSchema({
  prompt: "an event registration form with ticket quantity and computed total",
  provider: "anthropic",   // or "openai" | "google"
  apiKey: process.env.ANTHROPIC_API_KEY!,
  // image: { base64, mediaType: "image/png" },   // screenshot → form
});
// already ran validateSchema (+ one auto-repair round) — render it directly`}</Code>
        <p>
          Building your own agent? Import <Pill>AI_SYSTEM_PROMPT</Pill> (or use the playground's{" "}
          <strong>Copy as prompt</strong> button) and pair it with the official JSON Schema — add{" "}
          <Pill>"$schema": "https://schema-form-engine.vercel.app/schema.json"</Pill> to your form
          files for editor autocomplete. Or skip the setup entirely and use the{" "}
          <a className="font-medium underline underline-offset-4" href="#playground">
            playground's AI tab
          </a>{" "}
          right here.
        </p>
      </Section>

      <Section id="v2-mcp" title="Agents & MCP">
        <p>
          v2.1 ships a <strong>Model Context Protocol server</strong>, so coding agents — Claude
          Code, Cursor, VS Code, anything MCP — can generate and validate form schemas as
          first-class tools. Tell your agent <em>"add a checkout form to my app"</em> and it
          produces a schema that's already been through <Pill>validateSchema</Pill>.
        </p>

        <h3 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Setup
        </h3>
        <p>
          The MCP SDK is an <strong>optional</strong> peer dependency — only needed where the
          server runs:
        </p>
        <Code lang="bash">{`npm i @modelcontextprotocol/sdk

# Claude Code
claude mcp add form-render -- npx -y schema-form-engine mcp`}</Code>
        <p>Cursor (<Pill>.cursor/mcp.json</Pill>) and VS Code (<Pill>.vscode/mcp.json</Pill>):</p>
        <Code lang="jsonc">{`{
  "mcpServers": {
    "form-render": { "command": "npx", "args": ["-y", "schema-form-engine", "mcp"] }
  }
}`}</Code>

        <h3 className="mt-6 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Tools
        </h3>
        <ScrollArea className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tool</TableHead>
                <TableHead>What it does</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow><TableCell><Pill>validate_form_schema</Pill></TableCell><TableCell className="text-muted-foreground">checks structure/refs/cycles; returns problems, never crashes — works offline</TableCell></TableRow>
              <TableRow><TableCell><Pill>get_schema_reference</Pill></TableCell><TableCell className="text-muted-foreground">the official JSON Schema + the AI system prompt, for agents authoring schemas themselves</TableCell></TableRow>
              <TableRow><TableCell><Pill>list_field_types</Pill></TableCell><TableCell className="text-muted-foreground">every field type + Field property with descriptions</TableCell></TableRow>
              <TableRow><TableCell><Pill>generate_form_schema</Pill></TableCell><TableCell className="text-muted-foreground">description and/or screenshot path → validated schema (needs ANTHROPIC_API_KEY / OPENAI_API_KEY / GOOGLE_API_KEY in the server's env)</TableCell></TableRow>
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <p>
          The validation and reference tools work with <strong>no API key at all</strong> — an
          agent can author schemas itself and only use the engine to verify them.
        </p>
      </Section>

      <Section id="v2-migration" title="Migrating from v1">
        <p>Most v1 schemas run on v2 unchanged. The mechanical changes:</p>
        <ul className="ml-5 list-disc space-y-1">
          <li>zod peer floor is <Pill>≥3.25</Pill> (Zod 4 supported — pair it with resolvers ≥5).</li>
          <li>Field names may not contain dots (they're path segments now).</li>
          <li>Persisted drafts are versioned; v1 drafts are discarded unless you pass <Pill>migrateDraft</Pill>.</li>
          <li>Custom <Pill>Stepper</Pill> slots: steps gained <Pill>visited</Pill> + the slot gets <Pill>onStepClick</Pill>.</li>
          <li>Numeric option values submit as numbers, not strings.</li>
        </ul>
        <p>
          Running both at once (gradual migration) works via npm aliases — each form is fully
          self-contained:
        </p>
        <Code lang="bash">{`npm i schema-form-engine@2
npm i schema-form-engine-v1@npm:schema-form-engine@0.1.3`}</Code>
        <p>
          (That's exactly how this site renders the v1 playground while documenting v2.) Full
          details in the package's <Pill>MIGRATION.md</Pill>.
        </p>
      </Section>
    </>
  );
}
