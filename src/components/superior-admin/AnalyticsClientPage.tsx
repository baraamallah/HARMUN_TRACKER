'use client';

import { LiveStatus, MetricGrid, PageHeader } from '@/components/dashboard/Workspace';
import { useAuth } from '@/hooks/use-auth';
import { useParticipantRoster, useStaffRoster } from '@/hooks/use-live-collection';
import { AnalyticsDistributionCard } from './AnalyticsDistributionCard';
import {
  buildAnalyticsMetrics,
  canAccessAnalytics,
  combineSyncStates,
  getOldestUpdatedAt,
} from './analytics-helpers';

function AnalyticsDashboard() {
  const participants = useParticipantRoster(true);
  const staff = useStaffRoster(true);

  const loading = participants.loading || staff.loading;
  const state = combineSyncStates(participants.state, staff.state);
  const updatedAt = getOldestUpdatedAt(participants.updatedAt, staff.updatedAt);
  const errorMessage = participants.error || staff.error;
  const metrics = buildAnalyticsMetrics(participants.items, staff.items);

  function handleRetry() {
    participants.refresh();
    staff.refresh();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Conference insights"
        title="The bigger picture"
        description="A live overview of attendance, committees, and your team."
      >
        <LiveStatus state={state} updatedAt={updatedAt} onRetry={handleRetry} />
      </PageHeader>
      {errorMessage && (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm">
          {errorMessage}
        </p>
      )}
      <MetricGrid loading={loading} items={metrics} />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <AnalyticsDistributionCard
          title="Participant attendance"
          description="Current status across all delegates."
          values={participants.items.map((participant) => participant.status)}
          loading={participants.loading}
        />
        <AnalyticsDistributionCard
          title="Staff availability"
          description="Current status across the conference team."
          values={staff.items.map((member) => member.status)}
          loading={staff.loading}
        />
        <AnalyticsDistributionCard
          title="Participants by committee"
          description="Delegate distribution across committees."
          values={participants.items.map((participant) => participant.committee)}
          loading={participants.loading}
        />
        <AnalyticsDistributionCard
          title="Staff by team"
          description="Team sizes across the conference."
          values={staff.items.map((member) => member.team ?? '')}
          loading={staff.loading}
        />
      </div>
    </div>
  );
}

export function AnalyticsClientPage() {
  const { loggedInUser, userAppRole, permissions, authSessionLoading } = useAuth();
  if (authSessionLoading) {
    return <p role="status">Loading your workspace...</p>;
  }
  if (!canAccessAnalytics(loggedInUser, userAppRole, permissions?.canAccessAnalytics)) {
    return (
      <PageHeader
        title="Analytics access required"
        description="Sign in with an account that has permission to view conference analytics."
      />
    );
  }
  return <AnalyticsDashboard />;
}
