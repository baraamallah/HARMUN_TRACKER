'use client';

import { useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { useLiveData } from '@/hooks/use-live-data';
import { useToast } from '@/hooks/use-toast';
import { changeDirectory } from '@/lib/actions';
import { matchesSearch } from '@/lib/dashboard-filters';
import { AdminDirectoryForm } from './AdminDirectoryForm';
import { AdminDirectoryList } from './AdminDirectoryList';

interface AdminDirectoryProps {
  directory: Parameters<typeof changeDirectory>[0];
  label: string;
  item: string;
  icon: LucideIcon;
  load: (signal: AbortSignal) => Promise<string[]>;
}

function getDirectoryValidationError(
  entry: string,
  remove: boolean,
  entries: string[],
  item: string,
): string | null {
  if (!entry) return `Enter a ${item} name.`;
  if (!remove && entries.includes(entry)) return `This ${item} already exists.`;
  return null;
}

function formatDirectoryError(failure: unknown, remove: boolean, item: string, label: string): string {
  const assigned = remove && failure instanceof Error && 'code' in failure && failure.code === '23503';
  if (assigned) return `This ${item} is still assigned to one or more records. Update those records first.`;
  return failure instanceof Error ? failure.message : `Could not update ${label.toLowerCase()}.`;
}

function formatEntryCount(count: number): string {
  return `${count} ${count === 1 ? 'entry' : 'entries'}`;
}

function restoreDirectoryFocus(
  wasRemoved: boolean,
  trigger: HTMLButtonElement | null,
  fallbackInput: HTMLInputElement | null,
) {
  if (!wasRemoved && trigger?.isConnected && !trigger.disabled) {
    trigger.focus();
    return;
  }
  fallbackInput?.focus();
}

function shouldShowDirectorySearch(entryCount: number, search: string): boolean {
  return entryCount > 6 || Boolean(search);
}

export function AdminDirectory({ directory, label, item, icon: Icon, load }: AdminDirectoryProps) {
  const live = useLiveData(load, 'workspace');
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [target, setTarget] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const removeTrigger = useRef<HTMLButtonElement>(null);
  const removed = useRef(false);

  const entries = live.data ?? [];
  const filtered = entries.filter((entry) => matchesSearch([entry], search));

  function finishSave(entry: string, remove: boolean) {
    if (remove) {
      removed.current = true;
      setTarget(null);
      return;
    }
    setName('');
    if (!matchesSearch([entry], search)) setSearch('');
    nameInput.current?.focus();
  }

  async function save(entry: string, remove: boolean) {
    if (saving.current) return;
    setError('');
    const validationError = getDirectoryValidationError(entry, remove, entries, item);
    if (validationError) {
      setError(validationError);
      nameInput.current?.focus();
      return;
    }

    saving.current = true;
    setPending(true);
    try {
      await changeDirectory(directory, entry, remove);
      finishSave(entry, remove);
      live.refresh();
      toast({ title: remove ? 'Directory entry removed' : 'Directory entry added', description: entry });
    } catch (failure) {
      setError(formatDirectoryError(failure, remove, item, label));
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  function handleDialogOpenChange(open: boolean) {
    if (!open && !saving.current) {
      setTarget(null);
      setError('');
    }
  }

  function handleDialogCloseAutoFocus(event: Event) {
    event.preventDefault();
    restoreDirectoryFocus(removed.current, removeTrigger.current, nameInput.current);
  }

  return (
    <section aria-labelledby={`${directory}-heading`} className="min-w-0 overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center gap-3 border-b bg-muted/45 px-4 py-3">
        <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        <h3 id={`${directory}-heading`} className="flex-1 text-sm font-semibold">
          {label}
        </h3>
        {live.data && (
          <span className="text-xs tabular-nums text-muted-foreground">{formatEntryCount(entries.length)}</span>
        )}
      </div>

      <div className="space-y-3 p-4">
        <AdminDirectoryForm
          directory={directory}
          label={label}
          item={item}
          name={name}
          search={search}
          error={error}
          pending={pending}
          hasTarget={target !== null}
          showSearch={shouldShowDirectorySearch(entries.length, search)}
          nameInputRef={nameInput}
          onNameChange={(value) => {
            setName(value);
            setError('');
          }}
          onSearchChange={setSearch}
          onAdd={() => {
            void save(name.trim(), false);
          }}
        />

        <AdminDirectoryList
          label={label}
          item={item}
          entries={filtered}
          hasData={Boolean(live.data)}
          loading={live.loading}
          loadError={live.error}
          search={search}
          pending={pending}
          target={target}
          dialogError={error}
          onRetry={live.refresh}
          onRequestRemove={(entry, trigger) => {
            removeTrigger.current = trigger;
            removed.current = false;
            setError('');
            setTarget(entry);
          }}
          onDialogOpenChange={handleDialogOpenChange}
          onDialogCloseAutoFocus={handleDialogCloseAutoFocus}
          onConfirmRemove={() => {
            if (target) void save(target, true);
          }}
        />
      </div>
    </section>
  );
}
