'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    const report = window.setTimeout(() => window.dispatchEvent(new CustomEvent('harmun-diagnostic', { detail: 'Page rendering' })), 0);
    return () => window.clearTimeout(report);
  }, []);

  return <main className="grid min-h-[65vh] place-items-center px-5 py-12">
    <section className="w-full max-w-lg space-y-4 rounded-2xl border bg-card p-8">
      <h1 className="text-2xl font-semibold">This page couldn’t load</h1>
      <p className="text-muted-foreground">Retry the page or open the error console to share a report with support.</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={reset}>Retry page</Button>
        <Button variant="outline" asChild><Link href="/public">Public Sheets</Link></Button>
      </div>
    </section>
  </main>;
}
