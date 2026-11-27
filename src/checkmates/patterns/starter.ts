import { defineCheckmatePattern, mateStep, mateThumbnail, modelGameMoves } from '../authoring';
import type { CheckmatePattern, CheckmateWalkthrough } from '../types';

const backRankWalkthrough: CheckmateWalkthrough = {
  startFen: '3r2k1/1p3ppp/8/q7/8/8/PP2QPPP/4R1K1 b - - 0 1',
  summary:
    'Black’s king sits behind three unmoved pawns and only one rook guards the eighth rank. Black is about to look away for a single move.',
  moves: [
    mateStep(
      'Qxa2',
      'Black grabs a pawn and leaves the back rank to a lone rook.',
      'a5a2 e2e8:r',
      'g8:r e8:y',
      'The queen could have helped defend the eighth rank. Meanwhile White has two pieces lined up on the e-file against one defender of e8. Making an escape square with …h6 or …g6 was far more urgent than a pawn.',
    ),
    mateStep(
      'Qe8+',
      'The queen sacrifice that overloads the only defender.',
      'e2e8 e1e8:b d8e8:r',
      'e8:g g8:r',
      'The check runs along the rank through f8, so the king cannot step aside. The queen is protected by the rook on e1, so the king cannot capture it either: only the rook on d8 can answer.',
    ),
    mateStep(
      'Rxe8',
      'Forced: the rook is the only piece that can deal with the check.',
      'd8e8:b e1e8',
      'e8:r',
      'Nothing can interpose on f8, so Black has exactly one legal move. The defender is now on the very square White’s second rook is aiming at.',
    ),
    mateStep(
      'Rxe8#',
      'Back-Rank Mate: the king is walled in by its own pawns.',
      'e8g8:r',
      'g8:r f8:r h8:r f7:y g7:y h7:y',
      'The rook controls f8, g8 and h8 at once. The pawns on f7, g7 and h7 take every other square, and no black piece can capture the rook or block on f8.',
    ),
  ],
};

const backRankMate = defineCheckmatePattern({
  id: 'back-rank-mate',
  name: 'Back-Rank Mate',
  category: 'back-rank-and-corner',
  skillLevel: 'Beginner',
  tagline: 'A king trapped behind its own pawns falls to a rook or queen on the last rank.',
  matingPieces: ['Rook', 'Queen'],
  side: 'white',
  thumbnail: mateThumbnail(backRankWalkthrough, 'Rook mates behind the unmoved pawns'),
  walkthrough: backRankWalkthrough,
  explanation: {
    howItWorks:
      'A rook or queen checks the king along its first or eighth rank. The unmoved pawns in front of the king occupy its three forward squares, and the checking piece covers the squares beside it. With nothing able to capture the checker or block the line, it is mate.',
    whyItWorks:
      'The pawn shield that protects a castled king also removes its escape squares. The only protection left is whatever guards the back rank. If the attacker has more pieces on the entry square than the defender, or can deflect or overload the guard, the rank collapses.',
    defense:
      'Give the king an escape square (“luft”) with a pawn move such as …h6 or …g6 before the heavy pieces arrive, or keep enough defenders on the back rank that every invasion square is covered. Before moving a rook or queen away, count who still guards the entry squares.',
    keySquares: ['e8', 'f8', 'f7', 'g7', 'h7'],
    checklist: [
      'Is the enemy king on its back rank with all its escape squares blocked?',
      'How many pieces guard the invasion square, and how many of yours attack it?',
      'Can a check or sacrifice deflect the last defender?',
      'Is your own back rank safe if the combination takes an extra move?',
    ],
  },
  drill: [
    {
      id: 'back-rank-open-file',
      title: 'The open file',
      startFen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
      side: 'white',
      solution: ['Re8#'],
      hints: {
        concept: 'The enemy king has no escape square and nothing guards its back rank.',
        piece: 'Your rook already stands on the open file.',
        move: 'Slide the rook to e8: Re8#.',
      },
    },
    {
      id: 'back-rank-deflection',
      title: 'Deflect the guard',
      startFen: '2r3k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w - - 0 1',
      side: 'white',
      solution: ['Qd8+', 'Rxd8', 'Rxd8#'],
      hints: {
        concept: 'Only one piece defends the back rank. Force it onto a square you attack twice.',
        piece: 'Lead with your queen; the rook behind it finishes the job.',
        move: 'Qd8+ forces …Rxd8, and Rxd8 is mate.',
      },
    },
    {
      id: 'back-rank-two-defenders',
      title: 'Break two defenders',
      startFen: '2rr2k1/5ppp/8/8/8/8/4QPPP/3RR1K1 w - - 0 1',
      side: 'white',
      solution: ['Rxd8+', 'Rxd8', 'Qe8+', 'Rxe8', 'Rxe8#'],
      hints: {
        concept:
          'You have three heavy pieces against two. Trade on the back rank until none defend.',
        piece: 'Start with the rook on d1 and keep your queen for the second wave.',
        move: 'Begin with Rxd8+.',
      },
    },
  ],
});

const epauletteWalkthrough: CheckmateWalkthrough = {
  startFen: '3rkb1r/pp4pp/8/5R2/1B6/7Q/PP4PP/6K1 b k - 0 1',
  summary:
    'Black’s king is stuck in the centre with a rook on one side. White only needs to put a second black piece on the other side, then check from straight ahead.',
  moves: [
    mateStep(
      'a5',
      'Black chases the bishop and ignores the pressure on f8.',
      'a7a5 f5f8:r b4f8:b',
      'f8:r e8:y',
      'The bishop on b4 and the rook on f5 both bear on f8, and the queen on h3 is only one cleared square away from the diagonal to e6. Black needed to deal with that pressure first.',
    ),
    mateStep(
      'Rxf8+',
      'The rook sacrifice lures a second rook next to the king and opens the queen’s diagonal.',
      'f5f8 b4f8:b h3e6:y',
      'f8:g e8:r f5:y',
      'The king cannot recapture because the bishop on b4 protects f8. Leaving f5 also clears the h3–e6 diagonal, so one move prepares both the lure and the final check.',
    ),
    mateStep(
      'Rxf8',
      'Forced: the h8 rook recaptures and becomes the second “epaulette”.',
      'h8f8:b h3e6',
      'd8:y f8:y e6:g',
      'The king now has a friendly rook on both d8 and f8, like the decorations on an officer’s shoulders.',
    ),
    mateStep(
      'Qe6#',
      'Epaulette Mate: the queen covers every square the rooks do not occupy.',
      'e6e8:r e6d7:r e6f7:r',
      'e8:r d8:y f8:y d7:r e7:r f7:r',
      'The queen checks down the e-file and covers e7, while its two diagonals cover d7 and f7. The king’s own rooks fill d8 and f8, and nothing can block or capture.',
    ),
  ],
};

const epauletteMate = defineCheckmatePattern({
  id: 'epaulette-mate',
  name: 'Epaulette Mate',
  category: 'piece-coordination',
  skillLevel: 'Beginner',
  tagline: 'Two friendly pieces on the king’s shoulders leave it helpless before a queen.',
  matingPieces: ['Queen'],
  side: 'white',
  thumbnail: mateThumbnail(epauletteWalkthrough, 'Queen mates between the two rooks'),
  walkthrough: epauletteWalkthrough,
  explanation: {
    howItWorks:
      'The defending king has its own pieces, classically two rooks, on both sides. The queen checks from directly in front with one empty square between them. From there it controls that square and the two diagonal squares beside it.',
    whyItWorks:
      'A queen two squares straight ahead of a king covers all three squares of the next rank. With the squares to the left and right filled by its own pieces, and no rank behind it at the edge of the board, the king has nowhere left. The gap also keeps the king too far away to capture the queen.',
    defense:
      'Do not let your king stay boxed in between its rooks in the centre. Castle early, keep a square free beside the king, and watch for sacrifices that pull a second piece next to it. A piece able to block the empty square in front of the king usually refutes the idea.',
    keySquares: ['e6', 'd7', 'e7', 'f7'],
    checklist: [
      'Are both squares beside the enemy king occupied or covered?',
      'Can your queen check from two squares straight in front of it?',
      'Can anything interpose on the square between them or capture the queen?',
      'Would a sacrifice force a defender onto the last free side square?',
    ],
  },
  drill: [
    {
      id: 'epaulette-ready-made',
      title: 'Both shoulders in place',
      startFen: '3rkr2/pp4pp/8/8/6Q1/8/PPP3PP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Qe6#'],
      hints: {
        concept: 'The king cannot move sideways. Check it from straight ahead, leaving a gap.',
        piece: 'Your queen has a diagonal leading to the square you need.',
        move: 'Qe6# covers d7, e7 and f7 at once.',
      },
    },
    {
      id: 'epaulette-black-to-move',
      title: 'Turn the tables',
      startFen: '6k1/pp3ppp/8/6q1/8/8/PPP4P/3RKR2 b - - 0 1',
      side: 'black',
      solution: ['Qe3#'],
      hints: {
        concept: 'White’s own rooks hem in the king. Look for a check from two squares ahead.',
        piece: 'Your queen can swing in along the diagonal from the kingside.',
        move: 'Qe3# is the mirror image of the classic pattern.',
      },
    },
    {
      id: 'epaulette-lure',
      title: 'Build the epaulette',
      startFen: '6k1/pp4pp/7q/1b6/5r2/8/PP4PP/3RKB1R b - - 0 1',
      side: 'black',
      solution: ['Rxf1+', 'Rxf1', 'Qe3#'],
      hints: {
        concept: 'One shoulder is missing. Sacrifice to bring it in and open a line for the queen.',
        piece: 'The rook standing in your queen’s way can move with check.',
        move: 'Rxf1+ forces a recapture, then Qe3 is mate.',
      },
    },
  ],
});

const smotheredWalkthrough: CheckmateWalkthrough = {
  startFen: '3r3k/pbq3pp/8/6N1/8/1Q6/PP3PPP/6K1 b - - 0 1',
  summary:
    'Black’s queen and bishop are about to line up against g2, but the king in the corner is exposed to a queen and knight that work together. This sequence is known as Philidor’s Legacy.',
  moves: [
    mateStep(
      'Qc6',
      'Black threatens mate on g2.',
      'c6g2:r b7g2:r g5f7',
      'g2:r h8:y',
      'It looks dangerous, but a threat is only as good as the move before it: White is to play, and every move in the coming sequence is a check, so Black never gets the chance to use it.',
    ),
    mateStep(
      'Nf7+',
      'The first knight check drives the king back toward the queen’s diagonal.',
      'g5f7 f7h8:r f7d8:b b3g8:y',
      'f7:g h8:r',
      'The king has only one legal move, to g8. Nothing can capture the knight on f7.',
    ),
    mateStep(
      'Kg8',
      'Forced, and now the king stands on the queen’s diagonal.',
      'b3g8:r f7h6',
      'g8:r',
      'The knight on f7 is the only thing between the queen on b3 and the king. Wherever the knight goes with check, the queen will check too.',
    ),
    mateStep(
      'Nh6+',
      'Double check from knight and queen: the king must move.',
      'h6g8:r b3g8:r',
      'g8:r h6:g',
      'Both the g7 pawn and the black queen attack h6, but a double check cannot be answered by capturing or blocking. Going to f8 allows Qf7#, so the king returns to the corner.',
    ),
    mateStep(
      'Kh8',
      'Back to the corner to avoid Qf7#.',
      'b3g8 h6g8:b',
      'h8:r g8:y',
      'Only one square remains around the king that its own army does not already occupy: g8. White is about to fill it too.',
    ),
    mateStep(
      'Qg8+',
      'The queen sacrifice that forces the rook to seal the king in.',
      'b3g8 h6g8:b d8g8:r',
      'g8:g h8:r',
      'The king cannot capture because the knight on h6 guards g8. The rook must take, and in doing so it takes away the king’s last square.',
    ),
    mateStep(
      'Rxg8',
      'Forced: the king is now smothered by its own rook and pawns.',
      'd8g8:b h6f7',
      'g8:y g7:y h7:y',
      'g8, g7 and h7 are all occupied by Black. Any check that cannot be captured is mate.',
    ),
    mateStep(
      'Nf7#',
      'Smothered Mate: the knight jumps in and the king cannot breathe.',
      'f7h8:r',
      'h8:r g8:y g7:y h7:y f7:g',
      'A knight’s check cannot be blocked, no black piece attacks f7, and every square next to the king is held by its own side.',
    ),
  ],
};

const smotheredMate = defineCheckmatePattern({
  id: 'smothered-mate',
  name: 'Smothered Mate',
  category: 'king-attack-and-sacrificial',
  skillLevel: 'Intermediate',
  tagline: 'A lone knight mates a king buried under its own pieces.',
  matingPieces: ['Knight', 'Queen'],
  side: 'white',
  thumbnail: mateThumbnail(smotheredWalkthrough, 'Knight mates the buried king'),
  walkthrough: smotheredWalkthrough,
  explanation: {
    howItWorks:
      'Every square around the king is occupied by its own pieces, and a knight gives check. In the classic corner version, knight checks and a double check drive the king to h8, a queen sacrifice on g8 forces a rook to take, and the knight returns to f7 with mate.',
    whyItWorks:
      'A knight’s check jumps over pieces, so it can never be blocked. If the king has no free square and the knight cannot be captured, the defenders crowding around the king are the very reason it is lost. The queen sacrifice works because the final blocker is forced into place.',
    defense:
      'Be alert when an enemy knight and queen approach a castled king short of space. Prevent the knight from reaching f7 (or f2), do not step into the discovered-check diagonal, and create an escape square with …h6 or …g6 before the checks begin. Trading the attacking knight removes the danger.',
    keySquares: ['f7', 'g8', 'h6', 'h8'],
    checklist: [
      'Can your knight check the king on f7 or f2?',
      'Is your queen on the diagonal behind the knight, ready for a double check?',
      'Is the queen sacrifice on g8 or g1 protected so the king cannot take it?',
      'Which squares around the king are still empty?',
    ],
  },
  modelGame: {
    title: 'A six-move smothered mate',
    white: 'Paul Keres',
    black: 'Edward Arlamowski',
    year: 1950,
    event: 'Szczawno-Zdrój',
    result: '1-0',
    summary:
      'A pin supplies the “smothering”: in a main-line Caro-Kann structure, one natural knight move lets White mate a king that has not left its starting square.',
    moves: modelGameMoves('1.e4 c6 2.Nc3 d5 3.Nf3 dxe4 4.Nxe4 Nd7 5.Qe2 Ngf6 6.Nd6#', {
      '4...': ['A normal developing move, preparing …Ngf6.', 'b8d7'],
      '5.': [
        'A quiet-looking move that puts the queen on the king’s file: once the e4 knight moves, the e7 pawn will be pinned.',
        'e4d6 e2e7:r',
        'e7:r',
      ],
      '5...': [
        'The natural move, and the losing one: every square around the king is now filled by Black’s own men.',
        'g8f6 e4d6:r',
        'd6:r',
      ],
      '6.': [
        'Smothered mate. The e7 pawn cannot capture because it is pinned to the king by the queen.',
        'd6e8:r e2e7:b',
        'e8:r e7:y',
      ],
    }),
  },
  drill: [
    {
      id: 'smothered-final-jump',
      title: 'The final jump',
      startFen: '6rk/6pp/7N/8/8/8/6PP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Nf7#'],
      hints: {
        concept: 'The king has no empty neighbouring square, so one safe check is enough.',
        piece: 'Only your knight can jump over the defenders.',
        move: 'Nf7# checks the cornered king.',
      },
    },
    {
      id: 'smothered-queen-sacrifice',
      title: 'Fill the last square',
      startFen: '3r3k/6pp/7N/8/8/1Q6/6PP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Qg8+', 'Rxg8', 'Nf7#'],
      hints: {
        concept: 'Force a defender onto the one empty square beside the king.',
        piece: 'Your queen makes the sacrifice; the knight on h6 protects it.',
        move: 'Qg8+ forces …Rxg8, then Nf7 is mate.',
      },
    },
    {
      id: 'smothered-full-legacy',
      title: 'Philidor’s Legacy for Black',
      startFen: '6k1/pp3ppp/8/2q5/8/8/PP3nPP/3R2K1 b - - 0 1',
      side: 'black',
      solution: ['Nh3+', 'Kh1', 'Qg1+', 'Rxg1', 'Nf2#'],
      hints: {
        concept: 'Start with a double check, then force White to bury its own king.',
        piece: 'Move the knight to uncover your queen’s diagonal.',
        move: 'Nh3+ checks twice.',
      },
    },
  ],
});

const scholarsWalkthrough: CheckmateWalkthrough = {
  summary:
    'The four-move mate from the starting position. White aims the queen and bishop at f7, the one square in Black’s camp that only the king defends.',
  moves: [
    mateStep(
      'e4',
      'White opens lines for the queen and the light-squared bishop.',
      'd1h5:b f1c4:b',
      'e4:g',
      'One pawn move frees both pieces that will take part in the attack.',
    ),
    mateStep(
      'e5',
      'Black replies symmetrically.',
      'e7e5',
      'e5:g f7:y',
      'A sound move. At the start of the game f7 is protected by the king alone, which is why early attacks target it.',
    ),
    mateStep(
      'Bc4',
      'The bishop takes aim at f7.',
      'c4f7:r',
      'f7:r',
      'The first attacker is in place along the a2–g8 diagonal.',
    ),
    mateStep(
      'Nc6',
      'Black develops a knight and defends e5.',
      'b8c6 c6e5:b',
      'e5:y',
      'Also a good move, but it does nothing about f7 yet. Black still has time.',
    ),
    mateStep(
      'Qh5',
      'The queen joins in, threatening mate on f7 and attacking e5.',
      'h5f7:r c4f7:r h5e5:y',
      'f7:r',
      'Black must respond to the mate threat. The reliable answer is …g6, which blocks the queen’s path; …Qe7 also guards f7.',
    ),
    mateStep(
      'Nf6',
      'The blunder: Black attacks the queen but ignores the threat.',
      'f6h5:y h5f7:r',
      'f7:r',
      'The move looks natural because it develops with a gain of time. It loses because White is the one moving next, and f7 has not gained a defender. 3…g6 4.Qf3 Nf6 was the way to do it.',
    ),
    mateStep(
      'Qxf7#',
      'Scholar’s Mate: the queen takes f7, protected by the bishop.',
      'f7e8:r c4f7:b',
      'e8:r f7:g',
      'The king cannot capture the queen because the bishop on c4 protects it, no other black piece attacks f7, and the queen and Black’s own pieces cover every escape square.',
    ),
  ],
};

const scholarsMate = defineCheckmatePattern({
  id: 'scholars-mate',
  name: "Scholar's Mate",
  category: 'opening-traps',
  skillLevel: 'Beginner',
  tagline: 'Queen and bishop strike f7 in the opening, and how to stop them.',
  matingPieces: ['Queen', 'Bishop'],
  side: 'white',
  thumbnail: mateThumbnail(scholarsWalkthrough, 'Queen takes f7 with bishop support'),
  walkthrough: scholarsWalkthrough,
  explanation: {
    howItWorks:
      'The bishop on c4 and the queen on h5 or f3 both attack f7 (f2 against White). If the defender misses it, the queen captures on that square with check. The bishop protects the queen, so the king cannot recapture, and the queen plus the king’s own pieces leave no escape.',
    whyItWorks:
      'Before castling, f7 and f2 are defended only by the king. Two attackers therefore beat one defender, and because the defender is the king itself, a protected queen on that square cannot be captured at all.',
    defense:
      'Meet Qh5 by guarding e5 first and then playing …g6, or defend f7 with …Qe7. Against Qf3, …Nf6 blocks the queen’s path. Once the threat is parried, develop with gains of time against the early queen: the attacker usually falls behind.',
    keySquares: ['f7', 'f2', 'g6'],
    checklist: [
      'Are two enemy pieces aimed at your f7 (or f2) square?',
      'Does anything besides your king defend it?',
      'Can a pawn or knight block the queen’s line to that square?',
      'Check every threat before making a natural developing move.',
    ],
  },
  drill: [
    {
      id: 'scholars-queen-h5',
      title: 'Punish 3…Nf6',
      startFen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
      side: 'white',
      solution: ['Qxf7#'],
      hints: {
        concept: 'One square next to the king has two of your pieces aimed at it and one defender.',
        piece: 'Your queen leads while the bishop supports.',
        move: 'Qxf7# captures with the bishop’s protection.',
      },
    },
    {
      id: 'scholars-queen-f3',
      title: 'The f3 version',
      startFen: 'rnbqk1nr/ppp2ppp/3p4/2b1p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
      side: 'white',
      solution: ['Qxf7#'],
      hints: {
        concept: 'Black forgot to block the line to the weakest square.',
        piece: 'The queen has a clear file in front of it.',
        move: 'Qxf7# finishes the game.',
      },
    },
    {
      id: 'scholars-black-attacks',
      title: 'Black strikes f2',
      startFen: 'rnb1k1nr/pppp1ppp/5q2/2b1p3/4P3/2NP3P/PPP2PP1/R1BQKBNR b KQkq - 0 4',
      side: 'black',
      solution: ['Qxf2#'],
      hints: {
        concept: 'White’s mirror-image weak square is defended only by the king.',
        piece: 'Your queen and bishop already point at the same square.',
        move: 'Qxf2# is the same pattern with colours reversed.',
      },
    },
  ],
});

/** The first four Checkmate Patterns, one per category. */
export const STARTER_CHECKMATE_PATTERNS: readonly CheckmatePattern[] = [
  backRankMate,
  epauletteMate,
  smotheredMate,
  scholarsMate,
];
