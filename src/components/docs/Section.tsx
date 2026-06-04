import { type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="doc-section mb-14">
      <h2 className="mb-3 scroll-mt-20 text-2xl font-semibold tracking-tight">{title}</h2>
      <div className="doc-prose space-y-3 text-sm leading-7 text-foreground/80">{children}</div>
    </section>
  );
}

export function Pill({ children }: { children: ReactNode }) {
  return <Badge variant="secondary" className="font-mono font-normal">{children}</Badge>;
}
