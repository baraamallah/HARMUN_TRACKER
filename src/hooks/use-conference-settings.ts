'use client';

import { getConferenceSettings } from '@/lib/actions';
import { useLiveData } from './use-live-data';

export function useConferenceSettings(enabled = true) {
  const live = useLiveData(getConferenceSettings, 'workspace', enabled);
  return {
    currentDay: live.data?.current_day,
    restroomThreshold: live.data?.restroom_alert_minutes ?? 10,
  };
}
