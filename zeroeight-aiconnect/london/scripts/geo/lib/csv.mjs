// A small CSV reader for the L-2c context tables (ORR, ONS Nomis, DfT NaPTAN). RFC 4180: fields
// separated by commas, optionally in double quotes, a doubled quote inside quotes is one quote,
// line breaks inside quotes belong to the field (ORR's headers have them). A UTF-8 byte order mark
// at the start is dropped. Downloaded files are untrusted data: this only splits text, it never
// evaluates anything.

/**
 * @param {string} text
 * @returns {string[][]} rows of fields; empty lines are skipped
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const input = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/**
 * Rows as objects keyed by the header row. Header names are trimmed and their inner line breaks
 * and runs of spaces become one space ("Entries and exits:\nAll tickets" → "Entries and exits: All
 * tickets").
 *
 * @param {string} text
 * @returns {Array<Record<string, string>>}
 */
export function parseCsvObjects(text) {
  const [header, ...rows] = parseCsv(text);
  const keys = header.map((name) => name.replace(/\s+/g, ' ').trim());
  return rows.map((row) => Object.fromEntries(keys.map((key, i) => [key, row[i] ?? ''])));
}

/** "1,234,567" → 1234567; anything that is not a plain whole number → null. */
export function wholeNumber(text) {
  const digits = String(text).replace(/,/g, '').trim();
  return /^\d+$/.test(digits) ? Number(digits) : null;
}

/**
 * "-1,234" → -1234; "1,234" → 1234; anything else → null. ORR Table 1595 has a few small negative
 * flows (its adjustments); they are kept, so sums match ORR's own totals.
 */
export function signedWholeNumber(text) {
  const digits = String(text).replace(/,/g, '').trim();
  return /^-?\d+$/.test(digits) ? Number(digits) : null;
}
