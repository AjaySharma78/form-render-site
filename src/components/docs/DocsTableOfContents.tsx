import { ALL_ITEMS } from "@/data/content";

interface DocsTableOfContentsProps {
  activeId: string;
}

export function DocsTableOfContents({ activeId }: DocsTableOfContentsProps) {
  return (
    <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-48 shrink-0 overflow-y-auto py-10 lg:block">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        On this page
      </p>
      <ul className="space-y-1 border-l text-sm">
        {ALL_ITEMS.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              className={`-ml-px block border-l px-3 py-0.5 transition-colors ${
                activeId === it.id
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:border-muted-foreground/30 hover:text-foreground"
              }`}
            >
              {it.label}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
