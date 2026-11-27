import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const start = [
  step('e4', 'Claims the centre.', 'e2e4'),
  step('e5', 'Black answers symmetrically.', 'e7e5'),
  step('Nc3', 'The Vienna: guards e4 and keeps the f-pawn free to advance.', 'b1c3 c3e4:b', 'f2', {
    details:
      'Unlike 2.Nf3, the knight on c3 does not block the f-pawn, so f2–f4 stays available. It also guards e4 and controls d5 in advance.',
  }),
  step('Nf6', 'Black develops and prepares …d5.', 'g8f6 f6e4:r'),
  step(
    'f4',
    'The Vienna Gambit: a King’s Gambit with the knight already on c3, hitting e5.',
    'f2f4 f4e5:r',
    'e5:r',
    {
      details:
        'With Nc3 already played, e4 is defended and …d5 ideas are less effective than in the King’s Gambit. White aims to gain space with fxe5 or e4–e5 and to open the f-file.',
      badge: 'key-idea',
    },
  ),
];

export const viennaGambit: OpeningCourse = {
  id: 'vienna-gambit',
  name: 'Vienna Gambit',
  side: 'white',
  skillLevel: 'Intermediate',
  eco: 'C25–C29',
  tagline: 'An improved King’s Gambit: Nc3 first, then f4 to open the f-file.',
  thumbnail: courseThumbnail(['e4', 'e5', 'Nc3', 'Nf6', 'f4']),
  history: {
    origin:
      'The Vienna Game (2.Nc3) takes its name from the players of the Vienna chess circle of the mid-19th century, notably Carl Hamppe, who explored 2.Nc3 as a flexible alternative to 2.Nf3 that keeps the King’s Gambit idea in reserve.',
    eraAndMasters:
      'Romantic-era attackers loved the f4 thrust: Wilhelm Steinitz gave his name to the related Steinitz Gambit, and later Rudolf Spielmann and Jacques Mieses kept the Vienna alive as a sharp attacking weapon well into the 20th century.',
    modernRole:
      'At elite level it is an occasional surprise rather than a main line, because 3…d5 gives Black good equalising chances. In club and online play it is very popular: the lines are forcing, the traps are real, and Black is often less prepared than White.',
  },
  plan: {
    summary:
      'White guards e4 with Nc3, then plays f4 to attack e5 and open the f-file. After fxe5 White gains space and a pawn wedge on e5 that drives Black’s knights back, followed by d4/d3, Nf3, Bd3 and quick castling to aim pieces at the black king.',
    strategicGoals: [
      'Use the e5 pawn wedge to take f6 and d6 from Black’s pieces.',
      'Open the f-file and castle short so the rook joins the attack.',
      'Undermine Black’s centralised knight on e4 with d3 or Qf3.',
      'Recover any sacrificed pawn on f4 with Bxf4 or by exchanging into a better endgame.',
    ],
    pawnStructure:
      'After 3…d5 4.fxe5, White has a pawn on e5 cramping the kingside while Black has a strong d5 pawn. After 3…exf4 4.e5, the e5 pawn chases the f6 knight away.',
    keyIdeas: [
      'Against 3…d5, 4.fxe5 is the critical move; the e4 knight is then challenged with Nf3, d4 or Qf3.',
      'Against 3…exf4, 4.e5 kicks the knight and later Bxf4 recovers the pawn.',
      'The Würzburger trap: greedy …Qh4+ and …Nxg3 can lose to Nf3 and Nxd5.',
      'The f-file is the main attacking highway after O-O.',
    ],
    piecePlacement: [
      'Pawn wedge on e5, supported by d4 and the f3 knight.',
      'Knights on c3 and f3; the c3 knight later challenges e4 or jumps to d5.',
      'Light-squared bishop on d3 (against an e4 knight and h7) or c4 (against f7).',
      'Dark-squared bishop on g5, e3 or f4; rook on f1 after short castling.',
    ],
    opponentCounterplay: [
      '…d5 counter-striking in the centre, followed by …Nxe4 or …d4.',
      '…Qh4+ checks along the weakened e1–h4 diagonal.',
      '…f6 or …f5 to undermine the e5 wedge.',
      '…Bb4 pinning the c3 knight to win control of e4.',
      '…c5 and …Nc6 to attack d4 and the e5 pawn’s support.',
    ],
    commonMistakes: [
      'Answering 3…d5 with 4.exd5?!, which lets …e4 gain space and take f3 from White’s knight.',
      'Trading on e4 too early (Nxe4 dxe4), which frees Black’s game.',
      'Opening the f-file before castling and walking into …Qh4+ checks.',
      'Chasing the gambit pawn with the queen instead of developing and castling.',
    ],
  },
  lines: [
    {
      id: 'main-line-3-d5',
      name: 'Main line: 3…d5 4.fxe5',
      summary: 'Black counters in the centre; White gains a kingside space wedge.',
      moves: [
        ...start,
        step(
          'd5',
          'The principled reply: counter-strike in the centre.',
          'd7d5 d5e4:r',
          undefined,
          {
            details:
              'Black ignores the attack on e5 and hits e4 instead. This is the theoretically best answer and leads to open, dynamic positions.',
            badge: 'critical-defense',
          },
        ),
        step('fxe5', 'Captures and gains a strong e5 pawn that hits f6.', 'f4e5', 'e5', {
          details:
            'The e5 pawn kicks the f6 knight and takes f6 and d6 from Black’s pieces, giving White lasting kingside space.',
          whyNot:
            '4.exd5?! allows 4…e4!, when Black’s pawn cramps White and the g1 knight has no good f3 square.',
        }),
        step(
          'Nxe4',
          'The knight jumps into the centre; it looks strong but can become a target.',
          'f6e4',
          'e4',
        ),
        step('Nf3', 'Develops, guards e5 and prepares d4.', 'g1f3 f3e5:b', undefined, {
          details:
            'Simple development: the knight protects e5 and stops …Qh4+, while d3, d4 or Qe2 will later question the e4 knight.',
          whyNot:
            '5.Nxe4? dxe4 helps Black: the knight trade frees Black and the e4 pawn cramps White.',
        }),
        step('Be7', 'Black develops quietly and prepares to castle.', 'f8e7'),
        step('d4', 'Builds a broad centre and opens the c1 bishop.', 'd2d4 c1g5:b', 'd4 e5'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Bd3', 'Hits the centralised knight, with h7 behind it.', 'f1d3 d3e4:r'),
        step('f5', 'Black supports the e4 knight with the f-pawn.', 'f7f5 f5e4:b'),
        step(
          'exf6',
          'En passant! White removes the knight’s support and opens lines.',
          'e5f6',
          'f6',
          {
            details:
              'Taking en passant removes the f5 pawn that held the e4 knight, and opens the f-file that White’s rook is about to use.',
            badge: 'turning-point',
          },
        ),
        step('Nxf6', 'Black recaptures with the knight, keeping a solid kingside.', 'e4f6'),
        step(
          'O-O',
          'White castles; the rook lands on the half-open f-file behind the f3 knight.',
          'e1g1',
        ),
        step('Nc6', 'Black develops.', 'b8c6'),
        step(
          'Bg5',
          'Pins the f6 knight; White’s pieces are poised against the kingside.',
          'c1g5 g5f6:r',
          'f6:r',
        ),
      ],
    },
    {
      id: 'gambit-accepted-3-exf4',
      name: 'Gambit accepted: 3…exf4 4.e5',
      summary: 'Black takes the pawn; White gains space and regains it with Bxf4.',
      moves: [
        ...start,
        step('exf4', 'Black accepts the gambit pawn.', 'e5f4'),
        step('e5', 'Kicks the f6 knight; its only safe square is g8.', 'e4e5 e5f6:r', 'f6:r', {
          details:
            'The knight cannot go to e4 (Nxe4) or h5 (Qxh5 ideas), so it retreats to g8 and Black loses all the time spent developing it.',
          whyNot:
            '4.Nf3 allows …d5 with a comfortable King’s Gambit position for Black; e5 gains tempo first.',
          badge: 'key-idea',
        }),
        step('Ng8', 'Retreat; Black has lost time but kept the pawn for now.', 'f6g8'),
        step('Nf3', 'Develops and stops …Qh4+.', 'g1f3 f3h4', 'h4'),
        step('d6', 'Black strikes back at White’s e5 spearhead.', 'd7d6 d6e5:r'),
        step('d4', 'Supports e5 and opens the c1 bishop toward f4.', 'd2d4 c1f4:b', undefined, {
          details:
            'The c1 bishop now aims at the f4 pawn, so the gambit pawn is living on borrowed time.',
        }),
        step('dxe5', 'Black removes the wedge.', 'd6e5'),
        step('dxe5', 'Recaptures; the queens face each other on the open d-file.', 'd4e5 d1d8:r'),
        step('Qxd1+', 'Black trades queens to blunt White’s initiative.', 'd8d1'),
        step(
          'Nxd1',
          'Recapturing with the knight keeps White’s king in the centre for the endgame.',
          'c3d1',
        ),
        step('Nc6', 'Black develops and eyes the e5 pawn.', 'b8c6 c6e5:r'),
        step(
          'Bxf4',
          'White regains the pawn with a comfortable space advantage on e5.',
          'c1f4',
          'e5:b f4',
          {
            details:
              'Material is level, the e5 pawn is defended, and White has more space and freer pieces in the queenless middlegame.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'declined-3-d6',
      name: 'Declined: 3…d6',
      summary: 'Black keeps e5 solid; White develops harmoniously with an open f-file in reserve.',
      moves: [
        ...start,
        step('d6', 'Black supports e5 and declines the gambit.', 'd7d6', 'e5', {
          details:
            'A solid choice: Black keeps the e5 pawn but the c8 bishop and f8 bishop have less scope, and White gets free development.',
          whyNot:
            'Accepting with 3…exf4 lets White push 4.e5 and gain time against the f6 knight. With …d6, Black keeps a pawn on e5.',
          badge: 'critical-defense',
        }),
        step('Nf3', 'Develops and adds pressure on e5.', 'g1f3 f3e5:r'),
        step('Nc6', 'Defends e5 again.', 'b8c6 c6e5:b'),
        step('Bc4', 'The bishop eyes f7, the target in all f4 openings.', 'f1c4 c4f7:r', 'f7:r', {
          details:
            'With the f-file likely to open, the bishop on c4 and a rook on f1 combine against f7, the weakest point near Black’s king.',
          badge: 'key-idea',
        }),
        step('Be7', 'Black prepares to castle.', 'f8e7'),
        step('d3', 'Solidifies e4 and opens the c1 bishop.', 'd2d3 c1e3:b'),
        step('O-O', 'Black castles.', 'e8g8'),
        step(
          'O-O',
          'White castles; if Black ever plays …exf4, the f1 rook is already on the f-file.',
          'e1g1',
        ),
      ],
    },
    {
      id: 'wurzburger-trap',
      name: 'Würzburger Trap',
      summary: 'A tempting queen raid for Black that backfires against accurate play.',
      moves: [
        ...start,
        step('d5', 'The main reply.', 'd7d5'),
        step('fxe5', 'Gaining space on e5.', 'f4e5'),
        step('Nxe4', 'Black centralises the knight.', 'f6e4'),
        step('d3', 'Kicks the knight at once.', 'd2d3 d3e4:r', undefined, {
          details:
            'A direct way to question the e4 knight. It also opens the e1–h4 diagonal, which tempts Black into a queen check.',
        }),
        step('Qh4+', 'Black lunges with a check along the opened e1–h4 diagonal.', 'd8h4 h4e1:r'),
        step('g3', 'Blocks the check, offering the g3 pawn as bait.', 'g2g3'),
        step('Nxg3', 'Black grabs and threatens the h1 rook.', 'e4g3 g3h1:r', 'h1:r', {
          details:
            'It looks crushing because the knight forks h1 and the queen is close to White’s king, but Black’s queen is about to be harassed.',
          badge: 'typical-trap',
        }),
        step('Nf3', 'Develops with tempo on the queen.', 'g1f3 f3h4:r', 'h4:r', {
          details:
            'White ignores the attacked rook and develops with tempo: the queen must move before Black can think about …Nxh1, and every tempo counts while Black’s queen and knight are far from home.',
        }),
        step(
          'Qh5',
          'The queen leaves g3 unprotected but x-rays h1 and hits the f3 knight.',
          'h4h5 h5h1:r h5f3:r',
          'g3',
          {
            details:
              'The queen no longer defends the g3 knight. Instead it stands on the h-file behind the h2 pawn: if the pawn captures on g3, the file opens and …Qxh1 wins the rook.',
          },
        ),
        step(
          'Nxd5',
          'Threatens Nxc7+ forking king and rook; Black’s attack has run dry.',
          'c3d5 d5c7:r',
          'c7:r a8:r',
          {
            details:
              'The d5 pawn falls with a threat of Nxc7+. Black’s queen and knight are tangled on the kingside while White’s pieces strike in the centre.',
            whyNot:
              '8.hxg3? looks like it wins the loose knight, but it opens the h-file: 8…Qxh1 takes the rook. 8.Rg1 saves the rook but gives Black time; Nxd5 makes a threat against the king immediately.',
            badge: 'turning-point',
          },
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'vienna-gambit-main-1',
      lineId: 'main-line-3-d5',
      ply: 5,
      prompt: 'What is the idea of f4 in the Vienna?',
      correctAnswer:
        'To attack e5 and open the f-file, like a King’s Gambit with e4 already guarded by Nc3.',
      distractors: [
        'To prepare f5 and trap the c8 bishop.',
        'To protect the e4 pawn from the f6 knight.',
        'To prepare Bc4 and a queenside castle.',
      ],
      explanation:
        'f4 hits e5 and prepares to open the f-file; Nc3 means e4 is already defended against …d5 tricks.',
    },
    {
      id: 'vienna-gambit-main-2',
      lineId: 'main-line-3-d5',
      ply: 7,
      prompt: 'Why does White capture with fxe5 instead of exd5?',
      correctAnswer:
        'The e5 pawn gains space and kicks the f6 knight; exd5 would allow …e4 cramping White.',
      distractors: [
        'fxe5 wins a piece because the f6 knight is trapped.',
        'fxe5 opens the h4–e1 diagonal for White’s queen.',
        'fxe5 prepares an immediate e6 pawn fork.',
      ],
      explanation:
        'After 4.fxe5 the wedge on e5 takes f6 and d6 from Black; 4.exd5?! e4! gives Black the space instead.',
    },
    {
      id: 'vienna-gambit-main-3',
      lineId: 'main-line-3-d5',
      ply: 9,
      prompt: 'Why is Nf3 better than trading with Nxe4?',
      correctAnswer:
        'It develops, defends e5 and stops …Qh4+, while Nxe4 dxe4 would free Black’s game.',
      distractors: [
        'Nf3 threatens Ng5 with mate on f7.',
        'Nf3 attacks the e4 knight and wins it.',
        'Nf3 prepares Nh4 and g4 to trap the e4 knight.',
      ],
      explanation:
        'Keeping pieces on lets White challenge the e4 knight later with d3/d4 and Bd3 on better terms.',
    },
    {
      id: 'vienna-gambit-main-4',
      lineId: 'main-line-3-d5',
      ply: 15,
      prompt: 'What does exf6 en passant achieve?',
      correctAnswer: 'It removes the f5 pawn supporting the e4 knight and opens the f-file.',
      distractors: [
        'It wins a full piece because the e4 knight is trapped.',
        'It promotes a pawn by force a few moves later.',
        'It opens the long diagonal for the c1 bishop.',
      ],
      explanation:
        'After exf6 the knight loses its pawn support and White castles onto the half-open f-file.',
    },
    {
      id: 'vienna-gambit-accepted-1',
      lineId: 'gambit-accepted-3-exf4',
      ply: 7,
      prompt: 'Why does White push e5 after …exf4?',
      correctAnswer: 'To kick the f6 knight back to g8, gaining time and space.',
      distractors: [
        'To win the f4 pawn back immediately.',
        'To open the e-file for a rook check.',
        'To prepare e6 and fork the king and rook.',
      ],
      explanation:
        'The knight’s only safe retreat is g8, so Black loses time while White develops quickly.',
    },
    {
      id: 'vienna-gambit-accepted-2',
      lineId: 'gambit-accepted-3-exf4',
      ply: 9,
      prompt: 'Besides developing, what does Nf3 do here?',
      correctAnswer: 'It stops the annoying …Qh4+ check on the weakened diagonal.',
      distractors: [
        'It attacks the f4 pawn and wins it.',
        'It prepares Ng5 and a quick attack on h7.',
        'It defends the c3 knight from …Bb4.',
      ],
      explanation:
        'With f-pawn gone, …Qh4+ is a real nuisance; Nf3 covers h4 and supports the e5 wedge.',
    },
    {
      id: 'vienna-gambit-accepted-3',
      lineId: 'gambit-accepted-3-exf4',
      ply: 17,
      prompt: 'What has White achieved with Bxf4?',
      correctAnswer: 'White regains the gambit pawn and keeps a space advantage with the e5 pawn.',
      distractors: [
        'White wins a second pawn and an easy endgame.',
        'White traps Black’s king in the centre for a mating attack.',
        'White wins the exchange after Bxc7.',
      ],
      explanation:
        'Material is level and White’s e5 pawn and freer pieces give a comfortable queenless middlegame.',
    },
    {
      id: 'vienna-gambit-declined-1',
      lineId: 'declined-3-d6',
      ply: 6,
      prompt: 'What does Black’s …d6 aim for?',
      correctAnswer: 'To keep the e5 pawn solid and decline the gambit.',
      distractors: [
        'To prepare …d5 a move later with tempo.',
        'To open the d-file for a queen trade.',
        'To prepare …Qd7 and queenside castling.',
      ],
      explanation:
        '…d6 holds e5 safely, but it blocks the f8 bishop and lets White develop freely.',
    },
    {
      id: 'vienna-gambit-declined-2',
      lineId: 'declined-3-d6',
      ply: 9,
      prompt: 'Why is c4 a good square for White’s bishop here?',
      correctAnswer: 'It targets f7, which is weak once the f-file opens.',
      distractors: [
        'It stops …d5 forever by controlling d5.',
        'It prepares Bb5 pinning the c6 knight.',
        'It defends the e4 pawn against …Nxe4.',
      ],
      explanation:
        'In every f4 opening, f7 is the natural target for Bc4 combined with the f1 rook.',
    },
    {
      id: 'vienna-gambit-declined-3',
      lineId: 'declined-3-d6',
      ply: 13,
      prompt: 'Why does White castle short here?',
      correctAnswer: 'To bring the rook to f1, ready to use the f-file if it opens.',
      distractors: [
        'To defend the e4 pawn with the king.',
        'To prepare g4 and a pawn storm on the queenside.',
        'To unpin the c3 knight.',
      ],
      explanation: 'If Black ever plays …exf4, the f1 rook immediately joins the fight against f7.',
    },
    {
      id: 'vienna-gambit-wurzburger-1',
      lineId: 'wurzburger-trap',
      ply: 9,
      prompt: 'What is the immediate point of d3?',
      correctAnswer: 'To kick the centralised e4 knight at once.',
      distractors: [
        'To open the d-file for White’s queen.',
        'To prepare d4 and win the d5 pawn.',
        'To stop …Qh4+ by covering h4.',
      ],
      explanation:
        'd3 questions the e4 knight right away, though it tempts Black into the …Qh4+ raid.',
    },
    {
      id: 'vienna-gambit-wurzburger-2',
      lineId: 'wurzburger-trap',
      ply: 13,
      prompt: 'Why does White ignore the attacked h1 rook and play Nf3?',
      correctAnswer: 'It develops with tempo on the queen instead of spending a move on the rook.',
      distractors: [
        'It defends the h1 rook from the knight.',
        'It sets up a back-rank mate on e8.',
        'It forces the queen to keep guarding the g3 knight.',
      ],
      explanation:
        'The queen must move first. After 7…Qh5 the g3 knight is no longer defended, but hxg3? would open the h-file for …Qxh1, so White keeps developing with Nxd5.',
    },
    {
      id: 'vienna-gambit-wurzburger-3',
      lineId: 'wurzburger-trap',
      ply: 15,
      prompt: 'What does Nxd5 threaten?',
      correctAnswer: 'Nxc7+, forking Black’s king and the a8 rook.',
      distractors: [
        'Nf6+, winning Black’s queen with a discovered attack.',
        'Nb6, trapping the a8 rook in the corner.',
        'Ne3, trapping the g3 knight.',
      ],
      explanation: 'After Nxd5 the c7 pawn is attacked; Nxc7+ would fork the e8 king and a8 rook.',
    },
  ],
  modelGame: {
    title: 'The Immortal Draw',
    white: 'Carl Hamppe',
    black: 'Philipp Meitner',
    year: 1872,
    event: 'Vienna',
    result: '1/2-1/2',
    summary:
      'A classic of the Vienna Game (2.Nc3), the opening family of the Vienna Gambit. Black sacrifices nearly everything to hunt White’s king up the board and draws by perpetual check — a warning about how dangerous open f-file and early king walks are in these 2.Nc3 openings. Note: this game features 2…Bc5, not the 3.f4 gambit itself.',
    moves: modelGameMoves(
      '1.e4 e5 2.Nc3 Bc5 3.Na4 Bxf2+ 4.Kxf2 Qh4+ 5.Ke3 Qf4+ 6.Kd3 d5 7.Kc3 Qxe4 8.Kb3 Na6 9.a3 Qxa4+ 10.Kxa4 Nc5+ 11.Kb4 a5+ 12.Kxc5 Ne7 13.Bb5+ Kd8 14.Bc6 b6+ 15.Kb5 Nxc6 16.Kxc6 Bb7+ 17.Kb5 Ba6+ 18.Kc6 Bb7+',
      {
        '2.': ['The Vienna move: the knight guards e4 and keeps f4 available.', 'b1c3'],
        '3...': [
          'Bxf2+! Black targets the weak f2 square — the same weakness White targets on f7.',
          'c5f2:r',
          'f2:r',
        ],
        '9...': ['Black gives up the queen to drag the king further forward.', 'e4a4:r'],
        '12.': ['White is a queen up, but the king stands on c5.', '', 'c5:r'],
        '16...': ['The bishop checks begin; the king cannot escape.', 'c8b7:r'],
        '18...': ['Perpetual check: a draw agreed.', 'a6b7:r'],
      },
    ),
  },
};
