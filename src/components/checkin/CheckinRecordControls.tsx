'use client';

import * as React from 'react';
import Link from 'next/link';
import { Loader2, ListRestart, RefreshCw, UserSearch, Home, Edit3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CardFooter } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { OWNER_CONTACT_INFO } from './checkin-config';

export function CheckinInlineError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p className="text-red-600 dark:text-red-400 text-sm mb-2 bg-red-100 dark:bg-red-900/30 p-2 rounded-md">
      {message}
      <span className="block mt-1 text-xs">{OWNER_CONTACT_INFO}</span>
    </p>
  );
}

export function CheckinStatusDropdown<T extends string>({
  currentStatus,
  options,
  isPending,
  triggerLabel,
  triggerVariant,
  onSelectStatus,
}: {
  currentStatus: T;
  options: { status: T; label: string; icon: React.ElementType }[];
  isPending: boolean;
  triggerLabel: string;
  triggerVariant: 'outline' | 'secondary';
  onSelectStatus: (status: T) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant={triggerVariant} className="w-full text-md py-5" size="lg" disabled={isPending}>
          {isPending ? (
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          ) : (
            <ListRestart className="mr-2 h-5 w-5" />
          )}
          {triggerLabel}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-[calc(100%-2rem)] max-w-sm mx-auto sm:w-72">
        {options.map((opt) => (
          <DropdownMenuItem
            key={opt.status}
            onClick={() => onSelectStatus(opt.status)}
            disabled={isPending || currentStatus === opt.status}
            className={cn(
              'text-md py-3',
              currentStatus === opt.status &&
                'bg-accent text-accent-foreground focus:bg-accent focus:text-accent-foreground',
            )}
          >
            <opt.icon className="mr-3 h-5 w-5" />
            {opt.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function CheckinRecordFooter({
  isPending,
  refreshLabel,
  lookupAnotherLabel,
  dashboardHref,
  dashboardLabel,
  profileHref,
  navContainerClassName,
  onRefresh,
  onLookupAnother,
}: {
  isPending: boolean;
  refreshLabel: string;
  lookupAnotherLabel: string;
  dashboardHref: string;
  dashboardLabel: string;
  profileHref: string | null;
  navContainerClassName: string;
  onRefresh: () => void;
  onLookupAnother: () => void;
}) {
  return (
    <CardFooter className="flex-col gap-3 pb-6 px-6 border-t pt-6 mt-2">
      <Button
        onClick={onRefresh}
        variant="ghost"
        className="w-full text-muted-foreground hover:text-primary"
        disabled={isPending}
      >
        <RefreshCw className="mr-2 h-4 w-4" /> {refreshLabel}
      </Button>
      <Button variant="secondary" onClick={onLookupAnother} className="w-full">
        <UserSearch className="mr-2 h-4 w-4" /> {lookupAnotherLabel}
      </Button>
      <div className={navContainerClassName}>
        <Button asChild className="flex-1" variant="outline">
          <Link href={dashboardHref}>
            <span>
              <Home className="mr-2 h-4 w-4" /> {dashboardLabel}
            </span>
          </Link>
        </Button>
        {profileHref ? (
          <Button asChild className="flex-1" variant="outline">
            <Link href={profileHref}>
              <span>
                <Edit3 className="mr-2 h-4 w-4" /> Full Profile
              </span>
            </Link>
          </Button>
        ) : null}
      </div>
    </CardFooter>
  );
}
