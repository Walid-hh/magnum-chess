import { defineCheckmatePattern, mateStep, mateThumbnail, modelGameMoves } from '../authoring';
import type { CheckmatePattern, CheckmateWalkthrough } from '../types';

const operaWalkthrough: CheckmateWalkthrough = {
  startFen: '4kb1r/p2rqppp/5n2/1B2p1B1/4P3/1Q6/PPP2PPP/2KR4 b k - 1 14',
  summary:
    'The finish of Morphy’s Opera Game. Black’s king is still in the centre behind an undeveloped bishop, and the rook on d7 is pinned. White needs to clear the d-file and the bishop’s diagonal to d8.',
  moves: [
    mateStep(
      'Qe6',
      'Black unpins the knight and offers to trade queens.',
      'e7e6 b5d7:r d1d7:r g5d8:y',
      'd7:r e8:r f6:y',
      'Trading queens would ease the pressure, but there is no time. Bishop and rook both bear on d7. The queen has also left the g5–d8 diagonal, so only the knight on f6 still blocks it.',
    ),
    mateStep(
      'Bxd7+',
      'The bishop removes the rook with check.',
      'b5d7 d7e8:r d1d7:b',
      'd7:g e8:r',
      'The bishop is protected by the rook on d1, and whatever recaptures on d7 stays in the line of fire. In the game Black took with the knight, which also opens the g5 bishop’s path to d8.',
    ),
    mateStep(
      'Nxd7',
      'Black recaptures, and the knight abandons f6.',
      'f6d7 g5d8:r b3b8:y',
      'd7:y d8:r f6:g',
      'With the knight gone, the bishop on g5 now controls f6, e7 and d8. Only the knight on d7 keeps White’s rook away from d8.',
    ),
    mateStep(
      'Qb8+',
      'The queen sacrifice that drags the last blocker off the d-file.',
      'b3b8 b8e8:r d7b8:b d1d8:y',
      'b8:g e8:r d7:y',
      'The check runs along the eighth rank and the king has no move: the bishop covers d8 and e7. Black’s only legal reply is to capture the queen with the knight.',
    ),
    mateStep(
      'Nxb8',
      'Forced, and the d-file is now completely open.',
      'd7b8 d1d8:r g5d8:b',
      'b8:y d8:r',
      'The knight has been pulled away from d7. The rook has a clear path to d8, a square the bishop already protects.',
    ),
    mateStep(
      'Rd8#',
      'Opera Mate: the rook mates on the back rank with the bishop behind it.',
      'd8e8:r g5d8:b d8d7:r g5e7:r',
      'd8:g e8:r d7:r e7:r f7:y f8:y',
      'The rook checks along the rank and covers d7. The bishop protects the rook and guards e7. Black’s own bishop on f8 and pawn on f7 fill the remaining squares.',
    ),
  ],
};

const operaMate = defineCheckmatePattern({
  id: 'opera-mate',
  name: 'Opera Mate',
  category: 'king-attack-and-sacrificial',
  skillLevel: 'Intermediate',
  tagline: 'A rook mates on the back rank, protected by a bishop from long range.',
  matingPieces: ['Rook', 'Bishop'],
  side: 'white',
  thumbnail: mateThumbnail(operaWalkthrough, 'Rook mates on d8 with bishop support'),
  walkthrough: operaWalkthrough,
  explanation: {
    howItWorks:
      'A rook checks a king on its back rank from the adjacent square, and a bishop protects the rook along a diagonal. The bishop also covers the square diagonally in front of the king, while the king’s own bishop and pawn block the other side.',
    whyItWorks:
      'An uncastled king with its king’s bishop still at home has very few squares. A supported rook takes away the rest: the king cannot capture it, and an adjacent check cannot be blocked. Sacrifices work because they only need to remove the pieces standing on the file or the diagonal.',
    defense:
      'Finish developing and castle before the centre opens. Do not leave your king facing an open file while your king’s bishop is still undeveloped. Watch enemy bishops on g5 or h4 (g4 or h5 against White), and break their line to the back rank early.',
    keySquares: ['d8', 'd7', 'e7', 'f7', 'f8'],
    checklist: [
      'Is the enemy king stuck in the centre next to its own unmoved bishop?',
      'Does your bishop see the back-rank square beside the king, or can the blockers be removed?',
      'Can your rook reach that square along an open or openable file?',
      'Which defender can capture or block on the file, and can a check deflect it?',
    ],
  },
  modelGame: {
    title: 'The Opera Game',
    white: 'Paul Morphy',
    black: 'Duke Karl of Brunswick and Count Isouard',
    year: 1858,
    event: 'Paris Opera House',
    result: '1-0',
    summary:
      'Morphy, playing two amateurs consulting together during an opera performance, develops every piece with a purpose, sacrifices to keep the king in the centre, and finishes with the mate that now carries the opera’s name.',
    moves: modelGameMoves(
      '1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3 Qe7 8.Nc3 c6 9.Bg5 b5 10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O Rd8 13.Rxd7 Rxd7 14.Rd1 Qe6 15.Bxd7+ Nxd7 16.Qb8+ Nxb8 17.Rd8#',
      {
        '3...': ['The pin looks active, but it leads Black to give up the bishop pair.', 'g4f3:r'],
        '7.': [
          'A double attack on f7 and b7 that forces Black into a passive reply.',
          'b3f7:r b3b7:r',
        ],
        '7...': 'The queen guards f7 but now blocks the king’s bishop, which never moves.',
        '9.': [
          'The bishop pins the knight and takes up the post it will hold until mate.',
          'g5f6:r',
          'f6:r',
        ],
        '10.': ['A piece sacrifice to open lines before Black can finish developing.', 'b5c7:r'],
        '12.': [
          'Castling brings the rook straight onto the d-file against the pinned knight.',
          'd1d7:r b5d7:r',
          'd7:r',
        ],
        '13.': [
          'The first rook sacrifices itself so that the second can take its place.',
          'h1d1:b',
          'd7:r',
        ],
        '15.': ['White strips away the rook and forces a recapture on d7.', 'd7e8:r', 'd7:g'],
        '16.': ['The queen sacrifice that removes the final blocker.', 'b8e8:r', 'b8:g'],
        '17.': ['The Opera Mate: rook on d8, bishop on g5.', 'd8e8:r g5d8:b', 'd8:g e8:r e7:r'],
      },
    ),
  },
  drill: [
    {
      id: 'opera-pinned-guard',
      title: 'The pinned guard',
      startFen: '4kb1r/1p3ppp/p1n5/1B4B1/8/8/PPP2PPP/3R2K1 w k - 0 1',
      side: 'white',
      solution: ['Rd8#'],
      hints: {
        concept: 'A defender that seems to guard the key square may not be allowed to move.',
        piece: 'Your rook on the open file delivers the blow.',
        move: 'Rd8# works because the knight on c6 is pinned.',
      },
    },
    {
      id: 'opera-black-deflection',
      title: 'Colours reversed',
      startFen: '3r2k1/p4ppp/1q6/7b/8/4P3/P2N1PPP/4KB1R b K - 0 1',
      side: 'black',
      solution: ['Qb1+', 'Nxb1', 'Rd1#'],
      hints: {
        concept: 'One piece stands between your rook and the king. Force it off the file.',
        piece: 'Sacrifice your queen; the rook and bishop finish the job.',
        move: 'Qb1+ forces the knight to leave d2.',
      },
    },
    {
      id: 'opera-clear-the-file',
      title: 'Clear the file twice',
      startFen: '4kb1r/p2q1ppp/Q1b5/6B1/2P3B1/8/PP3PPP/3R2K1 w k - 0 1',
      side: 'white',
      solution: ['Bxd7+', 'Bxd7', 'Qc8+', 'Bxc8', 'Rd8#'],
      hints: {
        concept: 'Remove one blocker with check, then lure its replacement away from the file.',
        piece: 'Start with the light-squared bishop and save the queen for the second sacrifice.',
        move: 'Begin with Bxd7+.',
      },
    },
  ],
});

const damianoWalkthrough: CheckmateWalkthrough = {
  startFen: '5rk1/ppp2pp1/6P1/q7/8/8/1PP5/1KQR3R b - - 0 1',
  summary:
    'A pawn on g6 is wedged against Black’s king and the h-file is open. White’s queen is still far from h7, so both rooks will give themselves up to clear the way.',
  moves: [
    mateStep(
      'b5',
      'Black starts a pawn storm and shuts the queen out of the defence.',
      'b7b5 h1h8:r g6f7:y g6h7:y',
      'b5:y h7:r g6:g',
      'Until now the queen could have run along the fifth rank to block on h5. The pawn on b5 cuts that line, and Black’s king is left to defend itself.',
    ),
    mateStep(
      'Rh8+',
      'The first rook sacrifice drags the king into the corner.',
      'h1h8 h8g8:r d1h1:y',
      'h8:g g8:r f7:r h7:r',
      'The pawn on g6 covers f7 and h7, so the king has no way out. Capturing the rook is the only legal move.',
    ),
    mateStep(
      'Kxh8',
      'Forced: the king must take.',
      'g8h8 d1h1:r',
      'h8:r',
      'The king now stands on the open file, and the second rook is ready to use it.',
    ),
    mateStep(
      'Rh1+',
      'The second rook arrives with check.',
      'd1h1 h1h8:r c1h1:y',
      'h1:g h8:r h7:r',
      'This move also clears the first rank in front of the queen. Black cannot interpose anything on the h-file, so the king steps back to g8.',
    ),
    mateStep(
      'Kg8',
      'The only square: h7 is covered by the pawn and the rook.',
      'h8g8 h1h8:r',
      'g8:r h7:r',
      'The position looks as before, but White still has one rook to spend.',
    ),
    mateStep(
      'Rh8+',
      'The same sacrifice again, to gain the tempo the queen needs.',
      'h1h8 h8g8:r c1h1:y',
      'h8:g g8:r',
      'Each rook check keeps the initiative. After the second capture the first rank is free for the queen to reach the h-file with check.',
    ),
    mateStep(
      'Kxh8',
      'Forced once more.',
      'g8h8 c1h1:r',
      'h8:r',
      'Both rooks are gone, but the queen can now join the attack in a single move.',
    ),
    mateStep(
      'Qh1+',
      'The queen takes over the h-file with check.',
      'c1h1 h1h8:r',
      'h1:g h8:r h7:r',
      'The path along the first rank is completely clear. Again the king has only g8.',
    ),
    mateStep(
      'Kg8',
      'Forced, and the queen has a straight road to h7.',
      'h8g8 h1h7:r g6h7:b',
      'g8:r h7:r',
      'h7 is covered twice: by the queen that is about to land there and by the pawn that will protect it.',
    ),
    mateStep(
      'Qh7#',
      'Damiano’s Mate: the queen lands next to the king, protected by the pawn.',
      'g6h7:b h7g8:r h7h8:r',
      'h7:g g8:r h8:r f7:y f8:y g7:y',
      'The pawn on g6 protects the queen, so the king cannot capture it. The queen covers h8, and Black’s own rook and pawns occupy the other squares.',
    ),
  ],
};

const damianosMate = defineCheckmatePattern({
  id: 'damianos-mate',
  name: "Damiano's Mate",
  category: 'king-attack-and-sacrificial',
  skillLevel: 'Intermediate',
  tagline: 'Sacrifice the rooks on the h-file, then mate with a queen a pawn protects.',
  matingPieces: ['Queen', 'Pawn'],
  side: 'white',
  thumbnail: mateThumbnail(damianoWalkthrough, 'Queen mates on h7 with pawn support'),
  walkthrough: damianoWalkthrough,
  explanation: {
    howItWorks:
      'An advanced pawn on g6 (g3 against White) takes squares from the castled king. The queen reaches the h-file, usually after one or two rook sacrifices on h8, and mates on h7 where the pawn protects it. Pedro Damiano published the idea in 1512.',
    whyItWorks:
      'The wedge pawn covers both f7 and h7, so every check along the h-file leaves the king with almost no choice. Rooks standing in front of the queen are worth giving up because each capture is forced and brings the queen to the file with check.',
    defense:
      'Do not allow an enemy pawn to settle on g6 or h6 next to your king, and keep the h-file closed: recapture away from it when you can. If it opens, keep a piece able to block on the h-file, or give the king a way out through f8 before the checks start.',
    keySquares: ['g6', 'h7', 'h8', 'f7'],
    checklist: [
      'Do you have a pawn on g6 or a way to get one there?',
      'Is the h-file open or can you open it with check?',
      'How quickly can your queen reach the h-file, and can rook sacrifices gain that time?',
      'Can any defender interpose on the h-file or attack h7?',
    ],
  },
  drill: [
    {
      id: 'damiano-final-step',
      title: 'The final step',
      startFen: '5rk1/pp3pp1/6P1/7Q/8/8/PP3PP1/6K1 w - - 0 1',
      side: 'white',
      solution: ['Qh7#'],
      hints: {
        concept: 'Look for a square beside the king that your pawn already protects.',
        piece: 'Your queen is only two squares away.',
        move: 'Qh7# is protected by the pawn on g6.',
      },
    },
    {
      id: 'damiano-check-and-return',
      title: 'Drive the king back',
      startFen: '5r1k/pp3pp1/6P1/8/8/8/PP3PP1/3Q2K1 w - - 0 1',
      side: 'white',
      solution: ['Qh5+', 'Kg8', 'Qh7#'],
      hints: {
        concept: 'Reach the open file with check so that the king has only one reply.',
        piece: 'Your queen has a diagonal leading to the h-file.',
        move: 'Start with Qh5+.',
      },
    },
    {
      id: 'damiano-black-rook-sacrifice',
      title: 'Clear the way for Black’s queen',
      startFen: '3q2kr/pp3pp1/8/8/8/6p1/PP3PP1/5RK1 b - - 0 1',
      side: 'black',
      solution: ['Rh1+', 'Kxh1', 'Qh4+', 'Kg1', 'Qh2#'],
      hints: {
        concept: 'Your rook occupies the file your queen wants. Give it up with check.',
        piece: 'The rook goes first; the queen follows along its diagonal.',
        move: 'Rh1+ forces the king into the corner.',
      },
    },
  ],
});

const lolliWalkthrough: CheckmateWalkthrough = {
  startFen: '5rk1/ppn2p1p/5PpQ/8/8/8/PP3PPP/4R1K1 b - - 0 1',
  summary:
    'White has the ideal attacking set-up: a pawn on f6 and a queen on h6, both aimed at g7. Black is to move and must find a defender for that square at once.',
  moves: [
    mateStep(
      'Ne6',
      'The knight rushes over to guard g7.',
      'e6g7:b h6g7:r f6g7:r e1e6:y',
      'g7:r e6:y',
      'White threatened Qg7#. The knight now covers the mating square, but it is the only piece doing so, and it stands on the open file in front of White’s rook.',
    ),
    mateStep(
      'Rxe6',
      'Remove the defender.',
      'e1e6 h6g7:r f6g7:b',
      'e6:g g7:r',
      'The threat of Qg7# returns immediately. Black has no check and no other piece that can reach g7, so recapturing the rook cannot help.',
    ),
    mateStep(
      'fxe6',
      'Black wins the rook, but nothing guards g7.',
      'f7e6 h6g7:r',
      'g7:r f7:g',
      'The recapture even clears f7, which the queen will cover from g7. No other move would have stopped the mate either.',
    ),
    mateStep(
      'Qg7#',
      'Lolli’s Mate: the queen sits on g7, protected by the pawn on f6.',
      'f6g7:b g7g8:r g7h8:r g7f7:r',
      'g7:g g8:r h8:r f7:r f8:y h7:y',
      'The king cannot capture the protected queen. The queen covers h8 and f7, while Black’s own rook and pawn occupy f8 and h7.',
    ),
  ],
};

const lollisMate = defineCheckmatePattern({
  id: 'lollis-mate',
  name: "Lolli's Mate",
  category: 'king-attack-and-sacrificial',
  skillLevel: 'Intermediate',
  tagline: 'A pawn on f6 lets the queen deliver mate right in front of the king.',
  matingPieces: ['Queen', 'Pawn'],
  side: 'white',
  thumbnail: mateThumbnail(lolliWalkthrough, 'Queen mates on g7 with pawn support'),
  walkthrough: lolliWalkthrough,
  explanation: {
    howItWorks:
      'A pawn reaches f6 (f3 against White) beside a king whose g-pawn has moved forward. The queen lands on g7, protected by that pawn, often after arriving through h6. The pattern is named after the eighteenth-century Italian author Giambattista Lolli.',
    whyItWorks:
      'Playing …g6 leaves holes on f6 and h6. Once a pawn occupies f6, g7 can be defended only by pieces, and the king itself cannot capture a protected queen there. Removing or deflecting the last guard of g7 decides the game.',
    defense:
      'Do not let a pawn settle on f6 or h6 after you have played …g6. Keep your dark-squared bishop, challenge the pawn at once, or keep a reliable defender of g7 that cannot be exchanged. Stop the enemy queen from reaching h6.',
    keySquares: ['f6', 'g7', 'h6', 'h8'],
    checklist: [
      'Is your pawn on f6 or h6 next to the enemy king?',
      'Can your queen reach g7 or the square that leads to it?',
      'Which pieces guard g7, and can you capture or deflect them?',
      'If you sacrifice, does the opponent have a check that gains time?',
    ],
  },
  drill: [
    {
      id: 'lolli-queen-lands',
      title: 'Land on g7',
      startFen: '5rk1/pp3p1p/5PpQ/8/8/8/PP3PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Qg7#'],
      hints: {
        concept: 'One square beside the king is protected by your advanced pawn.',
        piece: 'Your queen stands right next to that square.',
        move: 'Qg7# is protected by the pawn on f6.',
      },
    },
    {
      id: 'lolli-black-side',
      title: 'Lolli against White',
      startFen: '6k1/pp1q2p1/8/8/8/5pP1/PP3P2/3R1R1K b - - 0 1',
      side: 'black',
      solution: ['Qh3+', 'Kg1', 'Qg2#'],
      hints: {
        concept: 'Check first to push the king back, then use the support of your advanced pawn.',
        piece: 'Your queen has a long diagonal to the kingside.',
        move: 'Start with Qh3+.',
      },
    },
    {
      id: 'lolli-rook-decoy',
      title: 'Open the h-file',
      startFen: '5rk1/pp2qp2/5Pp1/8/8/8/PP1Q1PP1/6KR w - - 0 1',
      side: 'white',
      solution: ['Rh8+', 'Kxh8', 'Qh6+', 'Kg8', 'Qg7#'],
      hints: {
        concept: 'Your queen needs to reach h6 with check. Draw the king into the corner first.',
        piece: 'The rook on the open file makes the sacrifice.',
        move: 'Begin with Rh8+.',
      },
    },
  ],
});

const grecoWalkthrough: CheckmateWalkthrough = {
  startFen: 'r1bq1r1k/ppppp1pp/2n5/8/2B5/5N2/PPPP1PPP/2KR3R w - - 0 1',
  summary:
    'White’s bishop already sees g8 because Black’s f-pawn is gone. White only needs an open h-file, and offers a knight to get Black’s h-pawn out of the way.',
  moves: [
    mateStep(
      'Ng5',
      'The knight threatens to fork king and queen on f7.',
      'g5f7:r c4g8:b',
      'f7:r g8:r',
      'The bishop controls g8 along a clear diagonal. The knight uses the same weakness: Nf7+ would attack the king on h8 and the queen on d8.',
    ),
    mateStep(
      'h6',
      'Black attacks the knight.',
      'h7h6 h6g5:r',
      'g5:r h6:y',
      'Chasing the knight is natural. What matters now is that the h-pawn can leave its file by capturing on g5.',
    ),
    mateStep(
      'h4',
      'White defends the knight and leaves it on offer.',
      'h4g5:g h1h4:b h6g5:r',
      'g5:y h4:g',
      'If Black takes with the pawn, the recapture opens the rook’s file against the king. Black had to decline, for example with …Qe8 to guard f7.',
    ),
    mateStep(
      'hxg5',
      'The blunder: accepting the knight removes the king’s cover on the h-file.',
      'h6g5 h4g5:r h1h8:r',
      'h7:r g5:y',
      'Black is a piece up, but only the pawn on h4 still stands between the rook and the king, and it can leave the file with a capture.',
    ),
    mateStep(
      'hxg5#',
      'Greco’s Mate: the rook mates down the h-file while the bishop seals g8.',
      'h1h8:r c4g8:b',
      'h8:r g8:r h7:r g7:y g5:g',
      'The pawn capture uncovers the rook’s check. The rook covers h7, the bishop covers g8, Black’s pawn occupies g7, and nothing can block on the h-file.',
    ),
  ],
};

const grecosMate = defineCheckmatePattern({
  id: 'grecos-mate',
  name: "Greco's Mate",
  category: 'king-attack-and-sacrificial',
  skillLevel: 'Advanced',
  tagline: 'A bishop seals the corner while a rook or queen strikes down the opened h-file.',
  matingPieces: ['Rook', 'Queen', 'Bishop'],
  side: 'white',
  thumbnail: mateThumbnail(grecoWalkthrough, 'Rook mates on the h-file, bishop holds g8'),
  walkthrough: grecoWalkthrough,
  explanation: {
    howItWorks:
      'A bishop on the a2–g8 diagonal (a7–g1 against White) takes away the square beside the cornered king. A rook or queen then checks along the open h-file. The g-pawn blocks the last square. The file is often opened by offering a piece that must be captured by a pawn. The pattern is named after the seventeenth-century Italian player Gioachino Greco.',
    whyItWorks:
      'When the f-pawn has moved or disappeared, the long diagonal to g8 is open and the king cannot leave the corner. The h-pawn is then the only shield. Any capture that drags it onto the g-file exposes the king to every heavy piece that can reach the h-file.',
    defense:
      'Be careful about weakening the diagonal to your king by moving the f-pawn. Before capturing with your h-pawn, check which rooks and queens can use the file. Block the bishop’s line, trade that bishop, or keep a piece able to interpose on the h-file.',
    keySquares: ['g8', 'h7', 'g7', 'f7'],
    checklist: [
      'Does your bishop control the square beside the enemy king?',
      'Is the h-file open, or can a sacrifice pull the h-pawn off it?',
      'Which rook or queen can reach the h-file next move?',
      'Can any defender interpose on the file or block the bishop?',
    ],
  },
  drill: [
    {
      id: 'greco-open-file',
      title: 'Use the open file',
      startFen: '5r1k/pp4p1/8/8/2B5/8/PP3PP1/3Q2K1 w - - 0 1',
      side: 'white',
      solution: ['Qh5#'],
      hints: {
        concept: 'The king cannot leave the corner. One check on the open file is enough.',
        piece: 'Your queen can swing across along a diagonal.',
        move: 'Qh5# works because the bishop guards g8.',
      },
    },
    {
      id: 'greco-knight-opens-file',
      title: 'Force the file open',
      startFen: '5r1k/pp4pp/8/4N3/8/1B1R4/PP3PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Ng6+', 'hxg6', 'Rh3#'],
      hints: {
        concept: 'Offer a piece that only the h-pawn can capture.',
        piece: 'Your knight clears the way for the rook on the third rank.',
        move: 'Start with Ng6+.',
      },
    },
    {
      id: 'greco-black-interposition',
      title: 'Break through the block',
      startFen: '6k1/pp4pp/3r4/2b2n2/8/8/PP4PP/3Q1R1K b - - 0 1',
      side: 'black',
      solution: ['Ng3+', 'hxg3', 'Rh6+', 'Qh5', 'Rxh5#'],
      hints: {
        concept:
          'Your bishop already seals the corner. Open the h-file, and expect one desperate block.',
        piece: 'Sacrifice the knight first; the rook then crosses to the open file.',
        move: 'Begin with Ng3+.',
      },
    },
  ],
});

/** Opera, Damiano's, Lolli's and Greco's Mates. */
export const KING_ATTACK_AND_SACRIFICIAL_EXTRA_PATTERNS: readonly CheckmatePattern[] = [
  operaMate,
  damianosMate,
  lollisMate,
  grecosMate,
];
