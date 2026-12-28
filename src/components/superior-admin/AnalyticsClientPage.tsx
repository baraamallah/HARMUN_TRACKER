'use client';

import { AlertCircle, RefreshCw } from 'lucide-react';
import { LiveStatus, MetricGrid, PageHeader } from '@/components/dashboard/Workspace';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useParticipantRoster, useStaffRoster } from '@/hooks/use-live-collection';
import {
  AttendanceDonutChart,
  CommitteeAttendanceBarChart,
  ConferenceReadinessRadialChart,
  StaffTeamHorizontalBarChart,
} from './AnalyticsCharts';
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
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Unable to sync live analytics</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
          <AlertAction>
            <Button variant="outline" size="sm" onClick={handleRetry}>
              <RefreshCw aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </AlertAction>
        </Alert>
      )}
      <MetricGrid loading={loading} items={metrics} />

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <AttendanceDonutChart participants={participants.items} loading={participants.loading} />
        <ConferenceReadinessRadialChart
          participants={participants.items}
          staff={staff.items}
          loading={loading}
        />
        <CommitteeAttendanceBarChart participants={participants.items} loading={participants.loading} />
        <StaffTeamHorizontalBarChart staff={staff.items} loading={staff.loading} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <AnalyticsDistributionCard
          title="Staff availability breakdown"
          description="Detailed status counts across the conference team."
          values={staff.items.map((member) => member.status)}
          loading={staff.loading}
        />
        <AnalyticsDistributionCard
          title="Participants by school"
          description="Delegate distribution across represented schools."
          values={participants.items.map((participant) => participant.school)}
          loading={participants.loading}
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
