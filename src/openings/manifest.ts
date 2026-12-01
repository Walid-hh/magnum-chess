import type { Side, SkillLevel } from '../domain';

export interface OpeningCourseMeta {
  id: string;
  name: string;
  side: Side;
  skillLevel: SkillLevel;
  lineIds: readonly string[];
}

/**
 * What the Training Hub needs to know about the Opening Catalog, without loading its Lines.
 * Keep in Opening Catalog order; progressSummary.test.ts checks it against the courses.
 */
export const OPENING_MANIFEST: readonly OpeningCourseMeta[] = [
  {
    id: 'italian-game',
    name: 'Italian Game',
    side: 'white',
    skillLevel: 'Beginner',
    lineIds: ['giuoco-piano-c3-d4', 'giuoco-pianissimo', 'two-knights-ng5'],
  },
  {
    id: 'london-system',
    name: 'London System',
    side: 'white',
    skillLevel: 'Beginner',
    lineIds: ['classical-d5-c5', 'kings-indian-setup', 'early-qb6'],
  },
  {
    id: 'vienna-gambit',
    name: 'Vienna Gambit',
    side: 'white',
    skillLevel: 'Intermediate',
    lineIds: ['main-line-3-d5', 'gambit-accepted-3-exf4', 'declined-3-d6', 'wurzburger-trap'],
  },
  {
    id: 'evans-gambit',
    name: 'Evans Gambit',
    side: 'white',
    skillLevel: 'Intermediate',
    lineIds: ['accepted-ba5-nge7', 'lasker-defence', 'accepted-bc5-d6', 'declined-bb6'],
  },
  {
    id: 'danish-gambit',
    name: 'Danish Gambit',
    side: 'white',
    skillLevel: 'Intermediate',
    lineIds: ['full-gambit-bb4', 'schlechter-defence', 'declined-3-d5'],
  },
  {
    id: 'queens-gambit',
    name: 'Queen’s Gambit',
    side: 'white',
    skillLevel: 'Intermediate',
    lineIds: ['qgd-orthodox', 'exchange-minority-attack', 'qga-iqp', 'slav-main-line'],
  },
  {
    id: 'ruy-lopez',
    name: 'Ruy Lopez',
    side: 'white',
    skillLevel: 'Advanced',
    lineIds: ['closed-breyer', 'berlin-endgame', 'exchange-variation', 'marshall-attack'],
  },
  {
    id: 'catalan',
    name: 'Catalan',
    side: 'white',
    skillLevel: 'Advanced',
    lineIds: ['open-catalan', 'closed-catalan', 'bogo-check'],
  },
  {
    id: 'caro-kann',
    name: 'Caro-Kann Defense',
    side: 'black',
    skillLevel: 'Beginner',
    lineIds: ['classical-main-line', 'advance-short', 'exchange-variation', 'panov-attack'],
  },
  {
    id: 'queens-gambit-declined',
    name: 'Queen’s Gambit Declined',
    side: 'black',
    skillLevel: 'Beginner',
    lineIds: ['orthodox-capablanca', 'lasker-defence', 'tartakower', 'exchange-carlsbad'],
  },
  {
    id: 'scandinavian-defense',
    name: 'Scandinavian Defense',
    side: 'black',
    skillLevel: 'Beginner',
    lineIds: ['main-line-qa5', 'modern-qd6', 'knight-recapture'],
  },
  {
    id: 'french-defense',
    name: 'French Defense',
    side: 'black',
    skillLevel: 'Intermediate',
    lineIds: ['advance-qb6', 'winawer-poisoned-pawn', 'tarrasch-closed', 'classical-steinitz'],
  },
  {
    id: 'sicilian-defense',
    name: 'Sicilian Defense',
    side: 'black',
    skillLevel: 'Intermediate',
    lineIds: ['richter-rauzer', 'taimanov', 'alapin', 'grand-prix'],
  },
  {
    id: 'kings-indian-defense',
    name: 'King’s Indian Defense',
    side: 'black',
    skillLevel: 'Intermediate',
    lineIds: ['mar-del-plata', 'samisch', 'fianchetto', 'four-pawns'],
  },
  {
    id: 'sicilian-dragon',
    name: 'Sicilian Dragon',
    side: 'black',
    skillLevel: 'Advanced',
    lineIds: ['yugoslav-soltis', 'yugoslav-d5', 'classical-dragon', 'levenfish'],
  },
  {
    id: 'sicilian-najdorf',
    name: 'Sicilian Najdorf',
    side: 'black',
    skillLevel: 'Advanced',
    lineIds: ['english-attack', 'bg5-main-line', 'opocensky', 'fischer-sozin'],
  },
];
