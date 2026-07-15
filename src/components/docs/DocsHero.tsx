import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDocsVersion } from "@/components/version-provider";

export function DocsHero() {
  const { version } = useDocsVersion();
  return (
    <div className="mb-12">
      <p className="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
        Documentation
        <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground">
          {version === "v2" ? "v2.0.0-rc" : "v0.1.3"}
        </Badge>
      </p>
      <h1 className="mb-3 text-4xl font-bold tracking-tight">
        {version === "v2" ? "The form engine you describe, not build." : "Build forms from JSON."}
      </h1>
      <p className="max-w-2xl text-base leading-7 text-muted-foreground">
        <strong className="text-foreground">form-render</strong> is a headless, JSON-driven React form
        engine. A declarative schema compiles to a Zod schema and drives React Hook Form, rendered through
        an injectable component adapter — bring your own shadcn, MUI, antd, or plain HTML components.
        {version === "v2" && (
          <>
            {" "}
            v2 adds repeatable groups, computed values, typed schemas, first-class uploads — and{" "}
            <strong className="text-foreground">AI generation</strong>: describe a form in English, get
            validated JSON.
          </>
        )}
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <a href="#quick-start">Get Started</a>
        </Button>
        {version === "v2" ? (
          <Button variant="outline" asChild>
            <a href="#v2-overview">What's new in v2</a>
          </Button>
        ) : (
          <Button variant="outline" asChild>
            <a href="#schema">Schema reference</a>
          </Button>
        )}
      </div>
    </div>
  );
}
