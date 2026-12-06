'use client';

import Link from 'next/link';
import {
  ArrowRight, BarChart, BookOpen, CalendarDays, ClipboardList, Landmark,
  Network, QrCode, Settings2, ShieldCheck, User, Users, UsersRound,
} from 'lucide-react';
import { PageHeader } from '@/components/dashboard/Workspace';
import { AdminDirectory } from '@/components/superior-admin/AdminDirectory';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useConferenceSettings } from '@/hooks/use-conference-settings';
import { getSystemCommittees, getSystemSchools, getSystemStaffTeams } from '@/lib/actions';

const directories = [
  { directory: 'schools', label: 'Schools', item: 'school', icon: Landmark, load: getSystemSchools },
  { directory: 'committees', label: 'Committees', item: 'committee', icon: BookOpen, load: getSystemCommittees },
  { directory: 'staff_teams', label: 'Staff teams', item: 'staff team', icon: Network, load: getSystemStaffTeams },
] as const;

const toolGroups = [
  {
    title: 'Access and settings',
    tools: [
      { href: '/superior-admin/admin-management', label: 'Administrator accounts', detail: 'Manage staff roles and permissions', icon: ShieldCheck },
      { href: '/superior-admin/system-settings', label: 'System settings', detail: 'Set the conference day and attendance rules', icon: Settings2 },
      { href: '/superior-admin/profile', label: 'My profile', detail: 'Update your profile and alert preferences', icon: User },
      { href: '/log', label: 'Activity log', detail: 'Review changes and security events', icon: ClipboardList },
    ],
  },
  {
    title: 'Conference operations',
    tools: [
      { href: '/', label: 'Participant attendance', detail: 'Open the delegate roster', icon: Users },
      { href: '/in-session', label: 'Committee sessions', detail: 'Manage attendance by committee', icon: CalendarDays },
      { href: '/staff', label: 'Staff roster', detail: 'Manage staff records and attendance', icon: UsersRound },
      { href: '/qr-management', label: 'QR codes', detail: 'Manage participant and staff check-in codes', icon: QrCode },
      { href: '/superior-admin/analytics', label: 'Analytics', detail: 'Review conference attendance trends', icon: BarChart },
    ],
  },
] as const;

export default function SuperiorAdminPage() {
  const { userAppRole, authSessionLoading } = useAuth();
  const isOwner = userAppRole === 'owner';
  const { currentDay } = useConferenceSettings(isOwner);

  if (authSessionLoading) return <p role="status" className="text-sm text-muted-foreground">Opening administration…</p>;

  if (!isOwner) {
    return <section className="max-w-xl space-y-5 rounded-xl border bg-card p-6">
      <PageHeader title="Owner access required" description="The conference owner manages this area." />
      <Button asChild variant="outline"><Link href="/">Return to attendance</Link></Button>
    </section>;
  }

  return <div className="space-y-8">
    <header className="grid items-center gap-5 rounded-xl border bg-card p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_auto]">
      <PageHeader title="Conference administration" description="Maintain school, committee, and staff team directories, and open the tools that run HARMUN." />
      <Link href="/superior-admin/system-settings" className="group flex min-w-0 items-center gap-3 rounded-lg border border-primary/25 bg-accent/65 px-4 py-3 text-accent-foreground transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-ring">
        <CalendarDays className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-medium">{currentDay ? 'Active conference day' : 'Conference setup'}</span>
          <span className="block text-sm font-semibold">{currentDay ? (currentDay === 'day1' ? 'Day 1' : 'Day 2') : 'Open settings'}</span>
        </span>
        <ArrowRight className="size-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      </Link>
    </header>

    <section aria-labelledby="directories-heading" className="space-y-4">
      <div>
        <h2 id="directories-heading" className="text-xl font-semibold tracking-tight">Conference directories</h2>
        <p className="mt-1 text-sm text-muted-foreground">Maintain the options available on participant and staff records.</p>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {directories.map(directory => <AdminDirectory key={directory.directory} {...directory} />)}
      </div>
    </section>

    <section aria-labelledby="tools-heading" className="space-y-4">
      <h2 id="tools-heading" className="text-xl font-semibold tracking-tight">Workspace tools</h2>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {toolGroups.map(({ title, tools }) => <div key={title} className="min-w-0 overflow-hidden rounded-xl border bg-card">
          <h3 className="border-b bg-muted/45 px-4 py-3 text-sm font-semibold">{title}</h3>
          <ul className="divide-y">
            {tools.map(({ href, label, detail, icon: Icon }) => <li key={href}>
              <Link href={href} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/55 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{detail}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </li>)}
          </ul>
        </div>)}
      </div>
    </section>
  </div>;
}
