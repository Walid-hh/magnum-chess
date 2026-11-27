import { defineCheckmatePattern, mateStep, mateThumbnail, modelGameMoves } from '../authoring';
import type { CheckmatePattern, CheckmateWalkthrough } from '../types';

const dovetailWalkthrough: CheckmateWalkthrough = {
  startFen: '6r1/pp3p1k/8/5P2/8/6P1/q2Q1PK1/2R5 w - - 0 1',
  summary:
    'Black’s king has a rook and a pawn close by. A rook check will push it onto the one square where those friendly pieces become a trap.',
  moves: [
    mateStep(
      'Rh1+',
      'The rook check herds the king to g7.',
      'h1h7:r d2h6:y',
      'g6:r h6:r g7:y',
      'The pawn on f5 covers g6, the rook and queen cover h6, the rook covers h8 and Black’s own rook fills g8. Only g7 is left.',
    ),
    mateStep(
      'Kg7',
      'Forced, and now the dovetail is in place.',
      'h7g7 d2h6:r',
      'f7:y g8:y h6:g',
      'The pawn on f7 and the rook on g8 stand on exactly the two squares a queen on h6 cannot reach.',
    ),
    mateStep(
      'Qh6#',
      'Dovetail Mate: a protected queen checks from a diagonal neighbour.',
      'h1h6:b h6f8:r h6f6:r h6h8:r',
      'g7:r f6:r g6:r h7:r h8:r f8:r f7:y g8:y',
      'The rook on h1 protects the queen. The queen covers f6 and g6 along the rank, h7 and h8 along the file and f8 along the diagonal through the king. The black pieces on f7 and g8 take the rest.',
    ),
  ],
};

const dovetailMate = defineCheckmatePattern({
  id: 'dovetail-mate',
  name: 'Dovetail Mate',
  category: 'piece-coordination',
  skillLevel: 'Beginner',
  tagline: 'A diagonal queen mates while two friendly pieces block the only squares it misses.',
  matingPieces: ['Queen', 'Rook'],
  side: 'white',
  thumbnail: mateThumbnail(dovetailWalkthrough, 'Queen mates from a diagonal neighbour'),
  walkthrough: dovetailWalkthrough,
  explanation: {
    howItWorks:
      'A protected queen stands diagonally next to the enemy king. From there it covers every neighbouring square except two on the far side. If the king’s own pieces occupy both of them, it is checkmate. The shape of those two blockers gives the pattern its name; it is also called Cozio’s Mate.',
    whyItWorks:
      'A queen touching the king controls ranks, files and diagonals around it at once. Only the two squares a knight’s jump away from the queen escape its reach. Because the queen is defended, the king cannot take it, and an adjacent check cannot be blocked.',
    defense:
      'Watch for an enemy queen landing next to your king with support. Keep at least one of the two far-side squares empty and free, defend the landing square with a second piece, and be careful when a check forces your king toward its own rook and pawns.',
    keySquares: ['h6', 'f7', 'g8', 'g7'],
    checklist: [
      'Can your queen reach a square diagonally next to the enemy king?',
      'Will the queen be protected there?',
      'Which two squares does that queen not cover, and are both occupied?',
      'Can a preliminary check force the king between its own pieces?',
    ],
  },
  drill: [
    {
      id: 'dovetail-supported-queen',
      title: 'Step beside the king',
      startFen: '1r6/1kp5/8/8/8/8/4QPPP/R5K1 w - - 0 1',
      side: 'white',
      solution: ['Qa6#'],
      hints: {
        concept: 'Two black pieces already block the far side. Check from a protected diagonal.',
        piece: 'Your queen moves next to the king while the rook supports it.',
        move: 'Qa6# is defended by the rook on a1.',
      },
    },
    {
      id: 'dovetail-drive-and-mate',
      title: 'Herd, then mate',
      startFen: '2rk4/pp4b1/8/5Q2/1B2R3/8/5PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Qd5+', 'Kc7', 'Qd6#'],
      hints: {
        concept: 'Force the king between its own pawn and rook before closing in.',
        piece: 'Your queen checks twice; the bishop will support the finish.',
        move: 'Qd5+ forces the king to c7, then Qd6 is mate.',
      },
    },
    {
      id: 'dovetail-black-blocker',
      title: 'Take the blocker',
      startFen: '4q1k1/5ppp/8/2n5/1b6/8/PPK5/2RR2R1 b - - 0 1',
      side: 'black',
      solution: ['Qe4+', 'Rd3', 'Qxd3#'],
      hints: {
        concept: 'Check from a distance, then capture whatever steps in to defend.',
        piece: 'Your queen does all the moving while the knight waits in support.',
        move: 'Qe4+ forces …Rd3, and Qxd3 is mate.',
      },
    },
  ],
});

const swallowsTailWalkthrough: CheckmateWalkthrough = {
  startFen: 'r6r/pp4k1/8/7P/8/3Q4/PP3PP1/6K1 b - - 0 1',
  summary:
    'Black wants to use both rooks, but one natural-looking move takes away the king’s last good escape and completes the swallow’s tail.',
  moves: [
    mateStep(
      'Raf8',
      'Black centralises a rook and occupies the king’s escape square.',
      'a8f8 d3g6:r h5g6:b',
      'f8:y h8:y g6:r',
      'Before this move a queen check on g6 could be met by …Kf8. Now both f8 and h8, the two squares diagonally behind g6’s line of fire, are filled by Black’s own rooks.',
    ),
    mateStep(
      'Qg6#',
      'Swallow’s Tail Mate: the protected queen checks head-on.',
      'h5g6:b g6f7:r g6h7:r g6g8:r',
      'g7:r f6:r h6:r f7:r h7:r g8:r f8:y h8:y',
      'The pawn on h5 protects the queen. The queen covers f6 and h6 along the rank, f7 and h7 along the diagonals and g8 through the king. The two rooks form the forked tail.',
    ),
  ],
};

const swallowsTailMate = defineCheckmatePattern({
  id: 'swallows-tail-mate',
  name: "Swallow's Tail Mate",
  category: 'piece-coordination',
  skillLevel: 'Beginner',
  tagline: 'A queen face to face with the king, with two blockers fanned out behind it.',
  matingPieces: ['Queen', 'Pawn'],
  side: 'white',
  thumbnail: mateThumbnail(swallowsTailWalkthrough, 'Queen mates head-on before a forked tail'),
  walkthrough: swallowsTailWalkthrough,
  explanation: {
    howItWorks:
      'A protected queen stands directly next to the king on its rank or file. It covers every neighbouring square except the two diagonally behind the king. When the king’s own pieces sit on both of those squares, in a shape like a swallow’s forked tail, it is mate. It is also known as the Guéridon Mate.',
    whyItWorks:
      'From a square straight in front, the queen controls the sideways squares along its rank, the next two along its diagonals and the square behind the king along the line of the check. The only gaps are the two rear corners, which the defender has blocked.',
    defense:
      'Keep one of the diagonal squares behind your king available. Prevent the enemy queen from reaching a protected square right next to your king by attacking its supporter or guarding the landing square, and check which escape squares a developing move is about to occupy.',
    keySquares: ['g6', 'f8', 'h8', 'g7'],
    checklist: [
      'Can your queen reach a square directly beside the enemy king?',
      'Is that square protected by another piece or pawn?',
      'Are both diagonal squares behind the king occupied or covered?',
      'Could a check first force the king into that position?',
    ],
  },
  drill: [
    {
      id: 'swallows-tail-between-rooks',
      title: 'Between two rooks',
      startFen: '3r1r2/4k3/8/3P4/6Q1/8/5PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Qe6#'],
      hints: {
        concept: 'Both rear corners are blocked. Check from directly in front with support.',
        piece: 'Your queen can reach a square that a pawn defends.',
        move: 'Qe6# is protected by the d5 pawn.',
      },
    },
    {
      id: 'swallows-tail-black',
      title: 'The tail for Black',
      startFen: '6k1/pp3p1p/3q4/8/7p/8/PP4K1/5R1R b - - 0 1',
      side: 'black',
      solution: ['Qg3#'],
      hints: {
        concept: 'The white rooks block their own king. A pawn can support a head-on check.',
        piece: 'Your queen has a diagonal to the square beside the king.',
        move: 'Qg3# is defended by the h4 pawn.',
      },
    },
    {
      id: 'swallows-tail-drive',
      title: 'Drive it into place',
      startFen: '8/pp1r4/3k4/6R1/8/8/5PPP/4Q1K1 w - - 0 1',
      side: 'white',
      solution: ['Qe5+', 'Kc6', 'Qc5#'],
      hints: {
        concept: 'Use a protected check to push the king between two of its own pieces.',
        piece: 'Your queen checks twice, supported along the rank by the rook.',
        move: 'Qe5+ forces the king to c6, then Qc5 is mate.',
      },
    },
  ],
});

const hookWalkthrough: CheckmateWalkthrough = {
  startFen: '2R5/5pk1/8/6P1/4N3/q7/1P3PPP/6K1 w - - 0 1',
  summary:
    'White has a rook on the eighth rank, a knight and an advanced pawn. Linked in a chain, pawn to knight to rook, they form a hook around the king.',
  moves: [
    mateStep(
      'Nf6',
      'The knight takes its post, anchored by the g5 pawn, and threatens mate.',
      'g5f6:b f6g8:r f6h7:r c8g8:y',
      'f6:g g8:y h7:r h6:r',
      'The pawn protects the knight and covers h6. The knight covers h7 and is ready to defend a rook on g8. Black must stop that rook move, for instance with …Qf8.',
    ),
    mateStep(
      'Qxb2',
      'Black takes a pawn and allows the rook to complete the hook.',
      'a3b2 c8g8:r',
      'g8:r',
      'Nothing now guards g8 except the king, and the knight attacks that square too.',
    ),
    mateStep(
      'Rg8#',
      'Hook Mate: pawn guards knight, knight guards rook.',
      'g5f6:b f6g8:b g8f8:r g8h8:r g5h6:r f6h7:r',
      'g7:r f8:r h8:r g6:r h6:r h7:r g8:g f7:y',
      'The king cannot capture the defended rook or the defended knight. The rook covers f8, h8 and g6, the pawn covers h6, the knight covers h7 and Black’s own pawn blocks f7.',
    ),
  ],
};

const hookMate = defineCheckmatePattern({
  id: 'hook-mate',
  name: 'Hook Mate',
  category: 'piece-coordination',
  skillLevel: 'Intermediate',
  tagline: 'Pawn supports knight, knight supports rook, and an enemy pawn does the rest.',
  matingPieces: ['Rook', 'Knight', 'Pawn'],
  side: 'white',
  thumbnail: mateThumbnail(hookWalkthrough, 'Rook, knight and pawn form the hook'),
  walkthrough: hookWalkthrough,
  explanation: {
    howItWorks:
      'A rook checks from a square next to the king. A knight protects the rook, and a pawn protects the knight. Between them they cover the king’s flight squares, and at least one of the defender’s own pawns blocks another.',
    whyItWorks:
      'The chain of protection means the king can capture neither attacker. Each unit covers squares the others do not: the rook sweeps its lines, the knight reaches around corners and the pawn takes one flight square of its own. A small force therefore controls the whole neighbourhood.',
    defense:
      'Break the chain at its base: challenge the supporting pawn, or exchange the knight before the rook arrives. Do not let a knight settle in front of your king on a pawn-protected square, and keep a defender on the back rank where the rook wants to land.',
    keySquares: ['g8', 'f6', 'g5', 'h6', 'h7'],
    checklist: [
      'Can your knight reach a pawn-protected square near the enemy king?',
      'Will the knight then defend your rook beside the king?',
      'Which flight squares do the pawn and knight cover?',
      'Is an enemy pawn already blocking one of the others?',
    ],
  },
  drill: [
    {
      id: 'hook-ready-chain',
      title: 'Hang the rook on the hook',
      startFen: '7R/1kp5/2N5/1P6/8/8/5PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Rb8#'],
      hints: {
        concept: 'Your pawn and knight are already linked. Add a check that the knight defends.',
        piece: 'The rook slides along the back rank.',
        move: 'Rb8# completes the chain.',
      },
    },
    {
      id: 'hook-black',
      title: 'The hook for Black',
      startFen: '6k1/5p1p/8/8/6p1/5n2/5PK1/r7 b - - 0 1',
      side: 'black',
      solution: ['Rg1#'],
      hints: {
        concept: 'Find the check next to the king that your knight protects.',
        piece: 'Your rook can travel along the first rank.',
        move: 'Rg1# is guarded by the knight, which the g-pawn guards.',
      },
    },
    {
      id: 'hook-force-the-king',
      title: 'Force the king onto the hook',
      startFen: '5k2/pp3p2/5N2/6P1/8/4R3/5PPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Re8+', 'Kg7', 'Rg8#'],
      hints: {
        concept: 'Check first to move the king, then check again beside it with the same support.',
        piece: 'Your rook does both jobs, protected by the knight each time.',
        move: 'Re8+ forces the king to g7, then Rg8 is mate.',
      },
    },
  ],
});

const bodensWalkthrough: CheckmateWalkthrough = {
  startFen: '2kr3r/pp1n1ppp/2n1pq2/8/5B2/2P2Q2/PP2BPPP/3R2K1 w - - 0 1',
  summary:
    'Black has castled long. White’s bishops point at the king from opposite wings, and one queen sacrifice will open the second diagonal.',
  moves: [
    mateStep(
      'Qxc6+',
      'The queen sacrifice drags the b-pawn away from the king.',
      'f4b8:r e2a6:y',
      'c7:r b8:r b7:y',
      'The bishop on f4 already covers c7 and b8. The b7 pawn must capture, since the king has no square and nothing else can answer the check.',
    ),
    mateStep(
      'bxc6',
      'Forced: the capture leaves b7 empty and opens the way to the king.',
      'b7c6 e2a6:r',
      'b7:g a6:y',
      'The diagonal from a6 to c8 is now clear for the second bishop.',
    ),
    mateStep(
      'Ba6#',
      'Boden’s Mate: two bishops cut across each other’s diagonals.',
      'a6c8:r f4b8:r',
      'c8:r b7:r b8:r c7:r d7:y d8:y',
      'One bishop gives check and covers b7, the other covers c7 and b8. The king’s own rook and knight fill d8 and d7, and no piece can capture on a6 or block on b7.',
    ),
  ],
};

const bodensMate = defineCheckmatePattern({
  id: 'bodens-mate',
  name: "Boden's Mate",
  category: 'piece-coordination',
  skillLevel: 'Intermediate',
  tagline: 'Two crisscrossing bishops mate a king hemmed in by its own pieces.',
  matingPieces: ['Bishop'],
  side: 'white',
  thumbnail: mateThumbnail(bodensWalkthrough, 'Crisscrossing bishops trap the king'),
  walkthrough: bodensWalkthrough,
  explanation: {
    howItWorks:
      'The king, usually castled queenside, has its own rook and often a knight or bishop on the d-file. One bishop controls the diagonal through c7 and b8. The other checks along the crossing diagonal from a6 (a3 against White). A queen sacrifice on c6 or c3 is the classic way to clear that second diagonal.',
    whyItWorks:
      'Two bishops on intersecting diagonals cover squares of both colours around the king. Its own pieces block the central side, so there is no way out. The pawn forced to recapture on the c-file leaves the b-pawn’s square empty, handing the second bishop its line.',
    defense:
      'After castling long, be wary of an enemy bishop aimed through your c7 (or c2) square while the other can reach a6 (or a3). Keep the c-pawn and b-pawn sturdy, move the king to the b-file in good time, exchange one of the bishops, and keep d7 or d8 free as an escape route.',
    keySquares: ['a6', 'b7', 'b8', 'c7', 'c6'],
    checklist: [
      'Does one of your bishops control the squares beside the castled king?',
      'Can the other reach the crossing diagonal with check?',
      'Is the king blocked by its own pieces on the central side?',
      'Can a sacrifice on the c-file remove the pawn that closes the diagonal?',
    ],
  },
  modelGame: {
    title: 'The game that named the mate',
    white: 'R. Schulder',
    black: 'Samuel Boden',
    year: 1853,
    event: 'Casual game, London',
    result: '0-1',
    summary:
      'Both sides castle long. Black clears two diagonals, gives up the queen on c3 and mates with the two bishops, here with colours reversed from the walkthrough.',
    moves: modelGameMoves(
      '1.e4 e5 2.Nf3 d6 3.c3 f5 4.Bc4 Nf6 5.d4 fxe4 6.dxe5 exf3 7.exf6 Qxf6 8.gxf3 Nc6 9.f4 Bd7 10.Be3 O-O-O 11.Nd2 Re8 12.Qf3 Bf5 13.O-O-O d5 14.Bxd5 Qxc3+ 15.bxc3 Ba3#',
      {
        '3...': ['Black strikes at the centre at once.', 'f7f5 f5e4:y'],
        '10...': ['Black castles long and brings the rook to the centre files.', 'e8c8'],
        '12...': [
          'The bishop takes up the diagonal that runs through c2 to b1, next to where White’s king is heading.',
          'f5b1:r',
          'c2:y b1:y',
        ],
        '13.': [
          'White castles long, behind a c-pawn that has already advanced to c3.',
          'e1c1',
          'c1:y c3:y',
        ],
        '13...': [
          'A pawn offer that clears d6, opening the dark-squared bishop’s path to a3.',
          'f8a3:r',
          'd6:g',
        ],
        '14.': ['White accepts the pawn and misses the threat.', 'c4d5', 'c3:r'],
        '14...': [
          'The queen sacrifice. The bishop on f5 stops the king going to b1.',
          'f5b1:r c3c1:r',
          'c1:r b1:r',
        ],
        '15.': [
          'Forced, and the b-pawn leaves b2, opening the second diagonal.',
          'b2c3 f8a3:r',
          'b2:g',
        ],
        '15...': [
          'Boden’s Mate: one bishop checks through b2 while the other covers c2 and b1.',
          'a3c1:r f5b1:r',
          'c1:r b1:r b2:r c2:r d1:y d2:y',
        ],
      },
    ),
  },
  drill: [
    {
      id: 'bodens-crossing-diagonal',
      title: 'The crossing diagonal',
      startFen: '2kr4/p2n4/2p5/8/5B2/8/4BPPP/6K1 w - - 0 1',
      side: 'white',
      solution: ['Ba6#'],
      hints: {
        concept:
          'One bishop already seals the side squares. Check on the diagonal that crosses it.',
        piece: 'Your light-squared bishop has the open path.',
        move: 'Ba6# crosses the other bishop’s line.',
      },
    },
    {
      id: 'bodens-black-queen-sacrifice',
      title: 'Boden’s sacrifice',
      startFen: '2k4r/ppp2ppp/8/2b2b2/8/2P2q2/PP1N1PPP/2KR3R b - - 0 1',
      side: 'black',
      solution: ['Qxc3+', 'bxc3', 'Ba3#'],
      hints: {
        concept: 'Sacrifice to pull a pawn away and open a second diagonal to the king.',
        piece: 'Your queen leads; the two bishops finish.',
        move: 'Qxc3+ forces …bxc3, then Ba3 is mate.',
      },
    },
    {
      id: 'bodens-two-sacrifices',
      title: 'Open the c-file first',
      startFen: '2kr3r/pp1b1ppp/8/8/5B2/3R4/4BPPP/3R2K1 w - - 0 1',
      side: 'white',
      solution: ['Rc3+', 'Bc6', 'Rxc6+', 'bxc6', 'Ba6#'],
      hints: {
        concept:
          'Check on the open side, then give up material to remove the pawn guarding a line.',
        piece: 'Start with the front rook and let your bishops finish.',
        move: 'Begin with Rc3+.',
      },
    },
  ],
});

/** The Piece Coordination Checkmate Patterns beyond the starter set. */
export const PIECE_COORDINATION_EXTRA_PATTERNS: readonly CheckmatePattern[] = [
  dovetailMate,
  swallowsTailMate,
  hookMate,
  bodensMate,
];
