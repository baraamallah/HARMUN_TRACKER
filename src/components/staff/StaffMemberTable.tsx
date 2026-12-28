'use client';

import * as React from 'react';
import Link from 'next/link';
import type { StaffMember, StaffVisibleColumns } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { StaffMemberStatusBadge } from './StaffMemberStatusBadge';
import { StaffMemberActions } from './StaffMemberActions';
import { Users2 } from 'lucide-react';
import {
  RosterCell,
  RosterEmptyState,
  RosterHeadCell,
  RosterTableSkeleton,
  SortableColumnHeader,
  type RosterSkeletonColumn,
} from '@/components/roster/RosterTablePrimitives';
import { fallbackText, sortRosterItems } from '@/components/roster/roster-helpers';

interface StaffMemberTableProps {
  staffMembers: StaffMember[];
  isLoading: boolean;
  onEditStaffMember: (staffMember: StaffMember) => void;
  visibleColumns: StaffVisibleColumns;
  selectedStaffMembers: string[];
  onSelectStaffMember: (staffMemberId: string, isSelected: boolean) => void;
  onSelectAll: (isSelected: boolean) => void;
  isAllSelected: boolean;
}

type SortKey = keyof Pick<StaffMember, 'name' | 'role' | 'department' | 'team' | 'status'>;
type SortOrder = 'asc' | 'desc';

interface StaffSkeletonColumn extends RosterSkeletonColumn {
  key: keyof StaffVisibleColumns;
}

const STAFF_SKELETON_COLUMNS: readonly StaffSkeletonColumn[] = [
  { key: 'selection', headClassName: 'w-[50px] pl-4', cellClassName: 'pl-4', headSkeletonClass: 'h-5 w-5', cellSkeletonClass: 'h-5 w-5' },
  { key: 'avatar', headClassName: 'w-[70px]', headSkeletonClass: 'h-5 w-12', cellSkeletonClass: 'h-10 w-10 rounded-full' },
  { key: 'name', headSkeletonClass: 'h-5 w-32', cellSkeletonClass: 'h-5 w-40' },
  { key: 'role', headSkeletonClass: 'h-5 w-28', cellSkeletonClass: 'h-5 w-32' },
  { key: 'department', headClassName: 'hidden md:table-cell', cellClassName: 'hidden md:table-cell', headSkeletonClass: 'h-5 w-24', cellSkeletonClass: 'h-5 w-28' },
  { key: 'team', headClassName: 'hidden lg:table-cell', cellClassName: 'hidden lg:table-cell', headSkeletonClass: 'h-5 w-24', cellSkeletonClass: 'h-5 w-28' },
  { key: 'contactInfo', headClassName: 'hidden lg:table-cell', cellClassName: 'hidden lg:table-cell', headSkeletonClass: 'h-5 w-24', cellSkeletonClass: 'h-5 w-28' },
  { key: 'status', headSkeletonClass: 'h-5 w-24', cellSkeletonClass: 'h-6 w-28 rounded-full' },
  { key: 'actions', headClassName: 'text-right w-[80px]', cellClassName: 'text-right', headSkeletonClass: 'h-5 w-10 ml-auto', cellSkeletonClass: 'h-8 w-8 ml-auto rounded-md' },
];

function getStaffMobileSubtitle(staff: StaffMember): string {
  return staff.team || staff.department || 'Unassigned';
}

const StaffMemberRow = React.memo(({
  staff,
  visibleColumns,
  isSelected,
  onSelectStaffMember,
  onEditStaffMember,
}: {
  staff: StaffMember;
  visibleColumns: StaffVisibleColumns;
  isSelected: boolean;
  onSelectStaffMember: (id: string, checked: boolean) => void;
  onEditStaffMember: (member: StaffMember) => void;
}) => {
  return (
    <TableRow
      className="hover:bg-muted/30 transition-colors"
      data-state={isSelected ? 'selected' : undefined}
    >
      <RosterCell visible={visibleColumns.selection} className="pl-4">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelectStaffMember(staff.id, Boolean(checked))}
          aria-label={`Select staff member ${staff.name}`}
        />
      </RosterCell>
      <RosterCell visible={visibleColumns.avatar} className="pl-2 pr-2 md:pl-6">
        <Link href={`/staff/${staff.id}`} aria-label={`View profile of ${staff.name}`}>
          <Avatar className="h-10 w-10 border hover:ring-2 hover:ring-primary transition-shadow">
            <AvatarImage src={staff.imageUrl} alt={staff.name} data-ai-hint="person avatar" />
            <AvatarFallback>{staff.name.substring(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Link>
      </RosterCell>
      <RosterCell visible={visibleColumns.name} className="font-medium text-foreground">
        <Link href={`/staff/${staff.id}`} className="hover:underline text-primary">
          {staff.name}
        </Link>
        <span className="mt-1 block text-xs font-normal text-muted-foreground md:hidden">
          {getStaffMobileSubtitle(staff)}
        </span>
      </RosterCell>
      <RosterCell visible={visibleColumns.role} className="text-muted-foreground text-sm">
        {staff.role}
      </RosterCell>
      <RosterCell visible={visibleColumns.department} className="hidden md:table-cell text-muted-foreground text-sm">
        {fallbackText(staff.department)}
      </RosterCell>
      <RosterCell visible={visibleColumns.team} className="hidden lg:table-cell text-muted-foreground text-sm">
        {fallbackText(staff.team)}
      </RosterCell>
      <RosterCell visible={visibleColumns.contactInfo} className="hidden lg:table-cell text-muted-foreground text-xs">
        {fallbackText(staff.contactInfo)}
      </RosterCell>
      <RosterCell visible={visibleColumns.status}>
        <StaffMemberStatusBadge status={staff.status} />
      </RosterCell>
      <RosterCell visible={visibleColumns.actions} className="text-right pr-4 md:pr-6">
        <StaffMemberActions staffMember={staff} onEdit={onEditStaffMember} />
      </RosterCell>
    </TableRow>
  );
});

StaffMemberRow.displayName = 'StaffMemberRow';

export function StaffMemberTable({
  staffMembers,
  isLoading,
  onEditStaffMember,
  visibleColumns,
  selectedStaffMembers,
  onSelectStaffMember,
  onSelectAll,
  isAllSelected,
}: StaffMemberTableProps) {
  const [sortKey, setSortKey] = React.useState<SortKey>('name');
  const [sortOrder, setSortOrder] = React.useState<SortOrder>('asc');

  const sortedStaffMembers = React.useMemo(
    () => sortRosterItems(staffMembers, sortKey, sortOrder),
    [staffMembers, sortKey, sortOrder]
  );

  const selectedIdSet = React.useMemo(
    () => new Set(selectedStaffMembers),
    [selectedStaffMembers]
  );

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
  };

  if (isLoading) {
    const visibleSkeletonCols = STAFF_SKELETON_COLUMNS.filter((col) => visibleColumns[col.key]);
    return <RosterTableSkeleton columns={visibleSkeletonCols} rowKeyPrefix="skel-staff-row" />;
  }

  if (staffMembers.length === 0) {
    return (
      <RosterEmptyState
        icon={Users2}
        iconHint="no staff group"
        title="No Staff Members Found"
        description="Try adjusting your search filters or add new staff members to the list."
      />
    );
  }

  return (
    <div className="animate-content-fade rounded-lg border shadow-sm overflow-x-auto bg-card">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <RosterHeadCell visible={visibleColumns.selection} className="w-[50px] pl-4">
              <Checkbox
                checked={isAllSelected && sortedStaffMembers.length > 0}
                onCheckedChange={(checked) => onSelectAll(Boolean(checked))}
                aria-label="Select all staff members"
                disabled={sortedStaffMembers.length === 0}
              />
            </RosterHeadCell>
            <RosterHeadCell visible={visibleColumns.avatar} className="whitespace-nowrap pl-2 pr-2 md:pl-6 w-[76px] md:w-[88px]">
              Avatar
            </RosterHeadCell>
            <SortableColumnHeader
              visible={visibleColumns.name}
              label="Name"
              className="min-w-[150px]"
              isActive={sortKey === 'name'}
              sortOrder={sortOrder}
              onSort={() => handleSort('name')}
            />
            <SortableColumnHeader
              visible={visibleColumns.role}
              label="Role"
              className="min-w-[120px]"
              isActive={sortKey === 'role'}
              sortOrder={sortOrder}
              onSort={() => handleSort('role')}
            />
            <SortableColumnHeader
              visible={visibleColumns.department}
              label="Department"
              className="hidden md:table-cell min-w-[120px]"
              isActive={sortKey === 'department'}
              sortOrder={sortOrder}
              onSort={() => handleSort('department')}
            />
            <SortableColumnHeader
              visible={visibleColumns.team}
              label="Team"
              className="hidden lg:table-cell min-w-[120px]"
              isActive={sortKey === 'team'}
              sortOrder={sortOrder}
              onSort={() => handleSort('team')}
            />
            <RosterHeadCell visible={visibleColumns.contactInfo} className="hidden lg:table-cell min-w-[150px]">
              Contact
            </RosterHeadCell>
            <SortableColumnHeader
              visible={visibleColumns.status}
              label="Status"
              className="min-w-[120px]"
              isActive={sortKey === 'status'}
              sortOrder={sortOrder}
              onSort={() => handleSort('status')}
            />
            <RosterHeadCell visible={visibleColumns.actions} className="text-right w-[80px] pr-4 md:pr-6">
              Actions
            </RosterHeadCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedStaffMembers.map((staff) => (
            <StaffMemberRow
              key={staff.id}
              staff={staff}
              visibleColumns={visibleColumns}
              isSelected={selectedIdSet.has(staff.id)}
              onSelectStaffMember={onSelectStaffMember}
              onEditStaffMember={onEditStaffMember}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
