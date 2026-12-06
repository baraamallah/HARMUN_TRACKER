import Link from 'next/link';
import { ArrowRight, House } from 'lucide-react';
import { Button } from '@/components/ui/button';
import styles from './not-found.module.css';

export default function NotFound() {
  return <main className={styles.page}>
    <section aria-labelledby="missing-page-title" className={styles.content}>
      <div className={styles.figure} aria-hidden="true">
        <span>4</span>
        <span className={styles.globe}>
          <span className={styles.meridian} />
          <span className={styles.equator} />
          <span className={styles.orbit}><span className={styles.marker} /></span>
        </span>
        <span>4</span>
      </div>
      <div className={styles.message}>
        <h1 id="missing-page-title" className="text-3xl font-semibold tracking-tight sm:text-5xl">
          <span className="sr-only">404. </span>Page not found
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground sm:text-base">
          Check the address, or head back to the HARMUN workspace.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild><Link href="/"><House aria-hidden="true" /> Open workspace</Link></Button>
          <Button size="lg" variant="outline" asChild><Link href="/public">Public Sheets <ArrowRight aria-hidden="true" /></Link></Button>
        </div>
      </div>
    </section>
  </main>;
}
