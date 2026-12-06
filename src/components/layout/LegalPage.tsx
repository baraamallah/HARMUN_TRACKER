import type { ReactNode } from 'react';
import { Cookie, FileText, ShieldCheck } from 'lucide-react';
import { LegalLinks, type LegalRoute } from '@/components/layout/LegalLinks';
import { PublicLayout } from '@/components/layout/PublicLayout';

const policyIcons = { '/privacy': ShieldCheck, '/cookies': Cookie, '/terms': FileText };

export function LegalPage({ title, summary, current, children }: {
  title: string;
  summary: string;
  current: LegalRoute;
  children: ReactNode;
}) {
  const Icon = policyIcons[current];
  return (
    <PublicLayout>
      <article aria-labelledby="policy-title" className="policy-page mx-auto max-w-5xl break-words py-2 sm:py-6">
        <header className="policy-header rounded-xl border border-t-4 border-t-primary bg-card px-5 py-7 sm:px-10 sm:py-10">
          <div className="flex max-w-3xl items-start gap-4 sm:gap-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground sm:size-14">
              <Icon className="size-5 sm:size-6" aria-hidden="true" />
            </span>
            <div className="space-y-3">
              <h1 id="policy-title" className="text-3xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
              <p className="max-w-[62ch] text-sm leading-6 text-muted-foreground sm:text-base">{summary}</p>
            </div>
          </div>
        </header>
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[13rem_minmax(0,1fr)]">
          <aside className="policy-navigation rounded-xl border bg-card px-3 py-2 lg:sticky lg:top-24 lg:px-4 lg:py-4 [&_a]:px-3 lg:[&_a]:w-full lg:[&_li]:w-full lg:[&_ul]:flex-col">
            <LegalLinks current={current} />
          </aside>
          <div className="policy-content rounded-xl border bg-card px-5 py-2 text-sm leading-7 sm:px-8 sm:py-3 sm:text-base [&>section+section]:border-t [&>section]:space-y-3 [&>section]:py-5 sm:[&>section]:py-7 [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_a:focus-visible]:outline-ring [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight sm:[&_h2]:text-xl">
            {children}
          </div>
        </div>
      </article>
    </PublicLayout>
  );
}
