'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Command, CommandInput } from '@/components/ui/command';
import { useParticipantRoster, useStaffRoster } from '@/hooks/use-live-collection';
import { filterParticipantDirectory, filterStaffDirectory, matchesSearch } from '@/lib/dashboard-filters';
import { workspaceNavGroups } from '@/lib/workspace-navigation';
import type { WorkspaceNavTabItem } from './WorkspaceNavLinks';
import { WorkspaceSearchResults } from './WorkspaceSearchResults';

const subscribeNoop = () => () => {};
const getIsMacSnapshot = () => /Mac|iPhone|iPad/.test(navigator.platform);
const getIsMacServerSnapshot = () => false;

function isSearchShortcut(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.shiftKey) {
    return false;
  }
  return (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
}

function buildSearchGroups(navItems: WorkspaceNavTabItem[], query: string) {
  return workspaceNavGroups
    .map(label => ({
      label,
      items: navItems.filter(item => item.group === label && matchesSearch([item.label, item.href, label], query)),
    }))
    .filter(group => group.items.length > 0);
}

interface WorkspaceSearchDialogProps {
  navItems: WorkspaceNavTabItem[];
  canSearchRecords: boolean;
  hasAdminProfile: boolean;
}

export function WorkspaceSearchDialog({
  navItems,
  canSearchRecords,
  hasAdminProfile,
}: WorkspaceSearchDialogProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const searchTrigger = React.useRef<HTMLButtonElement>(null);
  const isMac = React.useSyncExternalStore(subscribeNoop, getIsMacSnapshot, getIsMacServerSnapshot);

  const closeSearch = React.useCallback(() => {
    setIsSearchOpen(false);
    setSearch('');
  }, []);

  const updateSearchOpen = React.useCallback((open: boolean) => {
    if (open) setIsSearchOpen(true);
    else closeSearch();
  }, [closeSearch]);

  React.useEffect(() => {
    closeSearch();
  }, [pathname, closeSearch]);

  React.useEffect(() => {
    const openSearch = (event: KeyboardEvent) => {
      if (!isSearchShortcut(event)) return;
      event.preventDefault();
      setIsSearchOpen(true);
    };
    window.addEventListener('keydown', openSearch);
    return () => window.removeEventListener('keydown', openSearch);
  }, []);

  const searchRecords = canSearchRecords && isSearchOpen && search.trim().length >= 2;
  const roster = useParticipantRoster(searchRecords);
  const staff = useStaffRoster(searchRecords);
  const participantMatches = searchRecords
    ? filterParticipantDirectory(roster.items, search, 'All Schools', 'All Committees').slice(0, 6)
    : [];
  const staffMatches = searchRecords
    ? filterStaffDirectory(staff.items, search, 'All Teams').slice(0, 6)
    : [];

  const searchGroups = buildSearchGroups(navItems, search);
  const showPublicResult = matchesSearch(['Public Sheets roll call attendance'], search);
  const showProfileResult = Boolean(hasAdminProfile && matchesSearch(['My profile account'], search));

  const openPage = (href: string) => {
    closeSearch();
    router.push(href);
  };

  return (
    <Dialog open={isSearchOpen} onOpenChange={updateSearchOpen}>
      <DialogTrigger asChild>
        <Button
          ref={searchTrigger}
          variant="outline"
          aria-label="Search workspace"
          aria-keyshortcuts="Control+K Meta+K"
          className="size-10 gap-2 px-0 sm:h-9 sm:min-h-9 sm:w-44 sm:justify-start sm:px-3"
        >
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="hidden sm:inline">Search</span>
          <kbd
            className="ml-auto hidden whitespace-nowrap rounded border bg-muted px-1 font-mono text-[11px] text-muted-foreground sm:inline"
            aria-hidden="true"
          >
            {isMac ? '⌘ K' : 'Ctrl K'}
          </kbd>
        </Button>
      </DialogTrigger>
      <DialogContent
        className="w-[calc(100%-2rem)] gap-0 overflow-hidden rounded-xl p-0"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          searchTrigger.current?.focus();
        }}
      >
        <DialogTitle className="sr-only">Search workspace</DialogTitle>
        <DialogDescription className="sr-only">
          Type to search. Use the arrow keys and Enter to open a result.
        </DialogDescription>
        <Command label="Search workspace" shouldFilter={false}>
          <CommandInput
            value={search}
            onValueChange={setSearch}
            placeholder={canSearchRecords ? 'Search pages, delegates, or staff' : 'Search pages'}
          />
          <WorkspaceSearchResults
            isLoadingRosters={searchRecords && (roster.loading || staff.loading)}
            searchGroups={searchGroups}
            participantMatches={participantMatches}
            staffMatches={staffMatches}
            showPublicResult={showPublicResult}
            showProfileResult={showProfileResult}
            onSelectHref={openPage}
          />
        </Command>
      </DialogContent>
    </Dialog>
  );
}
