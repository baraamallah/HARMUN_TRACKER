import { getParticipantById, setParticipantAttendance } from '@/lib/actions';
import type { ActionResult, AttendanceStatus, ConferenceDay } from '@/types';

export async function quickSetParticipantStatusClient(
  id: string, status: AttendanceStatus, options?: { isCheckIn?: boolean; day?: ConferenceDay }
): Promise<ActionResult> {
  return updateAttendance(id, status, options?.isCheckIn ? 'check_in' : 'status', options?.day);
}

export async function resetParticipantAttendanceClient(id: string, day?: ConferenceDay): Promise<ActionResult> {
  return updateAttendance(id, 'Absent', 'reset', day);
}

async function updateAttendance(id: string, status: AttendanceStatus, operation: 'status' | 'check_in' | 'reset',
  day?: ConferenceDay): Promise<ActionResult> {
  if (!id) return { success: false, message: 'Participant ID is required.', errorType: 'missing_id' };
  try {
    await setParticipantAttendance([id], status, operation, day);
    const participant = await getParticipantById(id);
    return { success: true, message: 'Attendance saved.', participant: participant ?? undefined };
  } catch (error) {
    return { success: false, message: error instanceof Error ? error.message : 'Could not save attendance.' };
  }
}
