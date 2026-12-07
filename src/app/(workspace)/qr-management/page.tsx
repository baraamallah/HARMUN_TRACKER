'use client';

import { useState, useMemo, useSyncExternalStore } from 'react';
import { PageHeader } from '@/components/dashboard/Workspace';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/hooks/use-auth';
import { signOut } from '@/lib/auth-session';
import { useParticipantRoster, useStaffRoster } from '@/hooks/use-live-collection';
import { useToast } from '@/hooks/use-toast';
import { useDebounce } from '@/hooks/use-debounce';
import type { Participant, StaffMember } from '@/types';
import { PUBLIC_EVENT_CONFIG } from '@/lib/public-event-config';
import {
  buildFilterOptions,
  filterParticipantsForQr,
  filterStaffForQr,
} from '@/components/qr-management/qr-filters';
import { useQrZipExport } from '@/components/qr-management/use-qr-zip-export';
import {
  QrAccessDeniedView,
  QrAuthLoadingView,
} from '@/components/qr-management/QrAccessScreens';
import { QrStatsSummary } from '@/components/qr-management/QrStatsSummary';
import { QrRosterTab } from '@/components/qr-management/QrRosterTab';
import { QrPreviewDialog } from '@/components/qr-management/QrPreviewDialog';
import { QrGenerationProgressDialog } from '@/components/qr-management/QrGenerationProgressDialog';

const subscribeOrigin = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => '';

export default function QrManagementPage() {
  const { loggedInUser: currentUser, authSessionLoading: isLoadingAuth, userAppRole, permissions } =
    useAuth();
  const { toast } = useToast();

  const allowed =
    userAppRole === 'owner' || (userAppRole === 'admin' && permissions?.canManageQRCodes === true);
  const participantRoster = useParticipantRoster(allowed);
  const staffRoster = useStaffRoster(allowed);
  const participants = participantRoster.items;
  const staffForQr = staffRoster.items;

  const [participantSearchTerm, setParticipantSearchTerm] = useState('');
  const debouncedParticipantSearchTerm = useDebounce(participantSearchTerm, 300);
  const [selectedParticipantSchool, setSelectedParticipantSchool] = useState('All Schools');
  const [selectedParticipantCommittee, setSelectedParticipantCommittee] =
    useState('All Committees');

  const [staffSearchTerm, setStaffSearchTerm] = useState('');
  const debouncedStaffSearchTerm = useDebounce(staffSearchTerm, 300);
  const [selectedStaffRole, setSelectedStaffRole] = useState('All Roles');
  const [selectedStaffTeam, setSelectedStaffTeam] = useState('All Teams');

  const [previewItem, setPreviewItem] = useState<Participant | StaffMember | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const appBaseUrl = useSyncExternalStore(subscribeOrigin, getClientOrigin, getServerOrigin);
  const eventLogoUrl = appBaseUrl ? `${appBaseUrl}${PUBLIC_EVENT_CONFIG.eventLogoPath}` : undefined;

  const {
    isZippingParticipants,
    isZippingStaff,
    generationProgress,
    generationStatus,
    generateAndDownloadZip,
  } = useQrZipExport(appBaseUrl, eventLogoUrl);

  const participantSchools = useMemo(
    () => buildFilterOptions('All Schools', participants.map((p) => p.school)),
    [participants],
  );
  const participantCommittees = useMemo(
    () => buildFilterOptions('All Committees', participants.map((p) => p.committee)),
    [participants],
  );
  const staffRoles = useMemo(
    () => buildFilterOptions('All Roles', staffForQr.map((s) => s.role)),
    [staffForQr],
  );
  const staffTeams = useMemo(
    () => buildFilterOptions('All Teams', staffForQr.map((s) => s.team)),
    [staffForQr],
  );

  const filteredParticipants = useMemo(
    () =>
      filterParticipantsForQr(
        participants,
        debouncedParticipantSearchTerm,
        selectedParticipantSchool,
        selectedParticipantCommittee,
      ),
    [
      participants,
      debouncedParticipantSearchTerm,
      selectedParticipantSchool,
      selectedParticipantCommittee,
    ],
  );

  const filteredStaff = useMemo(
    () =>
      filterStaffForQr(staffForQr, debouncedStaffSearchTerm, selectedStaffRole, selectedStaffTeam),
    [staffForQr, debouncedStaffSearchTerm, selectedStaffRole, selectedStaffTeam],
  );

  const participantById = useMemo(
    () => new Map(filteredParticipants.map((p) => [p.id, p])),
    [filteredParticipants],
  );
  const staffById = useMemo(
    () => new Map(filteredStaff.map((s) => [s.id, s])),
    [filteredStaff],
  );

  const participantRosterItems = useMemo(
    () => filteredParticipants.map((p) => ({ id: p.id, name: p.name, subtitle: p.school })),
    [filteredParticipants],
  );
  const staffRosterItems = useMemo(
    () => filteredStaff.map((s) => ({ id: s.id, name: s.name, subtitle: s.team || s.role })),
    [filteredStaff],
  );

  const openPreview = (item: Participant | StaffMember | undefined) => {
    if (!item) return;
    setPreviewItem(item);
    setIsPreviewOpen(true);
  };

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out: ', error);
      toast({ title: 'Logout Error', description: 'Failed to sign out.', variant: 'destructive' });
    }
  };

  if (isLoadingAuth) {
    return <QrAuthLoadingView />;
  }

  if (!allowed) {
    return (
      <QrAccessDeniedView
        userEmail={currentUser?.email}
        isSignedIn={Boolean(currentUser)}
        onLogout={handleLogout}
      />
    );
  }

  const isAnyZipping = isZippingParticipants || isZippingStaff;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Conference management"
        title="QR code studio"
        description="Create, find, and download check-in codes for participants and staff."
      />

      <div className="space-y-6">
        <QrStatsSummary participantCount={participants.length} staffCount={staffForQr.length} />

        <Tabs defaultValue="participants" className="w-full">
          <TabsList className="grid w-full grid-cols-2 sm:max-w-md mx-auto mb-8">
            <TabsTrigger
              value="participants"
              className="data-[state=active]:shadow-md transition-shadow"
            >
              Participant QRs
            </TabsTrigger>
            <TabsTrigger value="staff" className="data-[state=active]:shadow-md transition-shadow">
              Staff QRs
            </TabsTrigger>
          </TabsList>

          <TabsContent value="participants">
            <QrRosterTab
              title="Participant Check-in QR Codes"
              description="Manage and download QR codes for participant check-in."
              searchPlaceholder="Search participants..."
              searchTerm={participantSearchTerm}
              onSearchChange={setParticipantSearchTerm}
              primaryFilter={{
                label: 'Filter by School',
                selected: selectedParticipantSchool,
                options: participantSchools,
                onSelect: setSelectedParticipantSchool,
              }}
              secondaryFilter={{
                label: 'Filter by Committee',
                selected: selectedParticipantCommittee,
                options: participantCommittees,
                onSelect: setSelectedParticipantCommittee,
              }}
              infoMessage={
                <>
                  Each generated QR code image will now include the{' '}
                  <strong>person&apos;s name and school</strong> directly below the code for easier
                  identification during printing and distribution.
                </>
              }
              items={participantRosterItems}
              isLoading={participantRoster.loading}
              isZipping={isZippingParticipants}
              isAnyZipping={isAnyZipping}
              hasBaseUrl={Boolean(appBaseUrl)}
              loadingLabel="Loading participants..."
              emptyLabel="No participants match your search and filter criteria, or no participants available."
              onDownloadZip={() => generateAndDownloadZip(filteredParticipants, 'participant')}
              onPreview={(id) => openPreview(participantById.get(id))}
            />
          </TabsContent>

          <TabsContent value="staff">
            <QrRosterTab
              title="Staff Member Status QR Codes"
              description="Manage and download QR codes for staff member status updates."
              searchPlaceholder="Search staff..."
              searchTerm={staffSearchTerm}
              onSearchChange={setStaffSearchTerm}
              primaryFilter={{
                label: 'Filter by Role',
                selected: selectedStaffRole,
                options: staffRoles,
                onSelect: setSelectedStaffRole,
              }}
              secondaryFilter={{
                label: 'Filter by Team',
                selected: selectedStaffTeam,
                options: staffTeams,
                onSelect: setSelectedStaffTeam,
              }}
              infoMessage={
                <>
                  Each generated QR code image will now include the{' '}
                  <strong>staff member&apos;s name and team</strong> directly below the code for
                  easier identification.
                </>
              }
              items={staffRosterItems}
              isLoading={staffRoster.loading}
              isZipping={isZippingStaff}
              isAnyZipping={isAnyZipping}
              hasBaseUrl={Boolean(appBaseUrl)}
              loadingLabel="Loading staff members..."
              emptyLabel="No staff members match your search and filter criteria, or no staff available."
              onDownloadZip={() => generateAndDownloadZip(filteredStaff, 'staff')}
              onPreview={(id) => openPreview(staffById.get(id))}
            />
          </TabsContent>
        </Tabs>

        <QrPreviewDialog
          open={isPreviewOpen}
          item={previewItem}
          baseUrl={appBaseUrl}
          logoUrl={eventLogoUrl}
          onOpenChange={setIsPreviewOpen}
        />

        <QrGenerationProgressDialog
          open={isAnyZipping}
          progress={generationProgress}
          status={generationStatus}
        />

        <div className="mt-16" />
      </div>
    </div>
  );
}
