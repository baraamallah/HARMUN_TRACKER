'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import { Info, StickyNote, UserCircle } from 'lucide-react';
import type { AttendanceStatus } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { useLiveData } from '@/hooks/use-live-data';
import { useConferenceSettings } from '@/hooks/use-conference-settings';
import { useToast } from '@/hooks/use-toast';
import { AttendanceStatusBadge } from '@/components/participants/AttendanceStatusBadge';
import { ParticipantForm } from '@/components/participants/ParticipantForm';
import { ProfileActionsFooter } from '@/components/profiles/ProfileActionsFooter';
import {
  ProfileLoadingSkeleton,
  ProfileNotFound,
  ProfilePageFrame,
  ProfileSummaryCard,
  ProfileTextCard,
} from '@/components/profiles/ProfileShell';
import {
  buildParticipantDetails,
  buildParticipantTimestamps,
  PARTICIPANT_ATTENDANCE_OPTIONS,
} from '@/components/profiles/profile-helpers';
import { getParticipantById, getSystemCommittees, getSystemSchools, setParticipantAttendance } from '@/lib/actions';

export default function ParticipantProfilePage() {
  const params = useParams();
  const { permissions } = useAuth();
  const { toast } = useToast();
  const id = typeof params.id === 'string' ? params.id : '';

  const loadProfile = React.useCallback(() => getParticipantById(id), [id]);
  const live = useLiveData(loadProfile, 'workspace', Boolean(id));
  const participant = live.data;
  const isLoading = live.loading;
  const fetchParticipantData = live.refresh;

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [isParticipantFormOpen, setIsParticipantFormOpen] = React.useState(false);
  const schools = useLiveData(getSystemSchools, 'workspace').data ?? [];
  const committees = useLiveData(getSystemCommittees, 'workspace').data ?? [];
  const { restroomThreshold } = useConferenceSettings();

  const handleFormSubmitSuccess = () => {
    fetchParticipantData();
    setIsParticipantFormOpen(false);
  };

  const handleMarkAttendanceClientSide = async (status: AttendanceStatus) => {
    if (!participant) return;
    setIsSubmitting(true);
    try {
      await setParticipantAttendance([participant.id], status, 'status', participant.day);
      fetchParticipantData();
      toast({
        title: 'Attendance Updated',
        description: `${participant.name}'s status set to ${status}.`,
      });
    } catch (error: unknown) {
      console.error('Client-side Error marking attendance on profile page: ', error);
      const message = error instanceof Error ? error.message : 'An unknown error occurred while updating attendance.';
      toast({
        title: 'Error Updating Attendance',
        description: message,
        variant: 'destructive',
      });
      fetchParticipantData();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <ProfileLoadingSkeleton secondaryCard />;
  }

  if (!participant) {
    return (
      <ProfileNotFound
        icon={UserCircle}
        title="Participant Not Found"
        description="The participant you are looking for does not exist or could not be loaded."
        backHref="/"
        backLabel="Back to Dashboard"
      />
    );
  }

  return (
    <ProfilePageFrame
      backHref="/"
      backLabel="Back to Dashboard"
      leftColumn={
        <ProfileSummaryCard
          sectionLabelledBy="participant-info-heading"
          headingId="participant-info-heading"
          name={participant.name}
          imageUrl={participant.imageUrl}
          badge={
            <AttendanceStatusBadge
              status={participant.status}
              restroomBreakStartTime={participant.restroomBreakStartTime}
              restroomThreshold={restroomThreshold}
            />
          }
          details={buildParticipantDetails(participant)}
          timestamps={buildParticipantTimestamps(participant)}
          footer={
            <ProfileActionsFooter
              options={PARTICIPANT_ATTENDANCE_OPTIONS}
              currentStatus={participant.status}
              triggerLabel="Change Attendance Status"
              triggerAriaLabel="Change attendance status"
              menuLabel="Mark Attendance"
              menuWidthClass="w-60"
              editLabel="Edit Participant Details"
              editAriaLabel="Edit participant details"
              refreshAriaLabel="Refresh participant data"
              canEdit={Boolean(permissions?.canEditParticipants)}
              isLoading={isLoading}
              isSubmitting={isSubmitting}
              onSelectStatus={handleMarkAttendanceClientSide}
              onEdit={() => setIsParticipantFormOpen(true)}
              onRefresh={fetchParticipantData}
            />
          }
        />
      }
      rightSectionLabelledBy="participant-details-heading"
      rightColumn={
        <>
          <ProfileTextCard
            headingId="participant-notes-heading"
            title="Participant Notes"
            description="Private notes and observations about the participant."
            icon={StickyNote}
            content={participant.notes}
            emptyMessage="No notes recorded for this participant."
          />
          <ProfileTextCard
            headingId="participant-additional-details-heading"
            title="Additional Details"
            description="Other relevant information."
            icon={Info}
            content={participant.additionalDetails}
            emptyMessage="No additional details provided."
          />
        </>
      }
      dialog={
        <ParticipantForm
          isOpen={isParticipantFormOpen}
          onOpenChange={setIsParticipantFormOpen}
          participantToEdit={participant}
          schools={schools}
          committees={committees}
          onFormSubmitSuccess={handleFormSubmitSuccess}
        />
      }
    />
  );
}
