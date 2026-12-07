'use client';

import { useState, type RefObject } from 'react';
import { useToast } from '@/hooks/use-toast';
import { switchConferenceDayAction } from '@/lib/actions';
import { DAY_LABELS, formatDaySwitchError, type DaySwitch } from './conference-settings-helpers';

export function useConferenceDaySwitch({
  pendingRef,
  setOperation,
  onRefresh,
}: {
  pendingRef: RefObject<boolean>;
  setOperation: (next: 'save' | 'day' | null) => void;
  onRefresh: () => void;
}) {
  const { toast } = useToast();
  const [pendingDay, setPendingDay] = useState<DaySwitch>();
  const [dayError, setDayError] = useState('');

  function requestSwitch(nextSwitch: DaySwitch) {
    setDayError('');
    setPendingDay(nextSwitch);
  }

  function dismissSwitch() {
    if (!pendingRef.current) setPendingDay(undefined);
  }

  async function confirmSwitch() {
    if (!pendingDay || pendingRef.current) return;
    pendingRef.current = true;
    setOperation('day');
    setDayError('');
    try {
      const result = await switchConferenceDayAction(pendingDay.to, pendingDay.from);
      setPendingDay(undefined);
      onRefresh();
      toast({ title: `${DAY_LABELS[pendingDay.to]} is now active`, description: result.message });
    } catch (failure) {
      onRefresh();
      setDayError(formatDaySwitchError(failure));
    } finally {
      pendingRef.current = false;
      setOperation(null);
    }
  }

  return { pendingDay, dayError, requestSwitch, dismissSwitch, confirmSwitch };
}
