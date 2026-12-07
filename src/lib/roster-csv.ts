export async function readRosterCsv(text: string, requiredHeaders: string[]) {
  const { read, utils } = await import('xlsx');
  const workbook = read(text.replace(/^\uFEFF/, ''), { type: 'string', raw: true, FS: ',' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const [header, ...rows] = sheet ? utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '', blankrows: false }) : [];
  if (!header || !rows.length) throw new Error('The CSV needs a header and at least one data row.');
  const columns = header.map(key => String(key).trim().toLowerCase().replace(/\s+/g, ''));
  const availableHeaders = new Set(columns);
  if (requiredHeaders.some(key => !availableHeaders.has(key))) {
    throw new Error('Required columns are ' + requiredHeaders.join(', ') + '.');
  }
  return rows.map(row => Object.fromEntries(columns.map((key, index) => [key, String(row[index] ?? '').trim()])));
}
