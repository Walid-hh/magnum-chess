import type { OpeningCourse } from '../../types';
import { caroKann } from './caroKann';
import { frenchDefense } from './frenchDefense';
import { kingsIndianDefense } from './kingsIndianDefense';
import { queensGambitDeclined } from './queensGambitDeclined';
import { scandinavianDefense } from './scandinavianDefense';
import { sicilianDefense } from './sicilianDefense';
import { sicilianDragon } from './sicilianDragon';
import { sicilianNajdorf } from './sicilianNajdorf';

/** The 8 curated Black Opening Courses, ordered by Skill Level. */
export const BLACK_OPENING_COURSES: readonly OpeningCourse[] = [
  caroKann,
  queensGambitDeclined,
  scandinavianDefense,
  frenchDefense,
  sicilianDefense,
  kingsIndianDefense,
  sicilianDragon,
  sicilianNajdorf,
];
