// OS name capitals (L-2c spec §2.6, A6).
//
// OS Open Roads `name1` (and some other OS names) write roman numerals in title case
// ("William Iv Street", "Charles Ii Street") and Mc names without the inner capital
// ("Mcleod Road"). This file fixes exactly those two things, at build time only (never at run
// time in the app), with one generic rule each:
//
//   1. a whole word that is one of Ii, Iii, Iv, Vi, Vii, Viii, Ix, Xi, Xii → upper case
//      ("William Iv Street" → "William IV Street"). "V" and "X" alone are left as they are:
//      as single letters they are far more often initials or words than numerals;
//   2. "Mc" + a lower-case letter at the start of a word → "Mc" + that letter in capitals
//      ("Mcleod Road" → "McLeod Road"). "Mac" is never touched (Macclesfield, Mackenzie).
//
// Nothing else is changed. Words such as "Of", "And", "The", "Upon" in the middle of a name are
// only reported for review (`namesToReview`), never changed automatically.
//
// `normaliseOsName` must stay self-contained (no imports, no outer variables): mapshaper's `-each`
// expressions cannot import, so `OS_NAME_FUNCTION_SOURCE` below passes its source text into them.

/**
 * @param {string | null | undefined} name  an OS name as given
 * @returns {string | null | undefined}     the same name with the two fixes above
 */
export function normaliseOsName(name) {
  if (typeof name !== 'string' || name === '') return name;
  const romanWords = ['Ii', 'Iii', 'Iv', 'Vi', 'Vii', 'Viii', 'Ix', 'Xi', 'Xii'];
  return name
    .split(' ')
    .map((word) => {
      if (romanWords.includes(word)) return word.toUpperCase();
      if (/^Mc[a-z]/.test(word)) return `Mc${word.charAt(2).toUpperCase()}${word.slice(3)}`;
      return word;
    })
    .join(' ');
}

/**
 * The function's source, for a mapshaper `-each` expression:
 *   `name = (${OS_NAME_FUNCTION_SOURCE})(name1)`
 */
export const OS_NAME_FUNCTION_SOURCE = normaliseOsName.toString();

/** Mid-name words the build lists for a person to look at (never changed automatically). */
const REVIEW_WORDS = ['Of', 'And', 'The', 'Upon'];

/** Upper-case roman numerals as the rule writes them. */
const ROMAN_UPPER = ['II', 'III', 'IV', 'VI', 'VII', 'VIII', 'IX', 'XI', 'XII'];

/**
 * The review lists the build prints (spec §2.6), read from the names as published (after the fix):
 *   - `fixed`: names with a roman numeral in capitals or a "Mc" + capital, i.e. every name the rule
 *     wrote (and any OS already wrote that way);
 *   - `midNameCapitals`: names with "Of", "And", "The" or "Upon" after the first word, which the
 *     rule does not touch.
 *
 * @param {Iterable<string>} names  published names
 * @returns {{ fixed: string[], midNameCapitals: string[] }}  each sorted and unique
 */
export function namesToReview(names) {
  const unique = [...new Set(names)].filter((name) => typeof name === 'string' && name !== '');
  const words = (name) => name.split(' ');
  const fixed = unique.filter((name) =>
    words(name).some((word) => ROMAN_UPPER.includes(word) || /^Mc[A-Z]/.test(word)));
  const midNameCapitals = unique.filter((name) =>
    words(name).slice(1).some((word) => REVIEW_WORDS.includes(word)));
  return { fixed: fixed.sort(), midNameCapitals: midNameCapitals.sort() };
}
