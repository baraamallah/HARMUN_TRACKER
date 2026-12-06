'use client';

import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

function Command({ className, ...props }: ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive className={cn('flex min-w-0 flex-col overflow-hidden rounded-lg bg-popover text-popover-foreground', className)} {...props} />;
}

function CommandInput({ className, ...props }: ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div className="flex items-center gap-3 border-b px-4 pr-12">
      <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <CommandPrimitive.Input className={cn('h-14 w-full bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm', className)} {...props} />
    </div>
  );
}

function CommandList(props: ComponentProps<typeof CommandPrimitive.List>) {
  return <CommandPrimitive.List className="max-h-[min(22rem,50dvh)] overflow-y-auto overscroll-contain p-2" {...props} />;
}

function CommandGroup(props: ComponentProps<typeof CommandPrimitive.Group>) {
  return <CommandPrimitive.Group className="mb-1 last:mb-0 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground" {...props} />;
}

function CommandItem(props: ComponentProps<typeof CommandPrimitive.Item>) {
  return <CommandPrimitive.Item className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm [overflow-wrap:anywhere] data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground sm:min-h-9" {...props} />;
}

function CommandEmpty(props: ComponentProps<typeof CommandPrimitive.Empty>) {
  return <CommandPrimitive.Empty className="px-3 py-8 text-center text-sm text-muted-foreground" {...props} />;
}

export { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList };
