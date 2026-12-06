'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/use-auth';
import {
  PlusCircle, Layers, Trash2, Loader2, Users as UsersIcon,
  Calendar, Filter, ChevronLeft, ChevronRight, ChevronsLeft,
  ChevronsRight, Bell, BellOff, Timer, Search, UserCheck, UserX, Coffee, RefreshCw, Download, X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadingSkeleton } from '@/components/participants/LoadingSkeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ParticipantTable } from '@/components/participants/ParticipantTable';
import { ParticipantForm } from '@/components/participants/ParticipantForm';
import { ImportCsvDialog } from '@/components/participants/ImportCsvDialog';
import { ExportCsvButton } from '@/components/participants/ExportCsvButton';
import { ExportExcelButton } from '@/components/participants/ExportExcelButton';
import { RestroomTimer } from '@/components/participants/RestroomTimer';
import type { Participant, VisibleColumns, AttendanceStatus } from '@/types';
import { isEffectivelyAbsent } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import { deliverDeviceAlert, useDeviceAlertPreference } from '@/hooks/use-device-alerts';
import { useToast } from '@/hooks/use-toast';
import { ALL_ATTENDANCE_STATUSES_OPTIONS } from '@/lib/constants';
import { PageHeader, MetricGrid, LiveStatus, Pagination } from '@/components/dashboard/Workspace';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useConferenceSettings } from '@/hooks/use-conference-settings';
import { useParticipantRoster } from '@/hooks/use-live-collection';
import { useLiveData } from '@/hooks/use-live-data';
import { setParticipantAttendance, deleteRosterEntries, getSystemSchools, getSystemCommittees } from '@/lib/actions';
import { filterParticipantDirectory, safePage } from '@/lib/dashboard-filters';


type StatusFilterValue = 'All' | 'Present' | 'Absent' | 'Others';

export function ParticipantDashboardClient() {
  const schools = useLiveData(getSystemSchools, 'workspace');
  const committees = useLiveData(getSystemCommittees, 'workspace');
  const systemSchools = ['All Schools', ...(schools.data ?? [])];
  const systemCommittees = ['All Committees', ...(committees.data ?? [])];

  const router = useRouter();
  const { toast } = useToast();
  const { loggedInUser: user, userAppRole, adminUser, permissions, authSessionLoading: isAuthLoading } = useAuth();
  const canReceiveAlerts = userAppRole === 'owner' || (userAppRole === 'admin' && permissions?.canReceiveNotifications === true);
  const restroomAlertsEnabled = canReceiveAlerts && adminUser?.notificationPreferences?.restroomAlerts !== false;
  const deviceAlerts = useDeviceAlertPreference(user?.id ?? '', canReceiveAlerts);
  const deviceStatus = { on: 'On', off: 'Off', blocked: 'Browser blocked', unavailable: 'Unavailable' }[deviceAlerts.status];



  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedSchool, setSelectedSchool] = React.useState('All Schools');
  const [selectedCommittee, setSelectedCommittee] = React.useState('All Committees');
  const [statusFilter, setStatusFilter] = React.useState<StatusFilterValue>('All');
  const [dayFilter, setDayFilter] = React.useState<'All' | 'Day 1' | 'Day 2' | 'Both Days'>('All');
  const { currentDay, restroomThreshold } = useConferenceSettings();

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [participantToEdit, setParticipantToEdit] = React.useState<Participant | null>(null);

  const debouncedSearchTerm = useDebounce(searchTerm, 150);
  const live = useParticipantRoster(!isAuthLoading && !!user);
  const isLoading = live.loading;
  const participants = React.useMemo(() => filterParticipantDirectory(live.items, debouncedSearchTerm, selectedSchool, selectedCommittee), [live.items, debouncedSearchTerm, selectedSchool, selectedCommittee]);
  const fetchData = live.refresh;

  const [visibleColumns, setVisibleColumns] = React.useState<VisibleColumns>({
    selection: true, avatar: true, name: true, school: true,
    committee: true, country: true, status: true, actions: true,
  });

  const [selectedParticipantIds, setSelectedParticipantIds] = React.useState<string[]>([]);
  const [isBulkUpdating, setIsBulkUpdating] = React.useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = React.useState(false);
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = React.useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(10);


  // For tracking status changes for notifications
  const prevStatusesRef = React.useRef<Record<string, AttendanceStatus>>({});

  React.useEffect(() => {
    if (!isAuthLoading && !user) {
      router.push('/auth/login?redirect=/');
    }
  }, [isAuthLoading, user, router]);

  React.useEffect(() => {
    if (isLoading) return;
    const previous = prevStatusesRef.current;
    live.items.forEach(participant => {
      if (restroomAlertsEnabled && previous[participant.id] && previous[participant.id] !== 'Restroom Break' && participant.status === 'Restroom Break') {
        toast({ title: 'Restroom break started', description: participant.name + ' is now on a restroom break.' });
        if (user?.id) void deliverDeviceAlert(user.id, 'Restroom break started', 'Open HARMUN to review attendance.').catch(() => {
          window.dispatchEvent(new CustomEvent('harmun-diagnostic', { detail: 'Desktop notifications' }));
        });
      }
    });
    prevStatusesRef.current = Object.fromEntries(live.items.map(p => [p.id, p.status]));
  }, [live.items, isLoading, restroomAlertsEnabled, toast, user?.id]);

  // Client-side day + effective status filtering (Stepped Out = Absent, anything else = Present)
  const filteredParticipants = React.useMemo(() => {
    let list = participants;
    if (dayFilter === 'Day 1') list = list.filter(p => Boolean(p.dayAttendance?.day1));
    else if (dayFilter === 'Day 2') list = list.filter(p => Boolean(p.dayAttendance?.day2));
    else if (dayFilter === 'Both Days') list = list.filter(p => Boolean(p.dayAttendance?.day1) && Boolean(p.dayAttendance?.day2));

    if (statusFilter === 'Present') {
      // Present group: Present or Present On Account, and not Absent/Stepped Out
      list = list.filter(p =>
        !isEffectivelyAbsent(p.status) &&
        (p.status === 'Present' || p.status === 'Present On Account')
      );
    } else if (statusFilter === 'Absent') {
      // Absent group: Absent or Stepped Out
      list = list.filter(p => isEffectivelyAbsent(p.status));
    } else if (statusFilter === 'Others') {
      // Others group: In Break, Restroom Break, Technical Issue
      list = list.filter(p =>
        p.status === 'In Break' ||
        p.status === 'Restroom Break' ||
        p.status === 'Technical Issue'
      );
    }
    return list;
  }, [participants, dayFilter, statusFilter]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredParticipants.length / pageSize));
  React.useEffect(() => { setCurrentPage(page => safePage(page, filteredParticipants.length, pageSize)); }, [filteredParticipants.length, pageSize]);
  React.useEffect(() => { setSelectedParticipantIds(ids => ids.filter(id => filteredParticipants.some(p => p.id === id))); }, [filteredParticipants]);

  const displayedParticipants = React.useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredParticipants.slice(startIndex, endIndex);
  }, [filteredParticipants, currentPage, pageSize]);

  // Reset to page 1 when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchTerm, selectedSchool, selectedCommittee, statusFilter, dayFilter, pageSize]);

  // Calculate attendance stats: Present / Absent / Others based on current status only
  const attendanceStats = React.useMemo(() => {
    const total = participants.length;
    const isOthersStatus = (status: AttendanceStatus) =>
      status === 'In Break' || status === 'Restroom Break' || status === 'Technical Issue';

    const currentDayPresent = participants.filter(
      p =>
        !isEffectivelyAbsent(p.status) &&
        (p.status === 'Present' || p.status === 'Present On Account')
    ).length;

    const currentDayAbsent = participants.filter(p => isEffectivelyAbsent(p.status)).length;

    const currentDayOthers = participants.filter(p => isOthersStatus(p.status)).length;

    return {
      total,
      currentDayPresent,
      currentDayAbsent,
      currentDayOthers,
    };
  }, [participants]);

  const handleAddParticipant = React.useCallback(() => {
    setParticipantToEdit(null);
    setIsFormOpen(true);
  }, []);

  const handleEditParticipant = React.useCallback((participant: Participant) => {
    setParticipantToEdit(participant);
    setIsFormOpen(true);
  }, []);

  const handleSelectParticipant = React.useCallback((participantId: string, isSelected: boolean) => {
    setSelectedParticipantIds(prev => isSelected ? [...prev, participantId] : prev.filter(id => id !== participantId));
  }, []);

  const handleSelectAll = React.useCallback((isSelected: boolean) => {
    setSelectedParticipantIds(isSelected ? displayedParticipants.map(p => p.id) : []);
  }, [displayedParticipants]);

  const isAllSelected = displayedParticipants.length > 0 && displayedParticipants.every(p => selectedParticipantIds.includes(p.id));

  const handleBulkStatusUpdate = async (status: AttendanceStatus) => {
    if (selectedParticipantIds.length === 0) return;
    setIsBulkUpdating(true);
    try {
      await setParticipantAttendance(selectedParticipantIds, status, 'status', live.items[0]?.day ?? currentDay);
      fetchData();
      toast({ title: "Bulk Update Successful", description: `${selectedParticipantIds.length} participant(s) updated to ${status}.` });
      fetchData();
    } catch (error: any) {
      console.error("Bulk update failed:", error);
      toast({ title: "Bulk Update Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsBulkUpdating(false);
      setSelectedParticipantIds([]);
    }
  };

  const confirmBulkDelete = () => {
    if (selectedParticipantIds.length === 0) return;
    setIsBulkDeleteConfirmOpen(true);
  };

  const handleBulkDelete = async () => {
    if (selectedParticipantIds.length === 0) return;
    setIsBulkDeleting(true);
    try {
      await deleteRosterEntries('participants', selectedParticipantIds);
      fetchData();
      toast({ title: "Bulk Delete Successful", description: `${selectedParticipantIds.length} participant(s) deleted.` });
      fetchData();
      setSelectedParticipantIds([]);
    } catch (error: any) {
      console.error("Bulk delete failed:", error);
      toast({ title: "Bulk Delete Failed", description: error.message, variant: "destructive" });
    } finally {
      setIsBulkDeleting(false);
      setIsBulkDeleteConfirmOpen(false);
    }
  };

  if (isAuthLoading || !user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground">Verifying authentication...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-6 pb-4">
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Attendance Dashboard</h1>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-100 dark:bg-green-900/30 border border-green-300 dark:border-green-700">
            <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-xs font-medium text-green-700 dark:text-green-300">Auto-refresh</span>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full sm:w-auto">
                <Layers className="mr-2 h-4 w-4" /> Actions
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-72 p-2">
              {canReceiveAlerts && <>
                <DropdownMenuItem className="min-h-11 cursor-pointer gap-2"
                  disabled={deviceAlerts.pending || (deviceAlerts.status !== 'on' && deviceAlerts.status !== 'off')}
                  onSelect={() => {
                    void deviceAlerts.toggle().then(message => {
                      if (message) toast({ title: 'Device alerts', description: message });
                    });
                  }}>
                  {deviceAlerts.status === 'on' ? <BellOff className="size-4" aria-hidden="true" /> : <Bell className="size-4" aria-hidden="true" />}
                  <span className="flex-1">{deviceAlerts.status === 'on' ? 'Turn off device alerts' : 'Enable device alerts'}</span>
                  <span className="text-xs text-muted-foreground">{deviceStatus}</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>}
              <div className="flex flex-col gap-2">
                <ImportCsvDialog onImportSuccess={fetchData} />
                <ExportExcelButton
                  participants={participants}
                  currentFilters={{
                    school: selectedSchool,
                    committee: selectedCommittee,
                    status: statusFilter === 'All' ? undefined : statusFilter,
                    day: dayFilter,
                  }}
                />
                <ExportCsvButton participants={filteredParticipants} />
                <Button onClick={handleAddParticipant} disabled={!permissions?.canEditParticipants} className="w-full">
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Participant
                </Button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Current Day Indicator and Advanced Filters */}
      <div className="p-3 sm:p-4 border rounded-lg shadow-sm bg-card space-y-3 sm:space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-orange-500 flex-shrink-0" />
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
              <span className="text-xs sm:text-sm font-medium text-muted-foreground">Conference Day:</span>
              <span className="text-lg sm:text-xl font-bold text-foreground">
                {currentDay === 'day1' ? 'Day 1' : 'Day 2'}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-4">
            <div>
              <div className="text-xs sm:text-sm text-muted-foreground mb-1">Today's Status</div>
              <div className="flex gap-3 sm:gap-4">
                <div>
                  <span className="text-xs text-muted-foreground">Present:</span>
                  <span className="ml-1 text-sm font-bold text-green-600 dark:text-green-400">
                    {attendanceStats.currentDayPresent}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Absent:</span>
                  <span className="ml-1 text-sm font-bold text-red-600 dark:text-red-400">
                    {attendanceStats.currentDayAbsent}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground">Others:</span>
                  <span className="ml-1 text-sm font-bold text-amber-600 dark:text-amber-400">
                    {attendanceStats.currentDayOthers}
                  </span>
                </div>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground border-l pl-4">
              <Filter className="h-4 w-4" />
              <span>Filters</span>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <Input
            placeholder="Search by name, school, committee..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full focus-visible:ring-primary"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
            <Select value={selectedSchool} onValueChange={setSelectedSchool} disabled={isLoading}>
              <SelectTrigger className="w-full"><SelectValue placeholder="All Schools" /></SelectTrigger>
              <SelectContent>{systemSchools.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={selectedCommittee} onValueChange={setSelectedCommittee} disabled={isLoading}>
              <SelectTrigger className="w-full"><SelectValue placeholder="All Committees" /></SelectTrigger>
              <SelectContent>{systemCommittees.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Select
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val as StatusFilterValue)}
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

        {selectedParticipantIds.length > 0 && (
          <div className="border-t pt-3 sm:pt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
            <span className="text-sm font-semibold text-muted-foreground">{selectedParticipantIds.length} selected</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" disabled={isBulkUpdating || isBulkDeleting || (!permissions?.canEditParticipants && !permissions?.canDeleteParticipants)} className="w-full sm:w-auto">
                  <Layers className="mr-2 h-4 w-4" />
                  Bulk Actions
                  {(isBulkUpdating || isBulkDeleting) && <Loader2 className="ml-2 h-4 w-4 animate-spin" />}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuLabel>Set status for selected to:</DropdownMenuLabel>
                {ALL_ATTENDANCE_STATUSES_OPTIONS.map(opt => (
                  <DropdownMenuItem key={opt.status} onClick={() => handleBulkStatusUpdate(opt.status)} disabled={isBulkUpdating || !permissions?.canEditParticipants}>
                    <opt.icon className="mr-2 h-4 w-4" />{opt.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={confirmBulkDelete} disabled={isBulkDeleting || !permissions?.canDeleteParticipants} className="text-destructive focus:bg-destructive/10 focus:text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />Delete Selected
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      <ParticipantTable
        participants={displayedParticipants}
        isLoading={isLoading}
        onEditParticipant={handleEditParticipant}
        visibleColumns={visibleColumns}
        selectedParticipants={selectedParticipantIds}
        onSelectParticipant={handleSelectParticipant}
        onSelectAll={handleSelectAll}
        isAllSelected={isAllSelected}
        restroomThreshold={restroomThreshold}
      />

      {/* Pagination Controls */}
      {!isLoading && filteredParticipants.length > 0 && (
        <div className="flex flex-col md:flex-row md:flex-wrap items-center justify-between gap-4 px-2 py-4 border-t bg-muted/20 rounded-xl">
          <div className="flex items-center gap-2 order-2 sm:order-1">
            <span className="text-xs sm:text-sm text-muted-foreground font-medium">
              Showing <span className="text-foreground font-bold">{((currentPage - 1) * pageSize) + 1}</span> to <span className="text-foreground font-bold">{Math.min(currentPage * pageSize, filteredParticipants.length)}</span> of <span className="text-foreground font-bold">{filteredParticipants.length}</span>
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 order-1 sm:order-2 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider hidden xs:inline">Lines:</span>
              <Select value={pageSize.toString()} onValueChange={(val) => setPageSize(Number(val))}>
                <SelectTrigger className="w-[70px] min-h-8 text-xs font-bold border-2">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[5, 10, 25, 50, 100].map(v => <SelectItem key={v} value={v.toString()}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-1 bg-background border-2 rounded-xl p-0.5 shadow-sm">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg"
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                title="First Page"
              >
                <ChevronsLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                title="Previous Page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="px-3 flex items-center gap-1 font-mono text-xs font-black bg-muted/50 h-8 rounded-md border shadow-inner">
                <span className="text-primary">{currentPage}</span>
                <span className="text-muted-foreground">/</span>
                <span>{totalPages}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                title="Next Page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-lg"
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                title="Last Page"
              >
                <ChevronsRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}

      <ParticipantForm
        isOpen={isFormOpen}
        onOpenChange={setIsFormOpen}
        participantToEdit={participantToEdit}
        schools={systemSchools.filter(s => s !== 'All Schools')}
        committees={systemCommittees.filter(c => c !== 'All Committees')}
        onFormSubmitSuccess={fetchData}
      />

      <AlertDialog open={isBulkDeleteConfirmOpen} onOpenChange={setIsBulkDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Bulk Deletion</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete {selectedParticipantIds.length} selected participant(s)? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBulkDelete} disabled={isBulkDeleting} className="bg-destructive hover:bg-destructive/90">
              {isBulkDeleting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Deleting...</> : 'Yes, Delete Selected'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
