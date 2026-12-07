'use client';

import { Eye, User, Users2 } from 'lucide-react';
import { CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import type { Participant, StaffMember } from '@/types';
import type { WorkspaceNavTabItem } from './WorkspaceNavLinks';

interface SearchGroup {
  label: string;
  items: WorkspaceNavTabItem[];
}

interface WorkspaceSearchResultsProps {
  isLoadingRosters: boolean;
  searchGroups: SearchGroup[];
  participantMatches: Participant[];
  staffMatches: StaffMember[];
  showPublicResult: boolean;
  showProfileResult: boolean;
  onSelectHref: (href: string) => void;
}

export function WorkspaceSearchResults({
  isLoadingRosters,
  searchGroups,
  participantMatches,
  staffMatches,
  showPublicResult,
  showProfileResult,
  onSelectHref,
}: WorkspaceSearchResultsProps) {
  return (
    <CommandList>
      <CommandEmpty>{isLoadingRosters ? 'Searching the rosters…' : 'No matching results'}</CommandEmpty>
      {searchGroups.map(group => (
        <CommandGroup key={group.label} heading={group.label}>
          {group.items.map(({ href, icon: Icon, label }) => (
            <CommandItem key={href} value={href} onSelect={() => onSelectHref(href)}>
              <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
              {label}
            </CommandItem>
          ))}
        </CommandGroup>
      ))}
      {participantMatches.length > 0 && (
        <CommandGroup heading="Delegates">
          {participantMatches.map(person => (
            <CommandItem
              key={person.id}
              value={`delegate-${person.id}`}
              onSelect={() => onSelectHref('/participants/' + encodeURIComponent(person.id))}
            >
              <User className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0">
                <span className="block truncate">{person.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {[person.committee, person.school].filter(Boolean).join(' · ')}
                </span>
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {staffMatches.length > 0 && (
        <CommandGroup heading="Staff records">
          {staffMatches.map(person => (
            <CommandItem
              key={person.id}
              value={`staff-${person.id}`}
              onSelect={() => onSelectHref('/staff/' + encodeURIComponent(person.id))}
            >
              <Users2 className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0">
                <span className="block truncate">{person.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {[person.role, person.team].filter(Boolean).join(' · ')}
                </span>
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {(showPublicResult || showProfileResult) && (
        <CommandGroup heading="Other pages">
          {showPublicResult && (
            <CommandItem value="/public" onSelect={() => onSelectHref('/public')}>
              <Eye className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" /> Public Sheets
            </CommandItem>
          )}
          {showProfileResult && (
            <CommandItem value="My profile" onSelect={() => onSelectHref('/superior-admin/profile')}>
              <User className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" /> My profile
            </CommandItem>
          )}
        </CommandGroup>
      )}
    </CommandList>
  );
}
