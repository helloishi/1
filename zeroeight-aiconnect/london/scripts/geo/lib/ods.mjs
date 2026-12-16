// Reads one sheet of an OpenDocument spreadsheet (.ods) as rows of text, for the DCMS museum
// visits table (L-2c spec §3). An .ods file is a zip with the cells in content.xml; we extract only
// that file (lib/unzip.mjs: bare names, nothing run) and read the table cells with a few regular
// expressions. Enough for DCMS's plain tables: a cell's value is its `office:value` when it has one
// (numbers), else its text; repeated empty cells are expanded up to a limit.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { extractMatching } from '../../lib/unzip.mjs';

/** Repeated cells beyond this are trailing padding (LibreOffice writes 16 000+); not expanded. */
const MAX_REPEAT = 1000;

const XML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

/**
 * @param {string} odsPath
 * @param {string} extractDir  an empty folder of its own in the cache
 * @param {string} sheetName   e.g. "Table_1a"
 * @returns {Promise<string[][]>}
 */
export async function readOdsSheet(odsPath, extractDir, sheetName) {
  await extractMatching(odsPath, extractDir, /^content\.xml$/);
  const xml = await readFile(join(extractDir, 'content.xml'), 'utf8');

  const start = xml.indexOf(`<table:table table:name="${sheetName}"`);
  if (start < 0) throw new Error(`${odsPath}: no sheet "${sheetName}"`);
  const end = xml.indexOf('</table:table>', start);
  const sheet = xml.slice(start, end);

  const rows = [];
  for (const [, rowXml] of sheet.matchAll(/<table:table-row[^>]*>([\s\S]*?)<\/table:table-row>/g)) {
    const cells = [];
    const cellPattern = /<table:table-cell([^>]*?)(?:\/>|>([\s\S]*?)<\/table:table-cell>)/g;
    for (const [, attributes, inner = ''] of rowXml.matchAll(cellPattern)) {
      const repeat = Number(attributes.match(/table:number-columns-repeated="(\d+)"/)?.[1] ?? 1);
      const value = attributes.match(/office:value="([^"]*)"/)?.[1];
      const text = value ?? decodeXml(inner.replace(/<text:line-break\/>/g, ' ').replace(/<[^>]+>/g, ''));
      for (let i = 0; i < Math.min(repeat, MAX_REPEAT); i++) cells.push(text);
    }
    rows.push(cells);
  }
  return rows;
}

function decodeXml(text) {
  return text.replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => XML_ENTITIES[name]);
}
