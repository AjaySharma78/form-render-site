import type { DocsVersion } from "@/components/version-provider";

export interface NavItem {
  id: string;
  label: string;
}

/** Sections shared by both versions (v1 core = v2 core). */
const CORE_NAV: { group: string; items: NavItem[] }[] = [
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
];

/** v2-only sections. */
const V2_NAV: { group: string; items: NavItem[] } = {
  group: "New in v2",
  items: [
    { id: "v2-overview", label: "What's new" },
    { id: "v2-arrays", label: "Repeatable Groups" },
    { id: "v2-computed", label: "Computed & Reactions" },
    { id: "v2-typed", label: "Typed Values" },
    { id: "v2-uploads", label: "Uploaders" },
    { id: "v2-ai", label: "AI Generation" },
    { id: "v2-mcp", label: "Agents & MCP" },
    { id: "v2-migration", label: "Migrating from v1" },
  ],
};

const ABOUT_NAV = { group: "About", items: [{ id: "license", label: "License" }] };

export function getNav(version: DocsVersion): { group: string; items: NavItem[] }[] {
  return version === "v2" ? [CORE_NAV[0], V2_NAV, ...CORE_NAV.slice(1), ABOUT_NAV] : [...CORE_NAV, ABOUT_NAV];
}

export function getAllItems(version: DocsVersion): NavItem[] {
  return getNav(version).flatMap((g) => g.items);
}

export function getPopular(version: DocsVersion): { id: string; title: string; desc: string }[] {
  if (version === "v2") {
    return [
      { id: "v2-ai", title: "✨ AI Generation", desc: "Describe a form in English — get validated JSON." },
      { id: "playground", title: "Live Playground", desc: "Arrays, computed totals, uploads and a review step." },
      { id: "v2-arrays", title: "Repeatable Groups", desc: "type: \"array\" — add/remove/reorder rows with row-level rules." },
      { id: "v2-computed", title: "Computed & Reactions", desc: "Derived values and declarative effects, straight from JSON." },
    ];
  }
  return [
    { id: "playground", title: "Live Playground", desc: "Try a full multi-step form, right here in the docs." },
    { id: "shadcn", title: "Use with shadcn", desc: "One command scaffolds the adapter + UI components." },
    { id: "field-types", title: "Field Types", desc: "Every native input type, plus custom fields." },
    { id: "conditional", title: "Conditional Logic", desc: "Show, require, and disable fields with visibleWhen." },
  ];
}

