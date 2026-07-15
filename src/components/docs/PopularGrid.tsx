import { getPopular } from "@/data/content";
import { useDocsVersion } from "@/components/version-provider";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function PopularGrid() {
  const { version } = useDocsVersion();
  const POPULAR = getPopular(version);
  return (
    <div className="mb-14">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        Popular
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {POPULAR.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="group block">
            <Card className="h-full transition-colors hover:border-primary/50 hover:bg-muted/40">
              <CardHeader>
                <CardTitle className="text-base group-hover:text-primary">{c.title}</CardTitle>
                <CardDescription>{c.desc}</CardDescription>
              </CardHeader>
            </Card>
          </a>
        ))}
      </div>
    </div>
  );
}
