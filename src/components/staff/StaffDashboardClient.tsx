'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StaffMemberTable } from '@/components/staff/StaffMemberTable';
import { StaffMemberForm } from '@/components/staff/StaffMemberForm';
import type { StaffMember, StaffVisibleColumns, StaffAttendanceStatus } from '@/types';
import { useDebounce } from '@/hooks/use-debounce';
import { useToast } from '@/hooks/use-toast';
import { ImportStaffCsvDialog } from '@/components/staff/ImportStaffCsvDialog';
import { ExportStaffCsvButton } from '@/components/staff/ExportStaffCsvButton';
import { ExportStaffExcelButton } from '@/components/staff/ExportStaffExcelButton';
import { STAFF_BULK_STATUS_OPTIONS, ALL_STAFF_STATUS_FILTER_OPTIONS } from '@/lib/constants';
import { useConferenceSettings } from '@/hooks/use-conference-settings';
import { useStaffRoster } from '@/hooks/use-live-collection';
import { useLiveData } from '@/hooks/use-live-data';
import { setStaffAttendance, deleteRosterEntries, getSystemStaffTeams } from '@/lib/actions';
import { filterStaffDirectory, safePage } from '@/lib/dashboard-filters';
import {
  RosterAuthGuardView,
  RosterBulkActionsBar,
  RosterDashboardHeader,
  RosterSummaryBar,
  type RosterSummaryMetric,
} from '@/components/roster/RosterDashboardChrome';
import { RosterPaginationBar } from '@/components/roster/RosterPaginationBar';
import { RosterDeleteConfirmDialog } from '@/components/roster/RosterDeleteConfirmDialog';
import { useRosterBulkActions } from '@/components/roster/useRosterBulkActions';
import {
  computeStaffStats,
  filterStaffByQuickStatus,
  pruneSelectedIds,
  type StaffQuickStatusFilter,
} from '@/components/roster/roster-helpers';

const DEFAULT_STAFF_VISIBLE_COLUMNS: StaffVisibleColumns = {
  selection: true,
  avatar: true,
  name: true,
  role: true,
  department: true,
  team: true,
  contactInfo: true,
  status: true,
  actions: true,
};

function buildStaffSummaryMetrics(stats: ReturnType<typeof computeStaffStats>): RosterSummaryMetric[] {
  return [
    { label: 'On Duty', value: stats.onDuty, valueClassName: 'text-green-600 dark:text-green-400' },
    { label: 'Off Duty', value: stats.offDuty, valueClassName: 'text-red-600 dark:text-red-400' },
    { label: 'Others', value: stats.others, valueClassName: 'text-amber-600 dark:text-amber-400' },
  ];
}

interface StaffFiltersBarProps {
  searchTerm: string;
  onSearchTermChange: (value: string) => void;
  quickStatusFilter: StaffQuickStatusFilter;
  onQuickStatusFilterChange: (value: StaffQuickStatusFilter) => void;
  selectedTeamFilter: string;
  onTeamFilterChange: (value: string) => void;
  systemStaffTeams: string[];
  isLoading: boolean;
}

function StaffFiltersBar({
  searchTerm,
  onSearchTermChange,
  quickStatusFilter,
  onQuickStatusFilterChange,
  selectedTeamFilter,
  onTeamFilterChange,
  systemStaffTeams,
  isLoading,
}: StaffFiltersBarProps) {
  return (
    <div className="flex flex-col gap-3">
      <Input
        placeholder="Search by name, role, department, team..."
        value={searchTerm}
        onChange={(e) => onSearchTermChange(e.target.value)}
        className="w-full focus-visible:ring-primary"
        disabled={isLoading}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
        <Select
          value={quickStatusFilter}
          onValueChange={(value) => onQuickStatusFilterChange(value as StaffQuickStatusFilter)}
          disabled={isLoading}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            {ALL_STAFF_STATUS_FILTER_OPTIONS.map((opt) => (
              <SelectItem key={opt.status} value={opt.status}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedTeamFilter} onValueChange={onTeamFilterChange} disabled={isLoading}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Filter by team" />
          </SelectTrigger>
          <SelectContent>
            {systemStaffTeams.map((team) => (
              <SelectItem key={team} value={team}>
                {team}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

export function StaffDashboardClient() {
  const teams = useLiveData(getSystemStaffTeams, 'workspace');
  const systemStaffTeams = ['All Teams', ...(teams.data ?? [])];

  const { toast } = useToast();
  const { loggedInUser: user, permissions, authSessionLoading: isAuthLoading } = useAuth();
  const { currentDay } = useConferenceSettings();

  const [searchTerm, setSearchTerm] = React.useState('');
  const [quickStatusFilter, setQuickStatusFilter] = React.useState<StaffQuickStatusFilter>('All');
  const [selectedTeamFilter, setSelectedTeamFilter] = React.useState<string>('All Teams');

  const [isStaffFormOpen, setIsStaffFormOpen] = React.useState(false);
  const [staffToEdit, setStaffToEdit] = React.useState<StaffMember | null>(null);
  const [rawSelectedIds, setRawSelectedIds] = React.useState<string[]>([]);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);

  const debouncedSearchTerm = useDebounce(searchTerm, 150);
  const live = useStaffRoster(!isAuthLoading && !!user);
  const isLoading = live.loading;
  const fetchData = live.refresh;

  const staffMembers = React.useMemo(
    () => filterStaffDirectory(live.items, debouncedSearchTerm, selectedTeamFilter),
    [live.items, debouncedSearchTerm, selectedTeamFilter]
  );

  const filteredStaffMembers = React.useMemo(
    () => filterStaffByQuickStatus(staffMembers, quickStatusFilter),
    [staffMembers, quickStatusFilter]
  );

  const selectedStaffMemberIds = React.useMemo(
    () => pruneSelectedIds(rawSelectedIds, filteredStaffMembers),
    [rawSelectedIds, filteredStaffMembers]
  );

  const totalPages = Math.max(1, Math.ceil(filteredStaffMembers.length / pageSize));
  const effectivePage = safePage(currentPage, filteredStaffMembers.length, pageSize);

  const displayedStaffMembers = React.useMemo(() => {
    const startIndex = (effectivePage - 1) * pageSize;
    return filteredStaffMembers.slice(startIndex, startIndex + pageSize);
  }, [filteredStaffMembers, effectivePage, pageSize]);

  const staffStats = React.useMemo(() => computeStaffStats(staffMembers), [staffMembers]);

  const selectedIdSet = React.useMemo(
    () => new Set(selectedStaffMemberIds),
    [selectedStaffMemberIds]
  );
  const isAllStaffSelected =
    displayedStaffMembers.length > 0 &&
    displayedStaffMembers.every((s) => selectedIdSet.has(s.id));

  const clearSelection = React.useCallback(() => setRawSelectedIds([]), []);
  const bulk = useRosterBulkActions<StaffAttendanceStatus>({
    selectedIds: selectedStaffMemberIds,
    clearSelection,
    entityLabel: 'staff member(s)',
    onRefresh: fetchData,
    toast,
    updateStatus: (ids, status) =>
      setStaffAttendance(ids, status, 'status', live.items[0]?.day ?? currentDay),
    deleteEntries: (ids) => deleteRosterEntries('staff_members', ids),
  });

  const handleAddStaffMember = () => {
    setStaffToEdit(null);
    setIsStaffFormOpen(true);
  };

  const handleEditStaffMember = (staffMember: StaffMember) => {
    setStaffToEdit(staffMember);
    setIsStaffFormOpen(true);
  };

  const handleSelectStaffMember = (staffMemberId: string, isSelected: boolean) => {
    setRawSelectedIds((prev) =>
      isSelected ? [...prev, staffMemberId] : prev.filter((id) => id !== staffMemberId)
    );
  };

  const handleSelectAllStaff = (isSelected: boolean) => {
    setRawSelectedIds(isSelected ? displayedStaffMembers.map((s) => s.id) : []);
  };

  if (isAuthLoading || !user) {
    return <RosterAuthGuardView isLoading={isAuthLoading} redirectPath="/staff" />;
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6 pb-4">
      <RosterDashboardHeader
        title="Staff Management"
        description="Manage staff members, their roles, teams, and status."
        actionsMenuContent={
          <div className="flex flex-col gap-2">
            <ImportStaffCsvDialog onImportSuccess={fetchData} />
            <ExportStaffExcelButton staffMembers={staffMembers} />
            <ExportStaffCsvButton staffMembers={staffMembers} />
            <Button
              onClick={handleAddStaffMember}
              disabled={!permissions?.canCreateStaff}
              className="w-full"
            >
              <PlusCircle className="mr-2 h-4 w-4" /> Add Staff Member
            </Button>
          </div>
        }
      />

      <div className="p-3 sm:p-4 border rounded-lg shadow-sm bg-card space-y-3 sm:space-y-4">
        <RosterSummaryBar
          currentDay={currentDay}
          summaryTitle="Staff Status"
          metrics={buildStaffSummaryMetrics(staffStats)}
        />
        <StaffFiltersBar
          searchTerm={searchTerm}
          onSearchTermChange={(value) => {
            setSearchTerm(value);
            setCurrentPage(1);
          }}
          quickStatusFilter={quickStatusFilter}
          onQuickStatusFilterChange={(value) => {
            setQuickStatusFilter(value);
            setCurrentPage(1);
          }}
          selectedTeamFilter={selectedTeamFilter}
          onTeamFilterChange={(value) => {
            setSelectedTeamFilter(value);
            setCurrentPage(1);
          }}
          systemStaffTeams={systemStaffTeams}
          isLoading={isLoading}
        />
        <RosterBulkActionsBar
          selectedCount={selectedStaffMemberIds.length}
          isBulkUpdating={bulk.isBulkUpdating}
          isBulkDeleting={bulk.isBulkDeleting}
          canEdit={Boolean(permissions?.canEditStaff)}
          canDelete={Boolean(permissions?.canDeleteStaff)}
          statusOptions={STAFF_BULK_STATUS_OPTIONS}
          onBulkStatusUpdate={bulk.handleBulkStatusUpdate}
          onConfirmBulkDelete={() => bulk.setIsBulkDeleteConfirmOpen(true)}
        />
      </div>

      <StaffMemberTable
        staffMembers={displayedStaffMembers}
        isLoading={isLoading}
        onEditStaffMember={handleEditStaffMember}
        visibleColumns={DEFAULT_STAFF_VISIBLE_COLUMNS}
        selectedStaffMembers={selectedStaffMemberIds}
        onSelectStaffMember={handleSelectStaffMember}
        onSelectAll={handleSelectAllStaff}
        isAllSelected={isAllStaffSelected}
      />

      {!isLoading && filteredStaffMembers.length > 0 && (
        <RosterPaginationBar
          currentPage={effectivePage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filteredStaffMembers.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      )}

      <StaffMemberForm
        isOpen={isStaffFormOpen}
        onOpenChange={setIsStaffFormOpen}
        staffMemberToEdit={staffToEdit}
        onFormSubmitSuccess={fetchData}
        staffTeams={systemStaffTeams.filter((t) => t !== 'All Teams')}
      />

      <RosterDeleteConfirmDialog
        open={bulk.isBulkDeleteConfirmOpen}
        onOpenChange={bulk.setIsBulkDeleteConfirmOpen}
        title="Confirm Bulk Deletion"
        description={`Are you sure you want to permanently delete ${selectedStaffMemberIds.length} selected staff member(s)? This action cannot be undone.`}
        confirmLabel="Yes, Delete Selected"
        isDeleting={bulk.isBulkDeleting}
        onConfirm={bulk.handleBulkDelete}
      />
    </div>
  );
}
