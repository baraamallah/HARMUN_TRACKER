'use client';

import * as React from 'react';
import { useAuth } from '@/hooks/use-auth';
import { getParticipants } from '@/lib/actions';
import {
  createEmptySessionState,
  loadSessionState,
  saveSessionState,
} from '@/lib/session/storage';
import {
  attendanceToRollCall,
  buildMembersFromParticipants,
  deleteRemoteMotion,
  deleteRemoteSessionMember,
  loadRemoteCommitteeSession,
  saveRemoteCommitteeSession,
  syncMemberAttendanceToTracker,
} from '@/lib/session/sync';
import type {
  CommitteeMember,
  MunSessionState,
  RollCallStatus,
  SessionMotion,
  VoteChoice,
} from '@/lib/session/types';
import { getSupabase, supabaseConfigured } from '@/lib/supabase';
import type { Participant } from '@/types';

export type SessionSyncStatus =
  | 'local'
  | 'loading'
  | 'syncing'
  | 'synced'
  | 'migration_needed'
  | 'error';

interface SessionContextValue {
  state: MunSessionState;
  hydrated: boolean;
  syncStatus: SessionSyncStatus;
  syncError: string | null;
  syncAttendanceToTracker: boolean;
  setSyncAttendanceToTracker: (enabled: boolean) => void;
  linkedParticipants: Participant[];
  linkedParticipantById: Map<string, Participant>;
  loadFromHarmunCommittee: (committee: string) => Promise<void>;
  unlinkCommittee: () => void;
  refreshLinkedRoster: () => Promise<void>;
  updateState: (updater: (prev: MunSessionState) => MunSessionState) => void;
  resetSession: () => void;
  setCommitteeName: (name: string) => void;
  setAgenda: (agenda: string) => void;
  addMember: (member: Omit<CommitteeMember, 'rollCall'>) => void;
  removeMember: (memberId: string) => void;
  toggleMemberFlag: (memberId: string, field: 'isObserver' | 'hasVeto') => void;
  replaceCommittee: (name: string, members: CommitteeMember[], agenda?: string) => void;
  clearMembers: () => void;
  setMemberRollCall: (memberId: string, status: RollCallStatus) => void;
  markAllRollCall: (status: RollCallStatus) => void;
  completeRollCall: () => void;
  addMotion: (motion: Omit<SessionMotion, 'id' | 'status' | 'createdAt'>) => void;
  updateMotionStatus: (motionId: string, status: SessionMotion['status']) => void;
  updateMotionVotes: (motionId: string, votesFor: number, votesAgainst: number) => void;
  removeMotion: (motionId: string) => void;
  setVote: (memberId: string, choice: VoteChoice) => void;
  resetVotes: () => void;
}

const ALLOWED_SYNC_ROLES = new Set(['owner', 'admin', 'session_manager']);
const SessionContext = React.createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { loggedInUser, userAppRole } = useAuth();
  const canSync =
    supabaseConfigured &&
    Boolean(loggedInUser) &&
    Boolean(userAppRole && ALLOWED_SYNC_ROLES.has(userAppRole));

  const [state, setState] = React.useState<MunSessionState>(createEmptySessionState);
  const [hydrated, setHydrated] = React.useState(false);
  const [syncStatus, setSyncStatus] = React.useState<SessionSyncStatus>('local');
  const [syncError, setSyncError] = React.useState<string | null>(null);
  const [syncAttendanceToTracker, setSyncAttendanceToTracker] = React.useState(true);
  const [linkedParticipants, setLinkedParticipants] = React.useState<Participant[]>([]);

  const stateRef = React.useRef(state);
  stateRef.current = state;
  const saveTimerRef = React.useRef<number | null>(null);
  const suppressNextSaveRef = React.useRef(false);

  React.useEffect(() => {
    setState(loadSessionState());
    setHydrated(true);
  }, []);

  const linkedParticipantById = React.useMemo(
    () => new Map(linkedParticipants.map((p) => [p.id, p])),
    [linkedParticipants]
  );

  // Debounced background push to Supabase whenever a linked committee changes.
  React.useEffect(() => {
    if (!hydrated || !canSync || !state.linkedCommittee) return;
    if (suppressNextSaveRef.current) {
      suppressNextSaveRef.current = false;
      return;
    }

    const committee = state.linkedCommittee;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    setSyncStatus('syncing');
    saveTimerRef.current = window.setTimeout(() => {
      void saveRemoteCommitteeSession(committee, stateRef.current, loggedInUser?.id)
        .then(() => {
          setSyncStatus('synced');
          setSyncError(null);
        })
        .catch((err) => {
          if (err instanceof Error && err.message === 'SESSION_MIGRATION_MISSING') {
            setSyncStatus('migration_needed');
            setSyncError('Apply migration 202612270001_committee_sessions.sql in Supabase to enable multi-device chair sync.');
          } else {
            setSyncStatus('error');
            setSyncError(err instanceof Error ? err.message : 'Could not sync session to Supabase.');
          }
        });
    }, 600);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [canSync, hydrated, loggedInUser?.id, state]);

  const refreshLinkedRoster = React.useCallback(async () => {
    const committee = stateRef.current.linkedCommittee;
    if (!canSync || !committee) return;
    try {
      const allParticipants = await getParticipants();
      const committeeParticipants = allParticipants
        .filter((p) => p.committee === committee)
        .sort((a, b) => a.name.localeCompare(b.name));
      setLinkedParticipants(committeeParticipants);

      // Reflect live attendance status into existing linked members without overwriting P&V.
      const byId = new Map(committeeParticipants.map((p) => [p.id, p]));
      suppressNextSaveRef.current = true;
      setState((prev) => {
        if (prev.linkedCommittee !== committee) return prev;
        const nextMembers = prev.members.map((m) => {
          if (!m.participantId) return m;
          const p = byId.get(m.participantId);
          if (!p) return m;
          const liveRollCall = attendanceToRollCall(p.status);
          if (m.rollCall === 'present_and_voting' && liveRollCall === 'present') return m;
          return { ...m, rollCall: liveRollCall };
        });
        const next = { ...prev, members: nextMembers };
        saveSessionState(next);
        return next;
      });
    } catch {
      // Keep cached roster if offline.
    }
  }, [canSync]);

  // Subscribe to Realtime updates on participant_attendance & committee_sessions when linked.
  React.useEffect(() => {
    const committee = state.linkedCommittee;
    if (!canSync || !committee) return;

    void refreshLinkedRoster();

    const supabase = getSupabase();
    const channel = supabase
      .channel(`chair-session-${committee}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participant_attendance' },
        () => {
          void refreshLinkedRoster();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participants' },
        () => {
          void refreshLinkedRoster();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [canSync, refreshLinkedRoster, state.linkedCommittee]);

  const updateState = React.useCallback((updater: (prev: MunSessionState) => MunSessionState) => {
    setState((prev) => {
      const next = { ...updater(prev), updatedAt: Date.now() };
      saveSessionState(next);
      return next;
    });
  }, []);

  const loadFromHarmunCommittee = React.useCallback(
    async (committee: string) => {
      if (!canSync) throw new Error('Sign in with a HARMUN account to load a committee.');
      setSyncStatus('loading');
      setSyncError(null);

      const allParticipants = await getParticipants();
      const committeeParticipants = allParticipants
        .filter((p) => p.committee === committee)
        .sort((a, b) => a.name.localeCompare(b.name));
      setLinkedParticipants(committeeParticipants);

      let remote: Partial<MunSessionState> | null = null;
      let migrationMissing = false;
      try {
        remote = await loadRemoteCommitteeSession(committee);
      } catch (err) {
        if (err instanceof Error && err.message === 'SESSION_MIGRATION_MISSING') {
          migrationMissing = true;
        } else {
          throw err;
        }
      }

      const base = createEmptySessionState();
      const mergedMembers = buildMembersFromParticipants(
        committeeParticipants,
        remote?.members ?? []
      );
      const customRemoteMembers = (remote?.members ?? []).filter((m) => !m.participantId);

      const next: MunSessionState = {
        ...base,
        ...remote,
        committeeName: committee,
        linkedCommittee: committee,
        members: [...mergedMembers, ...customRemoteMembers].sort((a, b) =>
          a.name.localeCompare(b.name)
        ),
        gsl: { ...base.gsl, ...(remote?.gsl ?? {}) },
        mod: { ...base.mod, ...(remote?.mod ?? {}) },
        unmod: { ...base.unmod, ...(remote?.unmod ?? {}) },
        singleSpeaker: { ...base.singleSpeaker, ...(remote?.singleSpeaker ?? {}) },
        voting: { ...base.voting, ...(remote?.voting ?? {}) },
        updatedAt: Date.now(),
      };

      suppressNextSaveRef.current = migrationMissing;
      setState(next);
      saveSessionState(next);

      if (migrationMissing) {
        setSyncStatus('migration_needed');
        setSyncError('Apply migration 202612270001_committee_sessions.sql in Supabase to enable multi-device chair sync.');
      } else {
        setSyncStatus('synced');
      }
    },
    [canSync]
  );

  const unlinkCommittee = React.useCallback(() => {
    setLinkedParticipants([]);
    setSyncStatus('local');
    setSyncError(null);
    updateState((prev) => ({ ...prev, linkedCommittee: null }));
  }, [updateState]);

  const resetSession = React.useCallback(() => {
    setLinkedParticipants([]);
    setSyncStatus('local');
    setSyncError(null);
    const empty = createEmptySessionState();
    setState(empty);
    saveSessionState(empty);
  }, []);

  const setCommitteeName = React.useCallback(
    (name: string) => {
      const trimmed = name.trim();
      updateState((prev) => ({
        ...prev,
        committeeName: trimmed || 'Your Committee',
      }));
    },
    [updateState]
  );

  const setAgenda = React.useCallback(
    (agenda: string) => {
      updateState((prev) => ({ ...prev, agenda: agenda.trim() }));
    },
    [updateState]
  );

  const addMember = React.useCallback(
    (member: Omit<CommitteeMember, 'rollCall'>) => {
      updateState((prev) => {
        if (prev.members.some((m) => m.id === member.id)) return prev;
        const nextMembers = [...prev.members, { ...member, rollCall: 'unmarked' as const }].sort(
          (a, b) => a.name.localeCompare(b.name)
        );
        return { ...prev, members: nextMembers };
      });
    },
    [updateState]
  );

  const removeMember = React.useCallback(
    (memberId: string) => {
      const committee = stateRef.current.linkedCommittee;
      if (canSync && committee) {
        void deleteRemoteSessionMember(committee, memberId).catch(() => {});
      }
      updateState((prev) => {
        const nextVotes = { ...prev.voting.votes };
        delete nextVotes[memberId];
        return {
          ...prev,
          members: prev.members.filter((m) => m.id !== memberId),
          gsl: {
            ...prev.gsl,
            queue: prev.gsl.queue.filter((id) => id !== memberId),
            currentSpeakerId:
              prev.gsl.currentSpeakerId === memberId ? null : prev.gsl.currentSpeakerId,
          },
          mod: {
            ...prev.mod,
            queue: prev.mod.queue.filter((id) => id !== memberId),
            currentSpeakerId:
              prev.mod.currentSpeakerId === memberId ? null : prev.mod.currentSpeakerId,
          },
          singleSpeaker: {
            ...prev.singleSpeaker,
            speakerId: prev.singleSpeaker.speakerId === memberId ? null : prev.singleSpeaker.speakerId,
          },
          voting: { ...prev.voting, votes: nextVotes },
        };
      });
    },
    [canSync, updateState]
  );

  const toggleMemberFlag = React.useCallback(
    (memberId: string, field: 'isObserver' | 'hasVeto') => {
      updateState((prev) => ({
        ...prev,
        members: prev.members.map((m) =>
          m.id === memberId ? { ...m, [field]: !m[field] } : m
        ),
      }));
    },
    [updateState]
  );

  const replaceCommittee = React.useCallback(
    (name: string, members: CommitteeMember[], agenda?: string) => {
      setLinkedParticipants([]);
      setSyncStatus('local');
      setSyncError(null);
      const sorted = [...members].sort((a, b) => a.name.localeCompare(b.name));
      updateState((prev) => ({
        ...createEmptySessionState(),
        committeeName: name.trim() || 'Your Committee',
        linkedCommittee: null,
        agenda: agenda ?? prev.agenda,
        members: sorted,
      }));
    },
    [updateState]
  );

  const clearMembers = React.useCallback(() => {
    setLinkedParticipants([]);
    setSyncStatus('local');
    setSyncError(null);
    updateState((prev) => ({
      ...createEmptySessionState(),
      linkedCommittee: null,
      committeeName: prev.committeeName === 'Your Committee' ? 'Your Committee' : prev.committeeName,
    }));
  }, [updateState]);

  const setMemberRollCall = React.useCallback(
    (memberId: string, status: RollCallStatus) => {
      const target = stateRef.current.members.find((m) => m.id === memberId);
      updateState((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === memberId ? { ...m, rollCall: status } : m)),
      }));

      if (canSync && syncAttendanceToTracker && target?.participantId) {
        const participant = linkedParticipantById.get(target.participantId);
        void syncMemberAttendanceToTracker([target.participantId], status, participant?.day).catch(
          () => {}
        );
      }
    },
    [canSync, linkedParticipantById, syncAttendanceToTracker, updateState]
  );

  const markAllRollCall = React.useCallback(
    (status: RollCallStatus) => {
      const participantIds = stateRef.current.members
        .map((m) => m.participantId)
        .filter((id): id is string => Boolean(id));
      updateState((prev) => ({
        ...prev,
        members: prev.members.map((m) => ({ ...m, rollCall: status })),
      }));

      if (canSync && syncAttendanceToTracker && participantIds.length > 0) {
        const day = linkedParticipants[0]?.day;
        void syncMemberAttendanceToTracker(participantIds, status, day).catch(() => {});
      }
    },
    [canSync, linkedParticipants, syncAttendanceToTracker, updateState]
  );

  const completeRollCall = React.useCallback(() => {
    updateState((prev) => ({ ...prev, rollCallCompleted: true }));
  }, [updateState]);

  const addMotion = React.useCallback(
    (motion: Omit<SessionMotion, 'id' | 'status' | 'createdAt'>) => {
      const id = `motion-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      updateState((prev) => ({
        ...prev,
        motions: [
          ...prev.motions,
          { ...motion, id, status: 'pending', createdAt: Date.now() },
        ],
      }));
    },
    [updateState]
  );

  const updateMotionStatus = React.useCallback(
    (motionId: string, status: SessionMotion['status']) => {
      updateState((prev) => ({
        ...prev,
        motions: prev.motions.map((m) => (m.id === motionId ? { ...m, status } : m)),
      }));
    },
    [updateState]
  );

  const updateMotionVotes = React.useCallback(
    (motionId: string, votesFor: number, votesAgainst: number) => {
      updateState((prev) => ({
        ...prev,
        motions: prev.motions.map((m) =>
          m.id === motionId ? { ...m, votesFor, votesAgainst } : m
        ),
      }));
    },
    [updateState]
  );

  const removeMotion = React.useCallback(
    (motionId: string) => {
      if (canSync && stateRef.current.linkedCommittee) {
        void deleteRemoteMotion(motionId).catch(() => {});
      }
      updateState((prev) => ({
        ...prev,
        motions: prev.motions.filter((m) => m.id !== motionId),
      }));
    },
    [canSync, updateState]
  );

  const setVote = React.useCallback(
    (memberId: string, choice: VoteChoice) => {
      updateState((prev) => ({
        ...prev,
        voting: {
          ...prev.voting,
          votes: { ...prev.voting.votes, [memberId]: choice },
        },
      }));
    },
    [updateState]
  );

  const resetVotes = React.useCallback(() => {
    updateState((prev) => ({
      ...prev,
      voting: { ...prev.voting, votes: {} },
    }));
  }, [updateState]);

  const value = React.useMemo<SessionContextValue>(
    () => ({
      state,
      hydrated,
      syncStatus,
      syncError,
      syncAttendanceToTracker,
      setSyncAttendanceToTracker,
      linkedParticipants,
      linkedParticipantById,
      loadFromHarmunCommittee,
      unlinkCommittee,
      refreshLinkedRoster,
      updateState,
      resetSession,
      setCommitteeName,
      setAgenda,
      addMember,
      removeMember,
      toggleMemberFlag,
      replaceCommittee,
      clearMembers,
      setMemberRollCall,
      markAllRollCall,
      completeRollCall,
      addMotion,
      updateMotionStatus,
      updateMotionVotes,
      removeMotion,
      setVote,
      resetVotes,
    }),
    [
      state,
      hydrated,
      syncStatus,
      syncError,
      syncAttendanceToTracker,
      linkedParticipants,
      linkedParticipantById,
      loadFromHarmunCommittee,
      unlinkCommittee,
      refreshLinkedRoster,
      updateState,
      resetSession,
      setCommitteeName,
      setAgenda,
      addMember,
      removeMember,
      toggleMemberFlag,
      replaceCommittee,
      clearMembers,
      setMemberRollCall,
      markAllRollCall,
      completeRollCall,
      addMotion,
      updateMotionStatus,
      updateMotionVotes,
      removeMotion,
      setVote,
      resetVotes,
    ]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useMunSession(): SessionContextValue {
  const ctx = React.useContext(SessionContext);
  if (!ctx) throw new Error('useMunSession must be used inside SessionProvider');
  return ctx;
}
