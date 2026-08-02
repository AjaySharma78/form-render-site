import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section, Pill } from "./Section";
import { CodeBlock as Code } from "@/components/CodeBlock";
import { Playground } from "@/components/Playground";
import { HtmlPlayground } from "@/components/HtmlPlayground";
import { DocsContentV2 } from "./DocsContentV2";
import { useDocsVersion } from "@/components/version-provider";
import { Separator } from "@/components/ui/separator";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function DocsContent() {
  const { version } = useDocsVersion();
  const isV2 = version === "v2";
  return (
    <>
      <Section id="introduction" title="Introduction">
        <p>
          Describe a form once as JSON and form-render handles layout, validation, conditional fields,
          multi-step navigation, files, and submission. The schema is the public API; the UI is yours.
        </p>
        <ul className="ml-5 list-disc space-y-1">
          <li>Validation compiles to <Pill>Zod</Pill>; state is managed by <Pill>React Hook Form</Pill>.</li>
          <li>Zero UI in the core — render via an injectable <Pill>components</Pill> map and <Pill>slots</Pill>.</li>
          <li>Conditional groups use <Pill>visibleWhen</Pill>, not bespoke arrays.</li>
          {isV2 && (
            <li>
              v2 adds repeatable groups, computed values, typed schemas, uploads and{" "}
              <a className="font-medium underline underline-offset-4" href="#v2-ai">AI generation</a>.
            </li>
          )}
        </ul>
      </Section>

      <Section id="installation" title="Installation">
        {isV2 ? (
          <>
            <Code lang="bash">{`npm i schema-form-engine react-hook-form zod @hookform/resolvers`}</Code>
            <p>
              Needs <Pill>zod ≥3.25</Pill>; Zod 4 works too — pair it with{" "}
              <Pill>@hookform/resolvers ≥5</Pill>.
            </p>
            <h4 className="mt-4 mb-1.5 text-sm font-semibold text-foreground">
              Picking a version
            </h4>
            <Code lang="bash">{`npm i schema-form-engine          # v2 — the current stable (latest)
npm i schema-form-engine@0.1.3   # v1 — the previous major, still available
npm i schema-form-engine@2.0.0   # pin an exact version`}</Code>
            <p>
              Already on v1 and migrating gradually? Run <strong>both at once</strong> — install
              v1 under an npm alias so old and new forms coexist in the same app:
            </p>
            <Code lang="bash">{`npm i schema-form-engine@2
npm i schema-form-engine-v1@npm:schema-form-engine@0.1.3`}</Code>
            <p>
              Old forms keep importing from <Pill>schema-form-engine-v1</Pill>, new ones from{" "}
              <Pill>schema-form-engine</Pill> — details in the{" "}
              <a className="font-medium underline underline-offset-4" href="#v2-migration">
                migration guide
              </a>
              . Staying on v1? Switch these docs with the version picker in the header.
            </p>
          </>
        ) : (
          <>
            <Code lang="bash">{`npm i schema-form-engine@0.1.3 react-hook-form zod @hookform/resolvers`}</Code>
            <p>
              You're reading the <strong>v1 docs</strong> — pin <Pill>@0.1.3</Pill> as above,
              because a plain <Pill>npm i schema-form-engine</Pill> now installs{" "}
              <strong>v2</strong> (the current stable). Switch to v2 in the header for repeatable
              groups, computed values, uploads and AI generation — or run both side-by-side via an
              npm alias (see the v2 migration guide).
            </p>
          </>
        )}
      </Section>

      <Section id="quick-start" title="Quick Start">
        <p>Render a schema with the built-in unstyled HTML adapter:</p>
        <Code>{`import { FormRender } from "schema-form-engine";
import { htmlComponents } from "schema-form-engine/adapters/html";
import schema from "./login.json";

export function LoginForm() {
  return (
    <FormRender
      schema={schema}
      components={htmlComponents}
      onSubmit={(values) => console.log(values)}
    />
  );
}`}</Code>
        <p>
          Here it is live — <strong>no shadcn, no UI library</strong>. This is the{" "}
          <strong>exact same JSON</strong> as the <Pill>Playground</Pill> below (multi-step, conditional
          fields, validation, files, multi-select), but rendered through the built-in{" "}
          <Pill>htmlComponents</Pill> adapter with ~40 lines of plain CSS styling its stable{" "}
          <Pill>fr-*</Pill> class hooks. The package ships zero CSS — same schema in, same form out, just a
          different look.
        </p>
        <div className="mt-4">
          <HtmlPlayground />
        </div>
      </Section>

      <Section id="playground" title="Playground">
        {isV2 ? (
          <>
            <p>
              The playground has its own full-page workspace now: a <strong>visual builder</strong>{" "}
              (drag/click fields onto the canvas, edit validation and a full condition-tree editor
              for <Pill>visibleWhen</Pill>/<Pill>requiredWhen</Pill>/<Pill>disabledWhen</Pill> in the
              property panel, manage steps and a review-step toggle — the JSON writes itself, and
              switching between single-page and multi-step remembers your step layout so converting
              back restores it), a Monaco editor with autocomplete from the official JSON Schema, a
              live side-by-side preview, <strong>✨ AI</strong> generation from a description or a
              screenshot (bring your own key), templates, and <strong>Share</strong> links that
              capture the exact state.
            </p>
            <div className="bg-card mt-4 flex flex-col items-start gap-4 rounded-xl border p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-semibold">Build a form visually — own the JSON</p>
                <p className="text-muted-foreground mt-1 text-sm">
                  Opens in the drag-and-drop builder with the live preview beside it. Or
                  load the job application template: repeatable rows, a computed total, a masked
                  phone, uploads with progress, and a review step.
                </p>
              </div>
              <Button asChild className="shrink-0">
                <a href="/playground">
                  Open Playground <ArrowRight className="size-4" />
                </a>
              </Button>
            </div>
          </>
        ) : (
          <>
            <p>
              A live, multi-step form rendered from JSON through the shadcn adapter — conditional
              fields, gated steps, validation, files, and a multi-select. Fill it in and submit to
              see the values. <em>This demo runs on the actual published v1 package.</em>
            </p>
            <div className="mt-4">
              <Playground />
            </div>
          </>
        )}
      </Section>

      {isV2 && <DocsContentV2 />}

      <Section id="schema" title="Schema">
        <p>A form is plain JSON: top-level settings, rules, and either flat <Pill>fields</Pill> or <Pill>steps</Pill>.</p>
        <Code lang="jsonc">{`{
  "id": "signup",
  "version": 1,
  "settings": { "validateOn": "onBlur" },
  "rules": [
    { "type": "equals", "fields": ["password", "confirm"],
      "path": "confirm", "message": "Passwords must match." }
  ],
  "fields": [
    { "name": "email", "type": "email", "label": "Email",
      "validation": { "required": { "message": "Required" },
                      "email": { "message": "Invalid email" } } },
    { "name": "password", "type": "password", "label": "Password" },
    { "name": "confirm", "type": "password", "label": "Confirm" }
  ]
}`}</Code>
      </Section>

      <Section id="field-types" title="Field Types">
        <p>Every native input type plus composite controls. Unknown types map to your own components.</p>
        <ScrollArea className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Category</TableHead>
                <TableHead>Types</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[
                ["Text", "text, email, password, search, tel, url, textarea"],
                ["Numeric", "number, range"],
                ["Pickers", "color, date, datetime-local, month, time, week"],
                ["Choice", "checkbox, switch, radio, select, select + multiple"],
                ["Other", "file, hidden, + custom types"],
              ].map(([cat, types]) => (
                <TableRow key={cat}>
                  <TableCell className="font-medium">{cat}</TableCell>
                  <TableCell className="text-muted-foreground">{types}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <p>A multi-select is a <Pill>select</Pill> with the <Pill>multiple</Pill> flag (its value is an array).</p>
      </Section>

      <Section id="validation" title="Validation">
        <p>Declarative rules compile to Zod. Errors validate on first blur, then clear live as you type.</p>
        <Code lang="jsonc">{`"validation": {
  "required":  { "message": "Required" },
  "pattern":   { "value": "^[A-Za-z0-9]+$", "message": "No special characters" },
  "minLength": { "value": 3, "message": "Too short" },
  "min":       { "value": 1, "message": "Min 1" },
  "max":       { "value": 65535, "message": "Max 65535" },
  "email":     { "message": "Invalid email" },
  "maxItems":  { "value": 3, "message": "Pick at most 3" },
  "maxSize":   { "value": 1, "message": "Max 1 MB" }
}`}</Code>
        <p>
          Async checks (e.g. uniqueness) use a named resolver injected via the <Pill>resolvers</Pill> prop —
          debounced and abortable, and they never clobber sync errors.
        </p>
      </Section>

      <Section id="file-uploads" title="File Uploads">
        <p>
          A <Pill>file</Pill> field holds <Pill>File</Pill> objects in form state — selection only;
          you upload them in your <Pill>onSubmit</Pill>. Add <Pill>multiple</Pill> for many files (the
          value becomes a <Pill>File[]</Pill>), and <Pill>accept</Pill> to restrict types.
        </p>
        <Code lang="jsonc">{`{ "name": "logo", "type": "file", "label": "Logo",
  "accept": [".png", ".jpg", "image/*"],
  "validation": { "maxSize": { "value": 2, "message": "Max 2 MB" } } }

{ "name": "attachments", "type": "file", "label": "Attachments",
  "multiple": true,
  "accept": [".pdf", ".png"],
  "validation": {
    "maxFiles": { "value": 5, "message": "At most 5 files" },
    "maxSize":  { "value": 5, "message": "Each file ≤ 5 MB" }
  } }`}</Code>
        <p>File rules compile to Zod just like any other field:</p>
        <ScrollArea className="rounded-md border">
          <Table>
            <TableBody>
              {[
                ["accept", "allowed extensions / MIME types (UI hint + filter)"],
                ["multiple", "single (File) vs. many (File[]); appends across drops"],
                ["validation.maxSize", "per-file size cap, in MB"],
                ["validation.maxFiles", "max number of files (multiple only)"],
                ["validation.fileTypes", "enforce extensions / MIME types"],
              ].map(([k, v]) => (
                <TableRow key={k}>
                  <TableCell>
                    <Pill>{k}</Pill>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{v}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <p>
          The <Pill>shadcn</Pill> adapter renders a drag-and-drop dropzone (built on{" "}
          <Pill>react-dropzone</Pill>) with a removable file list; the default headless{" "}
          <Pill>html</Pill> adapter ships a dependency-free input with the same drop + list behavior.
          Either way the schema is identical, and <strong>drag-and-drop works out of the box</strong> —
          dragging files onto the field just populates form state with <Pill>File</Pill> objects. The
          library never uploads for you; <em>where</em> you upload is the only choice.
        </p>

        <h3 className="mt-8 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Option A — upload in <Pill>onSubmit</Pill> (recommended)
        </h3>
        <p>
          The field holds <Pill>File</Pill> objects and Zod validates size/count/type on them. When the
          user hits Save, upload each file and swap the <Pill>File</Pill> for its URL before calling your
          backend. Nothing extra is needed for the drag gesture — it's already there.
        </p>
        <Code lang="tsx">{`<FormRender
  schema={schema}
  components={htmlComponents}      // or shadcnComponents
  onSubmit={async (values) => {
    const out = { ...values };
    // upload every File / File[] field, then swap in the URLs
    for (const [name, v] of Object.entries(values)) {
      if (v instanceof File) out[name] = await uploadToS3(v);
      else if (Array.isArray(v) && v[0] instanceof File)
        out[name] = await Promise.all(v.map(uploadToS3));
    }
    await saveToBackend(out);       // your API stores the URLs
  }}
/>`}</Code>
        <p>
          Trade-off: no per-file progress while typing (the bytes move on Save). Show a spinner on the
          submit button if you want feedback. Best for most forms.
        </p>

        <h3 className="mt-8 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Option B — upload on drop, persist on submit
        </h3>
        <p>
          Want files to upload <em>the moment they're dropped</em>, with progress, and have{" "}
          <Pill>onSubmit</Pill> just persist the URLs? Inject a custom <Pill>file</Pill> component via the{" "}
          <Pill>components</Pill> map. The key idea: <strong>form state keeps the <Pill>File</Pill>{" "}
            objects</strong> (so Zod validation still runs), while a <Pill>ref</Pill> keyed by file holds the
          S3 result. <Pill>onSubmit</Pill> reads the ref to swap File → URL, and gates submit while any
          upload is in flight. (Storing URL <em>strings</em> in form state would fail validation — the{" "}
          <Pill>file</Pill> type asserts <Pill>instanceof File</Pill>.)
        </p>
        <Code lang="tsx">{`type Up = { status: "uploading" | "done" | "error"; progress: number; url?: string };
const keyOf = (f: File) => f.name + ":" + f.size + ":" + f.lastModified;

// custom field component — uploads on drop, never writes the URL to form state
function makeS3FileField(store: React.MutableRefObject<Map<string, Up>>) {
  return function S3FileField(p: FieldComponentProps<File | File[] | undefined>) {
    const multiple = !!p.field.multiple;
    const files = Array.isArray(p.value) ? p.value : p.value ? [p.value] : [];
    const [, force] = React.useReducer((x) => x + 1, 0);   // re-render on progress

    const upload = async (f: File) => {
      const k = keyOf(f);
      store.current.set(k, { status: "uploading", progress: 0 }); force();
      try {
        const { uploadUrl, s3Url } = await getPresignedUrl(f);
        await uploadFileToS3(f, uploadUrl, (pct) => {
          store.current.set(k, { status: "uploading", progress: pct }); force();
        });
        store.current.set(k, { status: "done", progress: 100, url: s3Url });
      } catch { store.current.set(k, { status: "error", progress: 0 }); }
      force();
    };

    const addFiles = (incoming: File[]) => {
      if (p.disabled || !incoming.length) return;
      const next = multiple
        ? [...files, ...incoming.filter((f) => !files.some((m) => keyOf(m) === keyOf(f)))]
            .slice(0, p.field.validation?.maxFiles?.value ?? Infinity)
        : incoming.slice(0, 1);
      p.onChange(multiple ? next : next[0]); p.onBlur();
      for (const f of next) if (!store.current.has(keyOf(f))) upload(f);  // fire upload now
    };

    // render your dropzone (onDrop={addFiles}) + a bar from store.current.get(keyOf(f))
    return (/* … */);
  };
}`}</Code>
        <p>Wire it up and gate submit on in-flight uploads:</p>
        <Code lang="tsx">{`const uploads = React.useRef(new Map<string, Up>());

<FormRender
  schema={schema}
  components={{ ...htmlComponents, file: makeS3FileField(uploads) }}
  onSubmit={async (values) => {
    const states = [...uploads.current.values()];
    if (states.some((s) => s.status === "uploading"))
      return { errors: { attachments: "Please wait for uploads to finish." } };
    if (states.some((s) => s.status === "error"))
      return { errors: { attachments: "Some uploads failed — remove and retry." } };

    const out = { ...values };          // swap File[] → URL[] from the ref
    for (const [name, v] of Object.entries(values)) {
      // only touch file fields — skip non-file arrays like multi-selects
      const files = v instanceof File ? [v] : Array.isArray(v) && v[0] instanceof File ? v : null;
      if (!files) continue;
      const urls = files.map((f) => uploads.current.get(keyOf(f))!.url!);
      out[name] = v instanceof File ? urls[0] : urls;
    }
    await saveToBackend(out);           // backend stores the URLs
  }}
/>;`}</Code>
        <ScrollArea className="rounded-md border">
          <table className="min-w-full">
            <tbody>
              {[
                ["Drag-drop + progress", "your custom dropzone; bars from the ref"],
                ["Zod validation", "intact — form state still holds File objects"],
                ["Can't submit mid-upload", "onSubmit returns { errors } while any file is uploading"],
                ["Backend gets URLs", "onSubmit maps File → url before calling your API"],
              ].map(([k, v]) => (
                <TableRow key={k}>
                  <TableCell className="font-medium">{k}</TableCell>
                  <TableCell className="text-muted-foreground">{v}</TableCell>
                </TableRow>
              ))}
            </tbody>
          </table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <p>
          Tip: do a quick client-side size/type check in <Pill>addFiles</Pill> before calling{" "}
          <Pill>upload(f)</Pill> so you don't spend an S3 PUT on a file Zod will reject anyway.
        </p>

        <h3 className="mt-8 mb-2 text-lg font-semibold tracking-tight text-foreground">
          Submitting to your API
        </h3>
        <p>
          <Pill>onSubmit</Pill> only runs once the form passes client-side (Zod) validation, so{" "}
          <Pill>values</Pill> is already well-formed. Upload any files, <Pill>POST</Pill> the values,
          and return a <Pill>SubmitResult</Pill> (<Pill>{`{ errors }`}</Pill>) to drop server-side messages
          onto specific fields — or return nothing on success. (Applies to any form, not just file ones.)
        </p>
        <Code lang="tsx">{`async function submitConnection(values: FormValues): Promise<SubmitResult | void> {
  const payload = await uploadFiles(values);          // Files → URLs first (see above)

  const res = await fetch("/api/connections", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (res.status === 422)                              // per-field validation from the server
    return { errors: (await res.json()).errors };      // → { errors: { host: "…" } }
  if (!res.ok)
    return { errors: { host: "Could not reach the server. Please try again." } };
  // success → return nothing (clears any prior errors)
}`}</Code>
        <p>
          A complete, runnable version (upload, POST, <Pill>422</Pill> mapping, action button, async
          validator) is in the package at <Pill>examples/submit.tsx</Pill>.
        </p>
      </Section>

      <Section id="edit-mode" title="Edit Mode">
        <p>
          The same form renders create and edit. Pass existing data through one of two props — both are
          <strong> merged over the schema's per-field defaults</strong>, so partial objects are fine and keys
          just need to match field <Pill>name</Pill>s.
        </p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Prop</TableHead>
              <TableHead>Read</TableHead>
              <TableHead>Use for</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell><Pill>defaultValues</Pill></TableCell>
              <TableCell>once, on mount</TableCell>
              <TableCell className="text-muted-foreground">create prefill, or data ready at first render</TableCell>
            </TableRow>
            <TableRow>
              <TableCell><Pill>values</Pill></TableCell>
              <TableCell>on mount + whenever it changes</TableCell>
              <TableCell className="text-muted-foreground">edit records fetched async; re-syncs without remounting</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <Code lang="tsx">{`// create — empty / schema defaults
<FormRender schema={schema} components={c} onSubmit={create} />

// edit — record already loaded
<FormRender schema={schema} components={c} defaultValues={record} onSubmit={update} />

// edit — record fetched async (syncs when it arrives; undefined while loading)
<FormRender schema={schema} components={c} values={data} onSubmit={update} />`}</Code>
        <p>
          With <Pill>values</Pill>, the form re-initialises when the object changes but{" "}
          <strong>keeps fields the user has already edited</strong> (<Pill>keepDirtyValues</Pill>) — a
          background refetch updates untouched fields without discarding in-progress edits. Pass a
          referentially stable object; a new literal every render would re-sync each time.
        </p>
        <p>Two gotchas:</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>File fields can't be prefilled from a URL.</strong> A stored attachment is a URL string,
            but the <Pill>file</Pill> field holds <Pill>File</Pill> objects — show the existing file as a link
            outside the field and only set the field when the user picks a replacement.
          </li>
          <li>
            <strong>Don't combine <Pill>persist</Pill> with edit mode.</strong> The draft key is the
            schema <Pill>id</Pill> (not per-record), so a saved draft can override your prefill or leak between
            records. Leave persistence off for edit forms.
          </li>
        </ul>
      </Section>

      <Section id="conditional" title="Conditional Logic">
        <p>
          Show/hide, require, or disable a field based on others. Hidden fields are excluded from validation
          and from submitted values, so a checkbox can reveal fields with no separate arrays.
        </p>
        <Code lang="jsonc">{`{ "name": "useSsh", "type": "switch", "label": "Use SSH Tunnel" },
{ "name": "host", "type": "text", "label": "SSH Host",
  "visibleWhen": { "field": "useSsh", "is": true },
  "requiredWhen": { "field": "useSsh", "is": true } }`}</Code>
        <p>
          Operators: <Pill>is</Pill> <Pill>not</Pill> <Pill>in</Pill> <Pill>gt/lt/gte/lte</Pill>{" "}
          <Pill>notEmpty</Pill>
          {isV2 && (
            <>
              {" "}<Pill>isEmpty</Pill> <Pill>matches</Pill> <Pill>contains</Pill>{" "}
              <Pill>containsAny</Pill>
            </>
          )}{" "}
          — nest with <Pill>all</Pill> / <Pill>any</Pill>.
          {isV2 && (
            <>
              {" "}Compare two fields with <Pill>{`{ "$field": "other" }`}</Pill>:{" "}
              <Pill>{`{ "field": "end", "gt": { "$field": "start" } }`}</Pill>. In v2,{" "}
              <Pill>requiredWhen</Pill>/<Pill>disabledWhen</Pill> accept full{" "}
              <Pill>all</Pill>/<Pill>any</Pill> trees too.
            </>
          )}
        </p>
      </Section>

      <Section id="layout" title="Layout">
        <p>
          Each field has a <Pill>width</Pill> (full / half / third / 1–12), or define explicit rows with{" "}
          <Pill>layout</Pill> on a step or section. Fields in a row split the 12-column grid evenly.
        </p>
        <Code lang="jsonc">{`"layout": [
  ["host", "port"],          // two fields, 6 / 6
  ["username"],              // full width
  ["password", "confirm"]
]`}</Code>
      </Section>

      <Section id="multi-step" title="Multi-step Forms">
        <p>
          Use <Pill>steps</Pill> for a wizard. Navigation is gated by default (Next is disabled until the
          current step validates), with auto Back / Next / Finish. Steps can be conditional via{" "}
          <Pill>visibleWhen</Pill>, and <Pill>sections</Pill> group fields within a step.
        </p>
        <Code lang="jsonc">{`"steps": [
  { "id": "account", "title": "Account", "fields": [ ... ] },
  { "id": "ssh", "title": "SSH Tunnel",
    "visibleWhen": { "field": "useSsh", "is": true },
    "fields": [ ... ] }
]`}</Code>
      </Section>

      <Section id="shadcn" title="shadcn / ui">
        <p>One command scaffolds the adapter into your app and installs the shadcn components it uses:</p>
        <Code lang="bash">{`npx schema-form-engine add shadcn`}</Code>
        <p>
          The shadcn path needs a few things the package <strong>doesn't bundle</strong> — the CLI sets up
          or installs each one (and prints the full list when it finishes):
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            <strong>Tailwind + shadcn</strong> in your app (a <Pill>components.json</Pill>) — the CLI offers{" "}
            <Pill>shadcn init</Pill> if missing.
          </li>
          <li>
            <strong>shadcn components</strong> — input, textarea, checkbox, switch, select, radio-group,
            label, button, field, popover, command, tooltip (added via <Pill>shadcn add</Pill>).
          </li>
          <li>
            <strong>npm deps</strong> — <Pill>react-dropzone</Pill> and <Pill>lucide-react</Pill> (the file
            field's dropzone + icons).
          </li>
          <li>
            <strong>peers</strong> — <Pill>react-hook-form</Pill>, <Pill>zod</Pill>,{" "}
            <Pill>@hookform/resolvers</Pill> (same as any install).
          </li>
        </ul>
        <p>
          With <Pill>--no-deps</Pill> the CLI installs nothing and instead prints the exact{" "}
          <Pill>shadcn add</Pill> / install commands to run yourself.
        </p>
        <p>Then render the whole form with shadcn primitives — no custom markup:</p>
        <Code>{`import { FormRender } from "schema-form-engine";
import { shadcnComponents, shadcnSlots } from "./lib/form-render-shadcn";

<FormRender
  schema={schema}
  components={shadcnComponents}
  slots={shadcnSlots}
  onSubmit={save}
/>;`}</Code>
        {isV2 && (
          <>
            <h4 className="mt-6 mb-1.5 text-sm font-semibold text-foreground">
              Not on shadcn? Four more adapters ship in the box (v2.2)
            </h4>
            <Code lang="bash">{`npx schema-form-engine add chakra    # Chakra UI v3 — full slots (arrays, review, stepper)
npx schema-form-engine add mantine   # Mantine v8 — full slots + @mantine/dates pickers
npx schema-form-engine add mui       # Material UI — controls + Button/FieldWrapper
npx schema-form-engine add antd      # Ant Design — controls + Button/FieldWrapper`}</Code>
            <p>
              Each command copies a template into <Pill>src/lib/</Pill> and installs that design
              system's packages. Every template is typechecked against its real UI library in the
              engine's CI (<Pill>npm run check:adapters</Pill>) — the full capability matrix lives
              in the package's <Pill>docs/adapters.md</Pill>, which is also the contract for
              writing your own.
            </p>
          </>
        )}
      </Section>

      <Section id="slots" title="Slots">
        <p>Every structural piece is an injectable slot. Pass a partial set; the rest fall back to defaults.</p>
        <ScrollArea className="rounded-md border">
          <Table>
            <TableBody>
              {[
                ["components[type]", "the input control"],
                ["FieldWrapper", "label, description, error, invalid state"],
                ["Button", "nav (Back/Next/Finish) + actions"],
                ["Title / Stepper", "form title + multi-step progress"],
                ["Step / Section", "step + grouped-field containers"],
                ["Grid / Cell", "12-column layout"],
                ["Actions", "the button row"],
                ...(isV2
                  ? [
                      ["ArrayField / ArrayItem", "repeatable groups: container + row chrome (v2)"],
                      ["Review", "wizard review-step summary (v2)"],
                    ]
                  : []),
              ].map(([k, v]) => (
                <TableRow key={k}>
                  <TableCell>
                    <Pill>{k}</Pill>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{v}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </Section>

      <Section id="cli" title="CLI">
        {isV2 ? (
          <>
            <Code lang="bash">{`# scaffold an adapter + install its deps
npx schema-form-engine add shadcn [--out <path>] [--force] [--no-deps]
npx schema-form-engine add chakra | mantine | mui | antd

# check a schema (CI-friendly exit codes)
npx schema-form-engine validate form.json

# semantic diff between two schema versions — breaking / risky / cosmetic
npx schema-form-engine diff form.v1.json form.v2.json [--json] [--strict] [--verbose] [--fail-on breaking|risky]

# generate a validated schema with AI (ANTHROPIC_API_KEY, OPENAI_API_KEY, or GOOGLE_API_KEY)
npx schema-form-engine generate "a contact form with subject dropdown" --out form.json

# run the MCP server for Claude Code / Cursor / any agent (see "Agents & MCP")
npx schema-form-engine mcp`}</Code>
            <p>
              <Pill>diff</Pill> classifies every change by its impact on <em>existing data</em>:
              a removed field, a tightened <Pill>min</Pill>, or a deleted option is{" "}
              <strong>breaking</strong> (old payloads stop validating); condition or default
              changes are <strong>risky</strong>; label/order changes are cosmetic. Exit 1 when
              the <Pill>--fail-on</Pill> threshold (default <Pill>breaking</Pill>) is hit — run
              it in CI next to <Pill>validate</Pill>. Renames are detected heuristically
              (same type + matching properties); <Pill>--strict</Pill> turns that off.
            </p>
          </>
        ) : (
          <Code lang="bash">{`# scaffold the shadcn adapter + install its UI components
npx schema-form-engine add shadcn [--out <path>] [--force] [--no-deps]`}</Code>
        )}
        <p>Detects your package manager and shadcn aliases automatically; offers to run <Pill>shadcn init</Pill> if needed.</p>
      </Section>

      <Section id="license" title="License">
        <p>
          <Pill>schema-form-engine</Pill> is released under the <strong>MIT License</strong> — free to use,
          modify, and distribute, in commercial or private projects, with no warranty. Just keep the
          copyright notice.
        </p>
        <p>
          Read the full text in{" "}
          <a
            href="https://github.com/AjaySharma78/form-render/blob/main/LICENSE"
            target="_blank"
            rel="noreferrer"
            className="font-medium underline underline-offset-4"
          >
            LICENSE
          </a>
          .
        </p>
      </Section>

      <Separator className="my-8" />
      <footer className="text-sm text-muted-foreground">
        <a
          href="https://github.com/AjaySharma78/form-render/blob/main/LICENSE"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4"
        >
          MIT licensed
        </a>{" "}
        · Built with React Hook Form + Zod · Rendered with schema-form-engine.
      </footer>
    </>
  );
}
