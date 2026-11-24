import type { OpeningCourse } from '../../types';
import { catalan } from './catalan';
import { danishGambit } from './danishGambit';
import { evansGambit } from './evansGambit';
import { italianGame } from './italianGame';
import { londonSystem } from './londonSystem';
import { queensGambit } from './queensGambit';
import { ruyLopez } from './ruyLopez';
import { viennaGambit } from './viennaGambit';

/** The 8 curated White Opening Courses, ordered by Skill Level. */
export const WHITE_OPENING_COURSES: readonly OpeningCourse[] = [
  italianGame,
  londonSystem,
  viennaGambit,
  evansGambit,
  danishGambit,
  queensGambit,
  ruyLopez,
  catalan,
];
