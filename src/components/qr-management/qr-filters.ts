import type { Participant, StaffMember } from '@/types';

export function buildFilterOptions(
  allLabel: string,
  values: Array<string | null | undefined>,
): string[] {
  const unique = Array.from(new Set(values.filter((v): v is string => Boolean(v)))).sort();
  return [allLabel, ...unique];
}

export function filterParticipantsForQr(
  participants: Participant[],
  searchTerm: string,
  selectedSchool: string,
  selectedCommittee: string,
): Participant[] {
  const normalizedQuery = searchTerm.toLowerCase();
  return participants.filter((p) => {
    const matchesQuery =
      p.name.toLowerCase().includes(normalizedQuery) ||
      p.school.toLowerCase().includes(normalizedQuery) ||
      p.committee.toLowerCase().includes(normalizedQuery);
    const matchesSchool = selectedSchool === 'All Schools' || p.school === selectedSchool;
    const matchesCommittee =
      selectedCommittee === 'All Committees' || p.committee === selectedCommittee;
    return matchesQuery && matchesSchool && matchesCommittee;
  });
}

export function filterStaffForQr(
  staff: StaffMember[],
  searchTerm: string,
  selectedRole: string,
  selectedTeam: string,
): StaffMember[] {
  const normalizedQuery = searchTerm.toLowerCase();
  return staff.filter((s) => {
    const matchesQuery =
      s.name.toLowerCase().includes(normalizedQuery) ||
      Boolean(s.role && s.role.toLowerCase().includes(normalizedQuery)) ||
      Boolean(s.team && s.team.toLowerCase().includes(normalizedQuery));
    const matchesRole = selectedRole === 'All Roles' || s.role === selectedRole;
    const matchesTeam = selectedTeam === 'All Teams' || s.team === selectedTeam;
    return matchesQuery && matchesRole && matchesTeam;
  });
}
