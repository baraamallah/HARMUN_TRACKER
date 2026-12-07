'use client';

import * as React from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import { getStaffMemberById } from '@/lib/actions';
import type { StaffMember } from '@/types';
import { getStaffCardBorderColor } from '@/components/checkin/checkin-config';
import {
  useCheckinRecord,
  type CheckinRecordConfig,
} from '@/components/checkin/use-checkin-record';
import { useStaffCheckinActions } from '@/components/checkin/use-checkin-actions';
import { CheckinLoadingCard } from '@/components/checkin/CheckinStateCards';
import { CheckinRecordGate, type CheckinGateCopy } from '@/components/checkin/CheckinRecordGate';
import { StaffCheckinCard } from '@/components/checkin/StaffCheckinCard';

const STAFF_LOOKUP_CONFIG: CheckinRecordConfig<StaffMember> = {
  routeBasePath: '/staff-checkin',
  idFieldLabel: 'staff member ID',
  fetchRecord: getStaffMemberById,
  notFoundPageError: (id) => `Staff member with ID "${id}" not found.`,
  notFoundToastDescription: (id) => `Staff ID "${id}" not found.`,
  fetchErrorPageMessage:
    'Failed to load staff member data. Please check the console and try again.',
  fetchErrorToastDescription: 'Could not retrieve staff member details.',
  fetchErrorLogLabel: 'Error fetching staff member (client-side for QR/Manual page):',
};

const STAFF_GATE_COPY: CheckinGateCopy = {
  routeBasePath: '/staff-checkin',
  entityLabel: 'Staff',
  authDescription: 'Please log in to access staff check-in.',
  authBodyText: 'Secure staff attendance tracking requires authentication.',
  loadingMessage: 'Loading Staff Data...',
  lookupTitle: 'Find a team member',
  lookupDescription: 'Enter a Staff Member ID to manage their status.',
  lookupInputId: 'manual-staff-id',
  lookupInputLabel: 'Staff Member ID',
  lookupInputPlaceholder: 'Enter staff ID here',
  lookupButtonLabel: 'Find Staff Member',
  lookupHelperText: "Alternatively, scan a staff member's QR code.",
  dashboardHref: '/staff',
  dashboardLabel: 'Staff Dashboard',
  lookupDashboardLabel: 'Go to Staff Dashboard',
};

function StaffCheckinPageContent() {
  const id = useSearchParams().get('id');
  const { loggedInUser } = useAuth();

  return (
    <StaffCheckinPageContentForRecord
      key={JSON.stringify([loggedInUser?.id, id])}
      effectiveStaffId={id}
    />
  );
}

function StaffCheckinPageContentForRecord({
  effectiveStaffId,
}: {
  effectiveStaffId: string | null;
}) {
  const router = useRouter();
  const { loggedInUser, authSessionLoading } = useAuth();

  const {
    record: staffMember,
    setRecord: setStaffMember,
    isLoading,
    pageError,
    setPageError,
    manualIdInput,
    setManualIdInput,
    isManualLookupLoading,
    refreshRecord,
    handleManualLookup,
  } = useCheckinRecord(effectiveStaffId, Boolean(loggedInUser), STAFF_LOOKUP_CONFIG);

  const { isPending, handleStatusUpdate } = useStaffCheckinActions({
    staffMember,
    recordId: effectiveStaffId,
    isAuthenticated: Boolean(loggedInUser),
    setStaffMember,
    setPageError,
    refreshRecord,
  });

  return (
    <CheckinRecordGate
      authSessionLoading={authSessionLoading}
      isAuthenticated={Boolean(loggedInUser)}
      isLoading={isLoading}
      isPending={isPending}
      recordId={effectiveStaffId}
      hasRecord={Boolean(staffMember)}
      pageError={pageError}
      loadingBorderClassName={getStaffCardBorderColor(staffMember?.status)}
      manualIdInput={manualIdInput}
      isManualLookupLoading={isManualLookupLoading}
      copy={STAFF_GATE_COPY}
      onManualIdChange={setManualIdInput}
      onManualLookup={handleManualLookup}
      onRetry={() => refreshRecord(effectiveStaffId)}
      onResetToLookup={() => router.push('/staff-checkin')}
    >
      {staffMember ? (
        <StaffCheckinCard
          staffMember={staffMember}
          recordId={effectiveStaffId}
          pageError={pageError}
          isPending={isPending}
          onStatusUpdate={handleStatusUpdate}
          onRefresh={() => refreshRecord(effectiveStaffId)}
          onLookupAnother={() => router.push('/staff-checkin')}
        />
      ) : null}
    </CheckinRecordGate>
  );
}

export default function StaffCheckinPage() {
  return (
    <React.Suspense
      fallback={
        <CheckinLoadingCard
          message="Loading Staff Status Page..."
          dashboardHref="/staff"
          dashboardLabel="Staff Dashboard"
        />
      }
    >
      <StaffCheckinPageContent />
    </React.Suspense>
  );
}
