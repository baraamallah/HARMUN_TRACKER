'use client';

import type * as React from 'react';
import { ChevronDown, Edit, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardFooter } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ProfileStatusOption } from './profile-helpers';

interface ProfileActionsFooterProps<T extends string> {
  options: ProfileStatusOption<T>[];
  currentStatus: T;
  triggerLabel: string;
  triggerAriaLabel: string;
  menuLabel: string;
  menuWidthClass: string;
  editLabel: string;
  editAriaLabel: string;
  refreshAriaLabel: string;
  canEdit: boolean;
  isLoading: boolean;
  isSubmitting: boolean;
  onSelectStatus: (status: T) => void;
  onEdit: () => void;
  onRefresh: () => void;
}

export function ProfileActionsFooter<T extends string>({
  options,
  currentStatus,
  triggerLabel,
  triggerAriaLabel,
  menuLabel,
  menuWidthClass,
  editLabel,
  editAriaLabel,
  refreshAriaLabel,
  canEdit,
  isLoading,
  isSubmitting,
  onSelectStatus,
  onEdit,
  onRefresh,
}: ProfileActionsFooterProps<T>) {
  const busy = isLoading || isSubmitting;

  return (
    <CardFooter className="p-4 flex flex-col gap-2 border-t">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className="w-full"
            disabled={busy}
            aria-haspopup="true"
            aria-expanded="false"
            aria-label={triggerAriaLabel}
          >
            <ChevronDown className="mr-2 h-4 w-4" />
            {triggerLabel}
            {isSubmitting && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center" className={menuWidthClass}>
          <DropdownMenuLabel>{menuLabel}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {options.map((opt) => {
            const isCurrent = currentStatus === opt.status;
            return (
              <DropdownMenuItem
                key={opt.status}
                onClick={() => onSelectStatus(opt.status)}
                disabled={busy || isCurrent}
                className={isCurrent ? 'bg-accent/50 text-accent-foreground' : ''}
                aria-label={`Mark as ${opt.label}`}
              >
                <opt.icon className="mr-2 h-4 w-4" />
                {opt.label}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button onClick={onEdit} className="w-full" aria-label={editAriaLabel} disabled={busy || !canEdit}>
        <Edit className="mr-2 h-4 w-4" /> {editLabel}
      </Button>
      <Button variant="outline" className="w-full" onClick={onRefresh} disabled={busy} aria-label={refreshAriaLabel}>
        {isLoading && !isSubmitting ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <RefreshCw className="mr-2 h-4 w-4" />
        )}
        Refresh Data
      </Button>
    </CardFooter>
  );
}
