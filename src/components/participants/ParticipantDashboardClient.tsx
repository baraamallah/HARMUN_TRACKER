'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { PlusCircle, Bell, BellOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { ParticipantTable } from '@/components/participants/ParticipantTable';
import { ParticipantForm } from '@/components/participants/ParticipantForm';
import { ImportCsvDialog } from '@/components/participants/ImportCsvDialog';
import { ExportCsvButton } from '@/components/participants/ExportCsvButton';
import { ExportExcelButton } from '@/components/participants/ExportExcelButton';
import type { Participant, VisibleColumns, AttendanceStatus } from '@/types';
import { useDebounce } from '@/hooks/use-debounce';
import { useDeviceAlertPreference } from '@/hooks/use-device-alerts';
import { useToast } from '@/hooks/use-toast';
import { ALL_ATTENDANCE_STATUSES_OPTIONS } from '@/lib/constants';
import { useConferenceSettings } from '@/hooks/use-conference-settings';
import { useParticipantRoster } from '@/hooks/use-live-collection';
import { useLiveData } from '@/hooks/use-live-data';
import {
  setParticipantAttendance,
  deleteRosterEntries,
  getSystemSchools,
  getSystemCommittees,
} from '@/lib/actions';
import { filterParticipantDirectory, safePage } from '@/lib/dashboard-filters';
import {
  RosterAuthGuardView,
  RosterBulkActionsBar,
  RosterDashboardHeader,
  RosterSummaryBar,
  type RosterSummaryMetric,
} from '@/components/roster/RosterDashboardChrome';
import { RosterPaginationBar } from '@/components/roster/RosterPaginationBar';
import { RosterDeleteConfirmDialog } from '@/components/roster/RosterDeleteConfirmDialog';
import { useRestroomBreakAlerts } from '@/components/roster/useRestroomBreakAlerts';
import { useRosterBulkActions } from '@/components/roster/useRosterBulkActions';
import {
  computeParticipantStats,
  filterParticipantsByDayAndStatus,
  pruneSelectedIds,
  type ParticipantDayFilterValue,
  type ParticipantStatusFilterValue,
} from '@/components/roster/roster-helpers';

const DEFAULT_VISIBLE_COLUMNS: VisibleColumns = {
  selection: true,
  avatar: true,
  name: true,
  school: true,
  committee: true,
  country: true,
  status: true,
  actions: true,
};

const DEVICE_STATUS_LABELS = {
  on: 'On',
  off: 'Off',
  blocked: 'Browser blocked',
  unavailable: 'Unavailable',
} as const;

const DAY_FILTER: ParticipantDayFilterValue = 'All';

function buildParticipantSummaryMetrics(stats: ReturnType<typeof computeParticipantStats>): RosterSummaryMetric[] {
  return [
    { label: 'Present', value: stats.currentDayPresent, valueClassName: 'text-green-600 dark:text-green-400' },
    { label: 'Absent', value: stats.currentDayAbsent, valueClassName: 'text-red-600 dark:text-red-400' },
    { label: 'Others', value: stats.currentDayOthers, valueClassName: 'text-amber-600 dark:text-amber-400' },
  ];
}

interface ParticipantFiltersBarProps {
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  selectedSchool: string;
  onSchoolChange: (value: string) => void;
  selectedCommittee: string;
  onCommitteeChange: (value: string) => void;
  statusFilter: ParticipantStatusFilterValue;
  onStatusFilterChange: (value: ParticipantStatusFilterValue) => void;
  systemSchools: string[];
  systemCommittees: string[];
  isLoading: boolean;
}

function ParticipantFiltersBar({
  searchTerm,
  onSearchTermChange,
  selectedSchool,
  onSchoolChange,
  selectedCommittee,
  onCommitteeChange,
  statusFilter,
  onStatusFilterChange,
  systemSchools,
  systemCommittees,
  isLoading,
}: ParticipantFiltersBarProps) {
  return (
    <div className="flex flex-col gap-3">
      <Input
        placeholder="Search by name, school, committee..."
        value={searchTerm}
        onChange={(e) => onSearchTermChange(e.target.value)}
        className="w-full focus-visible:ring-primary"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
        <Select value={selectedSchool} onValueChange={onSchoolChange} disabled={isLoading}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All Schools" />
          </SelectTrigger>
          <SelectContent>
            {systemSchools.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedCommittee} onValueChange={onCommitteeChange} disabled={isLoading}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All Committees" />
          </SelectTrigger>
          <SelectContent>
            {systemCommittees.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(val) => onStatusFilterChange(val as ParticipantStatusFilterValue)}
          disabled={isLoading}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Statuses</SelectItem>
            <SelectItem value="Present">Present</SelectItem>
            <SelectItem value="Absent">Absent</SelectItem>
            <SelectItem value="Others">Others</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

interface ParticipantActionsMenuContentProps {
  canReceiveAlerts: boolean;
  deviceAlerts: ReturnType<typeof useDeviceAlertPreference>;
  onToggleDeviceAlerts: () => void;
  onImportSuccess: () => void;
  participants: Participant[];
  filteredParticipants: Participant[];
  selectedSchool: string;
  selectedCommittee: string;
  statusFilter: ParticipantStatusFilterValue;
  canEditParticipants: boolean;
  onAddParticipant: () => void;
}

function ParticipantActionsMenuContent({
  canReceiveAlerts,
  deviceAlerts,
  onToggleDeviceAlerts,
  onImportSuccess,
  participants,
  filteredParticipants,
  selectedSchool,
  selectedCommittee,
  statusFilter,
  canEditParticipants,
  onAddParticipant,
}: ParticipantActionsMenuContentProps) {
  const isAlertsOn = deviceAlerts.status === 'on';
  const isToggleDisabled =
    deviceAlerts.pending || (deviceAlerts.status !== 'on' && deviceAlerts.status !== 'off');

  return (
    <>
      {canReceiveAlerts && (
        <>
          <DropdownMenuItem
            className="min-h-11 cursor-pointer gap-2"
            disabled={isToggleDisabled}
            onSelect={onToggleDeviceAlerts}
          >
            {isAlertsOn ? (
              <BellOff className="size-4" aria-hidden="true" />
            ) : (
              <Bell className="size-4" aria-hidden="true" />
            )}
            <span className="flex-1">
              {isAlertsOn ? 'Turn off device alerts' : 'Enable device alerts'}
            </span>
            <span className="text-xs text-muted-foreground">
              {DEVICE_STATUS_LABELS[deviceAlerts.status]}
            </span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </>
      )}
      <div className="flex flex-col gap-2">
        <ImportCsvDialog onImportSuccess={onImportSuccess} />
        <ExportExcelButton
          participants={participants}
          currentFilters={{
            school: selectedSchool,
            committee: selectedCommittee,
            status: statusFilter === 'All' ? undefined : statusFilter,
            day: DAY_FILTER,
          }}
        />
        <ExportCsvButton participants={filteredParticipants} />
        <Button onClick={onAddParticipant} disabled={!canEditParticipants} className="w-full">
          <PlusCircle className="mr-2 h-4 w-4" /> Add Participant
        </Button>
      </div>
    </>
  );
}

export function ParticipantDashboardClient() {
  const schools = useLiveData(getSystemSchools, 'workspace');
  const committees = useLiveData(getSystemCommittees, 'workspace');
  const systemSchools = ['All Schools', ...(schools.data ?? [])];
  const systemCommittees = ['All Committees', ...(committees.data ?? [])];

  const { toast } = useToast();
  const {
    loggedInUser: user,
    userAppRole,
    adminUser,
    permissions,
    authSessionLoading: isAuthLoading,
  } = useAuth();
  const canReceiveAlerts =
    userAppRole === 'owner' ||
    (userAppRole === 'admin' && permissions?.canReceiveNotifications === true);
  const restroomAlertsEnabled =
    canReceiveAlerts && adminUser?.notificationPreferences?.restroomAlerts !== false;
  const deviceAlerts = useDeviceAlertPreference(user?.id ?? '', canReceiveAlerts);

  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedSchool, setSelectedSchool] = React.useState('All Schools');
  const [selectedCommittee, setSelectedCommittee] = React.useState('All Committees');
  const [statusFilter, setStatusFilter] = React.useState<ParticipantStatusFilterValue>('All');
  const { currentDay, restroomThreshold } = useConferenceSettings();

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [participantToEdit, setParticipantToEdit] = React.useState<Participant | null>(null);
  const [rawSelectedIds, setRawSelectedIds] = React.useState<string[]>([]);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const debouncedSearchTerm = useDebounce(searchTerm, 150);
  const live = useParticipantRoster(!isAuthLoading && !!user);
  const isLoading = live.loading;
  const fetchData = live.refresh;

  useRestroomBreakAlerts(live.items, isLoading, restroomAlertsEnabled, user?.id, toast);

  const participants = React.useMemo(
    () =>
      filterParticipantDirectory(
        live.items,
        debouncedSearchTerm,
        selectedSchool,
        selectedCommittee
      ),
    [live.items, debouncedSearchTerm, selectedSchool, selectedCommittee]
  );

  const filteredParticipants = React.useMemo(
    () => filterParticipantsByDayAndStatus(participants, DAY_FILTER, statusFilter),
    [participants, statusFilter]
  );

  const selectedParticipantIds = React.useMemo(
    () => pruneSelectedIds(rawSelectedIds, filteredParticipants),
    [rawSelectedIds, filteredParticipants]
  );

  const totalPages = Math.max(1, Math.ceil(filteredParticipants.length / pageSize));
  const effectivePage = safePage(currentPage, filteredParticipants.length, pageSize);

  const displayedParticipants = React.useMemo(() => {
    const startIndex = (effectivePage - 1) * pageSize;
    return filteredParticipants.slice(startIndex, startIndex + pageSize);
  }, [filteredParticipants, effectivePage, pageSize]);

  const attendanceStats = React.useMemo(
    () => computeParticipantStats(participants),
    [participants]
  );

  const selectedIdSet = React.useMemo(
    () => new Set(selectedParticipantIds),
    [selectedParticipantIds]
  );
  const isAllSelected =
    displayedParticipants.length > 0 &&
    displayedParticipants.every((p) => selectedIdSet.has(p.id));

  const clearSelection = React.useCallback(() => setRawSelectedIds([]), []);
  const bulk = useRosterBulkActions<AttendanceStatus>({
    selectedIds: selectedParticipantIds,
    clearSelection,
    entityLabel: 'participant(s)',
    onRefresh: fetchData,
    toast,
    updateStatus: (ids, status) =>
      setParticipantAttendance(ids, status, 'status', live.items[0]?.day ?? currentDay),
    deleteEntries: (ids) => deleteRosterEntries('participants', ids),
    clearOnStatusError: true,
  });

  const handleAddParticipant = React.useCallback(() => {
    setParticipantToEdit(null);
    setIsFormOpen(true);
  }, []);

  const handleEditParticipant = React.useCallback((participant: Participant) => {
    setParticipantToEdit(participant);
    setIsFormOpen(true);
  }, []);

  const handleSelectParticipant = React.useCallback(
    (participantId: string, isSelected: boolean) => {
      setRawSelectedIds((prev) =>
        isSelected ? [...prev, participantId] : prev.filter((id) => id !== participantId)
      );
    },
    []
  );

  const handleSelectAll = React.useCallback(
    (isSelected: boolean) => {
      setRawSelectedIds(isSelected ? displayedParticipants.map((p) => p.id) : []);
    },
    [displayedParticipants]
  );

  const handleToggleDeviceAlerts = () => {
    void deviceAlerts.toggle().then((message) => {
      if (message) toast({ title: 'Device alerts', description: message });
    });
  };

  if (isAuthLoading || !user) {
    return <RosterAuthGuardView isLoading={isAuthLoading} redirectPath="/" />;
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6 pb-4">
      <RosterDashboardHeader
        title="Attendance Dashboard"
        actionsMenuContent={
          <ParticipantActionsMenuContent
            canReceiveAlerts={canReceiveAlerts}
            deviceAlerts={deviceAlerts}
            onToggleDeviceAlerts={handleToggleDeviceAlerts}
            onImportSuccess={fetchData}
            participants={participants}
            filteredParticipants={filteredParticipants}
            selectedSchool={selectedSchool}
            selectedCommittee={selectedCommittee}
            statusFilter={statusFilter}
            canEditParticipants={Boolean(permissions?.canEditParticipants)}
            onAddParticipant={handleAddParticipant}
          />
        }
      />

      <div className="p-3 sm:p-4 border rounded-lg shadow-sm bg-card space-y-3 sm:space-y-4">
        <RosterSummaryBar
          currentDay={currentDay}
          summaryTitle="Today's Status"
          metrics={buildParticipantSummaryMetrics(attendanceStats)}
        />
        <ParticipantFiltersBar
          searchTerm={searchTerm}
          onSearchTermChange={(value) => {
            setSearchTerm(value);
            setCurrentPage(1);
          }}
          selectedSchool={selectedSchool}
          onSchoolChange={(value) => {
            setSelectedSchool(value);
            setCurrentPage(1);
          }}
          selectedCommittee={selectedCommittee}
          onCommitteeChange={(value) => {
            setSelectedCommittee(value);
            setCurrentPage(1);
          }}
          statusFilter={statusFilter}
          onStatusFilterChange={(value) => {
            setStatusFilter(value);
            setCurrentPage(1);
          }}
          systemSchools={systemSchools}
          systemCommittees={systemCommittees}
          isLoading={isLoading}
        />
        <RosterBulkActionsBar
          selectedCount={selectedParticipantIds.length}
          isBulkUpdating={bulk.isBulkUpdating}
          isBulkDeleting={bulk.isBulkDeleting}
          canEdit={Boolean(permissions?.canEditParticipants)}
          canDelete={Boolean(permissions?.canDeleteParticipants)}
          statusOptions={ALL_ATTENDANCE_STATUSES_OPTIONS}
          onBulkStatusUpdate={bulk.handleBulkStatusUpdate}
          onConfirmBulkDelete={() => bulk.setIsBulkDeleteConfirmOpen(true)}
          triggerClassName="w-full sm:w-auto"
        />
      </div>

      <ParticipantTable
        participants={displayedParticipants}
        isLoading={isLoading}
        onEditParticipant={handleEditParticipant}
        visibleColumns={DEFAULT_VISIBLE_COLUMNS}
        selectedParticipants={selectedParticipantIds}
        onSelectParticipant={handleSelectParticipant}
        onSelectAll={handleSelectAll}
        isAllSelected={isAllSelected}
        restroomThreshold={restroomThreshold}
      />

      {!isLoading && filteredParticipants.length > 0 && (
        <RosterPaginationBar
          currentPage={effectivePage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filteredParticipants.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      )}

      <ParticipantForm
        isOpen={isFormOpen}
        onOpenChange={setIsFormOpen}
        participantToEdit={participantToEdit}
        schools={systemSchools.filter((s) => s !== 'All Schools')}
        committees={systemCommittees.filter((c) => c !== 'All Committees')}
        onFormSubmitSuccess={fetchData}
      />

      <RosterDeleteConfirmDialog
        open={bulk.isBulkDeleteConfirmOpen}
        onOpenChange={bulk.setIsBulkDeleteConfirmOpen}
        title="Confirm Bulk Deletion"
        description={`Are you sure you want to permanently delete ${selectedParticipantIds.length} selected participant(s)? This action cannot be undone.`}
        confirmLabel="Yes, Delete Selected"
        isDeleting={bulk.isBulkDeleting}
        onConfirm={bulk.handleBulkDelete}
      />
    </div>
  );
}
