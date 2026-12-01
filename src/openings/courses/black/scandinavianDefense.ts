import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const scandiStart = [
  step('e4', 'White claims the centre with the king’s pawn.', 'e2e4'),
  step('d5', 'The Scandinavian: Black challenges e4 on move one.', 'd7d5 d5e4:r', 'e4:r', {
    details:
      'Black forces the issue at once: White’s e-pawn is exchanged off, and Black gets free development at the cost of losing a tempo with the queen.',
  }),
  step('exd5', 'White takes the pawn.', 'e4d5'),
];

const queenStart = [
  ...scandiStart,
  step('Qxd5', 'Black recaptures at once with the queen.', 'd8d5', 'd5'),
  step('Nc3', 'White develops with tempo on the queen.', 'b1c3 c3d5:r'),
];

export const scandinavianDefense: OpeningCourse = {
  id: 'scandinavian-defense',
  name: 'Scandinavian Defense',
  side: 'black',
  skillLevel: 'Beginner',
  eco: 'B01',
  tagline: 'Trade off White’s e-pawn at once, develop fast, and build a solid …c6/…e6 shell.',
  thumbnail: courseThumbnail(['e4', 'd5']),
  history: {
    origin:
      'One of the oldest recorded openings: 1…d5 appears in the Castellví–Vinyoles game from Valencia, 1475, often cited as the earliest known game of modern chess. Its name comes from 19th-century Scandinavian analysts, while older books called it the Centre Counter.',
    eraAndMasters:
      'Blackburne and Mieses played it in the 19th century, and Alekhine used it occasionally. Bent Larsen took it to the very top, famously against Karpov in 1979, and Anand played it in his 1995 world title match against Kasparov. Sergei Tiviakov became its great modern specialist.',
    modernRole:
      'Today the Scandinavian is a popular, low-theory choice at club level and a respected surprise weapon among grandmasters, with the …Qd6 and …Qa5 lines the main battlegrounds and 2…Nf6 an ambitious alternative.',
  },
  plan: {
    summary:
      'Black removes White’s e-pawn immediately with …d5. After the queen recaptures and is chased, it settles on a5 or d6, the light-squared bishop develops to f5 or g4, and Black builds a sturdy …c6/…e6 structure. The result is a Caro-Kann-like position where Black has rapid, harmonious development.',
    strategicGoals: [
      'Put the queen on a safe, active square (a5 or d6) after Nc3.',
      'Develop the c8 bishop to f5 or g4 before …e6.',
      'Build the solid …c6 and …e6 pawn shell.',
      'Castle (often long against a long-castled White king, with care) and challenge the centre.',
    ],
    pawnStructure:
      'Black has no e-pawn opposite White’s d4: typically c6/e6 against d4, giving Black a compact, hard-to-attack structure and White a slight space edge.',
    keyIdeas: [
      'The queen on a5 pins the c3 knight once White’s d-pawn moves.',
      '…Bb4 adds pressure on the c3 knight.',
      'In the 2…Nf6 Modern line, Black recaptures with the knight and fianchettoes.',
      'Watch out for Bd2 + Nd5 tricks against the queen on a5.',
    ],
    piecePlacement: [
      'Queen on a5 (pinning the c3 knight) or d6 (covering e5 and b4) after White’s Nc3.',
      'Light-squared bishop on f5 or g4 before …e6 closes its path.',
      'Knights on f6 and d7 (or c6 in the …Qd6 lines); the f8 bishop on e7, d6 or b4.',
      'Pawns on c6 and e6 form a compact shell, with the king castled short — or long in the …Qd6 lines.',
    ],
    opponentCounterplay: [
      'Gaining time with Nc3, Bd2 and Nd5 ideas against the queen on a5.',
      'Pressure on f7 and e6 with Bc4 and quick development.',
      'Space with d4–d5 or c4 in the 2…Nf6 line, kicking Black’s knights.',
      'A kingside pawn storm when the kings castle on opposite wings.',
    ],
    commonMistakes: [
      'Leaving the queen on d5 to be chased again with tempo.',
      'Playing …e6 before the c8 bishop is developed.',
      'Missing Nd5 tricks against the a5 queen and c7 square after Bd2.',
      'Grabbing pawns with the queen while the kingside is still undeveloped.',
    ],
  },
  lines: [
    {
      id: 'main-line-qa5',
      name: 'Main line: 3…Qa5',
      summary: 'The queen goes to a5; …Bf5, …c6 and …e6 complete a sturdy setup.',
      moves: [
        ...queenStart,
        step(
          'Qa5',
          'The queen escapes to a5 where it pins the c3 knight later.',
          'd5a5 a5e1:r',
          undefined,
          {
            details:
              'On a5 the queen is safe from easy attacks and pins the c3 knight once White plays d4. It also eyes the e1 king along the diagonal until White unpins with Bd2.',
            whyNot:
              '3…Qe5+?! 4.Be2 just helps White develop and the queen will be chased again by d4 or Nf3.',
            badge: 'key-idea',
          },
        ),
        step('d4', 'White takes the centre.', 'd2d4'),
        step('Nf6', 'Black develops toward the centre.', 'g8f6'),
        step('Nf3', 'White develops.', 'g1f3'),
        step('Bf5', 'The bishop develops before …e6.', 'c8f5', 'f5', {
          details:
            'As in the Caro-Kann, the bishop must get out before …e6, so Black has no passive light-squared bishop.',
          badge: 'key-idea',
        }),
        step('Bc4', 'White points the bishop at f7.', 'f1c4 c4f7:r'),
        step('e6', 'Black blocks the diagonal and opens the f8 bishop.', 'e7e6'),
        step('Bd2', 'White unpins the knight, preparing Nd5 tricks.', 'c1d2'),
        step(
          'c6',
          'Black takes d5 away from the knight and gives the queen a retreat.',
          'c7c6',
          'd5',
          {
            details:
              'After Bd2 White threatens Nd5 hitting the queen and c7. …c6 removes that idea and gives the queen the c7 or b6 squares.',
            badge: 'critical-defense',
          },
        ),
        step('Qe2', 'White prepares long castling.', 'd1e2'),
        step('Bb4', 'Black puts pressure on the c3 knight.', 'f8b4 b4c3:r', 'c3:r', {
          details:
            'From b4 the bishop presses on c3 and prepares to disrupt White’s queenside before O-O-O. It stands in the a5 queen’s way, and the d2 bishop shields the e1 king, so the knight is not pinned to the king.',
        }),
        step('O-O-O', 'White castles long.', 'e1c1'),
        step('Nbd7', 'Black completes development; …O-O and …Nb6 or …Nd5 follow.', 'b8d7'),
      ],
    },
    {
      id: 'modern-qd6',
      name: 'Modern: 3…Qd6',
      summary: 'The queen goes to d6 and Black aims for …a6, …Nc6, …Bf5 and long castling.',
      moves: [
        ...queenStart,
        step('Qd6', 'The modern retreat: the queen controls e5 and b4.', 'd5d6', 'e5 b4', {
          details:
            'On d6 the queen stops Ne5 and Bf4 ideas, but it can be harassed by Nb5. Black will cover b5 with …a6 and develop quickly.',
          whyNot: '3…Qd8 is safe but very passive; Black gives White a free lead in development.',
          badge: 'key-idea',
        }),
        step('d4', 'White takes the centre.', 'd2d4'),
        step('Nf6', 'Black develops.', 'g8f6'),
        step('Nf3', 'White develops.', 'g1f3'),
        step('a6', 'Black stops Nb5 and Bb5 ideas.', 'a7a6', 'b5', {
          details:
            'Nb5 would hit the queen and c7, so …a6 is an important prophylactic move in the …Qd6 lines.',
          badge: 'critical-defense',
        }),
        step('Be3', 'White develops, preparing Qd2.', 'c1e3'),
        step('Nc6', 'Black develops and pressures d4.', 'b8c6 c6d4:r'),
        step('Qd2', 'White prepares long castling.', 'd1d2'),
        step('Bf5', 'The bishop develops actively.', 'c8f5'),
        step('O-O-O', 'White castles long.', 'e1c1'),
        step(
          'O-O-O',
          'Black castles long too, putting the rook opposite White’s queen on the d-file.',
          'e8c8 d8d2:r',
          'd4',
          {
            details:
              'The d8 rook lines up against White’s queen and d4 pawn. With both kings castled long, Black’s position is solid and active.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'knight-recapture',
      name: '2…Nf6: knight recapture and fianchetto',
      summary: 'Black recaptures d5 with the knight and fianchettoes the bishop.',
      moves: [
        ...scandiStart,
        step('Nf6', 'Black delays the recapture and develops first.', 'g8f6 f6d5:b', undefined, {
          details:
            'Black regains the pawn with the knight instead of the queen, so no time is lost to Nc3. The knight on d5 can, however, be hit by c4.',
          whyNot:
            'If White clings to the pawn with 3.c4, Black gets quick development for it with …c6 or …e6 gambits; trying to hold d5 costs White time.',
          badge: 'key-idea',
        }),
        step('d4', 'White takes the centre.', 'd2d4'),
        step('Nxd5', 'Black regains the pawn with the knight.', 'f6d5', 'd5'),
        step('Nf3', 'White develops.', 'g1f3'),
        step('g6', 'Black prepares the fianchetto.', 'g7g6 f8g7:b'),
        step('Be2', 'White develops.', 'f1e2'),
        step('Bg7', 'The bishop hits d4 down the long diagonal.', 'f8g7 g7d4:r', 'd4', {
          details:
            'The fianchettoed bishop is the heart of Black’s play: it pressures d4 and later the whole queenside.',
          badge: 'key-idea',
        }),
        step('O-O', 'White castles.', 'e1g1'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('c4', 'White gains space and kicks the knight.', 'c2c4 c4d5:r'),
        step('Nb6', 'The knight retreats, eyeing c4.', 'd5b6 b6c4:r', undefined, {
          details:
            'From b6 the knight pressures c4 and can return to the centre via d7 or d5 later.',
        }),
        step('Nc3', 'White develops.', 'b1c3'),
        step('Nc6', 'Black hits d4 again.', 'b8c6 c6d4:r'),
        step('d5', 'White gains space with tempo.', 'd4d5'),
        step('Ne5', 'The knight jumps to the centre.', 'c6e5'),
        step('Nxe5', 'White trades knights.', 'f3e5'),
        step(
          'Bxe5',
          'Black recaptures with an active bishop and pressure against White’s queenside.',
          'g7e5 e5h2:b',
          undefined,
          {
            details:
              'The bishop on e5 is centralised and hits h2 and b2. Black has a comfortable position with good piece play.',
            badge: 'turning-point',
          },
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'scandinavian-main-line-qa5-1',
      lineId: 'main-line-qa5',
      ply: 6,
      prompt: 'Why does Black play 3…Qa5?',
      correctAnswer: 'To put the queen on a safe square where it pins the c3 knight later',
      distractors: [
        'To attack the e1 king with check',
        'To prepare …Qxa2',
        'To defend the b7 pawn',
      ],
      explanation: 'On a5 the queen is hard to chase and pins the c3 knight once White plays d4.',
    },
    {
      id: 'scandinavian-main-line-qa5-2',
      lineId: 'main-line-qa5',
      ply: 10,
      prompt: 'Why does Black play 5…Bf5?',
      correctAnswer: 'To develop the light bishop before …e6',
      distractors: ['To attack the c2 pawn', 'To prepare …Bxf3', 'To stop White’s Bc4'],
      explanation: 'The bishop gets outside the pawn chain, like in the Caro-Kann.',
    },
    {
      id: 'scandinavian-main-line-qa5-3',
      lineId: 'main-line-qa5',
      ply: 14,
      prompt: 'Why does Black play 7…c6?',
      correctAnswer: 'To prevent Nd5 and give the queen a retreat',
      distractors: ['To prepare …c5', 'To attack the d4 pawn', 'To stop Bb5+'],
      explanation: 'After Bd2, Nd5 tricks against the queen are a danger; …c6 stops them.',
    },
    {
      id: 'scandinavian-main-line-qa5-4',
      lineId: 'main-line-qa5',
      ply: 16,
      prompt: 'What is the idea of 8…Bb4?',
      correctAnswer: 'To pressure c3 before White castles long',
      distractors: [
        'To prepare …Bxd2 and win a pawn',
        'To prevent White from castling short',
        'To guard the e4 square',
      ],
      explanation:
        'The b4 bishop presses on c3 and prepares to disrupt White’s queenside before O-O-O. It blocks the a5 queen, while Bd2 shields e1.',
    },
    {
      id: 'scandinavian-modern-qd6-1',
      lineId: 'modern-qd6',
      ply: 6,
      prompt: 'Why does Black play 3…Qd6?',
      correctAnswer: 'To control e5 and b4 while staying close to the centre',
      distractors: ['To attack the h2 pawn', 'To defend the b7 pawn', 'To prepare …Qg6'],
      explanation: 'The modern queen retreat covers key squares and stays flexible.',
    },
    {
      id: 'scandinavian-modern-qd6-2',
      lineId: 'modern-qd6',
      ply: 10,
      prompt: 'Why does Black play 5…a6?',
      correctAnswer: 'To stop Nb5 hitting the queen and c7',
      distractors: [
        'To prepare …b5 and …Bb7',
        'To give the rook the a7 square',
        'To stop White’s Bb5+',
      ],
      explanation: 'Nb5 is White’s main tactical idea against the d6 queen.',
    },
    {
      id: 'scandinavian-modern-qd6-3',
      lineId: 'modern-qd6',
      ply: 12,
      prompt: 'Why does Black play 6…Nc6?',
      correctAnswer: 'To develop and put pressure on d4',
      distractors: ['To prepare …Nb4', 'To block the c-file', 'To defend the e7 pawn'],
      explanation: 'The knight develops with pressure on White’s centre.',
    },
    {
      id: 'scandinavian-modern-qd6-4',
      lineId: 'modern-qd6',
      ply: 16,
      prompt: 'Why does Black play 8…O-O-O?',
      correctAnswer: 'To bring the rook onto the d-file opposite White’s queen',
      distractors: [
        'To start a kingside pawn storm',
        'To avoid a check on the a4–e8 diagonal',
        'To defend the a6 pawn',
      ],
      explanation: 'The rook immediately pressures d4 and lines up with White’s queen.',
    },
    {
      id: 'scandinavian-knight-recapture-1',
      lineId: 'knight-recapture',
      ply: 4,
      prompt: 'Why does Black play 2…Nf6 instead of 2…Qxd5?',
      correctAnswer: 'To win the pawn back without losing time to Nc3',
      distractors: ['To prepare …Nxe4', 'To defend the d5 pawn', 'To prepare …c6 as a gambit'],
      explanation: 'The knight will recapture on d5, so the queen avoids being chased.',
    },
    {
      id: 'scandinavian-knight-recapture-2',
      lineId: 'knight-recapture',
      ply: 10,
      prompt: 'Why does Black play 5…Bg7?',
      correctAnswer: 'To aim the bishop down the long diagonal at d4',
      distractors: ['To protect the h8 rook', 'To prepare …Bh6', 'To stop White’s Bg5'],
      explanation: 'The fianchettoed bishop pressures d4 and the queenside.',
    },
    {
      id: 'scandinavian-knight-recapture-3',
      lineId: 'knight-recapture',
      ply: 14,
      prompt: 'Why does Black retreat 7…Nb6?',
      correctAnswer: 'To keep pressure on c4 after being kicked',
      distractors: ['To trap White’s queen', 'To support …a5', 'To defend the d7 square'],
      explanation: 'From b6 the knight eyes c4 and can return later.',
    },
    {
      id: 'scandinavian-knight-recapture-4',
      lineId: 'knight-recapture',
      ply: 20,
      prompt: 'What does 10…Bxe5 achieve?',
      correctAnswer: 'A centralised bishop with pressure on h2 and the queenside',
      distractors: [
        'It wins a pawn on d5',
        'It traps White’s queen',
        'It prepares …Bxh2+ with mate',
      ],
      explanation: 'Black has an active, centralised bishop and comfortable play.',
    },
  ],
  modelGame: {
    title: 'Scandinavian pin: the c3 knight collapses',
    white: 'White',
    black: 'Black',
    year: null,
    event: 'Instructive game composed for Magnum-Chess (not a historical game)',
    result: '0-1',
    summary:
      'A composed game in the 3…Qa5 main line. White castles long and plays the careless Bg5, letting Black strike at the c3 knight. The queen invades on a1 and b2, and a knight fork followed by …exf5 wins White’s queen. Moves after the mistake follow Stockfish’s best play. It is labelled as composed because no historical score could be verified for this course.',
    moves: modelGameMoves(
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 Bf5 6.Bc4 e6 7.Bd2 c6 8.Qe2 Bb4 9.O-O-O Nbd7 10.Bg5 Bxc3 11.Bxf6 Nxf6 12.a3 Bb4 13.axb4 Qa1+ 14.Kd2 Qxb2 15.Bb3 O-O 16.Rb1 Qa3 17.Qe5 Qxb4+ 18.Ke2 Ne4 19.Qxf5 Nc3+ 20.Kd3 Nxb1 21.Rxb1 exf5',
      {
        '3...': ['…Qa5: the queen escapes with gain of tempo on the pin.', 'd5a5 a5e1:r'],
        '8...': ['…Bb4 puts pressure on the c3 knight.', 'f8b4 b4c3:r', 'c3:r'],
        '10.': ['Bg5? leaves d2 and the queenside undefended.', 'd2g5', 'c3:r'],
        '10...': ['…Bxc3 removes the knight that guarded a2 and b1.', 'b4c3:r'],
        '12...': ['…Bb4! offers the bishop to open the a-file for the queen.', 'c3b4 a5a1:r'],
        '13...': ['…Qa1+ drives the king into the open.', 'a5a1:r'],
        '19...': [
          '…Nc3+! forks the king and the b1 rook, and the e6 pawn still attacks the queen.',
          'e4c3:r c3b1:r e6f5:r',
          'f5:r',
        ],
        '21...': [
          '…exf5 wins White’s queen, leaving Black far ahead in material. White resigned.',
          'e6f5',
        ],
      },
    ),
  },
};
