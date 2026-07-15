import { useEffect, useState } from "react";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { getAllItems } from "@/data/content";
import { useDocsVersion } from "@/components/version-provider";
import { DocsHeader } from "@/components/docs/DocsHeader";
import { DocsSidebar } from "@/components/docs/DocsSidebar";
import { DocsTableOfContents } from "@/components/docs/DocsTableOfContents";
import { SearchDialog } from "@/components/docs/SearchDialog";
import { DocsHero } from "@/components/docs/DocsHero";
import { PopularGrid } from "@/components/docs/PopularGrid";
import { DocsContent } from "@/components/docs/DocsContent";

export function Docs() {
  const { version } = useDocsVersion();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearchOpen((open) => !open);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const activeId = useScrollSpy(getAllItems(version).map((it) => it.id));

  const handleSelectSection = (id: string) => {
    setSearchOpen(false);
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        window.location.hash = id;
      }
    }, 100);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top sticky header */}
      <DocsHeader
        activeId={activeId}
        onSearchClick={() => setSearchOpen(true)}
        onSelectSection={handleSelectSection}
      />

      <div className="mx-auto flex max-w-7xl gap-8 px-4">
        {/* Left navigation sidebar */}
        <DocsSidebar activeId={activeId} />

        {/* Central main documentation container */}
        <main className="min-w-0 flex-1 py-10">
          <DocsHero />
          <PopularGrid />
          <DocsContent />
        </main>

        {/* Right page outline sidebar */}
        <DocsTableOfContents activeId={activeId} />
      </div>

      {/* Global command search modal */}
      <SearchDialog
        open={searchOpen}
        onOpenChange={setSearchOpen}
        onSelectSection={handleSelectSection}
      />
    </div>
  );
}
