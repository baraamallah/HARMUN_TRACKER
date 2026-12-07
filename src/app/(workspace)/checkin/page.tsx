'use client';

import * as React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import type { Participant } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { getParticipantById } from '@/lib/actions';
import { getParticipantCardBorderColor } from '@/components/checkin/checkin-config';
import {
  useCheckinRecord,
  type CheckinRecordConfig,
} from '@/components/checkin/use-checkin-record';
import { useParticipantCheckinActions } from '@/components/checkin/use-checkin-actions';
import { CheckinLoadingCard } from '@/components/checkin/CheckinStateCards';
import { CheckinRecordGate, type CheckinGateCopy } from '@/components/checkin/CheckinRecordGate';
import { ParticipantCheckinCard } from '@/components/checkin/ParticipantCheckinCard';

const PARTICIPANT_LOOKUP_CONFIG: CheckinRecordConfig<Participant> = {
  routeBasePath: '/checkin',
  idFieldLabel: 'participant ID',
  fetchRecord: getParticipantById,
  notFoundPageError: (id) => `Participant with ID "${id}" not found.`,
  notFoundToastDescription: (id) => `Participant ID "${id}" not found.`,
  fetchErrorPageMessage: 'Failed to load participant data. Please try again.',
  fetchErrorToastDescription: 'Could not retrieve participant details.',
  fetchErrorLogLabel: 'Error fetching participant (client-side for QR/Manual page):',
};

const PARTICIPANT_GATE_COPY: CheckinGateCopy = {
  routeBasePath: '/checkin',
  entityLabel: 'Participant',
  authDescription: 'Please log in to access QR check-in.',
  authBodyText: 'Secure attendance tracking requires authentication.',
  loadingMessage: 'Loading Participant Data...',
  lookupTitle: 'Find a participant',
  lookupDescription: 'Enter the ID on their badge to check attendance or update their status.',
  lookupInputId: 'manual-participant-id',
  lookupInputLabel: 'Participant ID',
  lookupInputPlaceholder: 'Enter participant ID here',
  lookupButtonLabel: 'Find Participant',
  lookupHelperText: "Alternatively, scan a participant's QR code.",
  dashboardHref: '/',
  dashboardLabel: 'Go to Dashboard',
  lookupDashboardLabel: 'Go to Dashboard',
};

function CheckinPageContent() {
  const id = useSearchParams().get('id');
  const { loggedInUser } = useAuth();

  return (
    <CheckinPageContentForRecord
      key={JSON.stringify([loggedInUser?.id, id])}
      effectiveParticipantId={id}
    />
  );
}

function CheckinPageContentForRecord({
  effectiveParticipantId,
}: {
  effectiveParticipantId: string | null;
}) {
  const router = useRouter();
  const { loggedInUser, authSessionLoading, userAppRole } = useAuth();

  const {
    record: participant,
    setRecord: setParticipant,
    isLoading,
    pageError,
    setPageError,
    manualIdInput,
    setManualIdInput,
    isManualLookupLoading,
    refreshRecord,
    handleManualLookup,
  } = useCheckinRecord(effectiveParticipantId, Boolean(loggedInUser), PARTICIPANT_LOOKUP_CONFIG);

  const {
    isPending,
    isResetConfirmationOpen,
    setIsResetConfirmationOpen,
    handleStatusUpdate,
    handleResetAttendance,
  } = useParticipantCheckinActions({
    participant,
    recordId: effectiveParticipantId,
    userAppRole,
    setParticipant,
    setPageError,
    refreshRecord,
  });

  return (
    <CheckinRecordGate
      authSessionLoading={authSessionLoading}
      isAuthenticated={Boolean(loggedInUser)}
      isLoading={isLoading}
      isPending={isPending}
      recordId={effectiveParticipantId}
      hasRecord={Boolean(participant)}
      pageError={pageError}
      loadingBorderClassName={getParticipantCardBorderColor(participant?.status)}
      manualIdInput={manualIdInput}
      isManualLookupLoading={isManualLookupLoading}
      copy={PARTICIPANT_GATE_COPY}
      onManualIdChange={setManualIdInput}
      onManualLookup={handleManualLookup}
      onRetry={() => refreshRecord(effectiveParticipantId)}
      onResetToLookup={() => router.push('/checkin')}
    >
      {participant ? (
        <ParticipantCheckinCard
          participant={participant}
          recordId={effectiveParticipantId}
          pageError={pageError}
          isPending={isPending}
          canResetAndViewProfile={userAppRole !== 'session_manager'}
          isResetConfirmationOpen={isResetConfirmationOpen}
          onResetConfirmationChange={setIsResetConfirmationOpen}
          onStatusUpdate={handleStatusUpdate}
          onResetAttendance={handleResetAttendance}
          onRefresh={() => refreshRecord(effectiveParticipantId)}
          onLookupAnother={() => router.push('/checkin')}
        />
      ) : null}
    </CheckinRecordGate>
  );
}

export default function CheckinPage() {
  return (
    <React.Suspense
      fallback={
        <CheckinLoadingCard
          message="Loading QR Action Page..."
          dashboardHref="/"
          dashboardLabel="Go to Dashboard"
        />
      }
    >
      <CheckinPageContent />
    </React.Suspense>
  );
}
