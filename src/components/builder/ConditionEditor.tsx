import { useMemo } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Condition, Field, FormSchema, Visibility } from "schema-form-engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FIELD_REF_CAPABLE,
  OPERATORS,
  addCondition,
  buildCondition,
  changeOperator,
  classify,
  getNode,
  isFieldRefOperand,
  operatorKeyOf,
  removeCondition,
  setNode,
  toggleOperand,
  unwrapGroup,
  updateCondition,
  wrapInGroup,
  type OperatorKey,
} from "./conditions";
import { allFieldsWithLoc, getFields, sameLoc, type FieldAt } from "./model";

const OPERATOR_LABEL: Record<OperatorKey, string> = {
  is: "is",
  not: "is not",
  in: "is one of",
  gt: "is greater than",
  lt: "is less than",
  gte: "is at least",
  lte: "is at most",
  notEmpty: "is not empty",
  isEmpty: "is empty",
  matches: "matches regex",
  contains: "contains",
  containsAny: "contains any of",
};

const CHOICE_TYPES = new Set(["select", "radio", "multiselect"]);
const NUMERIC_OPERATORS = new Set<OperatorKey>(["gt", "lt", "gte", "lte"]);
const NO_OPERAND = new Set<OperatorKey>(["notEmpty", "isEmpty"]);
const MULTI_VALUE = new Set<OperatorKey>(["in", "containsAny"]);
const ACTION_TYPES = new Set(["button", "submit", "reset", "image"]);

function defaultOperand(op: OperatorKey, targetField: Field | undefined): unknown {
  if (NO_OPERAND.has(op)) return true;
  if (MULTI_VALUE.has(op)) return [];
  if (op === "matches") return "";
  if (targetField && CHOICE_TYPES.has(targetField.type) && targetField.options?.length) return targetField.options[0].value;
  if (NUMERIC_OPERATORS.has(op)) return 0;
  return "";
}

const toTokens = (raw: string): (string | number)[] =>
  raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (/^-?\d+(\.\d+)?$/.test(s) ? Number(s) : s));

/** candidate operand fields per rebasePath's real scoping (see model.ts's locSignature comment) */
function useFieldOptions(schema: FormSchema, at: FieldAt) {
  return useMemo(() => {
    const usable = (f: Field) => f.type !== "array" && !ACTION_TYPES.has(f.type);
    // exclude the field that OWNS this condition — a field can't meaningfully
    // gate its own visibility/requiredness on its own current value
    const rowOptions =
      at.loc.arrays.length > 0
        ? (getFields(schema, at.loc) ?? []).filter((f, i) => usable(f) && i !== at.index)
        : [];
    const rootOptions = allFieldsWithLoc(schema)
      .filter((e) => e.at.loc.arrays.length === 0 && usable(e.field) && !(sameLoc(e.at.loc, at.loc) && e.at.index === at.index))
      .map((e) => e.field);
    return { rowOptions, rootOptions };
  }, [schema, at]);
}

/** resolve a raw ref ("amount" or "$.price") to the Field it names, for operand-widget typing */
function resolveField(schema: FormSchema, at: FieldAt, ref: string): Field | undefined {
  if (ref.startsWith("$.")) {
    const name = ref.slice(2);
    return allFieldsWithLoc(schema).find((e) => e.at.loc.arrays.length === 0 && e.field.name === name)?.field;
  }
  return (getFields(schema, at.loc) ?? []).find((f) => f.name === ref);
}

export interface ConditionEditorProps {
  schema: FormSchema;
  at: FieldAt;
  value: Visibility | undefined;
  onChange: (next: Visibility | undefined) => void;
}

/**
 * Full visibleWhen/requiredWhen/disabledWhen tree editor. A thin renderer over
 * `conditions.ts` — every recursive level is handed the SAME immutable `root`
 * plus its own `path` into it, and calls the pure tree ops (which are already
 * addressed from the root) directly; there is no local reconstruction. The
 * emitted shape matches hand-written equivalents exactly (no spurious wraps).
 */
export function ConditionEditor({ schema, at, value, onChange }: ConditionEditorProps) {
  const { rowOptions, rootOptions } = useFieldOptions(schema, at);
  const shared = { schema, at, rowOptions, rootOptions };

  if (value === undefined) {
    const firstField = rowOptions[0]?.name ?? rootOptions[0]?.name;
    return (
      <Button
        size="sm"
        variant="outline"
        disabled={!firstField}
        onClick={() => firstField && onChange(buildCondition(firstField, "is", defaultOperand("is", resolveField(schema, at, firstField))))}
      >
        <Plus className="size-3.5" /> Add condition
      </Button>
    );
  }
  return <TreeNode {...shared} root={value} path={[]} onChangeRoot={onChange} />;
}

interface SharedProps {
  schema: FormSchema;
  at: FieldAt;
  rowOptions: readonly Field[];
  rootOptions: readonly Field[];
}
interface NodeProps extends SharedProps {
  root: Visibility;
  path: readonly number[];
  onChangeRoot: (next: Visibility | undefined) => void;
}

function TreeNode(props: NodeProps) {
  const node = getNode(props.root, props.path);
  if (node === undefined) return null;
  const classified = classify(node);
  if (classified.kind === "leaf") return <LeafRow {...props} condition={classified.condition} />;
  return <GroupRow {...props} kind={classified.kind} children={classified.children} />;
}

function FieldPicker({
  value,
  rowOptions,
  rootOptions,
  onValueChange,
}: {
  value: string;
  rowOptions: readonly Field[];
  rootOptions: readonly Field[];
  onValueChange: (v: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="h-8 w-36 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {rowOptions.length > 0 && (
          <SelectGroup>
            <SelectLabel>Row fields</SelectLabel>
            {rowOptions.map((f) => (
              <SelectItem key={f.name} value={f.name}>
                {f.label || f.name}
              </SelectItem>
            ))}
          </SelectGroup>
        )}
        <SelectGroup>
          <SelectLabel>{rowOptions.length > 0 ? "Root fields" : "Fields"}</SelectLabel>
          {rootOptions.map((f) => {
            const v = rowOptions.length > 0 ? `$.${f.name}` : f.name;
            return (
              <SelectItem key={v} value={v}>
                {f.label || f.name}
              </SelectItem>
            );
          })}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function GroupRow(props: NodeProps & { kind: "all" | "any"; children: readonly Visibility[] }) {
  const { root, path, kind, children, onChangeRoot, schema, at, rowOptions, rootOptions } = props;
  return (
    <div className="space-y-1.5 rounded-md border p-2">
      <div className="flex items-center gap-1.5">
        <div className="flex overflow-hidden rounded-md border text-[10px]">
          {(["all", "any"] as const).map((k) => (
            <button
              key={k}
              type="button"
              className={`px-2 py-0.5 uppercase ${k === kind ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
              onClick={() => onChangeRoot(setNode(root, path, { [k]: children } as Visibility))}
            >
              {k}
            </button>
          ))}
        </div>
        <span className="text-muted-foreground text-[11px]">of the following</span>
        <div className="ms-auto flex gap-1">
          {children.length === 1 && (
            <Button size="sm" variant="ghost" className="h-6 text-[11px]" onClick={() => onChangeRoot(unwrapGroup(root, path))}>
              Unwrap
            </Button>
          )}
          <Button size="sm" variant="ghost" className="text-destructive h-6 text-[11px]" onClick={() => onChangeRoot(removeCondition(root, path))}>
            Remove group
          </Button>
        </div>
      </div>
      <div className="space-y-1.5 border-s ps-2">
        {children.map((_, i) => (
          <TreeNode key={i} schema={schema} at={at} rowOptions={rowOptions} rootOptions={rootOptions} root={root} path={[...path, i]} onChangeRoot={onChangeRoot} />
        ))}
      </div>
      <Button
        size="sm"
        variant="outline"
        className="h-7 text-xs"
        onClick={() => {
          const firstField = rowOptions[0]?.name ?? rootOptions[0]?.name;
          if (!firstField) return;
          onChangeRoot(addCondition(root, path, buildCondition(firstField, "is", defaultOperand("is", resolveField(schema, at, firstField)))));
        }}
      >
        <Plus className="size-3" /> Add condition
      </Button>
    </div>
  );
}

function LeafRow(props: NodeProps & { condition: Condition }) {
  const { root, path, condition, onChangeRoot, schema, at, rowOptions, rootOptions } = props;
  const op = operatorKeyOf(condition);
  const targetField = resolveField(schema, at, condition.field);
  const fieldRef = isFieldRefOperand(condition);

  const setField = (newField: string) => {
    const operand = (condition as unknown as Record<string, unknown>)[op];
    onChangeRoot(updateCondition(root, path, { field: newField, [op]: operand } as unknown as Condition));
  };
  const setOperator = (newOp: OperatorKey) => {
    onChangeRoot(changeOperator(root, path, condition.field, newOp, defaultOperand(newOp, targetField)));
  };
  const setOperand = (next: unknown) => {
    onChangeRoot(updateCondition(root, path, { ...condition, [op]: next } as unknown as Condition));
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <FieldPicker value={condition.field} rowOptions={rowOptions} rootOptions={rootOptions} onValueChange={setField} />

      <Select value={op} onValueChange={(v) => setOperator(v as OperatorKey)}>
        <SelectTrigger className="h-8 w-38 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {OPERATORS.map((o) => (
            <SelectItem key={o} value={o}>
              {OPERATOR_LABEL[o]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {!NO_OPERAND.has(op) && (
        <OperandWidget
          op={op}
          condition={condition}
          targetField={targetField}
          fieldRef={fieldRef}
          rowOptions={rowOptions}
          rootOptions={rootOptions}
          onSetOperand={setOperand}
          onToggleRef={(mode) => {
            const fieldName = rowOptions[0]?.name ?? rootOptions[0]?.name ?? "";
            onChangeRoot(updateCondition(root, path, toggleOperand(condition, mode, defaultOperand(op, targetField), fieldName)));
          }}
        />
      )}

      <div className="ms-auto flex gap-0.5">
        <Button size="sm" variant="ghost" className="h-7 text-xs" aria-label="Wrap this condition in a group" onClick={() => onChangeRoot(wrapInGroup(root, path, "all"))}>
          {"{ }"}
        </Button>
        <Button size="icon" variant="ghost" className="text-destructive size-7" aria-label="Remove condition" onClick={() => onChangeRoot(removeCondition(root, path))}>
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

function OperandWidget({
  op,
  condition,
  targetField,
  fieldRef,
  rowOptions,
  rootOptions,
  onSetOperand,
  onToggleRef,
}: {
  op: OperatorKey;
  condition: Condition;
  targetField: Field | undefined;
  fieldRef: boolean;
  rowOptions: readonly Field[];
  rootOptions: readonly Field[];
  onSetOperand: (next: unknown) => void;
  onToggleRef: (mode: "literal" | "field") => void;
}) {
  const canToggleRef = FIELD_REF_CAPABLE.has(op);
  const operand = (condition as unknown as Record<string, unknown>)[op];

  if (canToggleRef && fieldRef) {
    const refValue = (operand as { $field: string }).$field;
    return (
      <>
        <FieldPicker value={refValue} rowOptions={rowOptions} rootOptions={rootOptions} onValueChange={(v) => onSetOperand({ $field: v })} />
        <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => onToggleRef("literal")}>
          use value
        </Button>
      </>
    );
  }

  let widget: React.ReactNode;
  if (MULTI_VALUE.has(op)) {
    widget = (
      <Input
        className="h-8 w-40 text-xs"
        defaultValue={(Array.isArray(operand) ? operand : []).join(", ")}
        placeholder="a, b, c"
        onBlur={(e) => onSetOperand(toTokens(e.target.value))}
      />
    );
  } else if (targetField && CHOICE_TYPES.has(targetField.type) && targetField.options?.length) {
    widget = (
      <Select
        value={String(operand)}
        onValueChange={(v) => {
          const match = targetField.options!.find((o) => String(o.value) === v);
          onSetOperand(match ? match.value : v);
        }}
      >
        <SelectTrigger className="h-8 w-36 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {targetField.options!.map((o) => (
            <SelectItem key={String(o.value)} value={String(o.value)}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  } else if (targetField && (targetField.type === "checkbox" || targetField.type === "switch") && (op === "is" || op === "not")) {
    widget = <Checkbox checked={!!operand} onCheckedChange={(c) => onSetOperand(c === true)} />;
  } else if (NUMERIC_OPERATORS.has(op) || (targetField && (targetField.type === "number" || targetField.type === "range"))) {
    widget = (
      <Input
        type="number"
        className="h-8 w-28 text-xs"
        defaultValue={typeof operand === "number" ? operand : ""}
        onBlur={(e) => onSetOperand(e.target.value === "" ? 0 : Number(e.target.value))}
      />
    );
  } else if (op === "matches") {
    let invalid = false;
    try {
      new RegExp(String(operand ?? ""));
    } catch {
      invalid = true;
    }
    widget = (
      <div className="flex flex-col gap-0.5">
        <Input
          className={`h-8 w-40 font-mono text-xs ${invalid ? "border-destructive" : ""}`}
          defaultValue={String(operand ?? "")}
          onBlur={(e) => onSetOperand(e.target.value)}
        />
        {invalid && <span className="text-destructive text-[10px]">Invalid regex</span>}
      </div>
    );
  } else {
    widget = (
      <Input className="h-8 w-32 text-xs" defaultValue={operand === undefined ? "" : String(operand)} onBlur={(e) => onSetOperand(e.target.value)} />
    );
  }

  return (
    <>
      {widget}
      {canToggleRef && (
        <Button size="sm" variant="ghost" className="h-8 text-xs" onClick={() => onToggleRef("field")}>
          use field
        </Button>
      )}
    </>
  );
}
