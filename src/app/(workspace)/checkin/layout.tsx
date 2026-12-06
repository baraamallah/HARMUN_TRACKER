import { PageHeader } from '@/components/dashboard/Workspace';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="space-y-6"><PageHeader eyebrow="Quick actions" title="Participant check-in" description="Scan a delegate's QR code or look them up by ID." />{children}</div>;
}
