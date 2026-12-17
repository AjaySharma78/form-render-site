import { useMemo, useState } from "react";
import { Plus, Trash2, TriangleAlert } from "lucide-react";
import type { Field, FieldOption, FormSchema, Validation, Visibility } from "schema-form-engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ConditionEditor } from "./ConditionEditor";
import {
  checkFieldName,
  checkOptionValue,
  getField,
  locKey,
  renameField,
  updateField,
  type FieldAt,
} from "schema-form-engine/builder";

/** field keys the panel has UI for — everything else shows as an "advanced" chip */
const HANDLED = new Set([
  "name", "type", "label", "placeholder", "description", "tooltip", "default",
  "width", "options", "rows", "multiple", "validation", "min", "max", "step",
  "item", // rendered as the nested canvas
  "visibleWhen", "requiredWhen", "disabledWhen", // rendered via ConditionEditor
]);

const CHOICE_TYPES = new Set(["select", "radio", "multiselect"]);
const TEXTUAL = new Set(["text", "textarea", "email", "password", "search", "tel", "url"]);
const NUMERIC = new Set(["number", "range"]);
const NUMERIC_RE = /^-?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

export interface PropertyPanelProps {
  schema: FormSchema;
  selected: FieldAt | null;
  apply: (op: (s: FormSchema) => FormSchema, touched?: FieldAt) => void;
  onRenamed: (field: Field | null, loc: FieldAt["loc"]) => void;
}

export function PropertyPanel({ schema, selected, apply, onRenamed }: PropertyPanelProps) {
  const field = selected ? getField(schema, selected) : undefined;
  if (!selected || !field) {
    return (
      <div className="text-muted-foreground rounded-lg border p-4 text-sm">
        Select a field on the canvas to edit its label, validation, and options here.
      </div>
    );
  }
  // remount inner editor when the selected node identity changes
  return (
    <FieldEditor
      key={`${locKey(selected.loc)}:${selected.index}:${field.name}`}
      schema={schema}
      at={selected}
      field={field}
      apply={apply}
      onRenamed={onRenamed}
    />
  );
}

function FieldEditor({
  schema,
  at,
  field,
  apply,
  onRenamed,
}: {
  schema: FormSchema;
  at: FieldAt;
  field: Field;
  apply: PropertyPanelProps["apply"];
  onRenamed: PropertyPanelProps["onRenamed"];
}) {
  const [name, setName] = useState(field.name);
  const [mentions, setMentions] = useState<string[]>([]);
  const nameError = name === field.name ? null : checkFieldName(schema, at.loc, name, at);

  const patch = (p: Partial<Record<keyof Field, unknown>>) => apply((s) => updateField(s, at, p), at);
  /** text input → schema key; empty clears the key */
  const textPatch = (key: keyof Field) => (e: React.FocusEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if ((field[key] ?? "") === v) return;
    patch({ [key]: v === "" ? undefined : v });
  };

  const commitRename = () => {
    if (name === field.name || nameError) return;
    let found: string[] = [];
    apply((s) => {
      const r = renameField(s, at, name);
      found = r.mentions;
      return r.schema;
    }, at);
    setMentions(found);
    onRenamed(getField(schema, at) ?? null, at.loc);
  };

  const advanced = Object.keys(field).filter((k) => !HANDLED.has(k));
  const validation: Validation = field.validation ?? {};

  /** update one validation rule; null value removes it */
  const setRule = (key: keyof Validation, next: unknown) => {
    const v: Record<string, unknown> = { ...validation };
    if (next === null) delete v[key];
    else v[key] = next;
    patch({ validation: Object.keys(v).length ? v : undefined });
  };

  const patternValue = validation.pattern?.value ?? "";
  const patternInvalid = useMemo(() => {
    if (!patternValue) return false;
    try {
      new RegExp(patternValue);
      return false;
    } catch {
      return true;
    }
  }, [patternValue]);

  return (
    <div className="rounded-lg border">
      <ScrollArea className="max-h-[34rem]">
        <div className="space-y-4 p-3">
          <div>
            <p className="text-muted-foreground mb-2 text-xs font-semibold tracking-wider uppercase">
              Field <Badge variant="outline" className="ms-1 font-mono text-[10px]">{field.type}</Badge>
            </p>
            <div className="space-y-2.5">
              <LabeledRow label="Name">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onBlur={commitRename}
                  onKeyDown={(e) => e.key === "Enter" && commitRename()}
                  aria-invalid={!!nameError}
                  className="font-mono text-xs"
                />
              </LabeledRow>
              {nameError && (
                <p className="text-destructive text-xs" role="alert">
                  {nameError}
                </p>
              )}
              {mentions.length > 0 && (
                <p role="status" aria-live="polite" className="flex items-start gap-1 rounded-md border border-amber-500/40 bg-amber-500/5 p-2 text-xs text-amber-700 dark:text-amber-400">
                  <TriangleAlert className="mt-0.5 size-3 shrink-0" />
                  <span>
                    Renamed everywhere it's referenced — but the old name still appears in:{" "}
                    {mentions.slice(0, 3).join("; ")}
                    {mentions.length > 3 ? ` (+${mentions.length - 3} more)` : ""}. Check the JSON tab.
                  </span>
                </p>
              )}
              <LabeledRow label="Label">
                <Input defaultValue={field.label ?? ""} onBlur={textPatch("label")} />
              </LabeledRow>
              <LabeledRow label="Placeholder">
                <Input defaultValue={field.placeholder ?? ""} onBlur={textPatch("placeholder")} />
              </LabeledRow>
              <LabeledRow label="Description">
                <Input defaultValue={field.description ?? ""} onBlur={textPatch("description")} />
              </LabeledRow>
              <LabeledRow label="Tooltip">
                <Input defaultValue={field.tooltip ?? ""} onBlur={textPatch("tooltip")} />
              </LabeledRow>
              <LabeledRow label="Width">
                <Select
                  value={typeof field.width === "string" ? field.width : "full"}
                  onValueChange={(v) => patch({ width: v === "full" ? undefined : v })}
                >
                  <SelectTrigger className="h-8 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">full</SelectItem>
                    <SelectItem value="half">half</SelectItem>
                    <SelectItem value="third">third</SelectItem>
                  </SelectContent>
                </Select>
              </LabeledRow>
              {field.type === "textarea" && (
                <LabeledRow label="Rows">
                  <Input
                    type="number"
                    defaultValue={field.rows ?? ""}
                    onBlur={(e) => patch({ rows: e.target.value === "" ? undefined : Number(e.target.value) })}
                  />
                </LabeledRow>
              )}
              {NUMERIC.has(field.type) && (
                <>
                  <LabeledRow label="Min">
                    <Input type="number" defaultValue={field.min ?? ""} onBlur={(e) => patch({ min: e.target.value === "" ? undefined : Number(e.target.value) })} />
                  </LabeledRow>
                  <LabeledRow label="Max">
                    <Input type="number" defaultValue={field.max ?? ""} onBlur={(e) => patch({ max: e.target.value === "" ? undefined : Number(e.target.value) })} />
                  </LabeledRow>
                </>
              )}
              {(field.type === "select" || field.type === "file") && (
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={!!field.multiple}
                    onCheckedChange={(c) => patch({ multiple: c === true ? true : undefined })}
                  />
                  Multiple
                </label>
              )}
              {field.type !== "checkbox" && field.type !== "switch" && field.type !== "file" && field.type !== "array" && (
                <LabeledRow label="Default">
                  <Input
                    defaultValue={field.default === undefined ? "" : String(field.default)}
                    onBlur={(e) => {
                      const raw = e.target.value;
                      if (raw === "") return patch({ default: undefined });
                      patch({ default: NUMERIC.has(field.type) && !Number.isNaN(Number(raw)) ? Number(raw) : raw });
                    }}
                  />
                </LabeledRow>
              )}
            </div>
          </div>

          {CHOICE_TYPES.has(field.type) && <OptionsEditor field={field} patch={patch} />}

          <Separator />

          {/* validation */}
          <div className="space-y-2.5">
            <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">Validation</p>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={!!validation.required}
                onCheckedChange={(c) =>
                  setRule("required", c === true ? { message: validation.required?.message ?? "This field is required." } : null)
                }
              />
              Required
            </label>
            {validation.required && (
              <LabeledRow label="Message">
                <Input
                  defaultValue={validation.required.message}
                  onBlur={(e) => setRule("required", { message: e.target.value || "This field is required." })}
                />
              </LabeledRow>
            )}
            {TEXTUAL.has(field.type) && (
              <>
                <RuleRow label="Min length" type="number" rule={validation.minLength} onCommit={(value, message) => setRule("minLength", value === "" ? null : { value: Number(value), message })} defaultMessage="Too short." />
                <RuleRow label="Max length" type="number" rule={validation.maxLength} onCommit={(value, message) => setRule("maxLength", value === "" ? null : { value: Number(value), message })} defaultMessage="Too long." />
                <RuleRow label="Pattern" type="text" rule={validation.pattern} onCommit={(value, message) => setRule("pattern", value === "" ? null : { value, message })} defaultMessage="Invalid format." mono />
                {patternInvalid && (
                  <p className="text-destructive text-xs" role="alert">
                    Not a valid regular expression.
                  </p>
                )}
              </>
            )}
            {NUMERIC.has(field.type) && (
              <>
                <RuleRow label="Min value" type="number" rule={validation.min as { value: unknown; message: string } | undefined} onCommit={(value, message) => setRule("min", value === "" ? null : { value: Number(value), message })} defaultMessage="Too small." />
                <RuleRow label="Max value" type="number" rule={validation.max as { value: unknown; message: string } | undefined} onCommit={(value, message) => setRule("max", value === "" ? null : { value: Number(value), message })} defaultMessage="Too large." />
              </>
            )}
            {(field.type === "array" || field.type === "multiselect") && (
              <>
                <RuleRow label="Min items" type="number" rule={validation.minItems} onCommit={(value, message) => setRule("minItems", value === "" ? null : { value: Number(value), message })} defaultMessage="Add more." />
                <RuleRow label="Max items" type="number" rule={validation.maxItems} onCommit={(value, message) => setRule("maxItems", value === "" ? null : { value: Number(value), message })} defaultMessage="Too many." />
              </>
            )}
          </div>

          <Separator />

          {/* conditional logic */}
          <div className="space-y-3">
            <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">Conditional logic</p>
            {(
              [
                ["visibleWhen", "Visible when"],
                ["requiredWhen", "Required when"],
                ["disabledWhen", "Disabled when"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <Label className="text-xs">{label}</Label>
                  {field[key] !== undefined && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive h-5 px-1.5 text-[11px]"
                      onClick={() => patch({ [key]: undefined })}
                    >
                      Clear
                    </Button>
                  )}
                </div>
                <ConditionEditor
                  schema={schema}
                  at={at}
                  value={field[key] as Visibility | undefined}
                  onChange={(next) => patch({ [key]: next })}
                />
              </div>
            ))}
          </div>

          {advanced.length > 0 && (
            <>
              <Separator />
              <div className="text-muted-foreground text-xs">
                <p className="mb-1">Advanced keys on this field (preserved, edit in the JSON tab):</p>
                <div className="flex flex-wrap gap-1">
                  {advanced.map((k) => (
                    <Popover key={k}>
                      <PopoverTrigger asChild>
                        <button type="button">
                          <Badge variant="outline" className="cursor-pointer font-mono text-[10px]">
                            {k}
                          </Badge>
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="w-80" align="start">
                        <p className="mb-1.5 font-mono text-xs font-semibold">{k}</p>
                        <ScrollArea className="max-h-48">
                          <pre className="bg-muted rounded p-2 text-[11px] whitespace-pre-wrap">
                            {JSON.stringify((field as unknown as Record<string, unknown>)[k], null, 2)}
                          </pre>
                        </ScrollArea>
                      </PopoverContent>
                    </Popover>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

function LabeledRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] items-center gap-2">
      <Label className="text-muted-foreground text-xs">{label}</Label>
      {children}
    </div>
  );
}

function RuleRow({
  label,
  type,
  rule,
  onCommit,
  defaultMessage,
  mono,
}: {
  label: string;
  type: "text" | "number";
  rule: { value: unknown; message: string } | undefined;
  onCommit: (value: string, message: string) => void;
  defaultMessage: string;
  mono?: boolean;
}) {
  return (
    <div className="grid grid-cols-[5.5rem_4.5rem_1fr] items-center gap-2">
      <Label className="text-muted-foreground text-xs">{label}</Label>
      <Input
        type={type}
        defaultValue={rule?.value === undefined ? "" : String(rule.value)}
        className={mono ? "font-mono text-xs" : undefined}
        onBlur={(e) => onCommit(e.target.value, rule?.message ?? defaultMessage)}
        aria-label={`${label} value`}
      />
      <Input
        defaultValue={rule?.message ?? ""}
        placeholder="message"
        disabled={rule?.value === undefined}
        onBlur={(e) => rule && onCommit(String(rule.value), e.target.value || defaultMessage)}
        aria-label={`${label} message`}
      />
    </div>
  );
}

function OptionsEditor({
  field,
  patch,
}: {
  field: Field;
  patch: (p: Partial<Record<keyof Field, unknown>>) => void;
}) {
  const options = (field.options ?? []) as readonly FieldOption[];
  const [errors, setErrors] = useState<Record<number, string>>({});
  const commit = (next: FieldOption[]) => patch({ options: next.length ? next : undefined });
  const coerce = (raw: string): string | number => (NUMERIC_RE.test(raw) ? Number(raw) : raw);

  if (field.optionsSource) {
    return (
      <p className="text-muted-foreground text-xs">
        Options come from the <Badge variant="outline" className="font-mono text-[10px]">{field.optionsSource.loader}</Badge>{" "}
        loader (dynamic) — edit <code className="bg-muted rounded px-1">optionsSource</code> in the JSON tab.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">Options</p>
      {options.map((o, i) => (
        <div key={i} className="space-y-1">
          <div className="grid grid-cols-[1fr_1fr_1.75rem] items-center gap-1.5">
            <Input
              defaultValue={String(o.value)}
              aria-label={`Option ${i + 1} value`}
              aria-invalid={!!errors[i]}
              className="font-mono text-xs"
              onBlur={(e) => {
                const raw = e.target.value;
                const err = checkOptionValue(options, i, raw);
                setErrors((prev) => ({ ...prev, [i]: err ?? "" }));
                if (err) return;
                commit(options.map((x, j) => (j === i ? { ...x, value: coerce(raw) } : x)) as FieldOption[]);
              }}
            />
            <Input
              defaultValue={o.label}
              aria-label={`Option ${i + 1} label`}
              onBlur={(e) =>
                commit(options.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) as FieldOption[])
              }
            />
            <Button
              size="icon"
              variant="ghost"
              className="text-destructive size-7"
              aria-label={`Remove option ${i + 1}`}
              onClick={() => commit(options.filter((_, j) => j !== i) as FieldOption[])}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
          {errors[i] && (
            <p className="text-destructive text-[11px]" role="alert">
              {errors[i]}
            </p>
          )}
        </div>
      ))}
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          let n = options.length + 1;
          while (checkOptionValue(options, -1, `option${n}`)) n++;
          commit([...options, { value: `option${n}`, label: `Option ${n}` }]);
        }}
      >
        <Plus className="size-3.5" /> Add option
      </Button>
      <p className="text-muted-foreground text-[11px]">Numeric-looking values are stored as numbers.</p>
    </div>
  );
}
