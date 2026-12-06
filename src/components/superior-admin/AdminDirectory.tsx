'use client';

import { useRef, useState } from 'react';
import { Loader2, Plus, Search, Trash2, type LucideIcon } from 'lucide-react';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLiveData } from '@/hooks/use-live-data';
import { useToast } from '@/hooks/use-toast';
import { changeDirectory } from '@/lib/actions';
import { matchesSearch } from '@/lib/dashboard-filters';

interface AdminDirectoryProps {
  directory: Parameters<typeof changeDirectory>[0];
  label: string;
  item: string;
  icon: LucideIcon;
  load: (signal: AbortSignal) => Promise<string[]>;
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
  const filtered = entries.filter(entry => matchesSearch([entry], search));

  async function save(entry: string, remove: boolean) {
    if (saving.current) return;
    setError('');
    if (!entry) {
      setError(`Enter a ${item} name.`);
      nameInput.current?.focus();
      return;
    }
    if (!remove && entries.includes(entry)) {
      setError(`This ${item} already exists.`);
      nameInput.current?.focus();
      return;
    }

    saving.current = true;
    setPending(true);
    try {
      await changeDirectory(directory, entry, remove);
      if (remove) {
        removed.current = true;
        setTarget(null);
      } else {
        setName('');
        if (!matchesSearch([entry], search)) setSearch('');
        nameInput.current?.focus();
      }
      live.refresh();
      toast({ title: remove ? 'Directory entry removed' : 'Directory entry added', description: entry });
    } catch (failure) {
      const assigned = remove && failure instanceof Error && 'code' in failure && failure.code === '23503';
      setError(assigned ? `This ${item} is still assigned to one or more records. Update those records first.`
        : failure instanceof Error ? failure.message : `Could not update ${label.toLowerCase()}.`);
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return <section aria-labelledby={`${directory}-heading`} className="min-w-0 overflow-hidden rounded-xl border bg-card">
    <div className="flex items-center gap-3 border-b bg-muted/45 px-4 py-3">
      <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
      <h3 id={`${directory}-heading`} className="flex-1 text-sm font-semibold">{label}</h3>
      {live.data && <span className="text-xs tabular-nums text-muted-foreground">{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</span>}
    </div>

    <div className="space-y-3 p-4">
      <form className="grid grid-cols-[minmax(0,1fr)_auto] items-stretch gap-2" onSubmit={event => {
        event.preventDefault();
        void save(name.trim(), false);
      }}>
        <Input ref={nameInput} aria-label={`New ${item} name`} aria-describedby={error && !target ? `${directory}-entry-error` : undefined}
          className="h-11 min-w-0" placeholder={`New ${item}`} value={name} onChange={event => {
          setName(event.target.value);
          setError('');
        }} readOnly={pending} />
        <Button type="submit" className="min-h-11 whitespace-nowrap px-3" disabled={pending}
          aria-busy={pending && !target} aria-label={pending && !target ? `Adding ${item}` : `Add ${item}`}>
          {pending && !target ? <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
          Add
        </Button>
      </form>
      {error && !target && <p id={`${directory}-entry-error`} role="alert" className="text-sm text-destructive">{error}</p>}

      {(entries.length > 6 || search) && <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
        <Input type="search" aria-label={`Filter ${label.toLowerCase()}`} placeholder={`Filter ${label.toLowerCase()}`} className="pl-9"
          value={search} onChange={event => setSearch(event.target.value)} />
      </div>}

      {live.error && <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
        <p role="alert" className="text-sm text-muted-foreground">{live.data ? 'Directory updates interrupted' : `Could not load ${label.toLowerCase()}`}</p>
        <Button type="button" size="sm" variant="outline" onClick={live.refresh}>Retry</Button>
      </div>}

      {live.loading && <p role="status" className="px-1 text-sm text-muted-foreground">Loading {label.toLowerCase()}…</p>}
      {live.data && filtered.length === 0 && <p className="rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
        {search.trim() ? 'No matching entries' : `No ${label.toLowerCase()} added`}
      </p>}

      <AlertDialog open={target !== null} onOpenChange={open => {
        if (!open && !saving.current) {
          setTarget(null);
          setError('');
        }
      }}>
        {filtered.length > 0 && <ul aria-label={label} className="max-h-64 divide-y overflow-y-auto rounded-lg border">
          {filtered.map(entry => <li key={entry} className="flex min-h-11 items-center gap-2 px-3 hover:bg-muted/50">
            <span className="min-w-0 flex-1 break-words text-sm">{entry}</span>
            <Button type="button" variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive"
              aria-label={`Remove ${item} ${entry}`} aria-haspopup="dialog" disabled={pending} onClick={event => {
                removeTrigger.current = event.currentTarget;
                removed.current = false;
                setError('');
                setTarget(entry);
              }}>
              <Trash2 className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </Button>
          </li>)}
        </ul>}
        <AlertDialogContent onCloseAutoFocus={event => {
          event.preventDefault();
          const trigger = removeTrigger.current;
          if (!removed.current && trigger?.isConnected && !trigger.disabled) trigger.focus();
          else nameInput.current?.focus();
        }}>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {item}?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove “{target}” from the available directory options. Review any participant or staff records assigned to it before removing it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button type="button" variant="destructive" disabled={pending || !target} onClick={() => { if (target) void save(target, true); }}>
              {pending ? 'Removing…' : 'Remove entry'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  </section>;
}
