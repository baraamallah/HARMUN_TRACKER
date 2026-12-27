import type { CommitteeExportFile, CommitteeMember, MunSessionState } from './types';

export const SESSION_STORAGE_KEY = 'harmun_session_state_v1';

export function createEmptySessionState(): MunSessionState {
  return {
    committeeName: 'Your Committee',
    agenda: '',
    members: [],
    rollCallCompleted: false,
    gsl: {
      speakerSeconds: 60,
      queue: [],
      currentSpeakerId: null,
    },
    motions: [],
    mod: {
      topic: '',
      totalSeconds: 600,
      speakerSeconds: 60,
      queue: [],
      currentSpeakerId: null,
    },
    unmod: {
      topic: '',
      totalSeconds: 600,
    },
    singleSpeaker: {
      label: 'Single Speaker',
      speakerId: null,
      speakerSeconds: 60,
    },
    voting: {
      title: 'Draft Resolution',
      mode: 'substantive',
      majorityRule: 'simple',
      votes: {},
      isOpen: false,
    },
    updatedAt: Date.now(),
  };
}

export function loadSessionState(): MunSessionState {
  if (typeof window === 'undefined') return createEmptySessionState();
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return createEmptySessionState();
    const parsed = JSON.parse(raw) as Partial<MunSessionState>;
    const base = createEmptySessionState();
    return {
      ...base,
      ...parsed,
      members: Array.isArray(parsed.members) ? parsed.members : [],
      motions: Array.isArray(parsed.motions) ? parsed.motions : [],
      gsl: { ...base.gsl, ...(parsed.gsl ?? {}) },
      mod: { ...base.mod, ...(parsed.mod ?? {}) },
      unmod: { ...base.unmod, ...(parsed.unmod ?? {}) },
      singleSpeaker: { ...base.singleSpeaker, ...(parsed.singleSpeaker ?? {}) },
      voting: { ...base.voting, ...(parsed.voting ?? {}) },
    };
  } catch {
    return createEmptySessionState();
  }
}

export function saveSessionState(state: MunSessionState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ ...state, updatedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota errors in private browsing.
  }
}

export function exportCommitteeJson(state: MunSessionState): void {
  const payload: CommitteeExportFile = {
    version: 1,
    committeeName: state.committeeName,
    agenda: state.agenda || undefined,
    members: state.members.map((m) => ({
      id: m.id,
      name: m.name,
      code: m.code,
      isCustom: m.isCustom,
      isObserver: m.isObserver,
      hasVeto: m.hasVeto,
    })),
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const slug = state.committeeName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'committee';
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${slug}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function parseCommitteeImport(rawText: string): {
  committeeName: string;
  agenda?: string;
  members: CommitteeMember[];
} {
  const data = JSON.parse(rawText) as Partial<CommitteeExportFile>;
  if (!data || !Array.isArray(data.members)) {
    throw new Error('Invalid committee file. Expected a JSON file with a "members" list.');
  }
  const seen = new Set<string>();
  const members: CommitteeMember[] = [];
  for (const item of data.members) {
    const name = typeof item?.name === 'string' ? item.name.trim() : '';
    if (!name) continue;
    const id =
      typeof item.id === 'string' && item.id.trim()
        ? item.id.trim()
        : item.code
          ? `country-${item.code.toLowerCase()}`
          : `custom-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    if (seen.has(id)) continue;
    seen.add(id);
    members.push({
      id,
      name,
      code: typeof item.code === 'string' ? item.code.toLowerCase() : undefined,
      isCustom: Boolean(item.isCustom),
      isObserver: Boolean(item.isObserver),
      hasVeto: Boolean(item.hasVeto),
      rollCall: 'unmarked',
    });
  }
  return {
    committeeName:
      typeof data.committeeName === 'string' && data.committeeName.trim()
        ? data.committeeName.trim()
        : 'Imported Committee',
    agenda: typeof data.agenda === 'string' ? data.agenda : undefined,
    members,
  };
}

export function computeMajorities(members: CommitteeMember[]) {
  const votingMembers = members.filter((m) => !m.isObserver);
  const presentMembers = members.filter(
    (m) => m.rollCall === 'present' || m.rollCall === 'present_and_voting'
  );
  const presentVoting = members.filter(
    (m) => !m.isObserver && (m.rollCall === 'present' || m.rollCall === 'present_and_voting')
  );
  const presentCount = presentMembers.length;
  const quorumBasis = presentVoting.length || votingMembers.length;
  const simpleMajority = quorumBasis > 0 ? Math.floor(quorumBasis / 2) + 1 : 0;
  const twoThirdsMajority = quorumBasis > 0 ? Math.ceil((quorumBasis * 2) / 3) : 0;

  return {
    totalMembers: members.length,
    votingTotal: votingMembers.length,
    presentCount,
    presentVotingCount: presentVoting.length,
    simpleMajority,
    twoThirdsMajority,
  };
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
