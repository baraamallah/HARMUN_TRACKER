'use client';

import { useState, useMemo } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getSystemCommittees } from '@/lib/actions';
import { useParticipantRoster } from '@/hooks/use-live-collection';
import { useConferenceSettings } from '@/hooks/use-conference-settings';
import { useLiveData } from '@/hooks/use-live-data';
import { matchesSearch } from '@/lib/dashboard-filters';
import { useRestroomAlerts } from '@/hooks/use-restroom-alerts';
import { RestroomAlertsBanner } from '@/components/in-session/RestroomAlertsBanner';
import { SessionHeader } from '@/components/in-session/SessionHeader';
import { SessionAttendeeListCard } from '@/components/in-session/SessionAttendeeListCard';
import {
  useInSessionActions,
  useScopedSelection,
} from '@/components/in-session/use-in-session-actions';

const ALLOWED_ROLES = new Set(['owner', 'admin', 'session_manager']);

export default function InSessionPage() {
  const { adminUser, userAppRole, authSessionLoading } = useAuth();
  const [committeeFilter, setCommitteeFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const allowed = !authSessionLoading && Boolean(userAppRole && ALLOWED_ROLES.has(userAppRole));
  const committees = useLiveData(getSystemCommittees, 'workspace', allowed).data ?? [];
  const selectedCommittee =
    userAppRole === 'session_manager' ? adminUser?.defaultCommittee ?? '' : committeeFilter;

  const live = useParticipantRoster(allowed && Boolean(selectedCommittee));
  const { restroomThreshold } = useConferenceSettings(allowed);

  const participants = useMemo(
    () =>
      live.items
        .filter((participant) => participant.committee === selectedCommittee)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [live.items, selectedCommittee],
  );

  const alerts = useRestroomAlerts(participants, restroomThreshold * 60_000);
  const overdueParticipantIds = useMemo(
    () => new Set(alerts.map((alert) => alert.participantId)),
    [alerts],
  );

  const selectionScope = `${selectedCommittee}:${participants[0]?.day ?? ''}`;
  const { selectedIdSet, clearSelection, toggleSelectAll, toggleSelect } =
    useScopedSelection(selectionScope);

  const filteredParticipants = useMemo(
    () =>
      participants.filter((participant) =>
        matchesSearch([participant.name, participant.school, participant.country, participant.id], searchTerm),
      ),
    [participants, searchTerm],
  );

  const visibleSelection = filteredParticipants
    .filter(participant => selectedIdSet.has(participant.id))
    .map(participant => participant.id);
  const visibleSelectedIds = new Set(visibleSelection);

  const {
    isBulkUpdating,
    handleUpdateStatus,
    handleBulkStatusUpdate,
    handleRestroomToggle,
    handleMarkBack,
  } = useInSessionActions({
    participants,
    selectedIds: visibleSelection,
    clearSelection,
    refreshRoster: live.refresh,
  });

  if (authSessionLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const showRestroomAlerts =
    userAppRole === 'session_manager' && adminUser?.notificationPreferences?.restroomAlerts !== false;

  return (
    <div className="space-y-3 sm:space-y-6 -mx-1 sm:mx-0">
      {showRestroomAlerts ? (
        <RestroomAlertsBanner alerts={alerts} onMarkBack={handleMarkBack} />
      ) : null}

      <SessionHeader
        selectedCommittee={selectedCommittee}
        committees={committees}
        userAppRole={userAppRole}
        liveState={live.state}
        liveUpdatedAt={live.updatedAt}
        onSelectCommittee={setCommitteeFilter}
        onRetry={live.refresh}
      />

      {live.error ? (
        <p role="alert" className="text-sm text-destructive">
          {live.error}
        </p>
      ) : null}

      <SessionAttendeeListCard
        filteredParticipants={filteredParticipants}
        selectedIdSet={visibleSelectedIds}
        overdueParticipantIds={overdueParticipantIds}
        searchTerm={searchTerm}
        selectedCommittee={selectedCommittee}
        userAppRole={userAppRole}
        isLoading={live.loading}
        isBulkUpdating={isBulkUpdating}
        onSearchChange={setSearchTerm}
        onToggleSelectAll={() => toggleSelectAll(filteredParticipants.map((p) => p.id))}
        onToggleSelect={toggleSelect}
        onBulkStatusUpdate={handleBulkStatusUpdate}
        onUpdateStatus={handleUpdateStatus}
        onToggleRestroom={handleRestroomToggle}
      />
    </div>
  );
}
