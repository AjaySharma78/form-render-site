import { useEffect, useMemo, useRef, useState } from "react";
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import {
  Check,
  ChevronDown,
  Hammer,
  Link2,
  ClipboardCopy,
  Eye,
  Braces,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { FormRender, validateSchema } from "schema-form-engine";
import type { FormSchema, FormValues } from "schema-form-engine";
import { AI_SYSTEM_PROMPT } from "schema-form-engine/ai";
import { shadcnComponents, shadcnSlots } from "@/adapters/shadcn";
import { TEMPLATES, demoFormulas, demoResolvers, demoUploaders } from "@/data/templates";
import { safeStorage } from "@/lib/safe-storage";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SchemaEditor } from "./SchemaEditor";
import { AiPanel } from "./AiPanel";
import { BuilderTab } from "@/components/builder/BuilderTab";

const BUILDER_FLAG_KEY = "playground-builder";
// The visual builder is on by default; ?builder=0 hides it (persisted) as an
// escape hatch, ?builder=1 re-enables. Storage access never throws (safeStorage).
const BUILDER_ENABLED = (() => {
  if (typeof window === "undefined") return true;
  const param = new URLSearchParams(window.location.search).get("builder");
  if (param === "0") {
    safeStorage.set("local", BUILDER_FLAG_KEY, "0");
    return false;
  }
  if (param === "1") safeStorage.remove("local", BUILDER_FLAG_KEY);
  return safeStorage.get("local", BUILDER_FLAG_KEY) !== "0";
})();

// a share link past this length risks breaking in some browsers/chat clients
const SHARE_LENGTH_WARNING = 6000;

// File objects don't JSON-serialize; summarize for the payload panel.
const showFiles = (_k: string, v: unknown) =>
  typeof File !== "undefined" && v instanceof File
    ? { name: v.name, size: v.size, type: v.type }
    : v;

/**
 * Playground v2 — edit the JSON (Monaco + official-schema autocomplete), watch
 * the form re-render live, load templates, generate with AI, and share the
 * exact state via a compressed URL.
 *
 * Two layouts:
 * - "embedded" (docs page): Preview / JSON / AI as tabs in a card.
 * - "page" (/playground): editor tabs on the left, preview always visible on
 *   the right (stacked below on small screens).
 */
export function PlaygroundBuilder({ variant = "embedded" }: { variant?: "embedded" | "page" }) {
  const isPage = variant === "page";
  const [text, setText] = useState<string>(() => {
    const shared = new URLSearchParams(window.location.search).get("play");
    if (shared) {
      const json = decompressFromEncodedURIComponent(shared);
      if (json) return json;
    }
    return JSON.stringify(TEMPLATES[0].schema, null, 2);
  });
  const [templateId, setTemplateId] = useState<string>(TEMPLATES[0].id);
  // the dedicated page opens straight in the builder (JSON is one click away)
  const [tab, setTab] = useState(isPage ? (BUILDER_ENABLED ? "build" : "json") : "preview");
  const [payload, setPayload] = useState<FormValues | null>(null);
  const [copied, setCopied] = useState<"" | "link" | "prompt">("");
  const [copyError, setCopyError] = useState<string | null>(null);
  const [shareWarning, setShareWarning] = useState(false);
  const [pendingReplace, setPendingReplace] = useState<{ label: string; text: string; afterLoad?: () => void } | null>(null);

  // any edit since the last load/generate — guards against silently
  // discarding Build/JSON-tab work in progress.
  const dirtyRef = useRef(false);

  // debounce editor keystrokes before compiling/rendering (≤300ms so the
  // Build tab reflects JSON edits within the sync budget)
  const [applied, setApplied] = useState(text);
  useEffect(() => {
    const t = setTimeout(() => setApplied(text), 250);
    return () => clearTimeout(t);
  }, [text]);

  const { schema, error } = useMemo((): { schema: FormSchema | null; error: string | null } => {
    try {
      const parsed = JSON.parse(applied) as FormSchema & { $schema?: string };
      delete parsed.$schema; // editor pragma, not part of the contract
      validateSchema(parsed);
      return { schema: parsed, error: null };
    } catch (e) {
      return { schema: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [applied]);

  // keep rendering the last GOOD schema while the user is mid-edit
  const lastGood = useRef<{ schema: FormSchema; key: number } | null>(null);
  if (schema && lastGood.current?.schema !== schema) {
    lastGood.current = { schema, key: (lastGood.current?.key ?? 0) + 1 };
  }
  const current = lastGood.current;

  function setTextFromEdit(next: string) {
    dirtyRef.current = true;
    setText(next);
  }

  function replaceText(next: string) {
    dirtyRef.current = false;
    setText(next);
    setPayload(null);
  }

  function loadTemplate(id: string) {
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    const nextText = JSON.stringify(tpl.schema, null, 2);
    const apply = () => {
      setTemplateId(id);
      replaceText(nextText);
      if (!isPage) setTab("preview");
    };
    if (dirtyRef.current) setPendingReplace({ label: "load this template", text: nextText, afterLoad: apply });
    else apply();
  }

  function onAiGenerated(json: string) {
    const apply = () => {
      replaceText(json);
      setTab("json");
    };
    if (dirtyRef.current) setPendingReplace({ label: "use the generated schema", text: json, afterLoad: apply });
    else apply();
  }

  async function copyShareLink() {
    setCopyError(null);
    const compressed = compressToEncodedURIComponent(text);
    setShareWarning(compressed.length > SHARE_LENGTH_WARNING);
    const params = new URLSearchParams(window.location.search);
    params.set("v", "v2");
    params.set("play", compressed);
    // share links always point at the dedicated page
    const url = `${window.location.origin}/playground?${params}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied("link");
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopyError("Couldn't copy — check clipboard permissions for this site.");
    }
  }

  async function copyAsPrompt() {
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(`${AI_SYSTEM_PROMPT}\n\n# Current schema (few-shot example)\n${text}`);
      setCopied("prompt");
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopyError("Couldn't copy — check clipboard permissions for this site.");
    }
  }

  const problemsBanner = error && (
    <div role="status" aria-live="polite" className="mb-2 rounded-md border border-amber-500/40 bg-amber-500/5">
      <p className="flex items-center gap-1.5 px-3 pt-2 text-xs font-medium text-amber-700 dark:text-amber-400">
        <TriangleAlert className="size-3.5" /> Schema problems — the preview shows the last valid
        state
      </p>
      <ScrollArea className="max-h-36">
        <pre className="p-3 text-xs whitespace-pre-wrap text-amber-700 dark:text-amber-400">
          {error}
        </pre>
      </ScrollArea>
    </div>
  );

  const previewPane = (
    <>
      {current ? (
        <ErrorBoundary label="The form" resetKey={current.key}>
          <FormRender
            key={current.key}
            schema={current.schema}
            components={shadcnComponents}
            slots={shadcnSlots}
            formulas={demoFormulas}
            uploaders={demoUploaders}
            resolvers={demoResolvers}
            onSubmit={(values) => setPayload(values)}
          />
        </ErrorBoundary>
      ) : (
        <p className="text-muted-foreground text-sm">Fix the schema to see the preview.</p>
      )}

      {payload ? (
        <div className="mt-6">
          <p className="mb-2 text-xs font-medium text-green-600">Submitted payload:</p>
          <ScrollArea className="bg-muted max-h-80 rounded-lg">
            <pre className="p-4 text-xs">{JSON.stringify(payload, showFiles, 2)}</pre>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      ) : (
        <p className="text-muted-foreground mt-6 text-xs">
          Edit the schema in the <span className="font-medium">JSON</span> tab, load a template, or
          generate one with <span className="font-medium">AI</span>. Demo
          formulas/uploaders/resolvers are injected — computed fields named{" "}
          <code className="bg-muted rounded px-1">
            lineTotal / grandTotal / totalYears / ticketTotal / premium
          </code>
          , uploader <code className="bg-muted rounded px-1">cdn</code>, resolvers{" "}
          <code className="bg-muted rounded px-1">checkEmail / checkConnectionName</code>.
        </p>
      )}
    </>
  );

  const jsonTab = (
    <TabsContent value="json">
      <ErrorBoundary label="The editor">
        <SchemaEditor value={text} onChange={setTextFromEdit} height={isPage ? "max(480px, calc(100vh - 16rem))" : "480px"} />
      </ErrorBoundary>
      <p className="text-muted-foreground mt-2 text-xs">
        Autocomplete and inline lint come from the official JSON Schema (
        <code className="bg-muted rounded px-1">/schema.json</code>) as you type.
      </p>
    </TabsContent>
  );

  const aiTab = (
    <TabsContent value="ai">
      <ErrorBoundary label="The AI panel">
        <AiPanel onGenerated={onAiGenerated} />
      </ErrorBoundary>
    </TabsContent>
  );

  const buildTab = BUILDER_ENABLED && (
    <TabsContent value="build">
      <ErrorBoundary label="The builder">
        <BuilderTab text={text} schema={current?.schema ?? null} textIsValid={!!schema} onChange={setTextFromEdit} />
      </ErrorBoundary>
    </TabsContent>
  );

  return (
    <div className={isPage ? "" : "bg-card rounded-xl border p-4 shadow-sm sm:p-6"}>
      <Tabs value={tab} onValueChange={setTab}>
        {/* toolbar */}
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <TabsList>
            {!isPage && (
              <TabsTrigger value="preview">
                <Eye /> Preview
              </TabsTrigger>
            )}
            {BUILDER_ENABLED && (
              <TabsTrigger value="build">
                <Hammer /> Build
              </TabsTrigger>
            )}
            <TabsTrigger value="json">
              <Braces /> JSON
            </TabsTrigger>
            <TabsTrigger value="ai">
              <Sparkles /> AI
            </TabsTrigger>
          </TabsList>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="h-9 w-48 justify-between px-3 font-normal"
                aria-label="Load a template"
              >
                <span className="truncate">
                  {TEMPLATES.find((t) => t.id === templateId)?.label ?? "Templates…"}
                </span>
                <ChevronDown className="size-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72">
              <DropdownMenuLabel className="text-muted-foreground px-2 py-1 text-xs font-semibold tracking-wider uppercase">
                Templates
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup value={templateId} onValueChange={loadTemplate}>
                {TEMPLATES.map((t) => (
                  <DropdownMenuRadioItem key={t.id} value={t.id} className="cursor-pointer">
                    <span className="flex flex-col items-start gap-0.5 py-0.5">
                      <span className="font-medium">{t.label}</span>
                      <span className="text-muted-foreground text-xs">{t.description}</span>
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="ms-auto flex gap-2">
            <Button variant="outline" size="sm" onClick={copyShareLink}>
              {copied === "link" ? <Check /> : <Link2 />}
              {copied === "link" ? "Copied!" : "Share"}
            </Button>
            <Button variant="outline" size="sm" onClick={copyAsPrompt}>
              {copied === "prompt" ? <Check /> : <ClipboardCopy />}
              {copied === "prompt" ? "Copied!" : "Copy as prompt"}
            </Button>
          </div>
        </div>

        {shareWarning && (
          <p role="status" aria-live="polite" className="text-muted-foreground mb-2 text-xs">
            This schema is large — the share link may not work in every browser or chat tool. Copy
            as prompt or the JSON tab's contents as a fallback.
          </p>
        )}
        {copyError && (
          <p role="alert" className="border-destructive/40 bg-destructive/5 text-destructive mb-2 rounded-md border p-2 text-xs">
            {copyError}
          </p>
        )}

        {/* schema problems (shown on every tab so edits never fail silently) */}
        {problemsBanner}

        {isPage ? (
          /* dedicated page: editor left, live preview always visible right.
             The Build tab needs the room (palette + canvas + properties), so it
             takes the full width and the preview becomes a right rail only on
             very wide screens. */
          <div
            className={
              tab === "build"
                ? // 3-up: canvas | property panel (inside BuilderTab) | preview —
                  // the rendered form gets a real share (2/5) of the width
                  "grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
                : "grid items-start gap-4 xl:grid-cols-2"
            }
          >
            <div className="min-w-0">
              {buildTab}
              {jsonTab}
              {aiTab}
            </div>
            <div className="bg-card min-w-0 rounded-xl border p-4 shadow-sm sm:p-6">
              <p className="text-muted-foreground mb-4 flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase">
                <Eye className="size-3.5" /> Live preview
              </p>
              {previewPane}
            </div>
          </div>
        ) : (
          <>
            {buildTab}
            {jsonTab}
            {aiTab}
            <TabsContent value="preview">{previewPane}</TabsContent>
          </>
        )}
      </Tabs>

      <Dialog open={!!pendingReplace} onOpenChange={(o) => !o && setPendingReplace(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Replace your current form?</DialogTitle>
            <DialogDescription>
              You have unsaved edits. This will {pendingReplace?.label} and discard them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingReplace(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                pendingReplace?.afterLoad?.();
                setPendingReplace(null);
              }}
            >
              Replace
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
