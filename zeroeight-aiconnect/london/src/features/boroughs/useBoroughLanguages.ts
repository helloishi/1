// geo/borough-languages.json through the query cache (L-2e §4.6): fetched once, the first time the languages lines or
// Compare two boroughs need it, memory only. Our own static file, not the API, kept over a session end (keys.ts). A
// failed load writes one console.warn and gives no languages, never the error banner: the lines are context.
// Imported only by lazy modules, so nothing of it is in the start bundle.
import { useQuery } from '@tanstack/react-query';
import { getStaticJson } from '../../api/client';
import { queryKeys } from '../../api/queries/keys';
import {
  BOROUGH_LANGUAGES_FILE,
  readBoroughLanguages,
  type BoroughLanguages,
} from '../../lib/boroughLanguagesFile';

/** undefined while loading; an empty map for good when the file failed. */
export function useBoroughLanguages(): ReadonlyMap<string, BoroughLanguages> | undefined {
  const { data } = useQuery({
    queryKey: queryKeys.boroughLanguages,
    queryFn: loadBoroughLanguages,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
  return data;
}

/** Never rejects, so the query never shows the banner. */
async function loadBoroughLanguages({
  signal,
}: {
  signal: AbortSignal;
}): Promise<ReadonlyMap<string, BoroughLanguages>> {
  try {
    return readBoroughLanguages(await getStaticJson(BOROUGH_LANGUAGES_FILE, { signal }));
  } catch (error) {
    if (signal.aborted) throw error;
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`borough languages unavailable (${reason}); no languages lines`);
    return new Map();
  }
}
