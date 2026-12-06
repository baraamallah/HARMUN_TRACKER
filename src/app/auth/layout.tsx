import { LegalLinks } from '@/components/layout/LegalLinks';
import { ThemeToggleButton } from '@/components/shared/theme-toggle-button';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Authentication - MUN Tracker',
  description: 'Login or manage your account.',
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 p-4 pt-16">
      <div className="absolute right-4 top-4"><ThemeToggleButton /></div>
      {children}
      <LegalLinks />
    </div>
  );
}
