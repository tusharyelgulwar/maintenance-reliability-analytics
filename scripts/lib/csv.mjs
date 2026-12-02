export function parseCsvRows(text) {
  const input = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        value += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        value += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(value);
      value = '';
    } else if (char === '\n' || char === '\r') {
      if (row.length || value !== '') {
        row.push(value);
        rows.push(row);
      }
      row = [];
      value = '';
      if (char === '\r' && input[i + 1] === '\n') i++;
    } else {
      value += char;
    }
  }

  if (quoted) throw new Error('CSV ended inside a quoted field.');
  if (value.length || row.length) {
    row.push(value);
    rows.push(row);
  }
  if (!rows.length) return [];
  return rows;
}

export function parseCsvObjects(text) {
  const [headers, ...records] = parseCsvRows(text);
  if (!headers) return [];
  return records.map((record, rowIndex) => {
    if (record.length > headers.length) {
      throw new Error(`CSV row ${rowIndex + 2} has more values than the header.`);
    }
    return Object.fromEntries(headers.map((header, index) => [header, record[index] ?? '']));
  });
}

