export interface NavItem {
  id: string;
  label: string;
}

export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Getting Started",
    items: [
      { id: "introduction", label: "Introduction" },
      { id: "installation", label: "Installation" },
      { id: "quick-start", label: "Quick Start" },
      { id: "playground", label: "Playground" },
    ],
  },
  {
    group: "Core Concepts",
    items: [
      { id: "schema", label: "Schema" },
      { id: "field-types", label: "Field Types" },
      { id: "validation", label: "Validation" },
      { id: "file-uploads", label: "File Uploads" },
      { id: "edit-mode", label: "Edit Mode" },
      { id: "conditional", label: "Conditional Logic" },
      { id: "layout", label: "Layout" },
      { id: "multi-step", label: "Multi-step Forms" },
    ],
  },
  {
    group: "Adapters",
    items: [
      { id: "shadcn", label: "shadcn / ui" },
      { id: "slots", label: "Slots" },
      { id: "cli", label: "CLI" },
    ],
  },
  {
    group: "About",
    items: [{ id: "license", label: "License" }],
  },
];

export const POPULAR: { id: string; title: string; desc: string }[] = [
  { id: "playground", title: "Live Playground", desc: "Try a full multi-step form, right here in the docs." },
  { id: "shadcn", title: "Use with shadcn", desc: "One command scaffolds the adapter + UI components." },
  { id: "field-types", title: "Field Types", desc: "Every native input type, plus custom fields." },
  { id: "conditional", title: "Conditional Logic", desc: "Show, require, and disable fields with visibleWhen." },
];

export const ALL_ITEMS: NavItem[] = NAV.flatMap((g) => g.items);
