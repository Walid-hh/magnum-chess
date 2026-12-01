import type { SkillLevel } from '../domain';
import type { CheckmateCategory } from './types';

export interface CheckmatePatternMeta {
  id: string;
  name: string;
  category: CheckmateCategory;
  skillLevel: SkillLevel;
  exerciseIds: readonly string[];
}

/**
 * What the Training Hub needs to know about the Checkmate Catalog, without loading its walkthroughs.
 * Keep in Checkmate Catalog order; progressSummary.test.ts checks it against the patterns.
 */
export const CHECKMATE_MANIFEST: readonly CheckmatePatternMeta[] = [
  {
    id: 'back-rank-mate',
    name: 'Back-Rank Mate',
    category: 'back-rank-and-corner',
    skillLevel: 'Beginner',
    exerciseIds: ['back-rank-open-file', 'back-rank-deflection', 'back-rank-two-defenders'],
  },
  {
    id: 'arabian-mate',
    name: 'Arabian Mate',
    category: 'back-rank-and-corner',
    skillLevel: 'Intermediate',
    exerciseIds: ['arabian-final-blow', 'arabian-black-knight-check', 'arabian-queen-deflection'],
  },
  {
    id: 'anastasias-mate',
    name: "Anastasia's Mate",
    category: 'back-rank-and-corner',
    skillLevel: 'Intermediate',
    exerciseIds: ['anastasia-rook-lift', 'anastasia-open-the-file', 'anastasia-black-full'],
  },
  {
    id: 'blind-swine-mate',
    name: 'Blind Swine Mate',
    category: 'back-rank-and-corner',
    skillLevel: 'Intermediate',
    exerciseIds: ['blind-swine-choose-rook', 'blind-swine-second-bite', 'blind-swine-black-feast'],
  },
  {
    id: 'epaulette-mate',
    name: 'Epaulette Mate',
    category: 'piece-coordination',
    skillLevel: 'Beginner',
    exerciseIds: ['epaulette-ready-made', 'epaulette-black-to-move', 'epaulette-lure'],
  },
  {
    id: 'dovetail-mate',
    name: 'Dovetail Mate',
    category: 'piece-coordination',
    skillLevel: 'Beginner',
    exerciseIds: ['dovetail-supported-queen', 'dovetail-drive-and-mate', 'dovetail-black-blocker'],
  },
  {
    id: 'swallows-tail-mate',
    name: "Swallow's Tail Mate",
    category: 'piece-coordination',
    skillLevel: 'Beginner',
    exerciseIds: ['swallows-tail-between-rooks', 'swallows-tail-black', 'swallows-tail-drive'],
  },
  {
    id: 'hook-mate',
    name: 'Hook Mate',
    category: 'piece-coordination',
    skillLevel: 'Intermediate',
    exerciseIds: ['hook-ready-chain', 'hook-black', 'hook-force-the-king'],
  },
  {
    id: 'bodens-mate',
    name: "Boden's Mate",
    category: 'piece-coordination',
    skillLevel: 'Intermediate',
    exerciseIds: [
      'bodens-crossing-diagonal',
      'bodens-black-queen-sacrifice',
      'bodens-two-sacrifices',
    ],
  },
  {
    id: 'smothered-mate',
    name: 'Smothered Mate',
    category: 'king-attack-and-sacrificial',
    skillLevel: 'Intermediate',
    exerciseIds: ['smothered-final-jump', 'smothered-queen-sacrifice', 'smothered-full-legacy'],
  },
  {
    id: 'opera-mate',
    name: 'Opera Mate',
    category: 'king-attack-and-sacrificial',
    skillLevel: 'Intermediate',
    exerciseIds: ['opera-pinned-guard', 'opera-black-deflection', 'opera-clear-the-file'],
  },
  {
    id: 'damianos-mate',
    name: "Damiano's Mate",
    category: 'king-attack-and-sacrificial',
    skillLevel: 'Intermediate',
    exerciseIds: ['damiano-final-step', 'damiano-check-and-return', 'damiano-black-rook-sacrifice'],
  },
  {
    id: 'lollis-mate',
    name: "Lolli's Mate",
    category: 'king-attack-and-sacrificial',
    skillLevel: 'Intermediate',
    exerciseIds: ['lolli-queen-lands', 'lolli-black-side', 'lolli-rook-decoy'],
  },
  {
    id: 'grecos-mate',
    name: "Greco's Mate",
    category: 'king-attack-and-sacrificial',
    skillLevel: 'Advanced',
    exerciseIds: ['greco-open-file', 'greco-knight-opens-file', 'greco-black-interposition'],
  },
  {
    id: 'fools-mate',
    name: "Fool's Mate",
    category: 'opening-traps',
    skillLevel: 'Beginner',
    exerciseIds: ['fools-white-version', 'fools-useless-block', 'fools-discovered-diagonal'],
  },
  {
    id: 'scholars-mate',
    name: "Scholar's Mate",
    category: 'opening-traps',
    skillLevel: 'Beginner',
    exerciseIds: ['scholars-queen-h5', 'scholars-queen-f3', 'scholars-black-attacks'],
  },
  {
    id: 'legals-mate',
    name: "Legal's Mate",
    category: 'opening-traps',
    skillLevel: 'Intermediate',
    exerciseIds: ['legals-final-knight', 'legals-with-knight-on-c6', 'legals-black-side'],
  },
  {
    id: 'ladder-mate',
    name: 'Ladder Mate',
    category: 'endgame-checkmates',
    skillLevel: 'Beginner',
    exerciseIds: ['ladder-last-rung', 'ladder-queen-and-rook', 'ladder-three-rungs'],
  },
  {
    id: 'queen-and-king-mate',
    name: 'Queen & King Mate',
    category: 'endgame-checkmates',
    skillLevel: 'Beginner',
    exerciseIds: ['queen-mate-no-stalemate', 'queen-mate-near-edge', 'queen-mate-open-board'],
  },
  {
    id: 'rook-and-king-mate',
    name: 'Rook & King Mate',
    category: 'endgame-checkmates',
    skillLevel: 'Intermediate',
    exerciseIds: ['rook-mate-waiting-move', 'rook-mate-edge', 'rook-mate-open-board'],
  },
  {
    id: 'two-bishops-mate',
    name: 'Two Bishops Mate',
    category: 'endgame-checkmates',
    skillLevel: 'Intermediate',
    exerciseIds: ['two-bishops-corner-net', 'two-bishops-near-edge', 'two-bishops-open-board'],
  },
  {
    id: 'bishop-and-knight-mate',
    name: 'Bishop & Knight Mate',
    category: 'endgame-checkmates',
    skillLevel: 'Intermediate',
    exerciseIds: [
      'bishop-knight-corner-mate',
      'bishop-knight-wrong-corner',
      'bishop-knight-open-board',
    ],
  },
];
