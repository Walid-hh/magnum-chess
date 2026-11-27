import type { SkillLevel } from '../domain';
import { CHECKMATE_PATTERNS } from './patterns';
import type { CheckmateCategory, CheckmatePattern } from './types';

export interface CheckmateCatalogFilter {
  category: CheckmateCategory | 'all';
  skillLevel: SkillLevel | 'all';
  bookmarkedOnly: boolean;
}

export const DEFAULT_CHECKMATE_FILTER = {
  category: 'all',
  skillLevel: 'all',
  bookmarkedOnly: false,
} as const satisfies CheckmateCatalogFilter;

export interface CheckmateCatalog {
  list(): readonly CheckmatePattern[];
  get(patternId: string): CheckmatePattern | undefined;
  filter(filter: CheckmateCatalogFilter, bookmarkedIds: ReadonlySet<string>): CheckmatePattern[];
}

/**
 * Builds a Checkmate Catalog registry from one or more groups of Checkmate Patterns.
 * Pattern ids must be unique across groups.
 */
export function createCheckmateCatalog(
  ...groups: ReadonlyArray<readonly CheckmatePattern[]>
): CheckmateCatalog {
  const patterns = groups.flat();
  const byId = new Map<string, CheckmatePattern>();
  for (const pattern of patterns) {
    if (byId.has(pattern.id)) {
      throw new Error(`Duplicate Checkmate Pattern id "${pattern.id}"`);
    }
    byId.set(pattern.id, pattern);
  }

  return {
    list: () => patterns,
    get: (patternId) => byId.get(patternId),
    filter: (filter, bookmarkedIds) =>
      patterns.filter(
        (pattern) =>
          (filter.category === 'all' || pattern.category === filter.category) &&
          (filter.skillLevel === 'all' || pattern.skillLevel === filter.skillLevel) &&
          (!filter.bookmarkedOnly || bookmarkedIds.has(pattern.id)),
      ),
  };
}

/** The shipped Checkmate Catalog. */
export const checkmateCatalog: CheckmateCatalog = createCheckmateCatalog(CHECKMATE_PATTERNS);
