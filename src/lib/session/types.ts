export type RollCallStatus = 'unmarked' | 'present' | 'present_and_voting' | 'absent';
export type VoteChoice = 'yes' | 'no' | 'abstain' | 'pass' | 'none';
export type VoteMode = 'procedural' | 'substantive';
export type MajorityRule = 'simple' | 'two_thirds';

export interface CommitteeMember {
  id: string;
  participantId?: string;
  name: string;
  code?: string; // ISO alpha-2 for flags
  isCustom?: boolean;
  isObserver?: boolean;
  hasVeto?: boolean;
  rollCall: RollCallStatus;
}

export type MotionType =
  | 'moderated_caucus'
  | 'unmoderated_caucus'
  | 'extend_caucus'
  | 'set_speaker_time'
  | 'close_debate'
  | 'table_debate'
  | 'suspend_meeting'
  | 'adjourn_meeting'
  | 'custom';

export interface SessionMotion {
  id: string;
  type: MotionType;
  title: string;
  proposerId: string;
  proposerName: string;
  totalMinutes?: number;
  speakerSeconds?: number;
  votesFor?: number;
  votesAgainst?: number;
  status: 'pending' | 'passed' | 'failed';
  createdAt: number;
}

export interface ModCaucusState {
  topic: string;
  totalSeconds: number;
  speakerSeconds: number;
  queue: string[];
  currentSpeakerId: string | null;
}

export interface UnmodCaucusState {
  topic: string;
  totalSeconds: number;
}

export interface SingleSpeakerState {
  label: string;
  speakerId: string | null;
  speakerSeconds: number;
}

export interface VotingState {
  title: string;
  mode: VoteMode;
  majorityRule: MajorityRule;
  votes: Record<string, VoteChoice>;
  isOpen: boolean;
}

export interface MunSessionState {
  committeeName: string;
  linkedCommittee?: string | null;
  agenda: string;
  members: CommitteeMember[];
  rollCallCompleted: boolean;
  gsl: {
    speakerSeconds: number;
    queue: string[];
    currentSpeakerId: string | null;
  };
  motions: SessionMotion[];
  mod: ModCaucusState;
  unmod: UnmodCaucusState;
  singleSpeaker: SingleSpeakerState;
  voting: VotingState;
  updatedAt: number;
}

export interface CommitteeExportFile {
  version: 1;
  committeeName: string;
  agenda?: string;
  members: Array<{
    id?: string;
    name: string;
    code?: string;
    isCustom?: boolean;
    isObserver?: boolean;
    hasVeto?: boolean;
  }>;
  exportedAt: string;
}
