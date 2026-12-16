// "Links in these answers" (L-2e spec §4.4): the web addresses the AI wrote in its answer text (Markdown link
// targets, bare https:// addresses and www. names). L-2k (owner, 6 Dec 2026): one row per page, named by its host
// (lowercase, as URL gives it, without `www.`) and path, with the full address the answer wrote, so the row opens that very page.
// Personal social media profiles collapse into one row with no address. These are not the sources a model used. Pure.

/** Hosts whose links are people's profiles: shown as one row, never by name. PROPOSED L-2e. */
export const SOCIAL_HOSTS: readonly string[] = [
  'instagram.com',
  'tiktok.com',
  'facebook.com',
  'x.com',
  'twitter.com',
];

/** The row key that stands for every social media profile (the component shows copy.links.social). */
export const SOCIAL = 'social';

export interface LinkCount {
  /** The page as shown: host and path (`timeout.com/london/bars`), or SOCIAL. */
  host: string;
  answers: number;
  /** The full http(s) address the AI wrote first for this page (no `#…`); none for SOCIAL. */
  url?: string;
}

const URL_PATTERN = /\bhttps?:\/\/[^\s<>()[\]"'`]+/gi;
const WWW_PATTERN = /(?<![\w./@:-])www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>()[\]"'`]*)?/gi;

/** Every address one answer's text writes, in order. */
const addresses = (text: string): string[] => [
  ...(text.match(URL_PATTERN) ?? []),
  ...(text.match(WWW_PATTERN) ?? []),
];

/** The distinct hosts one answer's text writes (SOCIAL for a profile). */
export function linkHosts(text: string): Set<string> {
  const hosts = new Set<string>();
  for (const raw of addresses(text)) {
    const page = pageOf(raw);
    if (page) hosts.add(page.host.replace(/\/.*/, ''));
  }
  return hosts;
}

/** Per page, the answers that wrote it (the first address written kept): by count, then alphabetically. */
export function countLinks(texts: readonly string[]): LinkCount[] {
  const counts = new Map<string, LinkCount>();
  for (const text of texts) {
    const seen = new Set<string>();
    for (const raw of addresses(text)) {
      const page = pageOf(raw);
      if (!page || seen.has(page.host)) continue;
      seen.add(page.host);
      const row = counts.get(page.host) ?? page;
      counts.set(page.host, row);
      row.answers += 1;
    }
  }
  return [...counts.values()].sort(
    (a, b) => b.answers - a.answers || a.host.localeCompare(b.host, 'en'),
  );
}

/** One address as a row with no answers yet: host and path, and the full address; SOCIAL for a profile. */
function pageOf(raw: string): LinkCount | undefined {
  const trimmed = raw.replace(/[.,;:!?*_]+$/, '');
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '');
    if (!host.includes('.')) return undefined;
    if (SOCIAL_HOSTS.some((social) => host === social || host.endsWith(`.${social}`))) {
      return { host: SOCIAL, answers: 0 };
    }
    url.hash = '';
    // The query (often utm_source=…) is kept in the address but not in the row's name.
    return { host: host + url.pathname.replace(/\/+$/, ''), answers: 0, url: url.href };
  } catch {
    return undefined;
  }
}
