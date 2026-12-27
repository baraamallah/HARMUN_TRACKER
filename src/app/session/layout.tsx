import type { Metadata } from 'next';
import { SessionProvider } from '@/components/session/SessionContext';
import { SessionTopBar } from '@/components/session/SessionTopBar';

export const metadata: Metadata = {
  title: 'HARMUN Session / Committee Setup & Chair Console',
  description:
    'Standalone Model UN committee setup, roll call, speakers lists, motions, caucuses, and live voting.',
};

export default function SessionLayout({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <div className="min-h-dvh bg-[#f4f6f8] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <SessionTopBar />
        <main className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:py-6">{children}</main>
      </div>
    </SessionProvider>
  );
}
