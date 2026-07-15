import { Search } from "lucide-react";
import { getNav } from "@/data/content";
import { useDocsVersion } from "@/components/version-provider";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectSection: (id: string) => void;
}

export function SearchDialog({ open, onOpenChange, onSelectSection }: SearchDialogProps) {
  const { version } = useDocsVersion();
  const NAV = getNav(version);
  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Search Documentation"
      description="Search sections in the form-render documentation"
    >
      <CommandInput placeholder="Type to search documentation..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        {NAV.map((g) => (
          <CommandGroup key={g.group} heading={g.group}>
            {g.items.map((it) => (
              <CommandItem
                key={it.id}
                value={it.label}
                onSelect={() => onSelectSection(it.id)}
              >
                <Search className="size-4 mr-2" />
                <span>{it.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}
