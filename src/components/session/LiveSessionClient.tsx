'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  CheckSquare,
  Clock,
  Gavel,
  ListChecks,
  MessageSquare,
  Mic,
  Settings2,
  Users,
  Vote,
} from 'lucide-react';
import { RestroomAlertsBanner } from '@/components/in-session/RestroomAlertsBanner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { useAuth } from '@/hooks/use-auth';
import { useConferenceSettings } from '@/hooks/use-conference-settings';
import { useRestroomAlerts } from '@/hooks/use-restroom-alerts';
import { useToast } from '@/hooks/use-toast';
import { setParticipantAttendance } from '@/lib/actions';
import { computeMajorities } from '@/lib/session/storage';
import type { RollCallStatus } from '@/lib/session/types';
import { cn } from '@/lib/utils';
import { CountdownTimer } from './CountdownTimer';
import { CountryFlag } from './CountryFlag';
import { MotionsTab } from './MotionsTab';
import { useMunSession } from './SessionContext';
import { SpeakersListPanel } from './SpeakersListPanel';
import { VotingTab } from './VotingTab';

type SessionTab = 'gsl' | 'motions' | 'mod' | 'unmod' | 'singleSpeaker' | 'voting';

const TAB_ITEMS: Array<{ id: SessionTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'gsl', label: 'GSL', icon: Mic },
  { id: 'motions', label: 'Motions', icon: ListChecks },
  { id: 'mod', label: 'Mod', icon: MessageSquare },
  { id: 'unmod', label: 'Unmod', icon: Users },
  { id: 'singleSpeaker', label: 'Single Speaker', icon: Clock },
  { id: 'voting', label: 'Vote', icon: Vote },
];

export function LiveSessionClient() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const { loggedInUser, userAppRole } = useAuth();
  const {
    state,
    hydrated,
    syncError,
    syncAttendanceToTracker,
    setSyncAttendanceToTracker,
    linkedParticipants,
    linkedParticipantById,
    loadFromHarmunCommittee,
    refreshLinkedRoster,
    updateState,
    setAgenda,
    setMemberRollCall,
    markAllRollCall,
    completeRollCall,
  } = useMunSession();

  const canSync =
    Boolean(loggedInUser) &&
    (userAppRole === 'owner' || userAppRole === 'admin' || userAppRole === 'session_manager');
  const { restroomThreshold } = useConferenceSettings(canSync && Boolean(state.linkedCommittee));
  const restroomAlerts = useRestroomAlerts(
    state.linkedCommittee ? linkedParticipants : [],
    restroomThreshold * 60_000
  );

  const requestedCommittee = searchParams.get('committee');
  const loadedParamRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (!hydrated || !canSync || !requestedCommittee) return;
    if (loadedParamRef.current === requestedCommittee) return;
    if (state.linkedCommittee === requestedCommittee && state.members.length > 0) {
      loadedParamRef.current = requestedCommittee;
      return;
    }
    loadedParamRef.current = requestedCommittee;
    void loadFromHarmunCommittee(requestedCommittee).catch((err) => {
      toast({
        title: 'Could not sync committee',
        description: err instanceof Error ? err.message : undefined,
        variant: 'destructive',
      });
    });
  }, [canSync, hydrated, loadFromHarmunCommittee, requestedCommittee, state.linkedCommittee, state.members.length, toast]);

  const handleMarkBack = React.useCallback(
    async (participantId: string) => {
      const p = linkedParticipantById.get(participantId);
      if (!p) return;
      try {
        await setParticipantAttendance([participantId], 'Present', 'status', p.day);
        await refreshLinkedRoster();
        toast({ title: 'Marked as Back', description: `${p.name} updated to Present.` });
      } catch (err) {
        toast({
          title: 'Could not update attendance',
          description: err instanceof Error ? err.message : undefined,
          variant: 'destructive',
        });
      }
    },
    [linkedParticipantById, refreshLinkedRoster, toast]
  );

  const [activeTab, setActiveTab] = React.useState<SessionTab>('gsl');
  const [agendaDialogOpen, setAgendaDialogOpen] = React.useState(false);
  const [rollCallDialogOpen, setRollCallDialogOpen] = React.useState(false);
  const [draftAgenda, setDraftAgenda] = React.useState(state.agenda);

  const majorities = React.useMemo(() => computeMajorities(state.members), [state.members]);

  if (!hydrated) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-slate-400">
        Loading session…
      </div>
    );
  }

  if (state.members.length === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0c4a63]/10 text-[#0c4a63] dark:text-[#7ad1ea]">
          <Gavel className="h-6 w-6" />
        </span>
        <h1 className="text-xl font-bold">No committee loaded</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Set up your committee roster or pick a template before launching a live session.
        </p>
        <Button asChild className="mt-5 bg-[#0c4a63] text-white hover:bg-[#09394d]">
          <Link href="/session/setup">
            <Settings2 className="mr-2 h-4 w-4" />
            Go to Committee Setup
          </Link>
        </Button>
      </div>
    );
  }

  const handleOpenAgenda = () => {
    setDraftAgenda(state.agenda);
    setAgendaDialogOpen(true);
  };

  const handleSaveAgenda = (e: React.FormEvent) => {
    e.preventDefault();
    setAgenda(draftAgenda);
    setAgendaDialogOpen(false);
  };

  const handleLaunchMod = (topic: string, totalSeconds: number, speakerSeconds: number) => {
    updateState((prev) => ({
      ...prev,
      mod: { ...prev.mod, topic, totalSeconds, speakerSeconds },
    }));
    setActiveTab('mod');
  };

  const handleLaunchUnmod = (topic: string, totalSeconds: number) => {
    updateState((prev) => ({
      ...prev,
      unmod: { topic, totalSeconds },
    }));
    setActiveTab('unmod');
  };

  const selectedSingleSpeaker = state.members.find((m) => m.id === state.singleSpeaker.speakerId);

  return (
    <div className="space-y-4 pb-24">
      {syncError ? (
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{syncError}</span>
        </div>
      ) : null}

      {state.linkedCommittee && restroomAlerts.length > 0 ? (
        <RestroomAlertsBanner alerts={restroomAlerts} onMarkBack={handleMarkBack} />
      ) : null}

      {/* Session Header Bar */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl dark:text-slate-100">
                {state.committeeName}
              </h1>
              <Badge variant="outline" className="text-xs font-normal">
                {majorities.totalMembers} Members
              </Badge>
            </div>
            <p className="mt-0.5 truncate text-sm text-slate-500 dark:text-slate-400">
              {state.agenda ? `Agenda: ${state.agenda}` : 'No agenda has been adopted'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Majority Badges */}
            <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs dark:bg-slate-800">
              <span className="text-slate-500">Present</span>
              <span className="font-bold tabular-nums text-[#0c4a63] dark:text-[#7ad1ea]">
                {majorities.presentCount}
              </span>
              <span className="mx-1 text-slate-300">|</span>
              <span className="text-slate-500">2/3</span>
              <span className="font-bold tabular-nums text-[#0c4a63] dark:text-[#7ad1ea]">
                {majorities.twoThirdsMajority}
              </span>
              <span className="mx-1 text-slate-300">|</span>
              <span className="text-slate-500">Simple</span>
              <span className="font-bold tabular-nums text-[#0c4a63] dark:text-[#7ad1ea]">
                {majorities.simpleMajority}
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleOpenAgenda}
              className="border-[#faa419] text-[#c97e00] hover:bg-[#faa419]/10 dark:text-[#fbbf24]"
            >
              Set Agenda
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={() => setRollCallDialogOpen(true)}
              className="bg-[#0c4a63] text-white hover:bg-[#09394d]"
            >
              <CheckSquare className="mr-1.5 h-4 w-4" />
              Conduct Roll Call
            </Button>
          </div>
        </div>
      </section>

      {/* Active Tab Body */}
      {activeTab === 'gsl' && (
        <SpeakersListPanel
          title="GSL"
          speakerSeconds={state.gsl.speakerSeconds}
          onSpeakerSecondsChange={(seconds) =>
            updateState((prev) => ({
              ...prev,
              gsl: { ...prev.gsl, speakerSeconds: seconds },
            }))
          }
          members={state.members}
          rollCallCompleted={state.rollCallCompleted}
          onOpenRollCall={() => setRollCallDialogOpen(true)}
          currentSpeakerId={state.gsl.currentSpeakerId}
          queue={state.gsl.queue}
          onChangeSpeakers={(currentSpeakerId, queue) =>
            updateState((prev) => ({
              ...prev,
              gsl: { ...prev.gsl, currentSpeakerId, queue },
            }))
          }
        />
      )}

      {activeTab === 'motions' && (
        <MotionsTab onLaunchMod={handleLaunchMod} onLaunchUnmod={handleLaunchUnmod} />
      )}

      {activeTab === 'mod' && (
        <SpeakersListPanel
          title="Moderated Caucus"
          speakerSeconds={state.mod.speakerSeconds}
          onSpeakerSecondsChange={(seconds) =>
            updateState((prev) => ({
              ...prev,
              mod: { ...prev.mod, speakerSeconds: seconds },
            }))
          }
          members={state.members}
          rollCallCompleted={state.rollCallCompleted}
          onOpenRollCall={() => setRollCallDialogOpen(true)}
          currentSpeakerId={state.mod.currentSpeakerId}
          queue={state.mod.queue}
          onChangeSpeakers={(currentSpeakerId, queue) =>
            updateState((prev) => ({
              ...prev,
              mod: { ...prev.mod, currentSpeakerId, queue },
            }))
          }
          extraTopSlot={
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-500">Moderated Caucus Topic</label>
                  <Input
                    value={state.mod.topic}
                    onChange={(e) =>
                      updateState((prev) => ({
                        ...prev,
                        mod: { ...prev.mod, topic: e.target.value },
                      }))
                    }
                    placeholder="Enter caucus topic..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-500">Total Minutes</label>
                    <Input
                      type="number"
                      min={1}
                      max={60}
                      value={Math.round(state.mod.totalSeconds / 60)}
                      onChange={(e) => {
                        const mins = Math.max(1, Number(e.target.value) || 1);
                        updateState((prev) => ({
                          ...prev,
                          mod: { ...prev.mod, totalSeconds: mins * 60 },
                        }));
                      }}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-500">Speaker (sec)</label>
                    <Input
                      type="number"
                      min={15}
                      max={300}
                      step={15}
                      value={state.mod.speakerSeconds}
                      onChange={(e) => {
                        const secs = Math.max(15, Number(e.target.value) || 60);
                        updateState((prev) => ({
                          ...prev,
                          mod: { ...prev.mod, speakerSeconds: secs },
                        }));
                      }}
                    />
                  </div>
                </div>
              </div>
              <div className="lg:col-span-6">
                <CountdownTimer
                  label={state.mod.topic || 'Overall Moderated Caucus'}
                  durationSeconds={state.mod.totalSeconds}
                  resetKey={`mod-total-${state.mod.totalSeconds}`}
                  size="md"
                />
              </div>
            </div>
          }
        />
      )}

      {activeTab === 'unmod' && (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-500">
                Unmoderated Caucus Topic / Purpose
              </label>
              <Input
                value={state.unmod.topic}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    unmod: { ...prev.unmod, topic: e.target.value },
                  }))
                }
                placeholder="e.g. Drafting working papers & building blocs"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">Presets:</span>
              {[5, 10, 15, 20, 30].map((mins) => (
                <Button
                  key={mins}
                  type="button"
                  size="sm"
                  variant={state.unmod.totalSeconds === mins * 60 ? 'default' : 'outline'}
                  className={
                    state.unmod.totalSeconds === mins * 60
                      ? 'bg-[#0c4a63] text-white hover:bg-[#09394d]'
                      : ''
                  }
                  onClick={() =>
                    updateState((prev) => ({
                      ...prev,
                      unmod: { ...prev.unmod, totalSeconds: mins * 60 },
                    }))
                  }
                >
                  {mins}m
                </Button>
              ))}
            </div>
          </div>
          <CountdownTimer
            label={state.unmod.topic || 'Unmoderated Caucus'}
            durationSeconds={state.unmod.totalSeconds}
            resetKey={`unmod-${state.unmod.totalSeconds}`}
            size="lg"
          />
        </div>
      )}

      {activeTab === 'singleSpeaker' && (
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Label / Topic</label>
              <Input
                value={state.singleSpeaker.label}
                onChange={(e) =>
                  updateState((prev) => ({
                    ...prev,
                    singleSpeaker: { ...prev.singleSpeaker, label: e.target.value },
                  }))
                }
                placeholder="Point / Right of Reply"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Speaker</label>
              <Select
                value={state.singleSpeaker.speakerId ?? ''}
                onValueChange={(v) =>
                  updateState((prev) => ({
                    ...prev,
                    singleSpeaker: { ...prev.singleSpeaker, speakerId: v || null },
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose delegate" />
                </SelectTrigger>
                <SelectContent>
                  {state.members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Duration (sec)</label>
              <Input
                type="number"
                min={15}
                max={600}
                step={15}
                value={state.singleSpeaker.speakerSeconds}
                onChange={(e) => {
                  const secs = Math.max(15, Number(e.target.value) || 60);
                  updateState((prev) => ({
                    ...prev,
                    singleSpeaker: { ...prev.singleSpeaker, speakerSeconds: secs },
                  }));
                }}
              />
            </div>
          </div>

          {selectedSingleSpeaker && (
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <CountryFlag
                name={selectedSingleSpeaker.name}
                code={selectedSingleSpeaker.code}
                isCustom={selectedSingleSpeaker.isCustom}
                size="lg"
              />
              <div>
                <p className="text-lg font-bold">{selectedSingleSpeaker.name}</p>
                <p className="text-xs text-slate-500">{state.singleSpeaker.label || 'Single Speaker'}</p>
              </div>
            </div>
          )}

          <CountdownTimer
            label={state.singleSpeaker.label || 'Single Speaker Timer'}
            durationSeconds={state.singleSpeaker.speakerSeconds}
            resetKey={`single-${state.singleSpeaker.speakerId ?? 'none'}-${state.singleSpeaker.speakerSeconds}`}
            size="lg"
          />
        </div>
      )}

      {activeTab === 'voting' && <VotingTab />}

      {/* Fixed Bottom Navigation Tabs */}
      <nav
        aria-label="Session debate tools"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95"
      >
        <div className="mx-auto grid max-w-[1440px] grid-cols-6">
          {TAB_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors sm:flex-row sm:gap-2 sm:py-3 sm:text-sm',
                  active
                    ? 'border-t-2 border-[#0c4a63] text-[#0c4a63] dark:border-[#7ad1ea] dark:text-[#7ad1ea]'
                    : 'border-t-2 border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Set Agenda Dialog */}
      <Dialog open={agendaDialogOpen} onOpenChange={setAgendaDialogOpen}>
        <DialogContent className="max-w-md">
          <form onSubmit={handleSaveAgenda}>
            <DialogHeader>
              <DialogTitle>Set Agenda</DialogTitle>
              <DialogDescription>
                Enter the topic or resolution currently on the floor.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Input
                value={draftAgenda}
                onChange={(e) => setDraftAgenda(e.target.value)}
                placeholder="e.g. Strengthening International Climate Finance"
                autoFocus
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setAgendaDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#0c4a63] text-white hover:bg-[#09394d]">
                Adopt Agenda
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Conduct Roll Call Dialog */}
      <Dialog open={rollCallDialogOpen} onOpenChange={setRollCallDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Conduct Roll Call</DialogTitle>
            <DialogDescription>
              Mark each delegate as Present, Present & Voting, or Absent to calculate live majorities.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
            <div className="flex flex-wrap gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => markAllRollCall('present')}
              >
                Mark All Present
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => markAllRollCall('present_and_voting')}
              >
                All P&amp;V
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => markAllRollCall('absent')}
              >
                All Absent
              </Button>
            </div>
            <Badge variant="secondary" className="tabular-nums">
              {majorities.presentCount} / {majorities.totalMembers} Present
            </Badge>
          </div>

          {state.linkedCommittee ? (
            <label className="mb-2 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-800 dark:bg-slate-900">
              <span>Sync roll call changes to HARMUN Tracker attendance</span>
              <Switch
                checked={syncAttendanceToTracker}
                onCheckedChange={setSyncAttendanceToTracker}
              />
            </label>
          ) : null}

          <ScrollArea className="max-h-[52vh] pr-2">
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.members.map((member) => {
                const status: RollCallStatus = member.rollCall;
                const liveParticipant = member.participantId
                  ? linkedParticipantById.get(member.participantId)
                  : undefined;
                const liveAwayStatus =
                  liveParticipant &&
                  (liveParticipant.status === 'Restroom Break' ||
                    liveParticipant.status === 'In Break' ||
                    liveParticipant.status === 'Stepped Out' ||
                    liveParticipant.status === 'Technical Issue')
                    ? liveParticipant.status
                    : null;
                return (
                  <li
                    key={member.id}
                    className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <CountryFlag
                        name={member.name}
                        code={member.code}
                        isCustom={member.isCustom}
                        size="sm"
                      />
                      <span className="truncate text-sm font-medium">{member.name}</span>
                      {member.isObserver && (
                        <Badge variant="secondary" className="text-[10px]">
                          Observer
                        </Badge>
                      )}
                      {liveAwayStatus && (
                        <Badge
                          variant="outline"
                          className="border-amber-400 bg-amber-50 text-[10px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                        >
                          {liveAwayStatus}
                        </Badge>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={status === 'present' ? 'default' : 'outline'}
                        className={cn(
                          'h-7 px-2.5 text-xs',
                          status === 'present' && 'bg-[#0c4a63] text-white hover:bg-[#09394d]'
                        )}
                        onClick={() => setMemberRollCall(member.id, 'present')}
                      >
                        Present
                      </Button>
                      {!member.isObserver && (
                        <Button
                          type="button"
                          size="sm"
                          variant={status === 'present_and_voting' ? 'default' : 'outline'}
                          className={cn(
                            'h-7 px-2.5 text-xs',
                            status === 'present_and_voting' &&
                              'bg-emerald-600 text-white hover:bg-emerald-700'
                          )}
                          onClick={() => setMemberRollCall(member.id, 'present_and_voting')}
                        >
                          P&amp;V
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant={status === 'absent' ? 'destructive' : 'ghost'}
                        className="h-7 px-2.5 text-xs"
                        onClick={() => setMemberRollCall(member.id, 'absent')}
                      >
                        Absent
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>

          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                completeRollCall();
                setRollCallDialogOpen(false);
              }}
              className="bg-[#0c4a63] text-white hover:bg-[#09394d]"
            >
              Finish Roll Call
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
