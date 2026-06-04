import { Button } from "@/components/ui/button";

export function DocsHero() {
  return (
    <div className="mb-12">
      <p className="mb-2 text-sm font-medium text-primary">Documentation</p>
      <h1 className="mb-3 text-4xl font-bold tracking-tight">Build forms from JSON.</h1>
      <p className="max-w-2xl text-base leading-7 text-muted-foreground">
        <strong className="text-foreground">form-render</strong> is a headless, JSON-driven React form
        engine. A declarative schema compiles to a Zod schema and drives React Hook Form, rendered through
        an injectable component adapter — bring your own shadcn, MUI, or plain HTML components.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild>
          <a href="#quick-start">Get Started</a>
        </Button>
        <Button variant="outline" asChild>
          <a href="#schema">Schema reference</a>
        </Button>
      </div>
    </div>
  );
}
