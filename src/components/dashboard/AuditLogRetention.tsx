'use client';

import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { logger } from '@/lib/logging';

const retentionOptions = [
  { value: '24h', label: 'Older than 24 hours', hours: 24 },
  { value: '7d', label: 'Older than 7 days', hours: 168 },
  { value: '30d', label: 'Older than 30 days', hours: 720 },
  { value: 'all', label: 'All existing entries', hours: 0 },
];

export function AuditLogRetention({ onCleared }: { onCleared: () => void }) {
  const [open, setOpen] = useState(false);
  const [range, setRange] = useState('24h');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const { toast } = useToast();

  async function clear() {
    const option = retentionOptions.find(item => item.value === range);
    if (!option || pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const { deletedCount } = await logger.clearLogs(new Date(Date.now() - option.hours * 3_600_000));
      setOpen(false);
      onCleared();
      toast({ title: 'Audit log cleared', description: `${deletedCount} ${deletedCount === 1 ? 'entry' : 'entries'} removed.` });
    } catch {
      setError('Could not clear the audit log. Try again.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <Dialog open={open} onOpenChange={value => {
    if (pending.current) return;
    setOpen(value);
    if (value) {
      setRange('24h');
      setError('');
    }
  }}>
    <DialogTrigger asChild><Button variant="outline"><Trash2 aria-hidden="true" /> Clear logs</Button></DialogTrigger>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Clear audit entries</DialogTitle>
        <DialogDescription>Entries in the selected range are permanently deleted. The deletion itself is recorded as a security event.</DialogDescription>
      </DialogHeader>
      <div className="space-y-2">
        <Label htmlFor="audit-retention">Entries to delete</Label>
        <Select value={range} onValueChange={setRange} disabled={busy}>
          <SelectTrigger id="audit-retention"><SelectValue /></SelectTrigger>
          <SelectContent>{retentionOptions.map(option => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <DialogFooter>
        <Button variant="outline" disabled={busy} onClick={() => setOpen(false)}>Cancel</Button>
        <Button variant="destructive" disabled={busy} onClick={clear}>{busy ? 'Deleting…' : 'Delete entries'}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
