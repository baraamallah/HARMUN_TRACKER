import { PageHeader } from '@/components/dashboard/Workspace';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className="space-y-6"><PageHeader eyebrow="Quick actions" title="Staff check-in" description="Update a team member's availability in a few simple steps." />{children}</div>;
}
