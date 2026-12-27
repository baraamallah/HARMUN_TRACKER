import { COUNTRY_BY_CODE, UN_MEMBER_STATES } from './countries';
import type { CommitteeMember } from './types';

export interface CommitteeTemplate {
  id: string;
  shortName: string;
  fullName: string;
  description: string;
  countryCodes: string[];
  vetoCodes?: string[];
  observerCodes?: string[];
}

const ALL_CODES = UN_MEMBER_STATES.map((c) => c.code);

export const COMMITTEE_TEMPLATES: CommitteeTemplate[] = [
  {
    id: 'unsc',
    shortName: 'UN Security Council',
    fullName: 'United Nations Security Council',
    description: '15 members including the 5 permanent veto-holding members (P5).',
    countryCodes: ['cn', 'fr', 'ru', 'gb', 'us', 'dz', 'dk', 'gr', 'gy', 'pk', 'pa', 'kr', 'sl', 'si', 'so'],
    vetoCodes: ['cn', 'fr', 'ru', 'gb', 'us'],
  },
  {
    id: 'unga',
    shortName: 'UN General Assembly',
    fullName: 'United Nations General Assembly',
    description: 'All 193 UN Member States plus 2 Observer States.',
    countryCodes: ALL_CODES,
    observerCodes: ['va', 'ps'],
  },
  {
    id: 'hrc',
    shortName: 'UN Human Rights Council',
    fullName: 'United Nations Human Rights Council',
    description: '47 elected member states promoting human rights worldwide.',
    countryCodes: [
      'al', 'dz', 'ar', 'bd', 'be', 'bj', 'br', 'bg', 'bi', 'cl', 'cn', 'cr', 'ci', 'cu', 'cy',
      'cd', 'do', 'er', 'et', 'fi', 'fr', 'gm', 'ge', 'de', 'gh', 'hn', 'in', 'id', 'jp', 'ke',
      'kw', 'kg', 'lt', 'lu', 'mw', 'mv', 'mx', 'ma', 'nl', 'pa', 'py', 'pe', 'qa', 'ro', 'sn',
      'za', 'sd',
    ],
  },
  {
    id: 'ecosoc',
    shortName: 'ECOSOC',
    fullName: 'United Nations Economic and Social Council',
    description: '54 member states coordinating economic, social, and environmental policy.',
    countryCodes: [
      'dz', 'ag', 'ar', 'au', 'at', 'az', 'bd', 'be', 'bw', 'br', 'bg', 'ca', 'cl', 'cn', 'co',
      'cr', 'ci', 'cz', 'dk', 'dj', 'ec', 'fr', 'de', 'gh', 'in', 'id', 'it', 'jp', 'ke', 'la',
      'mx', 'ma', 'nl', 'ng', 'pk', 'pa', 'py', 'pe', 'pl', 'qa', 'kr', 'sa', 'sn', 'sk', 'za',
      'es', 'se', 'ch', 'tz', 'th', 'tn', 'tr', 'gb', 'us',
    ],
  },
  {
    id: 'unicef',
    shortName: 'UNICEF',
    fullName: "United Nations Children's Fund Executive Board",
    description: '36 Executive Board member states focused on children worldwide.',
    countryCodes: [
      'dz', 'au', 'at', 'bd', 'be', 'br', 'bg', 'ca', 'cl', 'cn', 'co', 'cr', 'ci', 'dk', 'eg',
      'fi', 'fr', 'de', 'gh', 'in', 'id', 'it', 'jp', 'ke', 'mx', 'ma', 'nl', 'ng', 'no', 'pk',
      'pe', 'pl', 'kr', 'se', 'gb', 'us',
    ],
  },
  {
    id: 'who',
    shortName: 'WHO',
    fullName: 'World Health Organization Executive Board',
    description: '34 Executive Board member states steering global public health.',
    countryCodes: [
      'au', 'bd', 'bb', 'br', 'bg', 'cm', 'ca', 'cn', 'km', 'dk', 'eg', 'fr', 'de', 'in', 'id',
      'jp', 'jo', 'ke', 'ls', 'mv', 'mx', 'ma', 'nl', 'no', 'pk', 'pe', 'qa', 'kr', 'sa', 'sn',
      'ch', 'th', 'gb', 'us',
    ],
  },
  {
    id: 'unhcr',
    shortName: 'UNHCR',
    fullName: 'UN High Commissioner for Refugees',
    description: 'Broad representation for refugee protection and humanitarian response.',
    countryCodes: ALL_CODES.slice(0, 160),
    observerCodes: ['va', 'ps'],
  },
  {
    id: 'eu',
    shortName: 'European Union',
    fullName: 'European Union Council',
    description: 'All 27 member states of the European Union.',
    countryCodes: [
      'at', 'be', 'bg', 'hr', 'cy', 'cz', 'dk', 'ee', 'fi', 'fr', 'de', 'gr', 'hu', 'ie', 'it',
      'lv', 'lt', 'lu', 'mt', 'nl', 'pl', 'pt', 'ro', 'sk', 'si', 'es', 'se',
    ],
  },
  {
    id: 'nato',
    shortName: 'NATO',
    fullName: 'North Atlantic Treaty Organization',
    description: 'North Atlantic Council member states.',
    countryCodes: [
      'al', 'be', 'bg', 'ca', 'hr', 'cz', 'dk', 'ee', 'fi', 'fr', 'de', 'gr', 'hu', 'is', 'it',
      'lv', 'lt', 'lu', 'me', 'nl', 'mk', 'no', 'pl', 'pt', 'ro', 'sk', 'si', 'es', 'se', 'tr',
      'gb', 'us',
    ],
  },
  {
    id: 'g20',
    shortName: 'G20',
    fullName: 'Group of Twenty',
    description: 'Major advanced and emerging economies.',
    countryCodes: [
      'ar', 'au', 'br', 'ca', 'cn', 'fr', 'de', 'in', 'id', 'it', 'jp', 'mx', 'kr', 'ru', 'sa',
      'za', 'tr', 'gb', 'us',
    ],
  },
  {
    id: 'au',
    shortName: 'African Union',
    fullName: 'African Union Assembly',
    description: 'Member states across the African continent.',
    countryCodes: [
      'dz', 'ao', 'bj', 'bw', 'bf', 'bi', 'cv', 'cm', 'cf', 'td', 'km', 'cg', 'ci', 'cd', 'dj',
      'eg', 'gq', 'er', 'sz', 'et', 'ga', 'gm', 'gh', 'gn', 'gw', 'ke', 'ls', 'lr', 'ly', 'mg',
      'mw', 'ml', 'mr', 'mu', 'ma', 'mz', 'na', 'ne', 'ng', 'rw', 'st', 'sn', 'sc', 'sl', 'so',
      'za', 'ss', 'sd', 'tz', 'tg', 'tn', 'ug', 'zm',
    ],
  },
  {
    id: 'asean',
    shortName: 'ASEAN',
    fullName: 'Association of Southeast Asian Nations',
    description: '11 Southeast Asian member and observer states.',
    countryCodes: ['bn', 'kh', 'id', 'la', 'my', 'mm', 'ph', 'sg', 'th', 'tl', 'vn'],
  },
];

export function buildMembersFromTemplate(template: CommitteeTemplate): CommitteeMember[] {
  const vetoSet = new Set(template.vetoCodes ?? []);
  const observerSet = new Set(template.observerCodes ?? []);
  return template.countryCodes
    .map((code) => COUNTRY_BY_CODE.get(code))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
    .map((entry) => ({
      id: `country-${entry.code}`,
      name: entry.name,
      code: entry.code,
      isCustom: false,
      isObserver: observerSet.has(entry.code) || Boolean(entry.defaultObserver),
      hasVeto: vetoSet.has(entry.code),
      rollCall: 'unmarked',
    }));
}
