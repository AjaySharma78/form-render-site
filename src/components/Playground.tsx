import { FormRender } from "schema-form-engine";
import type { FormValues, ResolverMap, SubmitResult } from "schema-form-engine";
import { useState } from "react";
import { postgresSchema } from "@/data/schema";
import { shadcnComponents, shadcnSlots } from "@/adapters/shadcn";

const resolvers: ResolverMap = {
  checkConnectionName: async (value, signal) => {
    await new Promise((r) => setTimeout(r, 300));
    if (signal.aborted) return null;
    return String(value).toLowerCase() === "taken" ? "That name is already in use." : null;
  },
};

// File objects don't JSON-serialize (they show as {}); summarize them for display.
const showFiles = (_key: string, value: unknown) => {
  if (typeof File !== "undefined" && value instanceof File) {
    return { name: value.name, size: value.size, type: value.type };
  }
  return value;
};

/* ── simulated backend (no real network — this is a live in-browser demo) ── */

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isFile = (v: unknown): v is File => typeof File !== "undefined" && v instanceof File;

/** Pretend to upload each File / File[] and swap in a CDN URL. */
async function mockUploadFiles(values: FormValues): Promise<FormValues> {
  const out: FormValues = { ...values };
  for (const [name, v] of Object.entries(values)) {
    if (isFile(v)) {
      await wait(250);
      out[name] = `https://cdn.example.com/${encodeURIComponent(v.name)}`;
    } else if (Array.isArray(v) && isFile(v[0])) {
      await wait(250);
      out[name] = (v as File[]).map((f) => `https://cdn.example.com/${encodeURIComponent(f.name)}`);
    }
  }
  return out;
}

/** Pretend to POST to /api/connections. Name it "fail" to see a 422. */
async function mockApi(payload: FormValues): Promise<{ status: number; errors?: Record<string, string> }> {
  await wait(500);
  if (String(payload.connectionName ?? "").toLowerCase().includes("fail")) {
    return { status: 422, errors: { connectionName: "The server rejected this name." } };
  }
  return { status: 201 };
}

type Status =
  | { phase: "idle" }
  | { phase: "uploading" }
  | { phase: "posting" }
  | { phase: "success"; payload: FormValues }
  | { phase: "error"; payload: FormValues };

/** Live, embeddable demo of form-render with the shadcn adapter. */
export function Playground() {
  const [status, setStatus] = useState<Status>({ phase: "idle" });

  // Mirrors examples/submit.tsx: upload files → POST → map 422 to field errors.
  const handleSubmit = async (values: FormValues): Promise<SubmitResult | void> => {
    setStatus({ phase: "uploading" });
    const payload = await mockUploadFiles(values); // Files → URLs first
    setStatus({ phase: "posting" });
    const res = await mockApi(payload); // POST /api/connections
    if (res.status === 422) {
      setStatus({ phase: "error", payload });
      return { errors: res.errors }; // ← server errors land on the matching fields
    }
    setStatus({ phase: "success", payload });
  };

  return (
    <div className="rounded-xl border bg-card p-6 shadow-sm">
      <FormRender
        schema={postgresSchema}
        components={shadcnComponents}
        slots={shadcnSlots}
        resolvers={resolvers}
        onSubmit={handleSubmit}
        onAction={(action) => action === "test" && window.alert("Test connection clicked")}
      />

      {status.phase === "idle" && (
        <p className="mt-6 text-xs text-muted-foreground">
          On submit: files are uploaded, then the values are POSTed.{" "}
          <span className="font-medium">Tip:</span> name the connection{" "}
          <code className="rounded bg-muted px-1">fail</code> to see a server-side{" "}
          <code className="rounded bg-muted px-1">422</code> mapped back onto the field.
        </p>
      )}

      {(status.phase === "uploading" || status.phase === "posting") && (
        <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
          {status.phase === "uploading" ? "Uploading files…" : "POST /api/connections …"}
        </p>
      )}

      {status.phase === "success" && (
        <div className="mt-6">
          <p className="mb-2 text-xs font-medium text-green-600">
            201 Created — this is the payload sent to your API (files now URLs):
          </p>
          <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-4 text-xs">
            {JSON.stringify(status.payload, showFiles, 2)}
          </pre>
        </div>
      )}

      {status.phase === "error" && (
        <div className="mt-6">
          <p className="mb-2 text-xs font-medium text-amber-600">
            422 — server rejected it. The error is shown on the field above; the payload was:
          </p>
          <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-4 text-xs">
            {JSON.stringify(status.payload, showFiles, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}
