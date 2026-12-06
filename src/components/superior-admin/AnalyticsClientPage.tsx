'use client';
import { Users, School, Briefcase, UserCheck } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useParticipantRoster, useStaffRoster } from '@/hooks/use-live-collection';
import { PageHeader, LiveStatus, MetricGrid } from '@/components/dashboard/Workspace';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

function Distribution({ title, description, values, loading }: { title: string; description: string; values: string[]; loading: boolean }) {
  const counts = new Map<string, number>();
  values.forEach(value => counts.set(value || 'Unassigned', (counts.get(value || 'Unassigned') || 0) + 1));
  const rows = [...counts.entries()].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return <Card><CardHeader><CardTitle>{title}</CardTitle><CardDescription>{description}</CardDescription></CardHeader><CardContent>
    {loading ? <p role="status" className="py-10 text-sm text-muted-foreground">Loading live data...</p> : rows.length ? <ul className="space-y-5">{rows.map(([label, count]) => <li key={label}><div className="mb-2 flex justify-between gap-4 text-sm"><span>{label}</span><span className="font-semibold tabular-nums">{count} <span className="font-normal text-muted-foreground">/ {Math.round(count / values.length * 100)}%</span></span></div><div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width: count / values.length * 100 + '%'}} /></div></li>)}</ul> : <p className="py-10 text-sm text-muted-foreground">No records yet.</p>}
  </CardContent></Card>;
}
export function AnalyticsClientPage() {
  const { loggedInUser, userAppRole, permissions, authSessionLoading } = useAuth();
  const allowed = !!loggedInUser && (userAppRole === 'owner' || !!permissions?.canAccessAnalytics);
  const participants = useParticipantRoster(!authSessionLoading && allowed);
  const staff = useStaffRoster(!authSessionLoading && allowed);
  if (authSessionLoading) return <p role="status">Loading your workspace...</p>;
  if (!allowed) return <PageHeader title="Analytics access required" description="Sign in with an account that has permission to view conference analytics." />;
  const loading = participants.loading || staff.loading;
  const present = participants.items.filter(p => p.status === 'Present' || p.status === 'Present On Account').length;
  const state = participants.state === 'error' || staff.state === 'error' ? 'error' : participants.state === 'live' && staff.state === 'live' ? 'live' : participants.state === 'cached' || staff.state === 'cached' ? 'cached' : 'connecting';
  return <div className="space-y-6"><PageHeader eyebrow="Conference insights" title="The bigger picture" description="A live overview of attendance, committees, and your team."><LiveStatus state={state} updatedAt={participants.updatedAt && staff.updatedAt ? Math.min(participants.updatedAt, staff.updatedAt) : null} onRetry={() => { participants.refresh(); staff.refresh(); }} /></PageHeader>
    {(participants.error || staff.error) && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">{participants.error || staff.error}</p>}
    <MetricGrid loading={loading} items={[
      {label:'Participants', value:participants.items.length, detail:'Registered delegates', icon:Users},
      {label:'Present now', value:present, detail:'Present and present on account', icon:UserCheck, tone:'blue'},
      {label:'Staff members', value:staff.items.length, detail:staff.items.filter(s => s.status === 'On Duty').length + ' currently on duty', icon:Briefcase, tone:'amber'},
      {label:'Schools represented', value:new Set(participants.items.map(p=>p.school).filter(Boolean)).size, detail:'Across the participant roster', icon:School, tone:'rose'}
    ]} />
    <div className="grid items-start gap-6 xl:grid-cols-2"><Distribution title="Participant attendance" description="Current status across all delegates." values={participants.items.map(p=>p.status)} loading={participants.loading} /><Distribution title="Staff availability" description="Current status across the conference team." values={staff.items.map(s=>s.status)} loading={staff.loading} /><Distribution title="Participants by committee" description="Delegate distribution across committees." values={participants.items.map(p=>p.committee)} loading={participants.loading} /><Distribution title="Staff by team" description="Team sizes across the conference." values={staff.items.map(s=>s.team || '')} loading={staff.loading} /></div>
  </div>;
}
