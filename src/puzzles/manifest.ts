import type { PuzzleTheme } from './types';

export interface FeaturedPuzzleThemeMeta {
  theme: PuzzleTheme;
  label: string;
  count: number;
}

/**
 * What the Training Hub needs to know about the Puzzles, without loading their positions.
 * progressSummary.test.ts checks these figures against the dataset.
 */
export const PUZZLE_MANIFEST: {
  totalCount: number;
  classicsCount: number;
  featuredThemes: readonly FeaturedPuzzleThemeMeta[];
} = {
  totalCount: 644,
  classicsCount: 19,
  featuredThemes: [
    { theme: 'fork', label: 'Fork', count: 77 },
    { theme: 'pin', label: 'Pin', count: 66 },
    { theme: 'backRankMate', label: 'Back-Rank Mate', count: 38 },
  ],
};
