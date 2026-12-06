import assert from 'node:assert/strict';
import test from 'node:test';
import * as XLSX from 'xlsx';
import { readRosterCsv } from '../src/lib/roster-csv';

test('Excel exports preserve sheets, column widths, Unicode text and numeric totals', () => {
  const workbook = XLSX.utils.book_new();
  const rows = [{ Name: 'Test Delegate — مندوب', Notes: '=1+1', 'Day 1': 'Yes' }];
  const participants = XLSX.utils.json_to_sheet(rows);
  participants['!cols'] = [{ wch: 25 }, { wch: 30 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(workbook, participants, 'Participants');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([{ Total: 1 }]), 'Summary');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([{ Count: 1 }]), 'Daily Breakdown');

  const data = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx', cellStyles: true });
  const restored = XLSX.read(data, { type: 'buffer', cellStyles: true });
  assert.deepEqual(restored.SheetNames, ['Participants', 'Summary', 'Daily Breakdown']);
  assert.deepEqual(XLSX.utils.sheet_to_json(restored.Sheets.Participants), rows);
  assert.equal(restored.Sheets.Participants.B2.t, 's');
  assert.equal(restored.Sheets.Participants.B2.f, undefined);
  assert.equal(restored.Sheets.Summary.A2.v, 1);
  assert.equal(restored.Sheets['Daily Breakdown'].A2.v, 1);
  assert.ok(restored.Sheets.Participants['!cols']?.[0].width);
});

test('CSV import preserves empty cells, quoted multiline values, and leading-zero IDs', async () => {
  const csv = '\uFEFFid,name,school,committee,country,notes\r\n001,"Mansour, Adam",Cedar Academy,DISEC,,"First line\nHe said ""hello"""';
  const rows = await readRosterCsv(csv, ['name', 'school', 'committee']);
  assert.deepEqual(rows, [{
    id: '001', name: 'Mansour, Adam', school: 'Cedar Academy', committee: 'DISEC', country: '',
    notes: 'First line\nHe said "hello"',
  }]);
  await assert.rejects(readRosterCsv(csv, ['role']), /Required columns/);
});
