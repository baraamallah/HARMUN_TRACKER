import type { Participant, StaffMember } from '@/types';

export function matchesSearch(values: Array<string | undefined>, search: string): boolean {
  const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const terms = normalize(search).trim().split(/\s+/).filter(Boolean);
  const text = normalize(values.filter(Boolean).join(' '));
  return terms.every(term => text.includes(term));
}
export function filterParticipantDirectory(items: Participant[], search: string, school: string, committee: string) {
  return items.filter(item => (school === 'All Schools' || item.school === school)
    && (committee === 'All Committees' || item.committee === committee)
    && matchesSearch([item.name, item.id, item.school, item.committee, item.country], search))
    .sort((a, b) => a.name.localeCompare(b.name));
}
export function filterStaffDirectory(items: StaffMember[], search: string, team: string) {
  return items.filter(item => (team === 'All Teams' || item.team === team)
    && matchesSearch([item.name, item.id, item.role, item.department, item.team], search))
    .sort((a, b) => a.name.localeCompare(b.name));
}
export function safePage(page: number, total: number, pageSize: number) {
  return Math.max(1, Math.min(page, Math.max(1, Math.ceil(total / pageSize))));
}
