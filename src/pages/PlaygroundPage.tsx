import { ArrowLeft, Moon, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { PlaygroundBuilder } from "@/components/playground/PlaygroundBuilder";
import { useTheme, Theme } from "@/components/theme-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const THEMES: Theme[] = ["light", "dark", "purple", "orange", "red", "yellow"];

/**
 * /playground — the full-page builder. Same component as the docs embed, in
 * its "page" layout: editor tabs left, live preview always visible right.
 */
export function PlaygroundPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="bg-background text-foreground flex min-h-screen flex-col">
      <header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-3 px-4">
          <a href="/" className="flex items-center gap-2" aria-label="Back to the docs">
            <Logo textClassName="hidden sm:inline" />
          </a>
          <Badge variant="outline" className="font-mono text-xs">
            Playground
          </Badge>

          <div className="ml-auto flex items-center gap-2">
            <Button variant="ghost" asChild>
              <a href="/">
                <ArrowLeft className="size-4" /> Docs
              </a>
            </Button>
            <Button variant="ghost" asChild className="hidden sm:inline-flex">
              <a
                href="https://www.npmjs.com/package/schema-form-engine"
                target="_blank"
                rel="noreferrer"
              >
                npm
              </a>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="Toggle theme" className="size-9">
                  <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                  <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                  <span className="sr-only">Toggle theme</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-36">
                <DropdownMenuLabel className="text-muted-foreground px-2 py-1 text-xs font-semibold tracking-wider uppercase">
                  Theme Mode
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as Theme)}>
                  {THEMES.map((t) => (
                    <DropdownMenuRadioItem key={t} value={t} className="cursor-pointer capitalize">
                      {t}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-4">
        <PlaygroundBuilder variant="page" />
      </main>
    </div>
  );
}
