// Questions about access are never shown (L-2d §4, H38): a wrong AI answer about step-free entry or an accessible
// toilet can send someone to a door they cannot use. A text is about access when it holds one of these phrases, in
// any case. Phrases, not single words: plain `accessible`, `lift`, `ramp` and `Blue Badge` are left out on purpose
// (`accessible by Tube`, `a lift to the roof bar`, `a Blue Badge guide`). A phrasing outside the list would still
// show; How we count says the rule. The list was checked against every question of the 28 Nov tables (none matches)
// and the access pack's own questions (docs/access-test-2026-12/questions.csv: all match but Q04 quiet space and Q11
// places to sit, ordinary words a café question uses too). Pure.

const ACCESS_PHRASES = [
  'step-free',
  'step free',
  'stepfree',
  'wheelchair',
  'accessible toilet',
  'accessible loo',
  'accessible bathroom',
  'accessible restroom',
  'accessible entrance',
  'accessible venue',
  'accessible parking',
  'accessible seating',
  'accessible lift',
  'lift access',
  'disabled access',
  'disabled toilet',
  'disabled parking',
  'disabled-friendly',
  'disabled friendly',
  'disabled visitors',
  'level access',
  'without using stairs',
  'without stairs',
  'without steps',
  'relaxed performance',
  'relaxed session',
  'companion ticket',
  'hearing loop',
  'induction loop',
  'audio loop',
  'assistive listening',
  'changing places',
  'blue badge bay',
  'blue badge parking',
  'blue badge holder',
  'mobility scooter',
  'assistance dog',
  'accessibility',
] as const;

/** The text names access in one of the listed phrases. */
export function mentionsAccess(text: string): boolean {
  const lower = text.toLowerCase();
  return ACCESS_PHRASES.some((phrase) => lower.includes(phrase));
}

/** A question about access: its answers are never requested or drawn. */
export function isAccessQuestion(text: string): boolean {
  return mentionsAccess(text);
}
