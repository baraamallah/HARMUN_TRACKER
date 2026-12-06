import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Public Sheets | HARMUN Tracker',
  description: 'View public attendance for the HARMUN conference.',
};

export default function PublicSheetsLayout({ children }: { children: ReactNode }) {
  return children;
}
