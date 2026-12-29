import searchIndex from '../../data/packs/search-index.json';

export type SearchStatus = 'verified' | 'unverified' | 'gap';
export type SearchKind = 'track' | 'door';

export interface SearchTrace {
  kind: 'book' | 'blueprint' | 'classroom';
  ref: string;
  status: SearchStatus;
}

export interface SearchEntry {
  id: string;
  kind: SearchKind;
  targetId: string;
  title: string;
  synonyms: string[];
  clues: string[];
  steps: string[];
  trackId: string | null;
  chapter: string | null;
  group: 'book' | 'blueprint' | 'classroom' | null;
  status: SearchStatus;
  sourceText: string;
  trace: SearchTrace | null;
}

export interface SearchFilters {
  trackId?: string;
  chapter?: string;
  status?: SearchStatus | 'all';
}

export interface SearchHit {
  entry: SearchEntry;
  score: number;
}

export const SEARCH_INDEX_ENTRIES = searchIndex.entries as SearchEntry[];

export function normalizeSearchText(value: string): string {
  return value
    .toLocaleLowerCase('en-US')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function hasPrefix(term: string, values: string[]): boolean {
  return values.some((value) => normalizeSearchText(value).split(' ').some((word) => word.startsWith(term)));
}

function scoreEntry(entry: SearchEntry, terms: string[], normalizedQuery: string): number | null {
  let score = 0;
  for (const term of terms) {
    if (hasPrefix(term, [entry.title])) score += 400;
    else if (hasPrefix(term, entry.synonyms)) score += 300;
    else if (hasPrefix(term, entry.clues)) score += 200;
    else if (hasPrefix(term, entry.steps)) score += 100;
    else return null;
  }
  const title = normalizeSearchText(entry.title);
  if (title === normalizedQuery) score += 120;
  else if (title.startsWith(normalizedQuery)) score += 60;
  return score;
}

export function searchReference(query: string, filters: SearchFilters = {}): SearchHit[] {
  const normalizedQuery = normalizeSearchText(query);
  const terms = normalizedQuery.split(' ').filter(Boolean);
  if (!terms.length) return [];

  return SEARCH_INDEX_ENTRIES
    .filter((entry) => !filters.trackId || entry.trackId === filters.trackId)
    .filter((entry) => !filters.chapter || entry.chapter === filters.chapter)
    .filter((entry) => !filters.status || filters.status === 'all' || entry.status === filters.status)
    .map((entry) => ({ entry, score: scoreEntry(entry, terms, normalizedQuery) }))
    .filter((hit): hit is SearchHit => hit.score !== null)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title) || a.entry.id.localeCompare(b.entry.id));
}
