import { getSupabase, requireData } from '@/lib/supabase';
import { matchesSearch } from '@/lib/dashboard-filters';
import type { LogCategory, LogLevel, SystemLog, UserRole } from '@/types';

interface LogFilters {
  level?: LogLevel;
  category?: LogCategory;
  userId?: string;
  startDate?: Date;
  endDate?: Date;
  searchTerm?: string;
  limit?: number;
  signal?: AbortSignal;
}

interface AuditRow {
  id: number; created_at: string; level: LogLevel; category: LogCategory; message: string;
  actor_id?: string; actor_email?: string; actor_role?: UserRole; action?: string;
  resource_type?: string; resource_id?: string; details?: object;
}

async function getLogs(filters: LogFilters = {}): Promise<SystemLog[]> {
  const limit = filters.limit ?? 100;
  const logs: SystemLog[] = [];
  let cursor: AuditRow | undefined;
  while (logs.length < limit) {
    const pageSize = filters.searchTerm ? 100 : Math.min(100, limit - logs.length);
    let query = getSupabase().from('audit_logs').select('*').order('created_at', { ascending: false })
      .order('id', { ascending: false }).limit(pageSize);
    if (cursor) query = query.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`);
    if (filters.level) query = query.eq('level', filters.level);
    if (filters.category) query = query.eq('category', filters.category);
    if (filters.userId) query = query.eq('actor_id', filters.userId);
    if (filters.startDate) query = query.gte('created_at', filters.startDate.toISOString());
    if (filters.endDate) query = query.lte('created_at', filters.endDate.toISOString());
    if (filters.signal) query = query.abortSignal(filters.signal);
    const rows = requireData(await query.returns<AuditRow[]>()) ?? [];
    for (const row of rows) {
      if (filters.searchTerm && !matchesSearch(
        [row.message, row.actor_email, row.actor_id, row.action, row.resource_type, row.resource_id, String(row.id)], filters.searchTerm,
      )) continue;
      logs.push({
        id: String(row.id), timestamp: row.created_at, level: row.level, category: row.category, message: row.message,
        userId: row.actor_id, userEmail: row.actor_email, userRole: row.actor_role, action: row.action,
        resourceType: row.resource_type, resourceId: row.resource_id, details: row.details,
      });
    }
    if (rows.length < pageSize) break;
    cursor = rows[rows.length - 1];
  }
  return logs.slice(0, limit);
}

export const logger = {
  getLogs,
  getRecentErrors: () => getLogs({ level: 'error' }),
  getUserActivity: (userId: string) => getLogs({ userId }),
  getSystemEvents: () => getLogs({ category: 'system_event' }),
  async clearLogs(before = new Date()) {
    const deletedCount = requireData(await getSupabase().rpc('clear_audit_logs', { p_before: before.toISOString() }));
    return { success: true, deletedCount };
  },
};

export async function logUserAction(action: string, resourceType?: string, resourceId?: string) {
  try {
    await getSupabase().rpc('record_activity', { p_action: action, p_resource_type: resourceType, p_resource_id: resourceId });
  } catch {
    // Optional activity logging must not prevent sign-out or dismissing an alert.
  }
}
