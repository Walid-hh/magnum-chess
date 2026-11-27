import { defineCheckmatePattern, mateStep, mateThumbnail, modelGameMoves } from '../authoring';
import type { CheckmatePattern, CheckmateWalkthrough } from '../types';

const foolsWalkthrough: CheckmateWalkthrough = {
  summary:
    'The shortest possible checkmate. White moves the two pawns that shield the diagonal to the king, and Black’s queen uses it at once.',
  moves: [
    mateStep(
      'f3',
      'White opens the first crack in front of the king.',
      'h4e1:r',
      'f2:r e1:y',
      'The move develops nothing, takes the best square away from the g1 knight and weakens the e1–h4 diagonal. White can still recover.',
    ),
    mateStep(
      'e5',
      'Black takes the centre and frees the queen.',
      'e7e5 d8h4:b',
      'e5:g h4:y',
      'The pawn move opens the queen’s diagonal from d8 to h4, the square from which it can look straight at White’s king.',
    ),
    mateStep(
      'g4',
      'The losing move: the diagonal can no longer be blocked.',
      'g2g4 d8h4:r h4e1:r',
      'g3:r f2:r h4:r',
      'With the g-pawn gone from g2, nothing can step onto g3. Every white piece that might have helped is still on its starting square.',
    ),
    mateStep(
      'Qh4#',
      'Fool’s Mate: the queen checks along the open diagonal.',
      'h4e1:r',
      'e1:r f2:r g3:r h4:g',
      'The queen covers f2 on the way to the king. White’s own pieces fill d1, d2, e2 and f1, and no piece can block on f2 or g3 or capture the queen.',
    ),
  ],
};

const foolsMate = defineCheckmatePattern({
  id: 'fools-mate',
  name: "Fool's Mate",
  category: 'opening-traps',
  skillLevel: 'Beginner',
  tagline: 'Two careless pawn moves open the diagonal to the king: mate in two moves.',
  matingPieces: ['Queen'],
  side: 'black',
  thumbnail: mateThumbnail(foolsWalkthrough, 'Queen mates along the open diagonal'),
  walkthrough: foolsWalkthrough,
  explanation: {
    howItWorks:
      'The f- and g-pawns leave their squares and open the short diagonal into the king: e1–h4 for White, e8–h5 for Black. The enemy queen checks along it. The king is surrounded by its own unmoved pieces, and nothing can block or capture.',
    whyItWorks:
      'At the start of the game the king has no free square. The only thing keeping it safe is that no line reaches it. Moving the f-pawn opens such a line, and moving the g-pawn removes the natural block, so a single check is mate.',
    defense:
      'Develop your centre pawns and pieces before touching the f- and g-pawns. If your f-pawn has moved, keep g3 (or g6) available to block a check, and look at every queen check on the diagonal before you push another kingside pawn.',
    keySquares: ['h4', 'g3', 'f2', 'h5', 'g6', 'f7'],
    checklist: [
      'Has the enemy f-pawn moved, opening a diagonal to the king?',
      'Can anything block on the g-file square of that diagonal?',
      'Is your queen able to reach the edge square safely?',
      'Before pushing your own g-pawn, which checks does it allow?',
    ],
  },
  drill: [
    {
      id: 'fools-white-version',
      title: 'The mirror image',
      startFen: 'rnbqkbnr/ppppp2p/5p2/6p1/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3',
      side: 'white',
      solution: ['Qh5#'],
      hints: {
        concept: 'Black has opened the short diagonal to the king and can no longer block it.',
        piece: 'Your queen has a clear path to the edge of the board.',
        move: 'Qh5# mates in the same way with colours reversed.',
      },
    },
    {
      id: 'fools-useless-block',
      title: 'A block that fails',
      startFen: 'rnbqkbnr/pppp1ppp/8/4p3/8/5P1P/PPPPP1P1/RNBQKBNR b KQkq - 0 2',
      side: 'black',
      solution: ['Qh4+', 'g3', 'Qxg3#'],
      hints: {
        concept: 'White can block your first check once. See what happens to the blocker.',
        piece: 'Your queen does all the work.',
        move: 'Start with Qh4+.',
      },
    },
    {
      id: 'fools-discovered-diagonal',
      title: 'Open the diagonal',
      startFen: 'rn1qkb1r/p1ppp2p/1p3nP1/7Q/3P4/3B4/PPP2PbP/RNB1K1NR w KQkq - 1 7',
      side: 'white',
      solution: ['gxh7+', 'Nxh5', 'Bg6#'],
      hints: {
        concept:
          'Your own pawn is blocking the line to the king. Move it with check, even if the queen is lost.',
        piece: 'Move the pawn to uncover your queen; a bishop delivers the final blow.',
        move: 'gxh7+ is a discovered check.',
      },
    },
  ],
});

const legalsWalkthrough: CheckmateWalkthrough = {
  startFen: 'rn1qkbnr/ppp2ppp/3p4/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R b KQkq - 3 4',
  summary:
    'Black’s bishop pins the knight on f3 to White’s queen. The pin is not absolute, and when Black wastes a move White breaks it with three minor pieces against the king.',
  moves: [
    mateStep(
      'g6',
      'A slow move that gives White the chance to strike.',
      'g7g6 g4d1:r f3e5:y',
      'f3:y e5:y',
      'Black relies on the pin: if the f3 knight moves, the queen can be taken. But the knight is allowed to move, because only the king can never be left in check.',
    ),
    mateStep(
      'Nxe5',
      'White ignores the pin and leaves the queen to be taken.',
      'f3e5 g4d1:r c4f7:b e5f7:b',
      'e5:g d1:y f7:r',
      'The knight now supports a bishop sacrifice on f7. Black could still stay in the game with …dxe5, after which Qxg4 only costs a pawn.',
    ),
    mateStep(
      'Bxd1',
      'The greedy capture: Black wins the queen and walks into mate.',
      'g4d1 c4f7:r',
      'd1:y f7:r',
      'The bishop is now far from the kingside and can no longer defend. White has a forced mate in two.',
    ),
    mateStep(
      'Bxf7+',
      'The bishop takes the weak square with check.',
      'c4f7 f7e8:r e5f7:b',
      'f7:g e8:r',
      'The knight on e5 protects the bishop, so the king cannot capture it. Black has only one legal move.',
    ),
    mateStep(
      'Ke7',
      'Forced: the king steps out into the net.',
      'e8e7 c3d5:r',
      'e7:r d5:y',
      'The king’s own queen, bishop and pawn sit around it. The second knight is ready to give the final check.',
    ),
    mateStep(
      'Nd5#',
      'Legal’s Mate: three minor pieces cover every square.',
      'd5e7:r d5f6:r e5d7:r f7e6:r f7e8:r',
      'e7:r d5:g d7:r e6:r e8:r f6:r d6:y d8:y f8:y',
      'The knight on d5 checks and covers f6. The knight on e5 covers d7 and protects the bishop, which covers e6 and e8. Black’s own men occupy d6, d8 and f8.',
    ),
  ],
};

const legalsMate = defineCheckmatePattern({
  id: 'legals-mate',
  name: "Legal's Mate",
  category: 'opening-traps',
  skillLevel: 'Intermediate',
  tagline: 'Give up the queen to break a pin, then mate with three minor pieces.',
  matingPieces: ['Knight', 'Bishop'],
  side: 'white',
  thumbnail: mateThumbnail(legalsWalkthrough, 'Two knights and a bishop mate on e7'),
  walkthrough: legalsWalkthrough,
  explanation: {
    howItWorks:
      'A bishop pins the king’s knight to the queen. The pinned side captures a central pawn with that knight anyway. If the queen is taken, a bishop checks on f7 (f2 against White), the king is forced one square forward, and the other knight mates from d5 (d4).',
    whyItWorks:
      'A pin against the queen can legally be broken. With the enemy pieces still at home, the king is crowded by its own army, so three well-placed minor pieces can control every free square. The capture of the queen takes the defending bishop away from the action.',
    defense:
      'Do not capture the queen automatically when a pinned knight moves: first look for checks against your king. Recapturing the knight is usually the safe answer. Develop the king’s knight and bishop, and make sure a pin is backed by a real threat before relying on it.',
    keySquares: ['f7', 'e7', 'd5', 'e5'],
    checklist: [
      'Is the pin against the queen rather than the king, so the knight may legally move?',
      'If the queen is taken, do you have a forced sequence of checks?',
      'Does a knight protect the bishop on f7?',
      'Can the opponent simply capture the moving knight and stay safe? Calculate that first.',
    ],
  },
  modelGame: {
    title: 'The original Legal Trap',
    white: 'Sire de Légal',
    black: 'Saint Brie',
    year: 1750,
    event: 'Paris, at rook odds',
    result: '1-0',
    summary:
      'The traditional score of the game that named the pattern. Légal gave rook odds, so White starts without the rook on a1. The date and exact move order are disputed by later research.',
    startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR w Kkq - 0 1',
    moves: modelGameMoves('1.e4 e5 2.Nf3 d6 3.Bc4 Bg4 4.Nc3 g6 5.Nxe5 Bxd1 6.Bxf7+ Ke7 7.Nd5#', {
      '1.': 'White begins without the a1 rook, a customary handicap against a weaker player.',
      '3...': ['The pin on the knight looks strong.', 'g4d1:r', 'f3:y'],
      '4...': 'Too slow: Black spends a move while the king’s knight and bishop stay at home.',
      '5.': ['The famous break: the pinned knight moves and offers the queen.', 'c4f7:r', 'e5:g'],
      '5...': ['Black takes the queen. Capturing on e5 with the pawn was necessary.', 'd6e5:g'],
      '6.': ['The king may not capture because the knight protects f7.', 'e5f7:b', 'f7:g e8:r'],
      '7.': ['The second knight completes the mate.', 'd5e7:r', 'd5:g e7:r'],
    }),
  },
  drill: [
    {
      id: 'legals-final-knight',
      title: 'The final knight',
      startFen: 'rn1q1bnr/ppp1kBp1/3p3p/4N3/4P3/2N5/PPPP1PPP/R1BbK2R w KQ - 1 7',
      side: 'white',
      solution: ['Nd5#'],
      hints: {
        concept: 'The king has been drawn forward and has no free square. Find a safe check.',
        piece: 'The knight that has not yet crossed the middle of the board.',
        move: 'Nd5# gives check and covers f6.',
      },
    },
    {
      id: 'legals-with-knight-on-c6',
      title: 'Spring the trap',
      startFen: 'r2qkbnr/ppp2ppp/2np4/4N3/2B1P3/2N4P/PPPP1PP1/R1BbK2R w KQkq - 0 7',
      side: 'white',
      solution: ['Bxf7+', 'Ke7', 'Nd5#'],
      hints: {
        concept: 'Your queen is gone, but the enemy king is short of squares. Check it forward.',
        piece: 'Begin with the bishop, protected by your knight.',
        move: 'Start with Bxf7+.',
      },
    },
    {
      id: 'legals-black-side',
      title: 'Légal for Black',
      startFen: 'r1bBk2r/pppp1ppp/2n5/2b1p3/4n3/2NP2P1/PPP2P1P/R2QKBNR b KQkq - 0 6',
      side: 'black',
      solution: ['Bxf2+', 'Ke2', 'Nd4#'],
      hints: {
        concept: 'White has just taken your queen. Strike the square only the king defends.',
        piece: 'The bishop checks first; a knight supplies the finish.',
        move: 'Start with Bxf2+.',
      },
    },
  ],
});

/** Fool's Mate and Legal's Mate. */
export const OPENING_TRAPS_EXTRA_PATTERNS: readonly CheckmatePattern[] = [foolsMate, legalsMate];
