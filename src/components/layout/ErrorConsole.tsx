'use client';

import { useEffect, useState } from 'react';
import { Bug, Mail, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

type Entry = { time: string; category: string; online: boolean };

export function ErrorConsole() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [copyStatus, setCopyStatus] = useState('');
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    function record(category: string) {
      const entry = { time: new Date().toISOString(), category, online: navigator.onLine };
      setDismissed(false);
      setEntries(current => current.some(item => item.category === category && Date.parse(entry.time) - Date.parse(item.time) < 10_000)
        ? current
        : [...current.slice(-9), entry]);
    }
    const error = () => record('Browser runtime');
    const rejection = () => record('Unhandled request');
    const diagnostic = (event: Event) => {
      const category = (event as CustomEvent).detail;
      if (['Offline setup', 'Page rendering', 'Desktop notifications', 'Live data request', 'Attendance update'].includes(category)) record(category);
    };
    window.addEventListener('error', error);
    window.addEventListener('unhandledrejection', rejection);
    window.addEventListener('harmun-diagnostic', diagnostic);
    return () => {
      window.removeEventListener('error', error);
      window.removeEventListener('unhandledrejection', rejection);
      window.removeEventListener('harmun-diagnostic', diagnostic);
    };
  }, []);

  if (!entries.length || dismissed) return null;
  const report = ['HARMUN Tracker diagnostic report', ...entries.map(
    ({ time, category, online }) => `${time} | ${category} | ${online ? 'Online' : 'Offline'}`
  )].join('\n');
  const encoded = encodeURIComponent(report);

  return <Dialog onOpenChange={() => setCopyStatus('')}>
    <DialogTrigger asChild>
      <Button variant="outline" className="fixed bottom-20 left-3 z-40 shadow-md sm:bottom-4">
        <Bug className="size-4" /> Error console
      </Button>
    </DialogTrigger>
    <DialogContent className="max-w-lg">
      <DialogTitle>Error console</DialogTitle>
      <DialogDescription>Review the recent errors from this tab. You can send the report to support or copy it to a conversation.</DialogDescription>
      <pre className="max-h-56 overflow-auto whitespace-pre-wrap break-words rounded-lg border bg-muted p-3 text-xs" tabIndex={0}>{report}</pre>
      <div className="flex flex-wrap gap-2">
        <CopyButton
          value={report}
          label="Copy report"
          copiedLabel="Copied"
          onCopySuccess={() => setCopyStatus('Report copied.')}
          onCopyError={() => setCopyStatus('Select the report text and copy it manually.')}
        />
        <Button asChild>
          <a href={`mailto:baraa.elmallah@gmail.com?subject=HARMUN%20Tracker%20error&body=${encoded}`}>
            <Mail aria-hidden="true" />
            <span>Email support</span>
          </a>
        </Button>
        <Button variant="outline" asChild>
          <a href={`https://wa.me/?text=${encoded}`} target="_blank" rel="noopener noreferrer">
            <Share2 aria-hidden="true" />
            <span>Share on WhatsApp</span>
          </a>
        </Button>
        <Button variant="ghost" onClick={() => setDismissed(true)}>Hide console</Button>
      </div>
      <span role="status" className="text-sm text-muted-foreground">{copyStatus}</span>
    </DialogContent>
  </Dialog>;
}
