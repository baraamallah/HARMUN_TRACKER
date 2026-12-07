'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/dashboard/Workspace';
import { ActiveDaySection } from '@/components/superior-admin/ActiveDaySection';
import { SettingsDefaultsForm } from '@/components/superior-admin/SettingsDefaultsForm';
import {
  buildSettingsUpdatePayload,
  canSaveSettings,
  deriveSettingsFormState,
  formatSettingsSaveError,
  hasSettingsConflict,
  mergeConflictDraft,
  toSettingsDraft,
  type ConferenceSettingsData,
  type SettingsDraft,
} from '@/components/superior-admin/conference-settings-helpers';
import { useConferenceDaySwitch } from '@/components/superior-admin/use-conference-day-switch';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useLiveData } from '@/hooks/use-live-data';
import { useToast } from '@/hooks/use-toast';
import { getConferenceSettings, updateConferenceSettings } from '@/lib/actions';

export default function SystemSettingsPage() {
  const { authSessionLoading, userAppRole, loggedInUser } = useAuth();
  if (authSessionLoading) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Checking workspace access…
      </p>
    );
  }
  if (userAppRole !== 'owner') {
    return (
      <PageHeader
        title="Owner access required"
        description="Only the conference owner can change system settings."
      />
    );
  }
  return <ConferenceSettings key={loggedInUser?.id} />;
}

function SettingsFeedStatus({
  error,
  loading,
  hasSettings,
  onRetry,
}: {
  error: string | null;
  loading: boolean;
  hasSettings: boolean;
  onRetry: () => void;
}) {
  return (
    <>
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-4">
          <p role="alert" className="text-sm text-muted-foreground">
            {hasSettings
              ? 'Settings updates interrupted. Saved values can be refreshed.'
              : 'Could not load conference settings.'}
          </p>
          <Button size="sm" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
      {loading && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading conference settings…
        </p>
      )}
    </>
  );
}

function ConferenceSettings() {
  const live = useLiveData(getConferenceSettings, 'workspace');
  const { toast } = useToast();
  const [draft, setDraft] = useState<SettingsDraft | null>(null);
  const [operation, setOperation] = useState<'save' | 'day' | null>(null);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState<ConferenceSettingsData>();
  const pending = useRef(false);
  const dayButton = useRef<HTMLButtonElement>(null);

  const daySwitch = useConferenceDaySwitch({
    pendingRef: pending,
    setOperation,
    onRefresh: live.refresh,
  });

  const settings = live.data;
  const form = deriveSettingsFormState(settings, draft);
  const flags = {
    changedParticipant: form.changedParticipant,
    changedStaff: form.changedStaff,
    changedMinutes: form.changedMinutes,
  };

  function handleChange(next: Partial<Omit<SettingsDraft, 'baseline'>>) {
    if (!settings || pending.current) return;
    setDraft((current) => ({ ...(current ?? toSettingsDraft(settings)), ...next }));
    setError('');
  }

  function handleDiscard() {
    setDraft(null);
    setConflict(undefined);
    setError('');
    live.refresh();
  }

  function handleReviewLatest() {
    if (!conflict || !form.values) return;
    setDraft(mergeConflictDraft(conflict, form.values, flags));
    setConflict(undefined);
  }

  async function handleSave() {
    if (!canSaveSettings(form, pending.current, Boolean(conflict))) return;
    pending.current = true;
    setOperation('save');
    setError('');
    try {
      const latest = await getConferenceSettings();
      if (hasSettingsConflict(latest, form.values, flags, form.minutesNumber)) {
        setConflict(latest);
        live.refresh();
        return;
      }
      await updateConferenceSettings(buildSettingsUpdatePayload(form.values, flags, form.minutesNumber));
      setDraft(null);
      live.refresh();
      toast({ title: 'Conference settings saved' });
    } catch (failure) {
      setError(formatSettingsSaveError(failure));
    } finally {
      pending.current = false;
      setOperation(null);
    }
  }

  return (
    <div className="space-y-5">
      <Link
        href="/superior-admin"
        className="inline-flex text-sm font-medium text-muted-foreground hover:text-primary hover:underline"
      >
        ← Administration
      </Link>
      <PageHeader
        title="Conference settings"
        description="Manage the active day, attendance defaults, and overdue break alerts."
      />
      <SettingsFeedStatus
        error={live.error}
        loading={live.loading}
        hasSettings={Boolean(settings)}
        onRetry={live.refresh}
      />
      <ActiveDaySection
        currentDay={settings?.current_day}
        operation={operation}
        pendingDay={daySwitch.pendingDay}
        dayError={daySwitch.dayError}
        dayButtonRef={dayButton}
        onRequestSwitch={daySwitch.requestSwitch}
        onDismissSwitch={daySwitch.dismissSwitch}
        onConfirmSwitch={() => {
          void daySwitch.confirmSwitch();
        }}
      />
      {settings && form.values && (
        <SettingsDefaultsForm
          settings={settings}
          values={form.values}
          changedParticipant={form.changedParticipant}
          changedStaff={form.changedStaff}
          changedMinutes={form.changedMinutes}
          dirty={form.dirty}
          validMinutes={form.validMinutes}
          operation={operation}
          error={error}
          hasConflict={Boolean(conflict)}
          onChange={handleChange}
          onDiscard={handleDiscard}
          onReviewLatest={handleReviewLatest}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
