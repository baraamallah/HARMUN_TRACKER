'use client';

import * as React from 'react';
import { useParams } from 'next/navigation';
import { StickyNote, Users2 } from 'lucide-react';
import type { StaffAttendanceStatus } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { useLiveData } from '@/hooks/use-live-data';
import { useToast } from '@/hooks/use-toast';
import { StaffMemberStatusBadge } from '@/components/staff/StaffMemberStatusBadge';
import { StaffMemberForm } from '@/components/staff/StaffMemberForm';
import { ProfileActionsFooter } from '@/components/profiles/ProfileActionsFooter';
import {
  ProfileLoadingSkeleton,
  ProfileNotFound,
  ProfilePageFrame,
  ProfileSummaryCard,
  ProfileTextCard,
} from '@/components/profiles/ProfileShell';
import {
  buildStaffDetails,
  buildStaffTimestamps,
  STAFF_STATUS_OPTIONS,
} from '@/components/profiles/profile-helpers';
import { getStaffMemberById, getSystemStaffTeams, setStaffAttendance } from '@/lib/actions';

export default function StaffMemberProfilePage() {
  const params = useParams();
  const { permissions } = useAuth();
  const { toast } = useToast();
  const id = typeof params.id === 'string' ? params.id : '';

  const loadProfile = React.useCallback(() => getStaffMemberById(id), [id]);
  const live = useLiveData(loadProfile, 'workspace', Boolean(id));
  const staffMember = live.data;
  const isLoading = live.loading;
  const fetchStaffDataAndTeams = live.refresh;

  const [isSubmittingStatus, setIsSubmittingStatus] = React.useState(false);
  const [isStaffFormOpen, setIsStaffFormOpen] = React.useState(false);
  const systemStaffTeams = useLiveData(getSystemStaffTeams, 'workspace').data ?? [];

  const handleFormSubmitSuccess = () => {
    fetchStaffDataAndTeams();
    setIsStaffFormOpen(false);
  };

  const handleMarkStatusClientSide = async (status: StaffAttendanceStatus) => {
    if (!staffMember) return;
    setIsSubmittingStatus(true);
    try {
      await setStaffAttendance([staffMember.id], status, 'status', staffMember.day);
      fetchStaffDataAndTeams();
      toast({
        title: 'Status Updated',
        description: `${staffMember.name}'s status set to ${status}.`,
      });
    } catch (error: unknown) {
      console.error('Client-side Error marking staff status on profile page: ', error);
      const message = error instanceof Error ? error.message : 'An unknown error occurred while updating status.';
      toast({
        title: 'Error Updating Status',
        description: message,
        variant: 'destructive',
      });
      fetchStaffDataAndTeams();
    } finally {
      setIsSubmittingStatus(false);
    }
  };

  if (isLoading) {
    return <ProfileLoadingSkeleton />;
  }

  if (!staffMember) {
    return (
      <ProfileNotFound
        icon={Users2}
        title="Staff Member Not Found"
        description="The staff member you are looking for does not exist."
        backHref="/staff"
        backLabel="Back to Staff List"
      />
    );
  }

  return (
    <ProfilePageFrame
      backHref="/staff"
      backLabel="Back to Staff List"
      leftColumn={
        <ProfileSummaryCard
          sectionLabelledBy="staff-member-info-heading"
          headingId="staff-member-info-heading"
          name={staffMember.name}
          imageUrl={staffMember.imageUrl}
          badge={<StaffMemberStatusBadge status={staffMember.status} />}
          details={buildStaffDetails(staffMember)}
          timestamps={buildStaffTimestamps(staffMember)}
          footer={
            <ProfileActionsFooter
              options={STAFF_STATUS_OPTIONS}
              currentStatus={staffMember.status}
              triggerLabel="Change Status"
              triggerAriaLabel="Change staff member status"
              menuLabel="Set Status"
              menuWidthClass="w-56"
              editLabel="Edit Details"
              editAriaLabel="Edit staff member details"
              refreshAriaLabel="Refresh staff data"
              canEdit={Boolean(permissions?.canEditStaff)}
              isLoading={isLoading}
              isSubmitting={isSubmittingStatus}
              onSelectStatus={handleMarkStatusClientSide}
              onEdit={() => setIsStaffFormOpen(true)}
              onRefresh={fetchStaffDataAndTeams}
            />
          }
        />
      }
      rightSectionLabelledBy="staff-member-notes-heading"
      rightColumn={
        <ProfileTextCard
          headingId="staff-member-notes-heading"
          title="Notes"
          description="Private notes and observations about the staff member."
          icon={StickyNote}
          content={staffMember.notes}
          emptyMessage="No notes recorded for this staff member."
        />
      }
      dialog={
        <StaffMemberForm
          isOpen={isStaffFormOpen}
          onOpenChange={setIsStaffFormOpen}
          staffMemberToEdit={staffMember}
          onFormSubmitSuccess={handleFormSubmitSuccess}
          staffTeams={systemStaffTeams}
        />
      }
    />
  );
}
