import { useEffect, useRef, useState } from "react";
import { ImagePlus, KeyRound, Sparkles, TriangleAlert, X } from "lucide-react";
import { generateFormSchema } from "schema-form-engine/ai";
import { safeStorage } from "@/lib/safe-storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type Provider = "anthropic" | "openai" | "google";

const KEY_PLACEHOLDER: Record<Provider, string> = {
  anthropic: "sk-ant-…",
  openai: "sk-…",
  google: "AIza…",
};
const PROVIDER_STORAGE = "playground-ai-provider";
// scoped per provider — a key typed for Anthropic is meaningless once you
// switch to OpenAI/Google, so each provider keeps its own slot.
const keyStorageKey = (provider: Provider) => `playground-ai-key:${provider}`;

type ImageMediaType = "image/png" | "image/jpeg" | "image/webp" | "image/gif";
type AiImage = { base64: string; mediaType: ImageMediaType; name: string };

const IMAGE_TYPES: readonly ImageMediaType[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
];
// providers reject oversized inline images (Anthropic caps ~5MB post-encode)
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function readAsAiImage(file: File): Promise<AiImage> {
  return new Promise((resolve, reject) => {
    if (!IMAGE_TYPES.includes(file.type as ImageMediaType)) {
      reject(new Error("Use a PNG, JPEG, WebP, or GIF image."));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      reject(new Error("Image is too large — keep it under 4 MB."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      resolve({
        base64: dataUrl.slice(dataUrl.indexOf(",") + 1),
        mediaType: file.type as ImageMediaType,
        name: file.name || "pasted image",
      });
    };
    reader.readAsDataURL(file);
  });
}

/**
 * "Generate with AI" — BYO key. The key lives in sessionStorage only and the
 * request goes straight from YOUR browser to the provider (no proxy, nothing
 * logged by this site). Attach a screenshot of any form to recreate it.
 * Output is validated (with one auto-repair round) before it reaches the editor.
 *
 * In-flight requests are cancelled (AbortController) whenever a new one starts
 * or this panel unmounts (switching away from the AI tab) — a stale response
 * can never land after the fact and overwrite newer work elsewhere.
 */
export function AiPanel({ onGenerated }: { onGenerated: (schemaJson: string) => void }) {
  const [provider, setProvider] = useState<Provider>(
    () => (safeStorage.get("session", PROVIDER_STORAGE) as Provider) || "anthropic",
  );
  const [apiKey, setApiKey] = useState(() => safeStorage.get("session", keyStorageKey(provider)) ?? "");
  const [prompt, setPrompt] = useState(
    "A job application form with personal details, a repeatable work experience section, and a review step",
  );
  const [image, setImage] = useState<AiImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestId = useRef(0);

  // cancel any in-flight request if the panel unmounts (e.g. switching tabs)
  useEffect(() => () => abortRef.current?.abort(), []);

  function switchProvider(next: Provider) {
    setProvider(next);
    setApiKey(safeStorage.get("session", keyStorageKey(next)) ?? "");
  }

  async function attach(file: File | undefined | null) {
    if (!file) return;
    setError(null);
    try {
      setImage(await readAsAiImage(file));
      // a screenshot usually IS the brief — suggest a matching prompt if untouched
      setPrompt((p) => (p.trim() ? p : "Recreate the form in this screenshot"));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  function onPaste(e: React.ClipboardEvent) {
    const item = Array.from(e.clipboardData.items).find((i) => i.type.startsWith("image/"));
    if (item) {
      e.preventDefault();
      void attach(item.getAsFile());
    }
  }

  async function generate() {
    if (!apiKey.trim() || !prompt.trim() || busy) return;
    abortRef.current?.abort(); // superseded by this call
    const controller = new AbortController();
    abortRef.current = controller;
    const myRequest = ++requestId.current;

    setBusy(true);
    setError(null);
    setNote(null);
    safeStorage.set("session", keyStorageKey(provider), apiKey);
    safeStorage.set("session", PROVIDER_STORAGE, provider);
    try {
      const { schema, repaired } = await generateFormSchema({
        prompt,
        provider,
        apiKey: apiKey.trim(),
        image: image ? { base64: image.base64, mediaType: image.mediaType } : undefined,
        signal: controller.signal,
      });
      if (requestId.current !== myRequest) return; // superseded or unmounted — drop it
      onGenerated(JSON.stringify(schema, null, 2));
      setNote(
        repaired
          ? "Generated (one repair round was needed) — loaded into the editor."
          : "Generated — loaded into the editor.",
      );
    } catch (e) {
      if (requestId.current !== myRequest) return;
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (requestId.current === myRequest) setBusy(false);
    }
  }

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
        <div className="space-y-1.5">
          <Label htmlFor="ai-provider">Provider</Label>
          <Select value={provider} onValueChange={(v) => switchProvider(v as Provider)} disabled={busy}>
            <SelectTrigger id="ai-provider" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
              <SelectItem value="openai">OpenAI (GPT)</SelectItem>
              <SelectItem value="google">Google (Gemini)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ai-key" className="flex items-center gap-1.5">
            <KeyRound className="size-3.5" /> API key
          </Label>
          <Input
            id="ai-key"
            type="password"
            placeholder={KEY_PLACEHOLDER[provider]}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            autoComplete="off"
            disabled={busy}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ai-prompt">Describe the form</Label>
        <Textarea
          id="ai-prompt"
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onPaste={onPaste}
          placeholder="Describe the form you want… (or paste a screenshot right here)"
          disabled={busy}
        />
      </div>

      <div className="space-y-1.5">
        <input
          ref={fileInput}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            void attach(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {image ? (
          <div className="flex items-center gap-3 rounded-md border p-2">
            <img
              src={`data:${image.mediaType};base64,${image.base64}`}
              alt={`Attached screenshot: ${image.name}`}
              className="h-16 max-w-40 rounded-sm border object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{image.name}</p>
              <p className="text-muted-foreground text-xs">
                Sent to the model alongside your description.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Remove screenshot"
              disabled={busy}
              onClick={() => setImage(null)}
            >
              <X />
            </Button>
          </div>
        ) : (
          <Button type="button" variant="outline" disabled={busy} onClick={() => fileInput.current?.click()}>
            <ImagePlus /> Attach a screenshot
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={generate} disabled={busy || !apiKey.trim() || !prompt.trim()}>
          {busy ? (
            <>
              <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Generating…
            </>
          ) : (
            <>
              <Sparkles /> Generate schema
            </>
          )}
        </Button>
        <p className="text-muted-foreground text-xs">
          BYO key — sent directly from your browser to the provider, kept in sessionStorage only.
          Output is validated (one auto-repair round) before it reaches the editor.
        </p>
      </div>

      {error && (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 text-destructive flex items-start gap-1.5 rounded-md border p-3 text-sm"
        >
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" /> {error}
        </p>
      )}
      {note && (
        <p role="status" aria-live="polite" className="text-sm font-medium text-green-600">
          {note}
        </p>
      )}
    </div>
  );
}
