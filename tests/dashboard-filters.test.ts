import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesSearch, filterParticipantDirectory, filterStaffDirectory, safePage } from '../src/lib/dashboard-filters';
import type { Participant, StaffMember } from '../src/types';
const people: Participant[] = [{id:'2',name:'Zara Ali',school:'RHHS',committee:'GA',status:'Absent'}, {id:'1',name:'Adam Noor',school:'HHHS',committee:'HRC',status:'Present'}];
test('search matches multiple terms across fields, case insensitive',()=>{assert.equal(matchesSearch(['Zara Ali','RHHS'],'  RHHS zara  '),true);assert.equal(matchesSearch(['Zara Ali','RHHS'],'Zara HRC'),false);});
test('search matches accented names with or without accents', () => {
  assert.equal(matchesSearch(['Léïla', 'DISEC'], 'leila disec'), true);
  assert.equal(matchesSearch(['Leila'], 'Léïla'), true);
});
test('directory filters combine and preserve source order',()=>{assert.deepEqual(filterParticipantDirectory(people,'','All Schools','All Committees').map(p=>p.id),['1','2']);assert.equal(people[0].id,'2');assert.deepEqual(filterParticipantDirectory(people,'Ali','RHHS','GA').map(p=>p.id),['2']);assert.equal(filterParticipantDirectory(people,'Ali','RHHS','HRC').length,0);});
test('updated snapshots retain old records and include matching new records',()=>{const updated=[...people,{...people[0],id:'3',name:'Sam Ali'}];assert.equal(filterParticipantDirectory(updated,'Ali','All Schools','All Committees').length,2);});
test('staff search handles optional fields and combines team filter',()=>{const staff:StaffMember[]=[{id:'s1',name:'Sam',role:'Logistics',status:'On Duty',team:'Operations'}];assert.equal(filterStaffDirectory(staff,'logistics','Operations').length,1);assert.equal(filterStaffDirectory(staff,'Sam','Security').length,0);});
test('pagination recovers when filters or live deletions shrink the result',()=>{assert.equal(safePage(8,11,10),2);assert.equal(safePage(3,0,10),1);assert.equal(safePage(1,100,10),1);});
