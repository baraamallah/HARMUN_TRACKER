import type { LogCategory, LogLevel, SystemLog } from '../types';

export const auditLevels: Record<LogLevel, string> = { error: 'Error', warning: 'Warning', info: 'Info', debug: 'Debug' };

export const auditCategories: Record<LogCategory, string> = {
  security: 'Security', authentication: 'Authentication', data_change: 'Data changes',
  user_action: 'User actions', system_event: 'System events', error: 'Errors',
};

function csvCell(value = '') {
  // Spreadsheet programs can evaluate formula-like cells even when quoted.
  const safe = /^\s*[=+\-@]|^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function auditLogsCsv(logs: SystemLog[]) {
  const header = ['Timestamp', 'Level', 'Category', 'Message', 'User ID', 'User Email', 'User Role', 'Action', 'Resource Type', 'Resource ID', 'Session ID'];
  const rows = logs.map(log => [
    log.timestamp, log.level, log.category, log.message, log.userId, log.userEmail, log.userRole,
    log.action, log.resourceType, log.resourceId, log.sessionId,
  ]);
  return '\uFEFF' + [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
}
