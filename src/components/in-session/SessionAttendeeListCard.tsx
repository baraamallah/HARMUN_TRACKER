'use client';

import { Loader2, Users, Search } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { AttendanceStatus, Participant, UserRole } from '@/types';
import { BulkActionsBar } from './BulkActionsBar';
import { ParticipantSessionRow } from './ParticipantSessionRow';

function getEmptyStateMessage(selectedCommittee: string, userAppRole: UserRole | null): string {
  if (selectedCommittee) return 'No participants found in this committee.';
  if (userAppRole === 'session_manager') {
    return 'Your assigned committee is not set. Please contact a Superior Admin to assign your committee in your account settings.';
  }
  return 'Please select a committee from the dropdown above to manage participants.';
}

export function SessionAttendeeListCard({
  filteredParticipants,
  selectedIdSet,
  overdueParticipantIds,
  searchTerm,
  selectedCommittee,
  userAppRole,
  isLoading,
  isBulkUpdating,
  onSearchChange,
  onToggleSelectAll,
  onToggleSelect,
  onBulkStatusUpdate,
  onUpdateStatus,
  onToggleRestroom,
}: {
  filteredParticipants: Participant[];
  selectedIdSet: Set<string>;
  overdueParticipantIds: Set<string>;
  searchTerm: string;
  selectedCommittee: string;
  userAppRole: UserRole | null;
  isLoading: boolean;
  isBulkUpdating: boolean;
  onSearchChange: (value: string) => void;
  onToggleSelectAll: () => void;
  onToggleSelect: (id: string) => void;
  onBulkStatusUpdate: (status: AttendanceStatus) => void;
  onUpdateStatus: (id: string, status: AttendanceStatus) => void;
  onToggleRestroom: (participant: Participant) => void;
}) {
  return (
    <Card className="shadow-md">
      <CardHeader className="pb-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle className="text-lg sm:text-xl flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Attendees ({filteredParticipants.length})
          </CardTitle>
          <div className="relative w-full md:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="Search committee delegates"
              placeholder="Search delegates..."
              className="pl-9"
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : filteredParticipants.length > 0 ? (
          <div className="space-y-4">
            <BulkActionsBar
              selectedCount={selectedIdSet.size}
              totalCount={filteredParticipants.length}
              isBulkUpdating={isBulkUpdating}
              onToggleSelectAll={onToggleSelectAll}
              onBulkStatusUpdate={onBulkStatusUpdate}
            />
            <div className="grid gap-2">
              {filteredParticipants.map((participant) => (
                <ParticipantSessionRow
                  key={participant.id}
                  participant={participant}
                  isSelected={selectedIdSet.has(participant.id)}
                  isOverdue={overdueParticipantIds.has(participant.id)}
                  isBulkUpdating={isBulkUpdating}
                  onToggleSelect={onToggleSelect}
                  onUpdateStatus={onUpdateStatus}
                  onToggleRestroom={onToggleRestroom}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-12 border-2 border-dashed rounded-lg">
            <Users className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground text-sm max-w-md mx-auto">
              {getEmptyStateMessage(selectedCommittee, userAppRole)}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
