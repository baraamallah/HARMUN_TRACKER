'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { LiveStatus, type SyncState } from '@/components/dashboard/Workspace';
import type { UserRole } from '@/types';

export function SessionHeader({
  selectedCommittee,
  committees,
  userAppRole,
  liveState,
  liveUpdatedAt,
  onSelectCommittee,
  onRetry,
}: {
  selectedCommittee: string;
  committees: string[];
  userAppRole: UserRole | null;
  liveState: SyncState;
  liveUpdatedAt: number | null;
  onSelectCommittee: (committee: string) => void;
  onRetry: () => void;
}) {
  const isSessionManager = userAppRole === 'session_manager';
  const emptyPrompt = isSessionManager
    ? 'Ask the owner to assign a committee.'
    : 'Select a committee to manage attendance.';

  return (
    <header className="space-y-4">
      <div className="text-center">
        <h1 className="page-title">Committee sessions</h1>
        <p className="text-muted-foreground">
          {selectedCommittee ? (
            <span className="font-semibold text-foreground">{selectedCommittee}</span>
          ) : (
            emptyPrompt
          )}
        </p>
      </div>
      {!isSessionManager ? (
        <div className="mx-auto w-full max-w-sm">
          <Select value={selectedCommittee} onValueChange={onSelectCommittee}>
            <SelectTrigger aria-label="Select committee" className="h-11">
              <SelectValue placeholder="Select committee" />
            </SelectTrigger>
            <SelectContent>
              {committees.map((committee) => (
                <SelectItem key={committee} value={committee}>
                  {committee}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {selectedCommittee ? (
        <div className="flex justify-center">
          <LiveStatus state={liveState} updatedAt={liveUpdatedAt} onRetry={onRetry} />
        </div>
      ) : null}
    </header>
  );
}
