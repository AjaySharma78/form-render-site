import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  GripVertical,
  Plus,
  Redo2,
  Trash2,
  TriangleAlert,
  Undo2,
} from "lucide-react";
import type { Field, FormSchema } from "schema-form-engine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ROOT,
  addField,
  addStep,
  allFieldsWithLoc,
  captureStepSnapshot,
  createHistory,
  findReferences,
  getField,
  getFields,
  locKey,
  locSignature,
  moveField,
  moveStep,
  parseSchemaText,
  removeField,
  removeStep,
  restoreStepSnapshot,
  sameLoc,
  serialize,
  suggestName,
  unwrapSteps,
  wrapInSteps,
  BuilderError,
  type FieldAt,
  type Loc,
  type StepSnapshot,
} from "schema-form-engine/builder";
import { safeStorage } from "@/lib/safe-storage";
import { PropertyPanel } from "./PropertyPanel";

/** palette: type + starter props */
const PALETTE: { type: string; label: string; extra?: Partial<Field> }[] = [
  { type: "text", label: "Text" },
  { type: "textarea", label: "Textarea" },
  { type: "email", label: "Email" },
  { type: "password", label: "Password" },
  { type: "number", label: "Number" },
  { type: "tel", label: "Phone" },
  { type: "url", label: "URL" },
  { type: "date", label: "Date" },
  { type: "select", label: "Select", extra: { options: [{ value: "one", label: "One" }, { value: "two", label: "Two" }] } },
  { type: "radio", label: "Radio", extra: { options: [{ value: "yes", label: "Yes" }, { value: "no", label: "No" }] } },
  { type: "multiselect", label: "Multi-select", extra: { options: [{ value: "a", label: "A" }, { value: "b", label: "B" }] } },
  { type: "checkbox", label: "Checkbox" },
  { type: "switch", label: "Switch" },
  { type: "file", label: "File" },
  { type: "array", label: "Repeatable group", extra: { item: { fields: [] } } },
];

export interface BuilderTabProps {
  /** the current (possibly invalid) editor text */
  text: string;
  /** last GOOD parsed schema (null = never valid yet) */
  schema: FormSchema | null;
  /** true when `text` currently parses+validates */
  textIsValid: boolean;
  onChange: (nextText: string) => void;
}

interface Container {
  loc: Loc;
  title: string;
  isReview: boolean;
}

const isReviewLoc = (schema: FormSchema, loc: Loc) =>
  loc.step !== undefined && !!schema.steps?.[loc.step]?.review;

// remembers "which fields were in which step" per schema id, so switching
// single-page ⇄ multi-step is a round trip instead of a one-way trip
const stepSnapshotKey = (schemaId: string) => `playground-builder-steps:${schemaId}`;
function loadStepSnapshot(schemaId: string): StepSnapshot | null {
  const raw = safeStorage.get("local", stepSnapshotKey(schemaId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StepSnapshot;
    return parsed.schemaId === schemaId ? parsed : null;
  } catch {
    return null;
  }
}

/** the property panel becomes a bottom/side Sheet below `lg` instead of a stacked column */
function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return isDesktop;
}

/**
 * The visual builder. Single source of truth is the JSON text: every op =
 * parse → model op → serialize → onChange. Op errors (depth caps, dup names,
 * placement rules, …) surface in the banner — invalid structures can't be
 * constructed.
 *
 * Selection is tracked by FIELD OBJECT REFERENCE, not address: model.ts's ops
 * preserve reference identity for untouched nodes, so re-scanning the schema
 * after any Build-tab-only op correctly re-locates the selection (or tells us
 * it was deleted) even though its index may have shifted. Edits that touch
 * the selected field itself (property-panel patches, rename) pass an explicit
 * `touched` address to `apply()`, which re-adopts the freshly-written object.
 * A JSON-tab edit reparses into an entirely new object graph (no references
 * survive at all) — a fallback effect re-resolves by name + container
 * signature, clearing the selection only as a last resort.
 */
export function BuilderTab({ text, schema, textIsValid, onChange }: BuilderTabProps) {
  const [selectedRef, setSelectedRef] = useState<Field | null>(null);
  const [targetLoc, setTargetLoc] = useState<Loc>(ROOT);
  const [opError, setOpError] = useState<string | null>(null);
  const [pendingDeleteField, setPendingDeleteField] = useState<{ at: FieldAt; field: Field; refs: string[] } | null>(null);
  const [pendingDeleteStep, setPendingDeleteStep] = useState<{ index: number; fieldNames: string[] } | null>(null);
  const [pendingUnwrap, setPendingUnwrap] = useState<string[] | null>(null);
  const [pendingWrap, setPendingWrap] = useState(false);
  const [renamingStep, setRenamingStep] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const history = useRef(createHistory(100));
  const textRef = useRef(text);
  const selectionInfo = useRef<{ name: string; sig: string } | null>(null);
  const isDesktop = useIsDesktop();

  useEffect(() => {
    textRef.current = text;
  }, [text]);

  const fieldIndex = useMemo(() => (schema ? allFieldsWithLoc(schema) : []), [schema]);
  const selected: FieldAt | null = useMemo(
    () => (selectedRef ? fieldIndex.find((e) => e.field === selectedRef)?.at ?? null : null),
    [fieldIndex, selectedRef],
  );

  // reconcile selection after ANY schema change the ref-scan can't explain —
  // catches JSON-tab edits, undo/redo, template loads, and AI generation
  // (all of which reparse into a brand-new object graph).
  useEffect(() => {
    if (!schema || !selectedRef) return;
    if (fieldIndex.some((e) => e.field === selectedRef)) return; // reference still resolves
    const info = selectionInfo.current;
    const match = info
      ? fieldIndex.find((e) => e.field.name === info.name && locSignature(schema, e.at.loc) === info.sig)
      : undefined;
    if (match) {
      setSelectedRef(match.field);
      selectionInfo.current = { name: match.field.name, sig: locSignature(schema, match.at.loc) };
    } else {
      setSelectedRef(null);
      selectionInfo.current = null;
      setNotice("Selection cleared by an external edit.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schema, fieldIndex]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const apply = useCallback(
    (op: (s: FormSchema) => FormSchema, touched?: FieldAt) => {
      if (!textIsValid) return;
      try {
        const nextSchema = op(parseSchemaText(textRef.current));
        const next = serialize(nextSchema);
        history.current.push(textRef.current);
        textRef.current = next; // visible to a second apply() call in the same tick
        if (touched) {
          const f = getField(nextSchema, touched);
          setSelectedRef(f ?? null);
          selectionInfo.current = f ? { name: f.name, sig: locSignature(nextSchema, touched.loc) } : null;
        }
        setOpError(null);
        onChange(next);
      } catch (e) {
        setOpError(e instanceof BuilderError ? e.message : String(e));
      }
    },
    [textIsValid, onChange],
  );

  const selectField = useCallback(
    (field: Field | null, loc: Loc) => {
      setSelectedRef(field);
      setTargetLoc(loc);
      selectionInfo.current = field && schema ? { name: field.name, sig: locSignature(schema, loc) } : null;
    },
    [schema],
  );

  const undo = useCallback(() => {
    const prev = history.current.undo(textRef.current);
    if (prev !== undefined) onChange(prev);
  }, [onChange]);
  const redo = useCallback(() => {
    const next = history.current.redo(textRef.current);
    if (next !== undefined) onChange(next);
  }, [onChange]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) return;
      if (e.key === "z" || e.key === "Z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (e.key === "y" || e.key === "Y") {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // ── guardrails ──
  if (!schema) {
    return (
      <p className="text-muted-foreground rounded-md border p-4 text-sm">
        Nothing to build on yet — fix the schema in the <strong>JSON</strong> tab first.
      </p>
    );
  }

  const hasSteps = !!schema.steps && schema.steps.length > 0;
  const containers: Container[] = hasSteps
    ? schema.steps!.map((s, i) => ({ loc: { step: i, arrays: [] }, title: s.title || s.id, isReview: !!s.review }))
    : [{ loc: ROOT, title: "Fields", isReview: false }];

  const effectiveTarget = getFields(schema, targetLoc) ? targetLoc : containers[0].loc;
  const targetBlocked = isReviewLoc(schema, effectiveTarget);

  const addFromPalette = (entry: (typeof PALETTE)[number]) => {
    apply((s) => {
      const name = suggestName(s, effectiveTarget, entry.label);
      return addField(s, effectiveTarget, { name, type: entry.type, label: entry.label, ...entry.extra } as Field);
    });
  };

  const requestDeleteField = (at: FieldAt, field: Field) => {
    const refs = findReferences(schema, at);
    if (refs.length === 0) {
      if (selectedRef === field) selectField(null, at.loc);
      apply((s) => removeField(s, at));
    } else {
      setPendingDeleteField({ at, field, refs });
    }
  };

  const requestDeleteStep = (index: number) => {
    const fieldNames = (getFields(schema, { step: index, arrays: [] }) ?? []).map((f) => f.name);
    if (fieldNames.length === 0) {
      apply((s) => removeStep(s, index));
    } else {
      setPendingDeleteStep({ index, fieldNames });
    }
  };

  const requestUnwrap = () => {
    const { warnings } = unwrapSteps(schema);
    setPendingUnwrap(warnings.length ? warnings : ["This flattens every step's fields into a single page."]);
  };

  const confirmUnwrap = () => {
    // remember the step structure BEFORE flattening it away, so converting
    // back can restore it instead of starting over from one blank step
    const snapshot = captureStepSnapshot(schema);
    if (snapshot) safeStorage.set("local", stepSnapshotKey(schema.id), JSON.stringify(snapshot));
    apply((s) => unwrapSteps(s).schema);
    setPendingUnwrap(null);
  };

  const requestWrap = () => {
    const snapshot = loadStepSnapshot(schema.id);
    if (snapshot) {
      apply((s) => restoreStepSnapshot(s, snapshot));
      setNotice(`Restored your previous step layout (${snapshot.steps.length} step${snapshot.steps.length === 1 ? "" : "s"}).`);
    } else {
      setPendingWrap(true);
    }
  };

  const confirmWrap = () => {
    apply((s) => wrapInSteps(s));
    setPendingWrap(false);
    setNotice('All fields moved into "Step 1". Use Steps → Add step, then each field\'s ⇢ "Move to…" menu to split them across steps.');
  };

  return (
    <div className="space-y-3">
      {!textIsValid && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm text-amber-700 dark:text-amber-400">
          <TriangleAlert className="size-4 shrink-0" />
          <span className="flex-1">
            The JSON has problems — the builder shows the <strong>last valid</strong> schema.
            Building now would overwrite your edits.
          </span>
          <Button size="sm" variant="outline" onClick={() => onChange(serialize(schema))}>
            Reset JSON to this state
          </Button>
        </div>
      )}
      {schema.version === 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border p-3 text-sm">
          <span className="flex-1">
            This is a <strong>v1</strong> schema. The builder edits v2 schemas (v1 forms keep
            rendering — this only stamps <code className="bg-muted rounded px-1">version: 2</code>).
          </span>
          <Button size="sm" variant="outline" onClick={() => apply((s) => ({ ...s, version: 2 }))}>
            Upgrade to v2
          </Button>
        </div>
      )}
      {opError && (
        <p role="alert" className="border-destructive/40 bg-destructive/5 text-destructive flex items-center gap-1.5 rounded-md border p-2.5 text-sm">
          <TriangleAlert className="size-3.5 shrink-0" /> {opError}
        </p>
      )}
      {notice && (
        <p role="status" aria-live="polite" className="text-muted-foreground flex items-center gap-1.5 rounded-md border p-2.5 text-sm">
          {notice}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" disabled={targetBlocked} title={targetBlocked ? "Review steps can't hold fields" : undefined}>
              <Plus /> Add field
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-80 w-52 overflow-y-auto">
            <DropdownMenuLabel className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
              Add a field
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {PALETTE.map((entry) => (
              <DropdownMenuItem key={entry.type} className="cursor-pointer" onClick={() => addFromPalette(entry)}>
                <Plus className="size-3.5" /> {entry.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              Steps <ChevronDown className="size-3.5 opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56">
            {hasSteps ? (
              <>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => apply((s) => addStep(s, `Step ${(s.steps?.length ?? 0) + 1}`))}
                >
                  <Plus className="size-3.5" /> Add step
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer" onClick={requestUnwrap}>
                  Convert to single page
                </DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuItem className="cursor-pointer" onClick={requestWrap}>
                Convert to multi-step form
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <Button size="sm" variant="outline" onClick={undo} disabled={!history.current.canUndo()}>
          <Undo2 /> Undo
        </Button>
        <Button size="sm" variant="outline" onClick={redo} disabled={!history.current.canRedo()}>
          <Redo2 /> Redo
        </Button>
        <span className="text-muted-foreground ms-auto hidden text-xs sm:inline">
          Ctrl+Z / Ctrl+Y · click a card to edit it · new fields land in the highlighted container
        </span>
      </div>

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* canvas */}
        <div className="min-w-0 space-y-3">
          {containers.map((container, i) => (
            <StepLane
              key={locKey(container.loc)}
              schema={schema}
              loc={container.loc}
              title={container.title}
              isReview={container.isReview}
              isActiveTarget={sameLoc(container.loc, effectiveTarget)}
              stepIndex={hasSteps ? i : undefined}
              stepCount={hasSteps ? schema.steps!.length : 0}
              renaming={renamingStep === i}
              onStartRename={() => setRenamingStep(i)}
              onCommitRename={(title) => {
                setRenamingStep(null);
                if (title.trim()) apply((s) => ({ ...s, steps: s.steps!.map((st, j) => (j === i ? { ...st, title } : st)) }));
              }}
              onToggleReview={(on) => apply((s) => ({ ...s, steps: s.steps!.map((st, j) => (j === i ? { ...st, review: on || undefined } : st)) }))}
              onMoveStep={(to) => apply((s) => moveStep(s, i, to))}
              onDeleteStep={() => requestDeleteStep(i)}
              selected={selected}
              onSelect={selectField}
              onFocusContainer={setTargetLoc}
              apply={apply}
              containers={containers}
              requestDeleteField={requestDeleteField}
            />
          ))}
        </div>

        {/* property panel — inline column on desktop, a Sheet below lg */}
        <div className="hidden lg:block">
          <PropertyPanel schema={schema} selected={selected} apply={apply} onRenamed={selectField} />
        </div>
      </div>

      <Sheet open={!isDesktop && !!selected} onOpenChange={(o) => !o && selectField(null, targetLoc)}>
        <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{selectedRef?.label || selectedRef?.name || "Field"}</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-4">
            <PropertyPanel schema={schema} selected={selected} apply={apply} onRenamed={selectField} />
          </div>
        </SheetContent>
      </Sheet>

      <Dialog open={!!pendingDeleteField} onOpenChange={(o) => !o && setPendingDeleteField(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete "{pendingDeleteField?.field.name}"?</DialogTitle>
            <DialogDescription>
              Referenced by: {pendingDeleteField?.refs.join(", ")}. Those references will be removed or
              adjusted automatically.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDeleteField(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (pendingDeleteField) {
                  if (selectedRef === pendingDeleteField.field) selectField(null, pendingDeleteField.at.loc);
                  apply((s) => removeField(s, pendingDeleteField.at));
                }
                setPendingDeleteField(null);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!pendingDeleteStep} onOpenChange={(o) => !o && setPendingDeleteStep(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this step?</DialogTitle>
            <DialogDescription>
              It has {pendingDeleteStep?.fieldNames.length} field(s) that will be lost:{" "}
              {pendingDeleteStep?.fieldNames.join(", ")}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDeleteStep(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (pendingDeleteStep) apply((s) => removeStep(s, pendingDeleteStep.index));
                setPendingDeleteStep(null);
              }}
            >
              Delete step
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!pendingUnwrap} onOpenChange={(o) => !o && setPendingUnwrap(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convert to a single page?</DialogTitle>
            <DialogDescription>
              This flattens every step into one page. Your step layout is remembered — converting
              back to multi-step later restores it.
            </DialogDescription>
          </DialogHeader>
          <ul className="text-muted-foreground list-disc space-y-1 ps-8 text-sm">
            {(pendingUnwrap ?? []).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingUnwrap(null)}>
              Cancel
            </Button>
            <Button onClick={confirmUnwrap}>Convert</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={pendingWrap} onOpenChange={setPendingWrap}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convert to a multi-step form?</DialogTitle>
            <DialogDescription>
              This creates ONE step ("Step 1") holding every field you have now — it doesn't know how
              you want them grouped, so it can't split them for you. Add more steps and drag fields
              across with each field's "Move to…" menu afterward.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingWrap(false)}>
              Cancel
            </Button>
            <Button onClick={confirmWrap}>Convert</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─────────────────────────── canvas pieces ─────────────────────────────

interface LaneProps {
  schema: FormSchema;
  loc: Loc;
  title: string;
  isReview: boolean;
  isActiveTarget: boolean;
  stepIndex?: number;
  stepCount: number;
  renaming: boolean;
  onStartRename: () => void;
  onCommitRename: (title: string) => void;
  onToggleReview: (on: boolean) => void;
  onMoveStep: (to: number) => void;
  onDeleteStep: () => void;
  selected: FieldAt | null;
  onSelect: (field: Field | null, loc: Loc) => void;
  onFocusContainer: (loc: Loc) => void;
  apply: (op: (s: FormSchema) => FormSchema, touched?: FieldAt) => void;
  containers: Container[];
  requestDeleteField: (at: FieldAt, field: Field) => void;
}

function StepLane(props: LaneProps) {
  const { schema, loc, title, isReview, isActiveTarget, stepIndex, stepCount } = props;
  const fields = getFields(schema, loc) ?? [];
  const ids = fields.map((f, i) => `${locKey(loc)}#${i}#${f.name}`);
  const isStepLane = stepIndex !== undefined;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = ids.indexOf(String(e.active.id));
    const to = ids.indexOf(String(e.over.id));
    if (from === -1 || to === -1) return;
    props.apply((s) => moveField(s, { loc, index: from }, loc, to));
  };

  return (
    <div
      className={`bg-card rounded-lg border p-3 ${isActiveTarget ? "ring-primary/30 ring-2" : ""} ${isReview ? "opacity-70" : ""}`}
      onClick={() => props.onFocusContainer(loc)}
    >
      <div className="mb-2 flex items-center gap-1.5">
        {isStepLane && props.renaming ? (
          <Input
            autoFocus
            defaultValue={title}
            className="h-6 max-w-48 text-xs"
            onBlur={(e) => props.onCommitRename(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") props.onCommitRename((e.target as HTMLInputElement).value);
              if (e.key === "Escape") props.onCommitRename(title);
            }}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <p
            className="text-muted-foreground text-xs font-semibold tracking-wider uppercase"
            onClick={(e) => {
              if (isStepLane) {
                e.stopPropagation();
                props.onStartRename();
              }
            }}
          >
            {title}
          </p>
        )}
        {isReview && (
          <Badge variant="outline" className="text-[10px]">
            review
          </Badge>
        )}
        {isStepLane && (
          <span className="ms-auto flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <label className="text-muted-foreground flex items-center gap-1 text-[10px]">
              <Switch checked={isReview} onCheckedChange={props.onToggleReview} className="scale-75" />
              Review
            </label>
            <Button size="icon" variant="ghost" className="size-6" aria-label="Move step up" disabled={stepIndex === 0} onClick={() => props.onMoveStep(stepIndex! - 1)}>
              <ArrowUp className="size-3.5" />
            </Button>
            <Button size="icon" variant="ghost" className="size-6" aria-label="Move step down" disabled={stepIndex! >= stepCount - 1} onClick={() => props.onMoveStep(stepIndex! + 1)}>
              <ArrowDown className="size-3.5" />
            </Button>
            <Button size="icon" variant="ghost" className="text-destructive size-6" aria-label="Delete step" onClick={props.onDeleteStep}>
              <Trash2 className="size-3.5" />
            </Button>
          </span>
        )}
      </div>

      {isReview ? (
        <p className="text-muted-foreground rounded-md border border-dashed p-4 text-center text-xs">
          Review steps render an auto-generated summary of previous steps — no fields go here.
        </p>
      ) : fields.length === 0 ? (
        <Button
          size="sm"
          variant="outline"
          className="w-full border-dashed"
          onClick={(e) => {
            e.stopPropagation();
            props.onFocusContainer(loc);
          }}
        >
          <Plus className="size-3.5" /> Add a field to {title}
        </Button>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-1.5">
              {fields.map((f, index) => (
                <FieldCard key={ids[index]} sortId={ids[index]} field={f} at={{ loc, index }} {...props} />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function FieldCard({
  sortId,
  field,
  at,
  ...props
}: LaneProps & { sortId: string; field: Field; at: FieldAt }) {
  const { schema, selected, onSelect, apply, containers } = props;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sortId });
  const isSelected = selected && sameLoc(selected.loc, at.loc) && selected.index === at.index;
  const list = getFields(schema, at.loc) ?? [];

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-md border ${isDragging ? "opacity-60" : ""} ${isSelected ? "border-primary ring-primary/30 ring-2" : ""}`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(field, at.loc);
        }}
        onKeyDown={(e) => e.key === "Enter" && onSelect(field, at.loc)}
        className="flex w-full cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 p-2 text-start"
      >
        <span {...attributes} {...listeners} className="text-muted-foreground cursor-grab" aria-label="Drag to reorder">
          <GripVertical className="size-4" />
        </span>
        <span className="min-w-28 flex-1 truncate text-sm">
          <span className="font-medium">{field.label || field.name}</span>{" "}
          <span className="text-muted-foreground hidden font-mono text-xs sm:inline">{field.name}</span>
        </span>
        <Badge variant="outline" className="hidden font-mono text-[10px] sm:inline-flex">
          {field.type}
        </Badge>
        <span className="ms-auto flex shrink-0 gap-0.5">
          <Button
            size="icon"
            variant="ghost"
            className="size-6"
            aria-label="Move up"
            disabled={at.index === 0}
            onClick={(e) => {
              e.stopPropagation();
              apply((s) => moveField(s, at, at.loc, at.index - 1));
            }}
          >
            <ArrowUp className="size-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-6"
            aria-label="Move down"
            disabled={at.index >= list.length - 1}
            onClick={(e) => {
              e.stopPropagation();
              apply((s) => moveField(s, at, at.loc, at.index + 1));
            }}
          >
            <ArrowDown className="size-3.5" />
          </Button>
          {containers.length > 1 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button size="icon" variant="ghost" className="size-6" aria-label="Move to step">
                  ⇢
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="text-muted-foreground text-xs">Move to…</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {containers
                  .filter((c) => !sameLoc(c.loc, at.loc) && !c.isReview)
                  .map((c) => (
                    <DropdownMenuItem
                      key={locKey(c.loc)}
                      className="cursor-pointer"
                      onClick={() => {
                        onSelect(null, c.loc);
                        apply((s) => moveField(s, at, c.loc, (getFields(s, c.loc) ?? []).length));
                      }}
                    >
                      {c.title}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="text-destructive size-6"
            aria-label={`Delete ${field.name}`}
            onClick={(e) => {
              e.stopPropagation();
              props.requestDeleteField(at, field);
            }}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </span>
      </div>

      {/* nested canvas for repeatable groups — never a step lane, never review */}
      {field.type === "array" && (
        <div className="border-t p-1.5 sm:p-2 sm:ps-6" onClick={(e) => e.stopPropagation()}>
          <StepLane
            {...props}
            loc={{ ...at.loc, arrays: [...at.loc.arrays, at.index] }}
            title={`${field.label || field.name} — row fields`}
            isReview={false}
            stepIndex={undefined}
          />
        </div>
      )}
    </div>
  );
}
