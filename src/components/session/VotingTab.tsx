'use client';

import * as React from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { MajorityRule, VoteChoice, VoteMode } from '@/lib/session/types';
import { cn } from '@/lib/utils';
import { CountryFlag } from './CountryFlag';
import { useMunSession } from './SessionContext';

export function VotingTab() {
  const { state, updateState, setVote, resetVotes } = useMunSession();

  const votingMembers = React.useMemo(() => {
    return state.members.filter((m) => {
      if (m.isObserver) return false;
      if (state.rollCallCompleted && m.rollCall === 'absent') return false;
      return true;
    });
  }, [state.members, state.rollCallCompleted]);

  const counts = React.useMemo(() => {
    let yes = 0;
    let no = 0;
    let abstain = 0;
    let pass = 0;
    let vetoedBy: string[] = [];

    for (const m of votingMembers) {
      const choice = state.voting.votes[m.id] ?? 'none';
      if (choice === 'yes') yes += 1;
      if (choice === 'no') {
        no += 1;
        if (state.voting.mode === 'substantive' && m.hasVeto) {
          vetoedBy.push(m.name);
        }
      }
      if (choice === 'abstain') abstain += 1;
      if (choice === 'pass') pass += 1;
    }

    const totalCast = yes + no;
    const required =
      state.voting.majorityRule === 'two_thirds'
        ? Math.ceil((totalCast * 2) / 3)
        : Math.floor(totalCast / 2) + 1;

    const isVetoed = vetoedBy.length > 0;
    const hasVotes = totalCast > 0;
    const passed = hasVotes && !isVetoed && yes >= required;

    return { yes, no, abstain, pass, totalCast, required, isVetoed, vetoedBy, passed, hasVotes };
  }, [votingMembers, state.voting.votes, state.voting.mode, state.voting.majorityRule]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Controls & Live Tally */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-2">
            <label className="text-xs font-medium text-slate-500">Item Under Vote</label>
            <Input
              value={state.voting.title}
              onChange={(e) =>
                updateState((prev) => ({
                  ...prev,
                  voting: { ...prev.voting, title: e.target.value },
                }))
              }
              placeholder="e.g. Draft Resolution 1.1"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Vote Type</label>
              <Select
                value={state.voting.mode}
                onValueChange={(v) =>
                  updateState((prev) => ({
                    ...prev,
                    voting: { ...prev.voting, mode: v as VoteMode },
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="substantive">Substantive</SelectItem>
                  <SelectItem value="procedural">Procedural</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Majority</label>
              <Select
                value={state.voting.majorityRule}
                onValueChange={(v) =>
                  updateState((prev) => ({
                    ...prev,
                    voting: { ...prev.voting, majorityRule: v as MajorityRule },
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="simple">Simple Majority</SelectItem>
                  <SelectItem value="two_thirds">2/3 Majority</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tally boxes */}
          <div className="grid grid-cols-3 gap-2 pt-2 text-center">
            <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
              <div className="text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {counts.yes}
              </div>
              <div className="text-xs font-medium text-emerald-600 dark:text-emerald-500">In Favor</div>
            </div>
            <div className="rounded-xl bg-red-50 p-3 dark:bg-red-950/40">
              <div className="text-2xl font-bold tabular-nums text-red-700 dark:text-red-400">
                {counts.no}
              </div>
              <div className="text-xs font-medium text-red-600 dark:text-red-500">Against</div>
            </div>
            <div className="rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
              <div className="text-2xl font-bold tabular-nums text-slate-700 dark:text-slate-200">
                {counts.abstain}
              </div>
              <div className="text-xs font-medium text-slate-500">Abstain</div>
            </div>
          </div>

          {/* Outcome banner */}
          {counts.hasVotes && (
            <div
              className={cn(
                'rounded-xl border p-3 text-center text-sm font-bold',
                counts.isVetoed
                  ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/50 dark:text-red-300'
                  : counts.passed
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300'
              )}
            >
              {counts.isVetoed ? (
                <span className="inline-flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4" />
                  VETOED by {counts.vetoedBy.join(', ')}
                </span>
              ) : counts.passed ? (
                `PASSED (${counts.yes} / ${counts.required} required)`
              ) : (
                `FAILED (${counts.yes} / ${counts.required} required)`
              )}
            </div>
          )}

          <Button type="button" variant="outline" className="w-full" onClick={resetVotes}>
            <RotateCcw className="mr-1.5 h-4 w-4" />
            Clear All Votes
          </Button>
        </div>

        {/* Roll Call Vote Table */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Roll Call Vote ({votingMembers.length} voting members)
            </h3>
            {counts.pass > 0 && (
              <Badge variant="secondary">{counts.pass} Passed</Badge>
            )}
          </div>

          <ScrollArea className="h-[460px] pr-2">
            {votingMembers.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                No eligible voting members. Check your roster or roll call.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {votingMembers.map((member) => {
                  const choice: VoteChoice = state.voting.votes[member.id] ?? 'none';
                  const canAbstain =
                    state.voting.mode === 'substantive' && member.rollCall !== 'present_and_voting';
                  return (
                    <li
                      key={member.id}
                      className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <CountryFlag
                          name={member.name}
                          code={member.code}
                          isCustom={member.isCustom}
                          size="sm"
                        />
                        <span className="truncate text-sm font-medium">{member.name}</span>
                        {member.hasVeto && (
                          <Badge className="bg-[#0c4a63] text-[10px] text-white">P5</Badge>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant={choice === 'yes' ? 'default' : 'outline'}
                          onClick={() => setVote(member.id, choice === 'yes' ? 'none' : 'yes')}
                          className={cn(
                            'h-7 px-2.5 text-xs',
                            choice === 'yes' && 'bg-emerald-600 text-white hover:bg-emerald-700'
                          )}
                        >
                          Yes
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={choice === 'no' ? 'default' : 'outline'}
                          onClick={() => setVote(member.id, choice === 'no' ? 'none' : 'no')}
                          className={cn(
                            'h-7 px-2.5 text-xs',
                            choice === 'no' && 'bg-red-600 text-white hover:bg-red-700'
                          )}
                        >
                          No
                        </Button>
                        {canAbstain && (
                          <Button
                            type="button"
                            size="sm"
                            variant={choice === 'abstain' ? 'default' : 'outline'}
                            onClick={() =>
                              setVote(member.id, choice === 'abstain' ? 'none' : 'abstain')
                            }
                            className="h-7 px-2.5 text-xs"
                          >
                            Abstain
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant={choice === 'pass' ? 'secondary' : 'ghost'}
                          onClick={() => setVote(member.id, choice === 'pass' ? 'none' : 'pass')}
                          className="h-7 px-2 text-xs text-slate-500"
                        >
                          Pass
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
