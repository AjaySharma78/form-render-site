import type { FormSchema, FormulaMap, ResolverMap, UploaderMap } from "schema-form-engine";
import { jobApplicationSchema } from "./schema-v2";

/**
 * Playground template gallery. Every schema here renders against the shared
 * demo maps below (formulas/uploaders/resolvers) — keep names in sync.
 */
export interface Template {
  id: string;
  label: string;
  description: string;
  schema: FormSchema;
}

const invoice: FormSchema = {
  id: "invoice",
  version: 1,
  title: "Invoice",
  fields: [
    { name: "customer", type: "text", label: "Customer", validation: { required: { message: "Required." } } },
    { name: "taxRate", type: "number", label: "Tax rate (%)", default: 18, width: "third" },
    {
      name: "items",
      type: "array",
      label: "Line items",
      addText: "Add item",
      defaultItems: 1,
      sortable: true,
      item: {
        fields: [
          { name: "description", type: "text", label: "Description", validation: { required: { message: "Required." } } },
          { name: "qty", type: "number", label: "Qty", default: 1 },
          { name: "price", type: "number", label: "Unit price", default: 0 },
          { name: "lineTotal", type: "number", label: "Total", computed: { formula: "lineTotal", inputs: ["qty", "price"] } },
        ],
        layout: [["description"], ["qty", "price", "lineTotal"]],
      },
      validation: { minItems: { value: 1, message: "Add at least one item." } },
    },
    { name: "grandTotal", type: "number", label: "Grand total (incl. tax)", computed: { formula: "grandTotal", inputs: ["items", "taxRate"] } },
  ],
};

const eventRegistration: FormSchema = {
  id: "event-registration",
  version: 1,
  title: "Event registration",
  rules: [
    { type: "requiredIf", field: "dietary", when: { field: "ticket", is: "vip" }, path: "dietary", message: "VIP dinners need dietary info." },
  ],
  fields: [
    { name: "name", type: "text", label: "Full name", validation: { required: { message: "Required." } } },
    { name: "email", type: "email", label: "Email", validation: { required: { message: "Required." }, email: { message: "Invalid email." } } },
    {
      name: "ticket",
      type: "radio",
      label: "Ticket",
      default: "standard",
      options: [
        { value: "standard", label: "Standard" },
        { value: "vip", label: "VIP (incl. dinner)" },
      ],
    },
    { name: "quantity", type: "number", label: "Tickets", default: 1, validation: { min: { value: 1, message: "At least 1." }, max: { value: 10, message: "Max {value}." } } },
    { name: "dietary", type: "textarea", label: "Dietary requirements", rows: 2, visibleWhen: { field: "ticket", is: "vip" } },
    { name: "total", type: "number", label: "Total ($, computed)", computed: { formula: "ticketTotal", inputs: ["ticket", "quantity"] } },
  ],
};

const onboarding: FormSchema = {
  id: "onboarding",
  version: 1,
  title: "Team onboarding",
  settings: { stepValidation: "gated" },
  steps: [
    {
      id: "account",
      title: "Account",
      fields: [
        { name: "workEmail", type: "email", label: "Work email", validation: { required: { message: "Required." }, email: { message: "Invalid email." } }, asyncValidation: { resolver: "checkEmail", debounceMs: 300 } },
        { name: "password", type: "password", label: "Password", validation: { required: { message: "Required." }, minLength: { value: 8, message: "At least {value} characters." } } },
      ],
    },
    {
      id: "team",
      title: "Team",
      fields: [
        { name: "teamName", type: "text", label: "Team name", validation: { required: { message: "Required." } } },
        {
          name: "invites",
          type: "array",
          label: "Invite teammates",
          addText: "Add invite",
          item: { fields: [{ name: "email", type: "email", label: "Email", validation: { email: { message: "Invalid email." } } }] },
          validation: { maxItems: { value: 5, message: "Five invites max on the free plan." } },
        },
      ],
    },
    { id: "confirm", title: "Review", review: true, fields: [] },
  ],
};

const insuranceQuote: FormSchema = {
  id: "insurance-quote",
  version: 1,
  title: "Insurance quote",
  fields: [
    { name: "age", type: "number", label: "Age", validation: { required: { message: "Required." }, min: { value: 18, message: "18+." } } },
    { name: "smoker", type: "switch", label: "Smoker" },
    {
      name: "yearsSmoked",
      type: "number",
      label: "Years smoked",
      visibleWhen: { field: "smoker", is: true },
      requiredWhen: { field: "smoker", is: true },
      validation: { required: { message: "Required for smokers." } },
    },
    {
      name: "coverage",
      type: "select",
      label: "Coverage",
      default: 100,
      options: [
        { value: 100, label: "$100k" },
        { value: 250, label: "$250k" },
        { value: 500, label: "$500k" },
      ],
    },
    { name: "monthly", type: "number", label: "Monthly premium (computed)", computed: { formula: "premium", inputs: ["age", "smoker", "coverage"] } },
  ],
};

const contact: FormSchema = {
  id: "contact",
  version: 1,
  title: "Contact us",
  fields: [
    { name: "name", type: "text", label: "Name", validation: { required: { message: "Required." } } },
    { name: "phone", type: "tel", label: "Phone", mask: "(999) 999-9999", placeholder: "(555) 010-9999" },
    {
      name: "subject",
      type: "select",
      label: "Subject",
      options: [
        { value: "support", label: "Support" },
        { value: "sales", label: "Sales" },
        { value: "other", label: "Other" },
      ],
      validation: { required: { message: "Pick a subject." } },
    },
    { name: "otherSubject", type: "text", label: "What is it about?", visibleWhen: { field: "subject", is: "other" } },
    { name: "message", type: "textarea", label: "Message", rows: 4, validation: { required: { message: "Required." }, minLength: { value: 20, message: "At least {value} characters." } } },
  ],
};

export const TEMPLATES: Template[] = [
  { id: "job-application", label: "Job application", description: "Arrays, computed total, mask, upload, review step", schema: jobApplicationSchema },
  { id: "invoice", label: "Invoice", description: "Per-row + grand computed totals over an array", schema: invoice },
  { id: "event-registration", label: "Event registration", description: "Conditional fields, requiredIf rule, computed price", schema: eventRegistration },
  { id: "onboarding", label: "Team onboarding", description: "Wizard with async email check and a review step", schema: onboarding },
  { id: "insurance-quote", label: "Insurance quote", description: "Conditional required + computed premium", schema: insuranceQuote },
  { id: "contact", label: "Contact form", description: "Masked phone, conditional subject, min length", schema: contact },
];

// ── shared demo runtime maps (referenced by name from the templates) ──────

export const demoFormulas: FormulaMap = {
  totalYears: ({ roles }) =>
    ((roles as Array<{ years?: number }>) ?? []).reduce((s, r) => s + (Number(r.years) || 0), 0),
  lineTotal: ({ qty, price }) => (Number(qty) || 0) * (Number(price) || 0),
  grandTotal: ({ items, taxRate }) => {
    const rows = (items as Array<{ qty?: number; price?: number }>) ?? [];
    const net = rows.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.price) || 0), 0);
    return Math.round(net * (1 + (Number(taxRate) || 0) / 100) * 100) / 100;
  },
  ticketTotal: ({ ticket, quantity }) => (ticket === "vip" ? 199 : 79) * (Number(quantity) || 0),
  premium: ({ age, smoker, coverage }) => {
    const base = (Number(coverage) || 100) * 0.1;
    const ageLoad = Math.max(0, (Number(age) || 30) - 30) * 0.5;
    return Math.round((base + ageLoad) * (smoker ? 1.8 : 1) * 100) / 100;
  },
};

export const demoUploaders: UploaderMap = {
  cdn: (file, { signal, onProgress }) =>
    new Promise<string>((resolveUrl, reject) => {
      let pct = 0;
      const timer = setInterval(() => {
        if (signal.aborted) {
          clearInterval(timer);
          return reject(new Error("aborted"));
        }
        pct += 20;
        onProgress(pct);
        if (pct >= 100) {
          clearInterval(timer);
          resolveUrl(`https://cdn.example.com/${encodeURIComponent(file.name)}`);
        }
      }, 250);
    }),
};

export const demoResolvers: ResolverMap = {
  checkEmail: async (value, signal) => {
    await new Promise((r) => setTimeout(r, 400));
    if (signal.aborted) return null;
    return String(value).toLowerCase().startsWith("taken@") ? "That email is already registered (try any other)." : null;
  },
  checkConnectionName: async (value, signal) => {
    await new Promise((r) => setTimeout(r, 300));
    if (signal.aborted) return null;
    return String(value).toLowerCase() === "taken" ? "That name is already in use." : null;
  },
};
