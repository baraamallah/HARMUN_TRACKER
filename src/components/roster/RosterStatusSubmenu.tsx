'use client';

import * as React from 'react';
import {
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu';
import { ChevronDown } from 'lucide-react';

export interface RosterStatusOption<T extends string> {
  status: T;
  label: string;
  icon: React.ElementType;
}

interface RosterStatusSubmenuProps<T extends string> {
  triggerLabel: string;
  currentStatus: T;
  options: readonly RosterStatusOption<T>[];
  triggerDisabled: boolean;
  itemDisabled: boolean;
  onSelectStatus: (status: T) => void;
}

export function RosterStatusSubmenu<T extends string>({
  triggerLabel,
  currentStatus,
  options,
  triggerDisabled,
  itemDisabled,
  onSelectStatus,
}: RosterStatusSubmenuProps<T>) {
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger disabled={triggerDisabled}>
        <ChevronDown className="mr-2 h-4 w-4" />
        <span>{triggerLabel}</span>
      </DropdownMenuSubTrigger>
      <DropdownMenuPortal>
        <DropdownMenuSubContent>
          {options.map((opt) => (
            <DropdownMenuItem
              key={opt.status}
              onClick={() => onSelectStatus(opt.status)}
              disabled={itemDisabled || currentStatus === opt.status}
              className={currentStatus === opt.status ? 'bg-accent/50 text-accent-foreground' : ''}
            >
              <opt.icon className="mr-2 h-4 w-4" />
              {opt.label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuPortal>
    </DropdownMenuSub>
  );
}
