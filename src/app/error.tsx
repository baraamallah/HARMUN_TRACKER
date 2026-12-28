'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, Mail, RotateCcw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/ui/copy-button';

const SUPPORT_EMAIL = 'baraa.elmallah@gmail.com';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [copyStatus, setCopyStatus] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  const [timestamp, setTimestamp] = useState('');

  useEffect(() => {
    setPageUrl(window.location.href);
    setTimestamp(new Date().toISOString());
    const report = window.setTimeout(
      () => window.dispatchEvent(new CustomEvent('harmun-diagnostic', { detail: 'Page rendering' })),
      0,
    );
    return () => window.clearTimeout(report);
  }, []);

  const reportText = useMemo(() => {
    const lines = [
      'HARMUN Tracker error report',
      timestamp ? `Time: ${timestamp}` : null,
      pageUrl ? `Page: ${pageUrl}` : null,
      `Error: ${error?.name || 'Error'}: ${error?.message || 'Unknown rendering error'}`,
      error?.digest ? `Digest: ${error.digest}` : null,
      error?.stack ? `\nStack:\n${error.stack.slice(0, 1500)}` : null,
    ].filter(Boolean);
    return lines.join('\n');
  }, [error, pageUrl, timestamp]);

  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `HARMUN Tracker error: ${error?.message || 'Page rendering error'}`.slice(0, 120),
  )}&body=${encodeURIComponent(reportText)}`;

  return (
    <main className="grid min-h-[65vh] place-items-center px-5 py-12">
      <section className="w-full max-w-2xl space-y-4 rounded-2xl border bg-card p-8">
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle className="text-base">This page couldn’t load</AlertTitle>
          <AlertDescription>
            Retry the page, or forward the error report below to{' '}
            <a
              href={mailtoHref}
              className="font-medium underline underline-offset-4"
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </AlertDescription>
        </Alert>
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Error details
          </p>
          <pre
            className="max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-lg border bg-muted p-3 text-xs"
            tabIndex={0}
          >
            {reportText}
          </pre>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button onClick={reset}>
            <RotateCcw aria-hidden="true" />
            <span>Retry page</span>
          </Button>
          <Button asChild>
            <a href={mailtoHref}>
              <Mail aria-hidden="true" />
              <span>Forward error via email</span>
            </a>
          </Button>
          <CopyButton
            value={reportText}
            label="Copy error"
            copiedLabel="Copied"
            onCopySuccess={() => setCopyStatus('Error report copied.')}
            onCopyError={() => setCopyStatus('Select the error details above and copy them manually.')}
          />
          <Button variant="outline" asChild>
            <Link href="/public">Public Sheets</Link>
          </Button>
        </div>
        {copyStatus && (
          <p role="status" className="text-sm text-muted-foreground">
            {copyStatus}
          </p>
        )}
      </section>
    </main>
  );
}
