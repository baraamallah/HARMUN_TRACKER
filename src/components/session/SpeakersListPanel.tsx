'use client';

import * as React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { CommitteeMember } from '@/lib/session/types';
import { CountdownTimer } from './CountdownTimer';
import { CountryFlag } from './CountryFlag';

interface SpeakersListPanelProps {
  title: string;
  speakerSeconds: number;
  onSpeakerSecondsChange: (seconds: number) => void;
  members: CommitteeMember[];
  rollCallCompleted: boolean;
  onOpenRollCall: () => void;
  currentSpeakerId: string | null;
  queue: string[];
  onChangeSpeakers: (currentSpeakerId: string | null, queue: string[]) => void;
  extraTopSlot?: React.ReactNode;
}

export function SpeakersListPanel({
  title,
  speakerSeconds,
  onSpeakerSecondsChange,
  members,
  rollCallCompleted,
  onOpenRollCall,
  currentSpeakerId,
  queue,
  onChangeSpeakers,
  extraTopSlot,
}: SpeakersListPanelProps) {
  const [search, setSearch] = React.useState('');

  const memberMap = React.useMemo(
    () => new Map(members.map((m) => [m.id, m])),
    [members]
  );

  const currentSpeaker = currentSpeakerId ? memberMap.get(currentSpeakerId) : undefined;
  const nextSpeaker = queue.length > 0 ? memberMap.get(queue[0]) : undefined;

  const eligibleMembers = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (rollCallCompleted && m.rollCall === 'absent') return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q);
    });
  }, [members, rollCallCompleted, search]);

  const handleAddSpeaker = (memberId: string) => {
    if (!currentSpeakerId) {
      onChangeSpeakers(memberId, queue);
    } else {
      onChangeSpeakers(currentSpeakerId, [...queue, memberId]);
    }
  };

  const handleNextSpeaker = () => {
    if (queue.length === 0) {
      onChangeSpeakers(null, []);
      return;
    }
    const [first, ...rest] = queue;
    onChangeSpeakers(first, rest);
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= queue.length) return;
    const next = [...queue];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChangeSpeakers(currentSpeakerId, next);
  };

  const handleRemove = (index: number) => {
    const next = queue.filter((_, i) => i !== index);
    onChangeSpeakers(currentSpeakerId, next);
  };

  return (
    <div className="space-y-4">
      {extraTopSlot}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Timer + Current Speaker */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {title} — Current Speaker
              </h3>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500">Time (s):</span>
                <Input
                  type="number"
                  min={15}
                  max={600}
                  step={15}
                  value={speakerSeconds}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed) && parsed >= 10 && parsed <= 1800) {
                      onSpeakerSecondsChange(parsed);
                    }
                  }}
                  className="h-7 w-20 text-center tabular-nums"
                />
              </div>
            </div>

            {currentSpeaker ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#0c4a63]/5 p-3.5 dark:bg-[#0c4a63]/20">
                <div className="flex items-center gap-3">
                  <CountryFlag
                    name={currentSpeaker.name}
                    code={currentSpeaker.code}
                    isCustom={currentSpeaker.isCustom}
                    size="lg"
                  />
                  <div>
                    <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {currentSpeaker.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Now speaking</p>
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={handleNextSpeaker}
                  className="bg-[#faa419] font-semibold text-white hover:bg-[#e2910e]"
                >
                  <SkipForward className="mr-1.5 h-4 w-4" />
                  Next Speaker
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700">
                No current speaker. Add a delegate from the list to begin.
              </div>
            )}

            {nextSpeaker && (
              <div className="mt-3 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <Badge variant="secondary">Up next</Badge>
                <CountryFlag
                  name={nextSpeaker.name}
                  code={nextSpeaker.code}
                  isCustom={nextSpeaker.isCustom}
                  size="sm"
                />
                <span className="font-medium">{nextSpeaker.name}</span>
              </div>
            )}
          </div>

          <CountdownTimer
            label={`${title} Speaker Timer`}
            durationSeconds={speakerSeconds}
            resetKey={`${currentSpeakerId ?? 'none'}-${speakerSeconds}`}
            size="lg"
          />
        </div>

        {/* Right: Queue + Add Speaker */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Upcoming Speakers ({queue.length})
              </h3>
              {queue.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-slate-500"
                  onClick={() => onChangeSpeakers(currentSpeakerId, [])}
                >
                  Clear queue
                </Button>
              )}
            </div>
            <ScrollArea className="h-44 pr-2">
              {queue.length === 0 ? (
                <div className="flex h-32 items-center justify-center text-xs text-slate-400">
                  Queue is empty
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {queue.map((id, idx) => {
                    const member = memberMap.get(id);
                    if (!member) return null;
                    return (
                      <li key={`${id}-${idx}`} className="flex items-center gap-2.5 py-2">
                        <span className="w-5 text-center text-xs font-semibold tabular-nums text-slate-400">
                          {idx + 1}
                        </span>
                        <CountryFlag
                          name={member.name}
                          code={member.code}
                          isCustom={member.isCustom}
                          size="sm"
                        />
                        <span className="flex-1 truncate text-sm font-medium">{member.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          aria-label="Move speaker up"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          disabled={idx === queue.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          aria-label="Move speaker down"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => handleRemove(idx)}
                          aria-label="Remove speaker"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </ScrollArea>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Add Speaker
              </h3>
              {!rollCallCompleted && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs text-[#0c4a63] dark:text-[#7ad1ea]"
                  onClick={onOpenRollCall}
                >
                  Conduct roll call first
                </Button>
              )}
            </div>

            <div className="relative mb-2.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search delegate..."
                className="h-9 bg-slate-100 pl-9 border-0 dark:bg-slate-800"
              />
            </div>

            <ScrollArea className="h-48 pr-2">
              {eligibleMembers.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  No eligible delegates found.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {eligibleMembers.map((member) => (
                    <li key={member.id}>
                      <button
                        type="button"
                        onClick={() => handleAddSpeaker(member.id)}
                        className="flex w-full items-center gap-2.5 px-1 py-2 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <CountryFlag
                          name={member.name}
                          code={member.code}
                          isCustom={member.isCustom}
                          size="sm"
                        />
                        <span className="flex-1 truncate text-sm">{member.name}</span>
                        <Plus className="h-4 w-4 text-[#faa419]" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </div>
        </div>
      </div>
    </div>
  );
}
