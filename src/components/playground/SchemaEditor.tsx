import Editor, { type BeforeMount } from "@monaco-editor/react";
import { useTheme } from "@/components/theme-provider";
// the official JSON Schema (local engine build) — powers autocomplete + lint
import formJsonSchema from "schema-form-engine/schema.json";

/**
 * Monaco JSON editor wired to the official FormSchema JSON Schema, so authors
 * get autocomplete for every field key, type union, and condition operator.
 * Monaco itself loads lazily from CDN (zero bundle cost).
 */
export function SchemaEditor({
  value,
  onChange,
  height = "480px",
}: {
  value: string;
  onChange: (next: string) => void;
  height?: string;
}) {
  const { theme } = useTheme();
  const dark = theme === "dark";

  const beforeMount: BeforeMount = (monaco) => {
    monaco.languages.json.jsonDefaults.setDiagnosticsOptions({
      validate: true,
      schemas: [
        {
          uri: "https://schema-form-engine.vercel.app/schema.json",
          fileMatch: ["*"],
          schema: formJsonSchema,
        },
      ],
    });
  };

  return (
    <div className="overflow-hidden rounded-lg border">
      <Editor
        height={height}
        defaultLanguage="json"
        value={value}
        onChange={(v) => onChange(v ?? "")}
        theme={dark ? "vs-dark" : "light"}
        beforeMount={beforeMount}
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          tabSize: 2,
          scrollBeyondLastLine: false,
          wordWrap: "on",
          automaticLayout: true,
        }}
      />
    </div>
  );
}
