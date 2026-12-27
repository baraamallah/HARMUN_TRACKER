'use client';

import * as React from 'react';
import {
  CheckCircle2,
  Play,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { MotionType, SessionMotion } from '@/lib/session/types';
import { useMunSession } from './SessionContext';

const MOTION_LABELS: Record<MotionType, string> = {
  moderated_caucus: 'Moderated Caucus',
  unmoderated_caucus: 'Unmoderated Caucus',
  extend_caucus: 'Extend Caucus',
  set_speaker_time: 'Set Speaker Time',
  close_debate: 'Close Debate',
  table_debate: 'Table Debate',
  suspend_meeting: 'Suspend Meeting',
  adjourn_meeting: 'Adjourn Meeting',
  custom: 'Custom Motion',
};

const DISRUPTIVENESS_ORDER: Record<MotionType, number> = {
  adjourn_meeting: 1,
  suspend_meeting: 2,
  table_debate: 3,
  close_debate: 4,
  extend_caucus: 5,
  unmoderated_caucus: 6,
  moderated_caucus: 7,
  set_speaker_time: 8,
  custom: 9,
};

interface MotionsTabProps {
  onLaunchMod: (topic: string, totalSeconds: number, speakerSeconds: number) => void;
  onLaunchUnmod: (topic: string, totalSeconds: number) => void;
}

export function MotionsTab({ onLaunchMod, onLaunchUnmod }: MotionsTabProps) {
  const { state, addMotion, updateMotionStatus, removeMotion } = useMunSession();

  const [type, setType] = React.useState<MotionType>('moderated_caucus');
  const [title, setTitle] = React.useState('');
  const [proposerId, setProposerId] = React.useState(state.members[0]?.id ?? '');
  const [totalMinutes, setTotalMinutes] = React.useState(10);
  const [speakerSeconds, setSpeakerSeconds] = React.useState(60);

  const sortedMotions = React.useMemo(() => {
    return [...state.motions].sort((a, b) => {
      if (a.status !== b.status) {
        if (a.status === 'pending') return -1;
        if (b.status === 'pending') return 1;
      }
      const orderDiff = DISRUPTIVENESS_ORDER[a.type] - DISRUPTIVENESS_ORDER[b.type];
      if (orderDiff !== 0) return orderDiff;
      return b.createdAt - a.createdAt;
    });
  }, [state.motions]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const proposer = state.members.find((m) => m.id === proposerId);
    const label = title.trim() || MOTION_LABELS[type];
    addMotion({
      type,
      title: label,
      proposerId: proposer?.id ?? 'unknown',
      proposerName: proposer?.name ?? 'Delegate',
      totalMinutes:
        type === 'moderated_caucus' || type === 'unmoderated_caucus' || type === 'extend_caucus'
          ? Math.max(1, totalMinutes)
          : undefined,
      speakerSeconds: type === 'moderated_caucus' ? Math.max(15, speakerSeconds) : undefined,
    });
    setTitle('');
  };

  const handlePass = (motion: SessionMotion) => {
    updateMotionStatus(motion.id, 'passed');
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Add Motion Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Add Motion</h3>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500">Motion Type</label>
          <Select value={type} onValueChange={(v) => setType(v as MotionType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(MOTION_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-slate-500">Proposed By</label>
          <Select value={proposerId} onValueChange={setProposerId}>
            <SelectTrigger>
              <SelectValue placeholder="Select delegate" />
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
          <label className="text-xs font-medium text-slate-500">Topic / Purpose</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              type === 'moderated_caucus'
                ? 'e.g. Financing clean energy transitions'
                : type === 'unmoderated_caucus'
                  ? 'e.g. Drafting working papers'
                  : 'Optional details...'
            }
          />
        </div>

        {(type === 'moderated_caucus' ||
          type === 'unmoderated_caucus' ||
          type === 'extend_caucus') && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-500">Total (min)</label>
              <Input
                type="number"
                min={1}
                max={60}
                value={totalMinutes}
                onChange={(e) => setTotalMinutes(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
            {type === 'moderated_caucus' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">Speaker (sec)</label>
                <Input
                  type="number"
                  min={15}
                  max={300}
                  step={15}
                  value={speakerSeconds}
                  onChange={(e) => setSpeakerSeconds(Math.max(15, Number(e.target.value) || 60))}
                />
              </div>
            )}
          </div>
        )}

        <Button
          type="submit"
          className="w-full bg-[#0c4a63] font-semibold text-white hover:bg-[#09394d]"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add Motion to Floor
        </Button>
      </form>

      {/* Active Motions List */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Motions on the Floor ({sortedMotions.length})
          </h3>
          <span className="text-xs text-slate-400">Sorted by disruptiveness</span>
        </div>

        {sortedMotions.length === 0 ? (
          <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-400 dark:border-slate-700">
            No motions proposed yet.
          </div>
        ) : (
          <ul className="space-y-2.5">
            {sortedMotions.map((motion) => (
              <li
                key={motion.id}
                className="flex flex-col gap-2.5 rounded-xl border border-slate-200 p-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        motion.status === 'passed'
                          ? 'default'
                          : motion.status === 'failed'
                            ? 'destructive'
                            : 'secondary'
                      }
                      className={motion.status === 'passed' ? 'bg-emerald-600 text-white' : ''}
                    >
                      {MOTION_LABELS[motion.type]}
                    </Badge>
                    {motion.totalMinutes && (
                      <span className="text-xs font-medium text-slate-500">
                        {motion.totalMinutes} min
                        {motion.speakerSeconds ? ` / ${motion.speakerSeconds}s` : ''}
                      </span>
                    )}
                    {motion.status !== 'pending' && (
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        • {motion.status}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                    {motion.title}
                  </p>
                  <p className="text-xs text-slate-500">Proposed by {motion.proposerName}</p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {motion.type === 'moderated_caucus' && (
                    <Button
                      type="button"
                      size="sm"
                      className="bg-[#faa419] text-white hover:bg-[#e2910e]"
                      onClick={() => {
                        handlePass(motion);
                        onLaunchMod(
                          motion.title,
                          (motion.totalMinutes ?? 10) * 60,
                          motion.speakerSeconds ?? 60
                        );
                      }}
                    >
                      <Play className="mr-1 h-3.5 w-3.5" />
                      Launch
                    </Button>
                  )}
                  {motion.type === 'unmoderated_caucus' && (
                    <Button
                      type="button"
                      size="sm"
                      className="bg-[#faa419] text-white hover:bg-[#e2910e]"
                      onClick={() => {
                        handlePass(motion);
                        onLaunchUnmod(motion.title, (motion.totalMinutes ?? 10) * 60);
                      }}
                    >
                      <Play className="mr-1 h-3.5 w-3.5" />
                      Launch
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 text-emerald-600"
                    onClick={() => updateMotionStatus(motion.id, 'passed')}
                    aria-label="Mark motion passed"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 text-red-600"
                    onClick={() => updateMotionStatus(motion.id, 'failed')}
                    aria-label="Mark motion failed"
                  >
                    <XCircle className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-slate-400 hover:text-destructive"
                    onClick={() => removeMotion(motion.id)}
                    aria-label="Delete motion"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
