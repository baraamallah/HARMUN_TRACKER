import Image from 'next/image';
import Link from 'next/link';
import { ThemeToggleButton } from '@/components/shared/theme-toggle-button';
import { Footer } from '@/components/layout/Footer';
import { PublicStaffAccess } from '@/components/layout/PublicStaffAccess';
import { PUBLIC_EVENT_CONFIG } from '@/lib/public-event-config';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="app-topbar glass-surface sticky top-0 z-10 shrink-0 border-b">
        <div className="container mx-auto flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2 md:px-6">
          <Link href="/public" aria-label="HARMUN Public Sheets" className="flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-ring">
            <span className="grid size-11 shrink-0 place-items-center p-0.5">
              <Image src={PUBLIC_EVENT_CONFIG.eventLogoPath} alt="" width={40} height={40} className="h-full w-full object-contain" priority />
            </span>
            <span className="hidden text-sm font-semibold tracking-tight sm:inline">HARMUN Tracker</span>
          </Link>
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 sm:gap-4">
            <Link href="/public" className="text-sm font-medium text-muted-foreground hover:text-primary">Public Sheets</Link>
            <Link
              href="/public/about" 
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors underline-offset-4 hover:underline"
            >
              About
            </Link>
            <PublicStaffAccess />
            <ThemeToggleButton />
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0 min-w-0 container mx-auto py-6 px-3 [overflow-wrap:anywhere] md:px-6">
        {children}
      </main>

      <Footer />
    </div>
  );
}
