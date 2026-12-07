'use client';

import type { RefObject } from 'react';
import { Loader2, Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface AdminDirectoryFormProps {
  directory: string;
  label: string;
  item: string;
  name: string;
  search: string;
  error: string;
  pending: boolean;
  hasTarget: boolean;
  showSearch: boolean;
  nameInputRef: RefObject<HTMLInputElement | null>;
  onNameChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onAdd: () => void;
}

export function AdminDirectoryForm({
  directory,
  label,
  item,
  name,
  search,
  error,
  pending,
  hasTarget,
  showSearch,
  nameInputRef,
  onNameChange,
  onSearchChange,
  onAdd,
}: AdminDirectoryFormProps) {
  const adding = pending && !hasTarget;
  const inlineError = error && !hasTarget ? error : '';

  return (
    <>
      <form className="grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-2" action={onAdd}>
        <Input
          ref={nameInputRef}
          aria-label={`New ${item} name`}
          aria-describedby={inlineError ? `${directory}-entry-error` : undefined}
          className="h-11 min-w-0"
          placeholder={`New ${item}`}
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          readOnly={pending}
        />
        <Button
          type="submit"
          className="min-h-11 whitespace-nowrap px-3"
          disabled={pending}
          aria-busy={adding}
          aria-label={adding ? `Adding ${item}` : `Add ${item}`}
        >
          {adding ? (
            <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />
          ) : (
            <Plus className="size-4" aria-hidden="true" />
          )}
          Add
        </Button>
      </form>
      {inlineError && (
        <p id={`${directory}-entry-error`} role="alert" className="text-sm text-destructive">
          {inlineError}
        </p>
      )}
      {showSearch && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label={`Filter ${label.toLowerCase()}`}
            placeholder={`Filter ${label.toLowerCase()}`}
            className="pl-9"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>
      )}
    </>
  );
}
