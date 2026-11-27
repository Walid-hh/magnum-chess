import { defineCheckmatePattern, mateStep, mateThumbnail } from '../authoring';
import type { CheckmatePattern, CheckmateWalkthrough } from '../types';

const ladderWalkthrough: CheckmateWalkthrough = {
  startFen: '8/8/8/4k3/8/8/8/RR4K1 w - - 0 1',
  summary:
    'Black’s king stands in the middle of an open board. White’s two rooks can force it to the edge and mate it without any help from the white king.',
  moves: [
    mateStep(
      'Ra4',
      'The first rail: one rook seals off the fourth rank.',
      'a4h4:r',
      'd4:r e4:r f4:r',
      'The king can no longer step down to d4, e4 or f4. The rook stays on the far side of the board, where the king cannot reach it.',
    ),
    mateStep(
      'Kf5',
      'Black stays as central as possible and walks away from the rooks.',
      'e5f5 b1b5:y',
      'e6:y f6:y g6:y',
      'The king cannot cross the fourth rank, so it can only hold its ground or retreat. The other rook is now ready to check along the fifth.',
    ),
    mateStep(
      'Rb5+',
      'The second rail: a check that pushes the king up one rank.',
      'b5f5:r a4h4:b',
      'e5:r g5:r e4:r f4:r g4:r e6:y f6:y g6:y',
      'One rook checks along the fifth rank while the other still holds the fourth. Only the three squares on the sixth rank are left.',
    ),
    mateStep(
      'Kf6',
      'Forced backward: every legal move is on the sixth rank.',
      'f5f6 a4a6:y',
      'e6:y f6:y g6:y',
      'The rook on a4 is no longer needed behind the king’s path. It is free to jump past its partner.',
    ),
    mateStep(
      'Ra6+',
      'The rear rook leapfrogs ahead and checks.',
      'a6f6:r b5h5:b',
      'e5:r f5:r g5:r e7:y f7:y g7:y',
      'The rooks have swapped jobs: the one on b5 now holds the fifth rank and the one on a6 gives check. The king must give up another rank.',
    ),
    mateStep(
      'Kf7',
      'The king drops back to the seventh rank.',
      'f6f7 b5b7:y',
      'e7:y f7:y g7:y',
      'Retreating is compulsory. The same leapfrog is about to happen again.',
    ),
    mateStep(
      'Rb7+',
      'Another rung of the ladder: only the last rank remains.',
      'b7f7:r a6h6:b',
      'e6:r f6:r g6:r e8:y f8:y g8:y',
      'The sixth and seventh ranks are both closed. Wherever the king goes on the eighth, the next rook check ends the game.',
    ),
    mateStep(
      'Ke8',
      'The king reaches the edge of the board with nowhere further to run.',
      'f7e8 a6a8:r',
      'd8:y e8:y f8:y',
      'd8, f8 and e8 all lie on one rank, and one rook is free to occupy it.',
    ),
    mateStep(
      'Ra8#',
      'Ladder Mate: one rook checks along the edge while the other guards the rank beside it.',
      'a8e8:r b7h7:b',
      'e8:r d8:r f8:r d7:r e7:r f7:r',
      'The rook on a8 covers the whole eighth rank and the rook on b7 covers the whole seventh. Nothing can block or capture, so the king is mated.',
    ),
  ],
};

const ladderMate = defineCheckmatePattern({
  id: 'ladder-mate',
  name: 'Ladder Mate',
  category: 'back-rank-and-corner',
  skillLevel: 'Beginner',
  tagline: 'Two heavy pieces take turns cutting off ranks until the king runs out of board.',
  matingPieces: ['Rook', 'Queen'],
  side: 'white',
  thumbnail: mateThumbnail(ladderWalkthrough, 'Two rooks roll the king to the edge'),
  walkthrough: ladderWalkthrough,
  explanation: {
    howItWorks:
      'One heavy piece (a rook or queen) holds a rank so the king cannot cross it. The other checks on the next rank, forcing the king back. Then the rear piece jumps ahead to check on the following rank. They alternate like hands climbing a ladder until the king is checked on the edge. The same method works along files.',
    whyItWorks:
      'A rook or queen controls an entire line however far away it stands. Two of them on neighbouring lines make a wall the king can never pass through, and each new check removes one more line. The attacking king is not needed at all.',
    defense:
      'Act before the ladder is built: use your king to attack a rook that stands nearby, look for checks that interrupt the sequence, and try to pin or exchange one of the two heavy pieces. Against an unprotected rook, walking toward it gains time. In a lost ending, remember that a careless attacker can stalemate you or leave a piece undefended.',
    keySquares: ['a8', 'b7', 'd8', 'e8', 'f8'],
    checklist: [
      'Is one heavy piece already cutting the king off along a rank or file?',
      'Can the other check on the line the king is standing on?',
      'Are both pieces far enough from the enemy king to be safe?',
      'If the king attacks a rook, can it slide to the other side of the board?',
    ],
  },
  drill: [
    {
      id: 'ladder-last-rung',
      title: 'The last rung',
      startFen: '4k3/1R6/8/8/8/8/R7/6K1 w - - 0 1',
      side: 'white',
      solution: ['Ra8#'],
      hints: {
        concept: 'One rank is already sealed. Check along the line the king is standing on.',
        piece: 'Leave the advanced rook where it is and use the one far behind.',
        move: 'Ra8# completes the ladder.',
      },
    },
    {
      id: 'ladder-queen-and-rook',
      title: 'Queen leads, rook follows',
      startFen: '8/k7/p6R/8/8/8/6KQ/8 w - - 0 1',
      side: 'white',
      solution: ['Qc7+', 'Ka8', 'Rh8#'],
      hints: {
        concept:
          'Use one piece to take over the king’s rank, then check on the edge with the other.',
        piece: 'Your queen gives the first check from a long diagonal.',
        move: 'Qc7+ drives the king into the corner, then Rh8 is mate.',
      },
    },
    {
      id: 'ladder-three-rungs',
      title: 'Climb from the middle',
      startFen: '8/8/3k4/8/4Q3/2R5/8/3K4 w - - 0 1',
      side: 'white',
      solution: ['Rc6+', 'Kd7', 'Qe6+', 'Kd8', 'Rc8#'],
      hints: {
        concept: 'Alternate checks, each protected, so the king can only step backward.',
        piece: 'Start with the rook, using your queen as its bodyguard.',
        move: 'Begin with Rc6+.',
      },
    },
  ],
});

const arabianWalkthrough: CheckmateWalkthrough = {
  startFen: 'r4bk1/3R3p/8/q7/4N3/2P5/PP3PPP/6K1 b - - 0 1',
  summary:
    'White has a rook on the seventh rank and a knight one jump from the king. Black has extra material but is about to spend a vital move collecting even more.',
  moves: [
    mateStep(
      'Qxa2',
      'Black takes a pawn and overlooks the rook-and-knight net.',
      'a5a2 e4f6:y d7h7:r',
      'f7:y g7:y h7:y',
      'The rook on d7 already sweeps e7, f7, g7 and h7, and the knight can reach f6 with check. Challenging the rook with …Qd8 was far more urgent.',
    ),
    mateStep(
      'Nf6+',
      'The knight arrives with check and takes away g8’s safety.',
      'f6g8:r f6h7:b d7g7:r',
      'f6:g g8:r f7:r g7:r h8:y',
      'The rook covers f7 and g7, Black’s own bishop fills f8 and a pawn fills h7. No black piece can capture the knight, so the king has one square.',
    ),
    mateStep(
      'Kh8',
      'Forced: the king retreats into the corner.',
      'g8h8 d7h7:r f6h7:b',
      'h8:y h7:r',
      'Both the rook and the knight now point at h7, the only thing sheltering the king.',
    ),
    mateStep(
      'Rxh7#',
      'Arabian Mate: the knight protects the rook and covers the escape square.',
      'h7h8:r f6h7:b f6g8:r h7g7:r',
      'h8:r g8:r g7:r h7:g',
      'The rook checks from right next to the king and cannot be captured because the knight defends it. The rook also covers g7 and the same knight covers g8.',
    ),
  ],
};

const arabianMate = defineCheckmatePattern({
  id: 'arabian-mate',
  name: 'Arabian Mate',
  category: 'back-rank-and-corner',
  skillLevel: 'Intermediate',
  tagline: 'Rook and knight trap a cornered king, one of the oldest mates on record.',
  matingPieces: ['Rook', 'Knight'],
  side: 'white',
  thumbnail: mateThumbnail(arabianWalkthrough, 'Knight-guarded rook mates in the corner'),
  walkthrough: arabianWalkthrough,
  explanation: {
    howItWorks:
      'The king is in the corner. A rook checks from the square beside or in front of it, protected by a knight placed two files and two ranks diagonally away from the corner (f6 against a king on h8). The knight guards the rook and also covers the other square next to the king.',
    whyItWorks:
      'A cornered king has only three neighbouring squares. The knight on f6 handles both the rook’s square and g8 at once, and the rook covers whatever is left. Because the rook is defended, the king cannot capture it, and an adjacent check cannot be blocked.',
    defense:
      'Do not let an enemy knight settle on f6 (or c6) while a rook has access to your seventh rank. Exchange or chase the knight, contest the seventh rank with your own rook or queen, and think twice before retreating the king into the corner when g8 can be covered.',
    keySquares: ['h8', 'h7', 'g8', 'f6'],
    checklist: [
      'Is the enemy king in or next to a corner?',
      'Can your knight reach the square two steps diagonally from that corner?',
      'Will your rook be protected when it arrives beside the king?',
      'Is every other neighbouring square covered or occupied?',
    ],
  },
  drill: [
    {
      id: 'arabian-final-blow',
      title: 'The guarded rook',
      startFen: '7k/1R5p/5N2/8/8/8/5PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Rxh7#'],
      hints: {
        concept: 'Your knight can protect a check delivered right next to the king.',
        piece: 'The rook on the seventh rank does the job.',
        move: 'Rxh7# is defended by the knight.',
      },
    },
    {
      id: 'arabian-black-knight-check',
      title: 'The corner net for Black',
      startFen: '6k1/5ppp/8/1q2n3/8/8/PPr4P/3R2K1 b - - 0 1',
      side: 'black',
      solution: ['Nf3+', 'Kh1', 'Rxh2#'],
      hints: {
        concept: 'Bring the knight in with check to push the king into the corner.',
        piece: 'Move your knight first; the rook on the second rank waits.',
        move: 'Nf3+ forces the king into the corner, then Rxh2 is mate.',
      },
    },
    {
      id: 'arabian-queen-deflection',
      title: 'Clear the way',
      startFen: '4r2k/pp4pp/5N1q/7R/8/8/5PPP/1Q4K1 w - - 0 1',
      side: 'white',
      solution: ['Qxh7+', 'Qxh7', 'Rxh7#'],
      hints: {
        concept: 'Force the only defender onto a square where your second piece can replace it.',
        piece: 'Your queen strikes first along its long diagonal.',
        move: 'Qxh7+ forces …Qxh7, and Rxh7 is mate.',
      },
    },
  ],
});

const anastasiaWalkthrough: CheckmateWalkthrough = {
  startFen: '5rk1/5ppp/8/3N4/8/3QR3/q4PPP/6K1 w - - 0 1',
  summary:
    'White’s knight, queen and rook are all within reach of Black’s castled king. The knight cuts off the escape route, the queen opens the h-file and the rook delivers mate.',
  moves: [
    mateStep(
      'Ne7+',
      'The knight check drives the king into the corner and posts the knight perfectly.',
      'e7g8:r e7g6:r e3h3:y',
      'e7:g g8:r g6:r h8:y',
      'From e7 the knight controls both g8 and g6. With a rook on f8 and pawns on f7, g7 and h7, the king can only go to h8.',
    ),
    mateStep(
      'Kh8',
      'Forced: the only legal move.',
      'g8h8 d3h7:r',
      'h8:y h7:r',
      'The queen’s diagonal ends on h7, and the king is the only black piece defending that pawn.',
    ),
    mateStep(
      'Qxh7+',
      'The queen sacrifice rips open the h-file.',
      'h7h8:r e3h3:y',
      'h7:g g8:r',
      'The king has to capture, which pulls it back onto the h-file just as the rook is ready to swing across.',
    ),
    mateStep(
      'Kxh7',
      'Forced: Black must take the queen.',
      'h8h7 e3h3:r',
      'h7:y h3:g g6:r g8:r',
      'Both g6 and g8 are still covered by the knight, and g7 is blocked by Black’s own pawn.',
    ),
    mateStep(
      'Rh3#',
      'Anastasia’s Mate: the rook checks down the h-file and the knight seals the g-file.',
      'h3h7:r e7g6:r e7g8:r',
      'h7:r h6:r h8:r g6:r g8:r g7:y',
      'The rook covers h6 and h8, the knight covers g6 and g8, and the g7 pawn blocks the last square. Nothing can capture the rook or block on h4, h5 or h6.',
    ),
  ],
};

const anastasiasMate = defineCheckmatePattern({
  id: 'anastasias-mate',
  name: "Anastasia's Mate",
  category: 'back-rank-and-corner',
  skillLevel: 'Intermediate',
  tagline: 'A knight walls off the king while a rook mates it down the edge file.',
  matingPieces: ['Rook', 'Knight'],
  side: 'white',
  thumbnail: mateThumbnail(anastasiaWalkthrough, 'Rook mates on the h-file, knight cuts g8'),
  walkthrough: anastasiaWalkthrough,
  explanation: {
    howItWorks:
      'The king stands on the edge file with its own pawn beside it. A knight on e7 (or the mirror square) covers the two other neighbouring squares on the g-file, and a rook or queen checks along the h-file. Often a queen sacrifice on h7 first drags the king into place and clears the file.',
    whyItWorks:
      'The knight takes away both diagonal ways off the edge, and the defender’s g-pawn takes the third. That leaves only squares on the file, all covered by a single rook. A sacrifice works because the material no longer matters once the king has no square.',
    defense:
      'Treat an enemy knight on e7 or f4–f5 near your castled king as a warning sign, especially when a rook can lift to the third rank or the h-file. Capture or challenge the knight, keep a defender that can block the h-file, and avoid pawn moves or captures that open it.',
    keySquares: ['e7', 'h7', 'g6', 'g8', 'h3'],
    checklist: [
      'Can your knight check on e7 and cover both g8 and g6?',
      'Is the enemy g-pawn still next to the king?',
      'Can a sacrifice on h7 open the file?',
      'Does your rook have a clear route to the h-file that cannot be blocked?',
    ],
  },
  drill: [
    {
      id: 'anastasia-rook-lift',
      title: 'Swing to the edge',
      startFen: '5r2/4Nppk/8/8/8/4R3/5PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Rh3#'],
      hints: {
        concept:
          'The knight has already removed the side exits. Check along the edge of the board.',
        piece: 'Your rook can switch files along its rank.',
        move: 'Rh3# checks down the open file.',
      },
    },
    {
      id: 'anastasia-open-the-file',
      title: 'Sacrifice to open the file',
      startFen: '5r1k/4Nppp/8/3R4/8/3Q4/q4PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Qxh7+', 'Kxh7', 'Rh5#'],
      hints: {
        concept: 'One enemy pawn blocks the file your rook needs. Remove it with check.',
        piece: 'Give up the queen so the rook can take over.',
        move: 'Qxh7+ forces …Kxh7, then Rh5 is mate.',
      },
    },
    {
      id: 'anastasia-black-full',
      title: 'The full combination for Black',
      startFen: '6k1/5ppp/3q4/1r6/3n4/8/P4PPP/5RK1 b - - 0 1',
      side: 'black',
      solution: ['Ne2+', 'Kh1', 'Qxh2+', 'Kxh2', 'Rh5#'],
      hints: {
        concept: 'First post a piece that cuts off the king’s exits, then open the edge file.',
        piece: 'Begin with your knight; queen and rook follow.',
        move: 'Ne2+ starts the sequence.',
      },
    },
  ],
});

const blindSwineWalkthrough: CheckmateWalkthrough = {
  startFen: '5rk1/3R2pp/p7/q7/8/8/P4PPP/4R1K1 w - - 0 1',
  summary:
    'One white rook has reached the seventh rank. When the second joins it, the pair devour the pawns in front of the king, a duo nicknamed “blind swine”.',
  moves: [
    mateStep(
      'Ree7',
      'The second rook joins the seventh rank, threatening to start eating on g7.',
      'e7g7:r d7g7:b',
      'd7:g e7:g g7:r',
      'Doubled rooks on the seventh protect each other and attack everything along it. Black must act at once, for example with …Qd8 or …Rf7 to fight for the rank.',
    ),
    mateStep(
      'Qxa2',
      'Black grabs a pawn and leaves the seventh rank unchallenged.',
      'a5a2 e7g7:r',
      'g7:r h7:y',
      'The queen has no way back in time to protect g7.',
    ),
    mateStep(
      'Rxg7+',
      'The first rook captures with check, protected by its partner.',
      'g7g8:r d7g7:b g7f7:r',
      'g7:g f7:r h8:y',
      'The king cannot take because the rook on d7 defends g7 along the cleared rank. f7 is covered and f8 is occupied, leaving only h8.',
    ),
    mateStep(
      'Kh8',
      'Forced: into the corner.',
      'g8h8 g7h7:r',
      'h8:y h7:r',
      'The h7 pawn is the next target.',
    ),
    mateStep(
      'Rxh7+',
      'The same rook takes the second pawn with another protected check.',
      'h7h8:r d7h7:b',
      'h7:g g8:y',
      'The rook on d7 still guards along the rank. The king must return to g8, and now both pawns that sheltered it are gone.',
    ),
    mateStep(
      'Kg8',
      'Forced: back to g8.',
      'h8g8 d7g7:r',
      'g8:y g7:r',
      'The rook on d7 has not moved yet, and g7 is now empty and protected.',
    ),
    mateStep(
      'Rdg7#',
      'Blind Swine Mate: the rooks stand side by side on g7 and h7.',
      'g7g8:r h7g7:b h7h8:r g7f7:r',
      'g8:r h8:r f7:r f8:y g7:g h7:g',
      'The rook on g7 gives check and is protected by the other, which also covers h8. f7 is covered and f8 is blocked. The choice of rook matters: the h7 rook moving to g7 would leave h8 free.',
    ),
  ],
};

const blindSwineMate = defineCheckmatePattern({
  id: 'blind-swine-mate',
  name: 'Blind Swine Mate',
  category: 'back-rank-and-corner',
  skillLevel: 'Intermediate',
  tagline: 'Two rooks on the seventh rank gobble the king’s cover and mate side by side.',
  matingPieces: ['Rook'],
  side: 'white',
  thumbnail: mateThumbnail(blindSwineWalkthrough, 'Twin rooks mate on the seventh rank'),
  walkthrough: blindSwineWalkthrough,
  explanation: {
    howItWorks:
      'Both rooks reach the seventh rank (the second for Black) against a castled king whose rook still sits on f8. One captures g7 with check, then h7 with check, each time protected by the other. Finally the second rook lands on g7, and the two rooks standing side by side leave no square.',
    whyItWorks:
      'Rooks on the same rank defend each other at any distance, so the king can never capture the checking one. The defender’s own rook on f8 removes the natural escape, and each capture comes with check, giving no time to respond.',
    defense:
      'Never allow both enemy rooks onto your seventh rank without counterplay. Oppose them with your own rook on the open file, interpose on f7, or bring a piece that guards g7. If they arrive, moving the f8 rook to free that escape square often saves the game; otherwise look for a perpetual check of your own.',
    keySquares: ['g7', 'h7', 'g8', 'h8', 'f8'],
    checklist: [
      'Are both of your rooks on, or able to reach, the seventh rank?',
      'Is the enemy rook on f8 blocking its own king?',
      'Does each capturing rook stay protected by the other?',
      'Which of the two rooks must finish so that the corner stays covered?',
    ],
  },
  drill: [
    {
      id: 'blind-swine-choose-rook',
      title: 'Pick the right rook',
      startFen: '5rk1/3R3R/8/8/8/8/5PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Rdg7#'],
      hints: {
        concept: 'Check right next to the king while the other rook keeps the corner covered.',
        piece: 'Use the rook that is farther from the king.',
        move: 'Rdg7# leaves the second rook guarding the corner.',
      },
    },
    {
      id: 'blind-swine-second-bite',
      title: 'One more bite',
      startFen: '5r1k/1R4Rp/8/8/8/8/q4PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Rxh7+', 'Kg8', 'Rbg7#'],
      hints: {
        concept: 'Strip the last pawn with a protected check, then bring the partner alongside.',
        piece: 'Lead with the rook nearest the king.',
        move: 'Rxh7+ forces the king back, then Rbg7 is mate.',
      },
    },
    {
      id: 'blind-swine-black-feast',
      title: 'The feast for Black',
      startFen: '6k1/6pp/8/8/8/8/2r1r1PP/5RK1 b - - 0 1',
      side: 'black',
      solution: ['Rxg2+', 'Kh1', 'Rxh2+', 'Kg1', 'Rcg2#'],
      hints: {
        concept: 'Eat both pawns with check, keeping one rook as a guard for the other.',
        piece: 'Start with the rook closer to the white king.',
        move: 'Begin with Rxg2+.',
      },
    },
  ],
});

/** The Back-Rank & Corner Checkmate Patterns beyond the starter set. */
export const BACK_RANK_AND_CORNER_EXTRA_PATTERNS: readonly CheckmatePattern[] = [
  ladderMate,
  arabianMate,
  anastasiasMate,
  blindSwineMate,
];
