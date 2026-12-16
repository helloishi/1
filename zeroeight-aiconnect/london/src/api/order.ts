// The one order of answers everywhere: newest first, created_at descending, then id descending (spec §2.2). Rows
// arrive unsorted from the API (c:413-457), so the front sorts them.

import type { Answer } from './model';

export function compareNewestFirst(a: Answer, b: Answer): number {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return b.id - a.id;
}
