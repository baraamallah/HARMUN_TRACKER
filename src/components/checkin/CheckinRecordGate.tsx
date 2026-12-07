'use client';

import * as React from 'react';
import {
  CheckinAuthRequiredCard,
  CheckinErrorCard,
  CheckinLoadingCard,
  CheckinManualLookupCard,
  CheckinUnexpectedStateCard,
} from './CheckinStateCards';

export interface CheckinGateCopy {
  routeBasePath: string;
  entityLabel: string;
  authDescription: string;
  authBodyText: string;
  loadingMessage: string;
  lookupTitle: string;
  lookupDescription: string;
  lookupInputId: string;
  lookupInputLabel: string;
  lookupInputPlaceholder: string;
  lookupButtonLabel: string;
  lookupHelperText: string;
  dashboardHref: string;
  dashboardLabel: string;
  lookupDashboardLabel: string;
}

export function CheckinRecordGate({
  authSessionLoading,
  isAuthenticated,
  isLoading,
  isPending,
  recordId,
  hasRecord,
  pageError,
  loadingBorderClassName,
  manualIdInput,
  isManualLookupLoading,
  copy,
  onManualIdChange,
  onManualLookup,
  onRetry,
  onResetToLookup,
  children,
}: {
  authSessionLoading: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
  isPending: boolean;
  recordId: string | null;
  hasRecord: boolean;
  pageError: string | null;
  loadingBorderClassName: string;
  manualIdInput: string;
  isManualLookupLoading: boolean;
  copy: CheckinGateCopy;
  onManualIdChange: (value: string) => void;
  onManualLookup: () => void;
  onRetry: () => void;
  onResetToLookup: () => void;
  children: React.ReactNode;
}) {
  if (authSessionLoading) {
    return <CheckinLoadingCard message="Verifying Authentication..." />;
  }

  if (!isAuthenticated) {
    const query = recordId ? `?id=${recordId}` : '';
    return (
      <CheckinAuthRequiredCard
        description={copy.authDescription}
        bodyText={copy.authBodyText}
        redirectPath={`${copy.routeBasePath}${query}`}
      />
    );
  }

  if (isLoading) {
    return (
      <CheckinLoadingCard
        message={copy.loadingMessage}
        recordId={recordId}
        borderClassName={loadingBorderClassName}
        shadowClassName="shadow-sm"
        dashboardHref={copy.dashboardHref}
        dashboardLabel={copy.dashboardLabel}
      />
    );
  }

  if (!recordId && !pageError) {
    return (
      <CheckinManualLookupCard
        title={copy.lookupTitle}
        description={copy.lookupDescription}
        inputId={copy.lookupInputId}
        inputLabel={copy.lookupInputLabel}
        inputPlaceholder={copy.lookupInputPlaceholder}
        buttonLabel={copy.lookupButtonLabel}
        helperText={copy.lookupHelperText}
        dashboardHref={copy.dashboardHref}
        dashboardLabel={copy.lookupDashboardLabel}
        value={manualIdInput}
        isLoading={isManualLookupLoading}
        onChange={onManualIdChange}
        onLookup={onManualLookup}
      />
    );
  }

  if (pageError && !hasRecord) {
    return (
      <CheckinErrorCard
        errorMessage={pageError}
        recordId={recordId}
        disabled={isPending}
        dashboardHref={copy.dashboardHref}
        dashboardLabel={copy.dashboardLabel}
        onRetry={onRetry}
        onManualLookup={onResetToLookup}
      />
    );
  }

  if (!hasRecord) {
    return <CheckinUnexpectedStateCard entityLabel={copy.entityLabel} recordId={recordId} />;
  }

  return <>{children}</>;
}
