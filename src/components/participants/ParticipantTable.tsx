'use client';

import * as React from 'react';
import Link from 'next/link';
import type { Participant, VisibleColumns } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { AttendanceStatusBadge } from './AttendanceStatusBadge';
import { ParticipantActions } from './ParticipantActions';
import { Users } from 'lucide-react';
import {
  RosterCell,
  RosterEmptyState,
  RosterHeadCell,
  RosterTableSkeleton,
  SortableColumnHeader,
  type RosterSkeletonColumn,
} from '@/components/roster/RosterTablePrimitives';
import { fallbackText, sortRosterItems } from '@/components/roster/roster-helpers';

interface ParticipantTableProps {
  participants: Participant[];
  isLoading: boolean;
  onEditParticipant: (participant: Participant) => void;
  visibleColumns: VisibleColumns;
  selectedParticipants: string[];
  onSelectParticipant: (participantId: string, isSelected: boolean) => void;
  onSelectAll: (isSelected: boolean) => void;
  isAllSelected: boolean;
  restroomThreshold?: number;
}

type SortKey = keyof Pick<Participant, 'name' | 'school' | 'committee' | 'country' | 'status'>;
type SortOrder = 'asc' | 'desc';

interface ParticipantSkeletonColumn extends RosterSkeletonColumn {
  key: keyof VisibleColumns;
}

const PARTICIPANT_SKELETON_COLUMNS: readonly ParticipantSkeletonColumn[] = [
  { key: 'selection', headClassName: 'w-[50px] pl-4', cellClassName: 'pl-4', headSkeletonClass: 'h-5 w-5', cellSkeletonClass: 'h-5 w-5' },
  { key: 'avatar', headClassName: 'w-[70px]', headSkeletonClass: 'h-5 w-12', cellSkeletonClass: 'h-10 w-10 rounded-full' },
  { key: 'name', headSkeletonClass: 'h-5 w-32', cellSkeletonClass: 'h-5 w-40' },
  { key: 'school', headClassName: 'hidden md:table-cell', cellClassName: 'hidden md:table-cell', headSkeletonClass: 'h-5 w-28', cellSkeletonClass: 'h-5 w-32' },
  { key: 'committee', headClassName: 'hidden lg:table-cell', cellClassName: 'hidden lg:table-cell', headSkeletonClass: 'h-5 w-24', cellSkeletonClass: 'h-5 w-28' },
  { key: 'country', headClassName: 'hidden md:table-cell', cellClassName: 'hidden md:table-cell', headSkeletonClass: 'h-5 w-24', cellSkeletonClass: 'h-5 w-24' },
  { key: 'status', headSkeletonClass: 'h-5 w-24', cellSkeletonClass: 'h-6 w-28 rounded-full' },
  { key: 'actions', headClassName: 'text-right w-[80px]', cellClassName: 'text-right', headSkeletonClass: 'h-5 w-10 ml-auto', cellSkeletonClass: 'h-8 w-8 ml-auto rounded-md' },
];

const ParticipantRow = React.memo(({
  participant,
  visibleColumns,
  isSelected,
  onSelectParticipant,
  onEditParticipant,
  restroomThreshold,
}: {
  participant: Participant;
  visibleColumns: VisibleColumns;
  isSelected: boolean;
  onSelectParticipant: (id: string, checked: boolean) => void;
  onEditParticipant: (p: Participant) => void;
  restroomThreshold?: number;
}) => {
  return (
    <TableRow
      className="hover:bg-muted/30 transition-colors"
      data-state={isSelected ? 'selected' : undefined}
    >
      <RosterCell visible={visibleColumns.selection} className="pl-4">
        <Checkbox
          checked={isSelected}
          onCheckedChange={(checked) => onSelectParticipant(participant.id, Boolean(checked))}
          aria-label={`Select participant ${participant.name}`}
        />
      </RosterCell>
      <RosterCell visible={visibleColumns.avatar} className="pl-2 pr-2 md:pl-6">
        <Link
          href={`/participants/${participant.id}`}
          aria-label={`View profile of ${participant.name}`}
        >
          <Avatar className="h-10 w-10 border hover:ring-2 hover:ring-primary transition-shadow">
            <AvatarImage src={participant.imageUrl} alt={participant.name} data-ai-hint="person avatar" />
            <AvatarFallback>{participant.name.substring(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Link>
      </RosterCell>
      <RosterCell visible={visibleColumns.name} className="font-medium text-foreground">
        <Link href={`/participants/${participant.id}`} className="hover:underline text-primary">
          {participant.name}
        </Link>
        <span className="mt-1 block text-xs font-normal text-muted-foreground md:hidden">
          {participant.school} / {participant.committee}
        </span>
      </RosterCell>
      <RosterCell visible={visibleColumns.school} className="hidden md:table-cell text-muted-foreground">
        {participant.school}
      </RosterCell>
      <RosterCell visible={visibleColumns.committee} className="hidden lg:table-cell text-muted-foreground">
        {participant.committee}
      </RosterCell>
      <RosterCell visible={visibleColumns.country} className="hidden md:table-cell text-muted-foreground">
        {fallbackText(participant.country)}
      </RosterCell>
      <RosterCell visible={visibleColumns.status}>
        <AttendanceStatusBadge
          status={participant.status}
          restroomBreakStartTime={participant.restroomBreakStartTime}
          restroomThreshold={restroomThreshold}
        />
      </RosterCell>
      <RosterCell visible={visibleColumns.actions} className="text-right pr-4 md:pr-6">
        <ParticipantActions participant={participant} onEdit={onEditParticipant} />
      </RosterCell>
    </TableRow>
  );
});

ParticipantRow.displayName = 'ParticipantRow';

export const ParticipantTable = React.memo(({
  participants,
  isLoading,
  onEditParticipant,
  visibleColumns,
  selectedParticipants,
  onSelectParticipant,
  onSelectAll,
  isAllSelected,
  restroomThreshold = 10,
}: ParticipantTableProps) => {
  const [sortKey, setSortKey] = React.useState<SortKey>('name');
  const [sortOrder, setSortOrder] = React.useState<SortOrder>('asc');

  const sortedParticipants = React.useMemo(
    () => sortRosterItems(participants, sortKey, sortOrder),
    [participants, sortKey, sortOrder]
  );

  const selectedIdSet = React.useMemo(
    () => new Set(selectedParticipants),
    [selectedParticipants]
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
    const visibleSkeletonCols = PARTICIPANT_SKELETON_COLUMNS.filter((col) => visibleColumns[col.key]);
    return <RosterTableSkeleton columns={visibleSkeletonCols} rowKeyPrefix="skel-row" />;
  }

  if (participants.length === 0) {
    return (
      <RosterEmptyState
        icon={Users}
        iconHint="no users group"
        title="No Participants Found"
        description="Try adjusting your search filters or add new participants to the list."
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
                checked={isAllSelected && sortedParticipants.length > 0}
                onCheckedChange={(checked) => onSelectAll(Boolean(checked))}
                aria-label="Select all participants"
                disabled={sortedParticipants.length === 0}
              />
            </RosterHeadCell>
            <RosterHeadCell visible={visibleColumns.avatar} className="whitespace-nowrap pl-2 pr-2 md:pl-6 w-[76px] md:w-[88px]">
              Avatar
            </RosterHeadCell>
            <SortableColumnHeader
              visible={visibleColumns.name}
              label="Name"
              tooltip="Sort by Name"
              className="min-w-[150px]"
              isActive={sortKey === 'name'}
              sortOrder={sortOrder}
              onSort={() => handleSort('name')}
            />
            <SortableColumnHeader
              visible={visibleColumns.school}
              label="School"
              tooltip="Sort by School"
              className="hidden md:table-cell min-w-[150px]"
              isActive={sortKey === 'school'}
              sortOrder={sortOrder}
              onSort={() => handleSort('school')}
            />
            <SortableColumnHeader
              visible={visibleColumns.committee}
              label="Committee"
              tooltip="Sort by Committee"
              className="hidden lg:table-cell min-w-[150px]"
              isActive={sortKey === 'committee'}
              sortOrder={sortOrder}
              onSort={() => handleSort('committee')}
            />
            <SortableColumnHeader
              visible={visibleColumns.country}
              label="Country"
              tooltip="Sort by Country"
              className="hidden md:table-cell min-w-[120px]"
              isActive={sortKey === 'country'}
              sortOrder={sortOrder}
              onSort={() => handleSort('country')}
            />
            <SortableColumnHeader
              visible={visibleColumns.status}
              label="Status"
              tooltip="Sort by Status"
              className="min-w-[120px]"
              isActive={sortKey === 'status'}
              sortOrder={sortOrder}
              onSort={() => handleSort('status')}
            />
            <RosterHeadCell visible={visibleColumns.actions} className="whitespace-nowrap text-right w-[96px] pr-4 md:pr-6">
              Actions
            </RosterHeadCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedParticipants.map((participant) => (
            <ParticipantRow
              key={participant.id}
              participant={participant}
              visibleColumns={visibleColumns}
              isSelected={selectedIdSet.has(participant.id)}
              onSelectParticipant={onSelectParticipant}
              onEditParticipant={onEditParticipant}
              restroomThreshold={restroomThreshold}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  );
});

ParticipantTable.displayName = 'ParticipantTable';
