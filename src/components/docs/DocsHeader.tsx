import { useEffect, useState } from "react";
import { ChevronDown, Menu, Moon, Search, Sun } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { getNav } from "@/data/content";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  useDocsVersion,
  VERSION_META,
  type DocsVersion,
} from "@/components/version-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useTheme, Theme } from "@/components/theme-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";

interface DocsHeaderProps {
  activeId: string;
  onSearchClick: () => void;
  onSelectSection: (id: string) => void;
}

export function DocsHeader({ activeId, onSearchClick, onSelectSection }: DocsHeaderProps) {
  const { theme, setTheme } = useTheme();
  const { version, setVersion } = useDocsVersion();
  const [isMac, setIsMac] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const NAV = getNav(version);

  useEffect(() => {
    setIsMac(/Mac|iPod|iPhone|iPad/.test(navigator.userAgent));
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
        {/* Mobile Menu Hamburger */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden size-9" aria-label="Open menu">
              <Menu className="size-4" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-6 flex flex-col gap-4">
            <SheetHeader className="p-0 mb-4 text-left">
              <SheetTitle className="font-semibold">
                <Logo />
              </SheetTitle>
              <SheetDescription>Documentation & reference</SheetDescription>
            </SheetHeader>
            <ScrollArea className="min-h-0 flex-1">
            <nav className="space-y-6 pr-3">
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
                          onClick={() => {
                            setMobileMenuOpen(false);
                            onSelectSection(it.id);
                          }}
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
            </ScrollArea>
          </SheetContent>
        </Sheet>

        {/* Desktop Logo + version switcher */}
        <a href="#introduction" className="flex items-center gap-2">
          <Logo textClassName="hidden sm:inline" />
        </a>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-7 gap-1 px-2 font-mono text-xs text-muted-foreground"
              aria-label="Switch documentation version"
            >
              {VERSION_META[version].badge}
              <ChevronDown className="size-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 py-1">
              Engine version
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuRadioGroup
              value={version}
              onValueChange={(v) => setVersion(v as DocsVersion)}
            >
              {(Object.keys(VERSION_META) as DocsVersion[]).map((v) => (
                <DropdownMenuRadioItem key={v} value={v} className="cursor-pointer">
                  <span className="flex w-full items-center justify-between gap-2">
                    {VERSION_META[v].label}
                    {v === "v2" && (
                      <Badge variant="outline" className="font-normal text-[10px]">
                        new
                      </Badge>
                    )}
                  </span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Action Controls */}
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            className="w-9 px-0 justify-center text-muted-foreground md:w-56 md:justify-start md:px-3 md:gap-2"
            onClick={onSearchClick}
          >
            <Search className="size-4" />
            <span className="hidden md:inline">Search docs…</span>
            <Badge variant="outline" className="ml-auto hidden md:inline-flex font-normal">
              {isMac ? "⌘K" : "Ctrl+K"}
            </Badge>
          </Button>
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <a href="/playground">Playground</a>
          </Button>
          <Button variant="ghost" asChild className="hidden sm:inline-flex">
            <a href="https://www.npmjs.com/package/schema-form-engine" target="_blank" rel="noreferrer">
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
              <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-2 py-1">Theme Mode</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as Theme)}>
                <DropdownMenuRadioItem value="light" className="cursor-pointer">
                  <span>Light</span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark" className="cursor-pointer">
                  <span>Dark</span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="purple" className="cursor-pointer">
                  <span>Purple</span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="orange" className="cursor-pointer">
                  <span>Orange</span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="red" className="cursor-pointer">
                  <span>Red</span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="yellow" className="cursor-pointer">
                  <span>Yellow</span>
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
