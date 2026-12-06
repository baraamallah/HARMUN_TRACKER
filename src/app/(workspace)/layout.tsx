import type { ReactNode } from 'react';
import { AppLayoutClientShell } from '@/components/layout/AppLayoutClientShell';

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <AppLayoutClientShell>{children}</AppLayoutClientShell>;
}
