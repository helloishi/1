// The one text fold for type-to-filter: search and every filter combobox match folded titles, so 'Café', 'CAFE' and
// 'cafe' are the same (L1 §2.2 item 3; L-2 spec §2.5.1).

/** 'Café' and 'CAFE' both become 'cafe': NFD, combining marks removed, en-GB lower case. */
export function foldForSearch(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('en-GB');
}
