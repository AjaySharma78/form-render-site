import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from "lz-string";
import {
  Check,
  ChevronDown,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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

// File objects don't JSON-serialize; summarize for the payload panel.
const showFiles = (_k: string, v: unknown) =>
  typeof File !== "undefined" && v instanceof File
    ? { name: v.name, size: v.size, type: v.type }
    : v;

/** Render-time safety net: a broken schema shows a message, not a white page. */
class PreviewBoundary extends Component<
  { resetKey: number; children: ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  componentDidUpdate(prev: { resetKey: number }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (this.state.error)
      return (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border p-4 text-sm"
        >
          The form crashed while rendering: {this.state.error}
        </p>
      );
    return this.props.children;
  }
}

/**
 * Playground v2 — edit the JSON (Monaco + official-schema autocomplete), watch
 * the form re-render live, load templates, generate with AI, and share the
 * exact state via a compressed URL. Runs on the LOCAL engine source in dev.
 */
export function PlaygroundBuilder() {
  const [text, setText] = useState<string>(() => {
    const shared = new URLSearchParams(window.location.search).get("play");
    if (shared) {
      const json = decompressFromEncodedURIComponent(shared);
      if (json) return json;
    }
    return JSON.stringify(TEMPLATES[0].schema, null, 2);
  });
  const [templateId, setTemplateId] = useState<string>(TEMPLATES[0].id);
  const [tab, setTab] = useState("preview");
  const [payload, setPayload] = useState<FormValues | null>(null);
  const [copied, setCopied] = useState<"" | "link" | "prompt">("");

  // debounce editor keystrokes before compiling/rendering
  const [applied, setApplied] = useState(text);
  useEffect(() => {
    const t = setTimeout(() => setApplied(text), 400);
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

  function loadTemplate(id: string) {
    const tpl = TEMPLATES.find((t) => t.id === id);
    if (!tpl) return;
    setTemplateId(id);
    setText(JSON.stringify(tpl.schema, null, 2));
    setPayload(null);
    setTab("preview");
  }

  async function copyShareLink() {
    const params = new URLSearchParams(window.location.search);
    params.set("v", "v2");
    params.set("play", compressToEncodedURIComponent(text));
    const url = `${window.location.origin}${window.location.pathname}?${params}#playground`;
    await navigator.clipboard.writeText(url);
    setCopied("link");
    setTimeout(() => setCopied(""), 2000);
  }

  async function copyAsPrompt() {
    await navigator.clipboard.writeText(
      `${AI_SYSTEM_PROMPT}\n\n# Current schema (few-shot example)\n${text}`,
    );
    setCopied("prompt");
    setTimeout(() => setCopied(""), 2000);
  }

  return (
    <div className="bg-card rounded-xl border p-4 shadow-sm sm:p-6">
      <Tabs value={tab} onValueChange={setTab}>
        {/* toolbar */}
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <TabsList>
            <TabsTrigger value="preview">
              <Eye /> Preview
            </TabsTrigger>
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

        {/* schema problems (shown on every tab so edits never fail silently) */}
        {error && (
          <div className="mb-2 rounded-md border border-amber-500/40 bg-amber-500/5">
            <p className="flex items-center gap-1.5 px-3 pt-2 text-xs font-medium text-amber-700 dark:text-amber-400">
              <TriangleAlert className="size-3.5" /> Schema problems — the preview shows the last
              valid state
            </p>
            <ScrollArea className="max-h-36">
              <pre className="p-3 text-xs whitespace-pre-wrap text-amber-700 dark:text-amber-400">
                {error}
              </pre>
            </ScrollArea>
          </div>
        )}

        <TabsContent value="json">
          <SchemaEditor value={text} onChange={setText} />
          <p className="text-muted-foreground mt-2 text-xs">
            Autocomplete and lint come from the official JSON Schema (
            <code className="bg-muted rounded px-1">/schema.json</code>) — try adding a field and
            hitting <Badge variant="outline" className="px-1 font-mono text-[10px]">Ctrl+Space</Badge>.
          </p>
        </TabsContent>

        <TabsContent value="ai">
          <AiPanel
            onGenerated={(json) => {
              setText(json);
              setTab("json");
            }}
          />
        </TabsContent>

        <TabsContent value="preview">
          {current ? (
            <PreviewBoundary resetKey={current.key}>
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
            </PreviewBoundary>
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
              Edit the schema in the <span className="font-medium">JSON</span> tab, load a
              template, or generate one with <span className="font-medium">AI</span>. Demo
              formulas/uploaders/resolvers are injected — computed fields named{" "}
              <code className="bg-muted rounded px-1">
                lineTotal / grandTotal / totalYears / ticketTotal / premium
              </code>
              , uploader <code className="bg-muted rounded px-1">cdn</code>, resolvers{" "}
              <code className="bg-muted rounded px-1">checkEmail / checkConnectionName</code>.
            </p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
