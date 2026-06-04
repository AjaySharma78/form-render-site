import { NAV } from "@/data/content";

interface DocsSidebarProps {
  activeId: string;
}

export function DocsSidebar({ activeId }: DocsSidebarProps) {
  return (
    <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto py-8 md:block">
      <nav className="space-y-6">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {g.group}
            </p>
            <ul className="space-y-0.5">
              {g.items.map((it) => (
                <li key={it.id}>
                  <a
                    href={`#${it.id}`}
                    className={`block rounded-md px-3 py-1.5 text-sm transition-colors ${
                      activeId === it.id
                        ? "bg-muted font-medium text-foreground"
                        : "text-foreground/70 hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    {it.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
