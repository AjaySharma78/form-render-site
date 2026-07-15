import type { FormSchema } from "schema-form-engine";

/**
 * v2 showcase — a job application wizard exercising the headline v2 features:
 * repeatable groups (nested conditions, $. root refs), computed fields
 * (per-row and whole-array inputs), input masks, tooltips, field-to-field
 * conditions, upload-on-select with progress, and a review step.
 */
export const jobApplicationSchema: FormSchema = {
  id: "job-application",
  version: 2,
  settings: {
    validateOn: "onBlur",
    stepValidation: "gated",
    navigation: { next: "Next", back: "Back", finish: "Submit application" },
  },
  steps: [
    // ── Step 1: applicant ────────────────────────────────────────────────
    {
      id: "applicant",
      title: "Applicant",
      layout: [["fullName"], ["email", "phone"], ["expectedSalary", "noticeWeeks"]],
      fields: [
        {
          name: "fullName",
          type: "text",
          label: "Full name",
          validation: { required: { message: "Your name is required." } },
        },
        {
          name: "email",
          type: "email",
          label: "Email",
          validation: {
            required: { message: "Email is required." },
            email: { message: "Enter a valid email." },
          },
        },
        {
          name: "phone",
          type: "tel",
          label: "Phone",
          mask: "(999) 999-9999", // v2: input mask — raw digits submitted
          placeholder: "(555) 010-9999",
          tooltip: "US format — the submitted value is the raw 10 digits.",
        },
        {
          name: "expectedSalary",
          type: "number",
          label: "Expected salary (k$)",
          tooltip: "Thousands per year.",
          default: 90,
        },
        {
          name: "noticeWeeks",
          type: "number",
          label: "Notice period (weeks)",
          default: 4,
        },
      ],
    },

    // ── Step 2: experience (repeatable) ──────────────────────────────────
    {
      id: "experience",
      title: "Experience",
      fields: [
        {
          name: "roles",
          type: "array",
          label: "Work experience",
          addText: "Add role",
          removeText: "Remove",
          defaultItems: 1,
          sortable: true,
          item: {
            fields: [
              {
                name: "company",
                type: "text",
                label: "Company",
                validation: { required: { message: "Company is required." } },
              },
              {
                name: "years",
                type: "number",
                label: "Years",
                default: 1,
                validation: { min: { value: 0, message: "Can't be negative." } },
              },
              { name: "current", type: "switch", label: "Current role" },
              {
                name: "reasonForLeaving",
                type: "text",
                label: "Reason for leaving",
                // v2: row-relative condition — independent per row
                visibleWhen: { field: "current", not: true },
              },
            ],
            layout: [["company", "years"], ["current"], ["reasonForLeaving"]],
          },
          validation: {
            minItems: { value: 1, message: "Add at least one role." },
            maxItems: { value: 5, message: "Five roles max." },
          },
        },
        {
          name: "totalYears",
          type: "number",
          label: "Total experience (computed)",
          // v2: computed from the whole array — updates live as rows change
          computed: { formula: "totalYears", inputs: ["roles"] },
        },
      ],
    },

    // ── Step 3: documents ────────────────────────────────────────────────
    {
      id: "documents",
      title: "Documents",
      fields: [
        {
          name: "resume",
          type: "file",
          label: "Resume",
          description: "PDF, max 5 MB — uploads the moment you drop it.",
          accept: [".pdf"],
          upload: "cdn", // v2: upload-on-select with progress + File→URL swap
          validation: {
            required: { message: "A resume is required." },
            maxSize: { value: 5, message: "Max {value} MB." },
          },
        },
        { name: "coverNote", type: "textarea", label: "Cover note", rows: 4 },
      ],
    },

    // ── Step 4: review (v2) ──────────────────────────────────────────────
    { id: "confirm", title: "Review", review: true, fields: [] },
  ],
};

// Demo formulas/uploaders/resolvers for this and the other templates live in
// src/data/templates.ts (shared by the playground builder).
