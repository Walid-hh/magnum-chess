import type { Side, SkillLevel } from '../domain';
import { BLACK_OPENING_COURSES } from './courses/black';
import { WHITE_OPENING_COURSES } from './courses/white';
import type { OpeningCourse } from './types';

export interface OpeningCatalogFilter {
  side: Side | 'all';
  skillLevel: SkillLevel | 'all';
  bookmarkedOnly: boolean;
}

export const DEFAULT_CATALOG_FILTER: OpeningCatalogFilter = {
  side: 'all',
  skillLevel: 'all',
  bookmarkedOnly: false,
};

export interface OpeningCatalog {
  list(): readonly OpeningCourse[];
  get(courseId: string): OpeningCourse | undefined;
  filter(filter: OpeningCatalogFilter, bookmarkedIds: ReadonlySet<string>): OpeningCourse[];
}

/**
 * Builds an Opening Catalog registry from one or more groups of Opening Courses
 * (e.g. White courses, Black courses). Course ids must be unique across groups.
 */
export function createOpeningCatalog(
  ...groups: ReadonlyArray<readonly OpeningCourse[]>
): OpeningCatalog {
  const courses = groups.flat();
  const byId = new Map<string, OpeningCourse>();
  for (const course of courses) {
    if (byId.has(course.id)) {
      throw new Error(`Duplicate Opening Course id "${course.id}"`);
    }
    byId.set(course.id, course);
  }

  return {
    list: () => courses,
    get: (courseId) => byId.get(courseId),
    filter: (filter, bookmarkedIds) =>
      courses.filter(
        (course) =>
          (filter.side === 'all' || course.side === filter.side) &&
          (filter.skillLevel === 'all' || course.skillLevel === filter.skillLevel) &&
          (!filter.bookmarkedOnly || bookmarkedIds.has(course.id)),
      ),
  };
}

/** The shipped Opening Catalog: 8 White and 8 Black Opening Courses. */
export const openingCatalog: OpeningCatalog = createOpeningCatalog(
  WHITE_OPENING_COURSES,
  BLACK_OPENING_COURSES,
);
