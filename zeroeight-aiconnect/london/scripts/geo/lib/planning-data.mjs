// Historic England's registers through GOV.UK Planning Data (L-2c spec §2.4): the address of one
// query for exactly the list entries sights.csv cites, and a strict reader of its answer. The answer
// is untrusted data: it is parsed as JSON and only these fields are read, each checked.
//
//   https://www.planning.data.gov.uk/entity.json?dataset=listed-building
//     &reference=1066392&reference=…   the list entry numbers, sorted, so the address is stable
//     &field=reference&field=name&field=point&field=end-date&field=<grade field>
//     &limit=<more than asked>
//
// Only those fields are asked for: the record's `entry-date` changes whenever Planning Data reloads
// the register, and leaving it out keeps a re-download byte-identical until an entry itself changes.

const API = 'https://www.planning.data.gov.uk/entity.json';

/**
 * @param {{ dataset: string, gradeField: string }} register  config CONTEXT_SOURCES entry
 * @param {string[]} references  list entry numbers
 */
export function planningDataUrl({ dataset, gradeField }, references) {
  const sorted = [...new Set(references)].sort((a, b) => Number(a) - Number(b));
  const params = [
    `dataset=${dataset}`,
    ...sorted.map((reference) => `reference=${reference}`),
    ...['reference', 'name', 'point', 'end-date', gradeField].map((field) => `field=${field}`),
    `limit=${sorted.length + 10}`,
  ];
  return `${API}?${params.join('&')}`;
}

/**
 * @param {string} text  the query's answer
 * @param {{ dataset: string, gradeField: string }} register
 * @returns {Map<string, { name: string, position: number[], grade: string }>} by list entry
 * @throws when the answer is not what the query asks for
 */
export function readPlanningDataEntities(text, { dataset, gradeField }) {
  const answer = JSON.parse(text);
  if (!Array.isArray(answer?.entities)) throw new Error(`Planning Data ${dataset}: no entities`);
  if (answer.count_is_capped) throw new Error(`Planning Data ${dataset}: the answer is cut short`);

  const entities = new Map();
  for (const entity of answer.entities) {
    const reference = String(entity.reference ?? '');
    const match = /^POINT \((-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)\)$/.exec(entity.point ?? '');
    if (!/^\d+$/.test(reference) || !match) {
      throw new Error(`Planning Data ${dataset}: entry "${reference}" has no list entry or point`);
    }
    if (entity['end-date']) {
      // An end date means the entry was removed from the register.
      throw new Error(`Planning Data ${dataset}: entry ${reference} ended on ${entity['end-date']}`);
    }
    entities.set(reference, {
      name: String(entity.name ?? ''),
      position: [Number(match[1]), Number(match[2])],
      grade: String(entity[gradeField] ?? ''),
    });
  }
  return entities;
}
