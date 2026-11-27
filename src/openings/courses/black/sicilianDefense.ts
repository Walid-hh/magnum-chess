import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const sicilianFirst = [
  step('e4', 'White claims the centre with the king’s pawn.', 'e2e4'),
  step(
    'c5',
    'The Sicilian: Black fights for d4 from the side, creating an unbalanced game.',
    'c7c5 c5d4:b',
    'd4',
    {
      details:
        'By not mirroring 1…e5, Black takes control of d4 with a flank pawn. If White opens the centre with d4, Black trades a wing pawn for a centre pawn.',
    },
  ),
];

export const sicilianDefense: OpeningCourse = {
  id: 'sicilian-defense',
  name: 'Sicilian Defense',
  side: 'black',
  skillLevel: 'Intermediate',
  eco: 'B20–B69',
  tagline: 'Trade the c-pawn for White’s d-pawn, then use the c-file and central majority.',
  thumbnail: courseThumbnail(['e4', 'c5']),
  history: {
    origin:
      '1…c5 was analysed by the Italian Giulio Polerio in 1594 and by Gioachino Greco in the 1620s. The English writer Jacob Sarratt, translating Italian works in the early 19th century, popularised the name “Sicilian”.',
    eraAndMasters:
      'Louis Paulsen and later Taimanov, Najdorf and Boleslavsky built its modern theory. Fischer and Kasparov made it the most fearsome answer to 1.e4, and Kasparov’s world title matches turned the Open Sicilian into a laboratory of opening preparation.',
    modernRole:
      'The Sicilian is the most popular reply to 1.e4 at master level. Black accepts an unbalanced position to play for a win, while White chooses between the sharp Open Sicilian and anti-Sicilians such as the Alapin, Rossolimo and Grand Prix.',
  },
  plan: {
    summary:
      'Black answers 1.e4 asymmetrically with …c5. In the Open Sicilian Black trades the c-pawn for White’s d-pawn, gaining a half-open c-file and an extra central pawn. Black develops flexibly (…Nc6, …e6 or …d6, …a6) and counterattacks on the queenside with …b5 while keeping the …d5 break in reserve. Against anti-Sicilians (c3, Nc3/f4) Black hits the centre directly.',
    strategicGoals: [
      'Use the half-open c-file for rooks and queen.',
      'Expand on the queenside with …a6 and …b5.',
      'Keep the central pawn majority (d6/e6) solid and prepare …d5.',
      'Against White’s kingside attack, counterattack rather than defend passively.',
    ],
    pawnStructure:
      'Open Sicilian: Black’s d6/e6 (the Scheveningen “small centre”) against White’s e4, with a half-open c-file for Black and a half-open d-file for White. Anti-Sicilian lines like the Alapin give Black an isolated or symmetrical centre instead.',
    keyIdeas: [
      'A knight on d4 is often traded with …Nxd4 to gain time on the queen.',
      '…a6 and …b5 kick a knight on c3 and open the queenside.',
      'In the Taimanov, the queen on c7 and bishop on b4 pressure c3 and e4.',
      'In the Alapin, hit the centre quickly with …Nf6 and …d6.',
    ],
    piecePlacement: [
      'Knights on c6 and f6 hit d4 and e4; a knight can jump to d4 or e5–c4 later.',
      'Queen on c7 eyes the c-file, e5 and h2; …Qa5 or …Qb6 when White castles long.',
      'Dark-squared bishop on e7, b4 (pinning c3) or g7 after a fianchetto.',
      'Rooks on c8 and d8 — the half-open c-file is Black’s main highway.',
    ],
    opponentCounterplay: [
      'A fast kingside pawn storm with f4, g4 and long castling in the Open Sicilian.',
      'Pressure on d6 along the half-open d-file.',
      'Space-gaining e5 thrusts in the Alapin or the f4–f5 attack in the Grand Prix.',
      'Piece sacrifices on e6, d5 or b5 when Black’s king stays in the centre.',
    ],
    commonMistakes: [
      'Delaying castling or development while pushing queenside pawns.',
      'Allowing a knight to settle on d5 without a fight.',
      'Answering a kingside attack passively instead of counterattacking on the queenside.',
      'In the Alapin, letting White build an unchallenged c3–d4–e5 centre.',
    ],
  },
  lines: [
    {
      id: 'richter-rauzer',
      name: 'Classical: Richter-Rauzer',
      summary: 'Black meets Bg5 and long castling with …a6, …Bd7 and a quick …b5.',
      moves: [
        ...sicilianFirst,
        step('Nf3', 'White prepares d4.', 'g1f3'),
        step('d6', 'Black controls e5 and frees the c8 bishop.', 'd7d6'),
        step('d4', 'White opens the centre.', 'd2d4'),
        step('cxd4', 'Black trades a wing pawn for a centre pawn.', 'c5d4', undefined, {
          details:
            'Black gives up the c-pawn for White’s d-pawn: Black now has two central pawns (d6, e7) against one and the half-open c-file.',
          badge: 'key-idea',
        }),
        step('Nxd4', 'White recaptures.', 'f3d4'),
        step('Nf6', 'Black attacks e4.', 'g8f6 f6e4:r'),
        step('Nc3', 'White defends e4.', 'b1c3'),
        step('Nc6', 'The Classical Sicilian: Black develops and hits d4.', 'b8c6 c6d4:r'),
        step('Bg5', 'The Richter-Rauzer: White pins f6 and prepares long castling.', 'c1g5 g5f6:r'),
        step(
          'e6',
          'Black opens the f8 bishop so …Be7 can meet the pressure on f6.',
          'e7e6',
          undefined,
          {
            details:
              '…e6 stops the doubling of Black’s pawns from being too damaging after Bxf6 and prepares …Be7. It also covers d5.',
            whyNot: '6…g6 transposes to a Dragon-like structure where Bxf6 ruins Black’s pawns.',
            badge: 'critical-defense',
          },
        ),
        step('Qd2', 'White prepares O-O-O.', 'd1d2'),
        step('a6', 'Black prepares …b5.', 'a7a6 b7b5:b'),
        step('O-O-O', 'White castles long.', 'e1c1'),
        step('Bd7', 'Black develops and clears c8 for a rook.', 'c8d7', undefined, {
          details:
            'The bishop develops modestly but supports the queenside expansion, and the c-file stays clear for a rook.',
        }),
        step('f4', 'White prepares e5.', 'f2f4 e4e5:r'),
        step(
          'b5',
          'Black launches the queenside counterattack: …b4 will kick the c3 knight.',
          'b7b5 b5b4:r',
          'c3:r',
          {
            details:
              'With opposite-side castling, speed is everything. …b5–b4 drives the c3 knight away from e4, while …Qa5 or …Rc8 can follow.',
            badge: 'pawn-break',
          },
        ),
      ],
    },
    {
      id: 'taimanov',
      name: 'Taimanov: English Attack',
      summary: 'Black plays …e6, …Nc6, …Qc7 and pins the c3 knight with …Bb4.',
      moves: [
        ...sicilianFirst,
        step('Nf3', 'White prepares d4.', 'g1f3'),
        step('e6', 'Black keeps the d-pawn flexible and opens the f8 bishop.', 'e7e6'),
        step('d4', 'White opens the centre.', 'd2d4'),
        step('cxd4', 'Black trades.', 'c5d4'),
        step('Nxd4', 'White recaptures.', 'f3d4'),
        step('Nc6', 'The Taimanov: Black develops and challenges d4.', 'b8c6 c6d4:r'),
        step('Nc3', 'White develops.', 'b1c3'),
        step('Qc7', 'The queen controls e5 and eyes the c-file.', 'd8c7 c7h2:b', undefined, {
          details:
            'The queen stops e5 ideas and lines up on the c-file. It also eyes h2 along the diagonal.',
          badge: 'key-idea',
        }),
        step('Be3', 'The English Attack set-up.', 'c1e3'),
        step('a6', 'Black takes b5 from White’s knights.', 'a7a6', 'b5', {
          details: 'Without …a6, White could play Ndb5 hitting the queen on c7 and the d6 square.',
          whyNot: '6…Nf6 7.Ndb5 is awkward because the knight harasses the queen and lands on d6.',
        }),
        step('Qd2', 'White prepares long castling.', 'd1d2'),
        step('Nf6', 'Black develops and hits e4.', 'g8f6 f6e4:r'),
        step('O-O-O', 'White castles long.', 'e1c1'),
        step('Bb4', 'Black pins the c3 knight, increasing pressure on e4.', 'f8b4 b4c3:r', 'e4:r', {
          details:
            'The pin makes the e4 pawn hard to defend; White must spend a move on f3 or Bd3.',
          badge: 'key-idea',
        }),
        step('f3', 'White defends e4.', 'f2f3'),
        step(
          'Ne5',
          'The knight eyes c4 to trade White’s light-squared bishop — a typical Taimanov manoeuvre.',
          'c6e5 e5c4:b',
          'c4',
          {
            details:
              'From e5 the knight will land on c4, where it trades White’s bishop or forks the e3 bishop and d2 queen.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'alapin',
      name: 'Alapin: 2.c3 Nf6',
      summary: 'Black hits e4 at once and breaks up White’s centre with …d6.',
      moves: [
        ...sicilianFirst,
        step('c3', 'The Alapin: White prepares d4 with a pawn recapture.', 'c2c3 d2d4'),
        step('Nf6', 'Black attacks e4 immediately.', 'g8f6 f6e4:r', 'e4:r', {
          details:
            'The point of 2.c3 is to play d4, so Black hits e4 first. White usually pushes e5, and Black’s knight jumps to d5.',
          whyNot:
            '2…e6 or 2…d6 are fine, but 2…Nf6 punishes White’s c3, since c3 has taken that square away from White’s knight.',
          badge: 'key-idea',
        }),
        step('e5', 'White gains space with tempo.', 'e4e5'),
        step(
          'Nd5',
          'The knight retreats to its most active square, in the centre.',
          'f6d5 d5c3:r d5f4:b',
          'd5',
          {
            details:
              'Attacked by the e5 pawn, the knight chooses d5 over passive retreats: it hits c3 and eyes b4, e3 and f4. White can kick it with 4.c4, but 4…Nb6 attacks the c4 pawn. Black can then challenge the advanced e5 pawn with …d6 or …Nc6.',
            whyNot: '3…Ng8 or 3…Ne4?! loses time or walks into d3; d5 is the natural central post.',
          },
        ),
        step('d4', 'White builds the centre.', 'd2d4'),
        step('cxd4', 'Black exchanges.', 'c5d4'),
        step('Nf3', 'White develops, keeping cxd4 in reserve.', 'g1f3'),
        step('Nc6', 'Black develops, guards the d4 pawn and attacks e5.', 'b8c6 c6e5:r c6d4:b'),
        step('cxd4', 'White recaptures.', 'c3d4'),
        step('d6', 'Black strikes at e5 to break up White’s centre.', 'd7d6 d6e5:r', 'e5:r', {
          details:
            '…d6 challenges the e5 pawn, which is held by the d4 pawn and the f3 knight. After an exchange on e5, White’s d4 pawn is left isolated.',
          badge: 'pawn-break',
        }),
        step('Bc4', 'White hits the d5 knight.', 'f1c4 c4d5:r'),
        step('Nb6', 'The knight retreats with tempo on the bishop.', 'd5b6 b6c4:r'),
        step('Bb5', 'White pins the c6 knight.', 'c4b5'),
        step('dxe5', 'Black wins the e5 pawn back.', 'd6e5'),
        step('Nxe5', 'White recaptures.', 'f3e5'),
        step(
          'Bd7',
          'Black breaks the pin and develops; White is left with an isolated d4 pawn.',
          'c8d7',
          'd4:r',
          {
            details:
              'The pin on c6 is broken, and White’s isolated d4 pawn will be a long-term target for Black’s pieces.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'grand-prix',
      name: 'Grand Prix Attack',
      summary: 'Against Nc3 and f4 Black fianchettoes and plants a knight on d4.',
      moves: [
        ...sicilianFirst,
        step('Nc3', 'The Closed approach: White develops before deciding on d4.', 'b1c3'),
        step('Nc6', 'Black develops and controls d4.', 'b8c6 c6d4:b'),
        step('f4', 'The Grand Prix Attack: White eyes f5 and a kingside attack.', 'f2f4 f4f5:r'),
        step('g6', 'Black prepares the fianchetto.', 'g7g6', undefined, {
          details:
            'The g7 bishop will control the long diagonal and d4, which is the main battleground of the Grand Prix.',
          badge: 'key-idea',
        }),
        step('Nf3', 'White develops.', 'g1f3'),
        step('Bg7', 'The bishop controls the long diagonal and d4.', 'f8g7 g7d4:b'),
        step('Bb5', 'White pins the c6 knight.', 'f1b5 b5c6:r'),
        step('Nd4', 'Black jumps into d4, the square the Sicilian fights for.', 'c6d4', 'd4', {
          details:
            'The knight on d4 is supported by the c5 pawn and g7 bishop. It hits the b5 bishop and the f3 knight.',
          whyNot:
            'Allowing Bxc6 with …Nf6 doubles Black’s pawns and gives White a comfortable game.',
          badge: 'key-idea',
        }),
        step('O-O', 'White castles.', 'e1g1'),
        step('a6', 'Black asks the bishop to decide.', 'a7a6 a6b5:r'),
        step('Bd3', 'The bishop retreats.', 'b5d3'),
        step('d6', 'Black supports the centre.', 'd7d6'),
        step('Nxd4', 'White removes the strong knight.', 'f3d4'),
        step(
          'cxd4',
          'Black recaptures, gaining space and the half-open c-file.',
          'c5d4',
          undefined,
          {
            details:
              'The pawn on d4 cramps White’s pieces, especially the c3 knight, and the c-file is now half-open for Black.',
            badge: 'turning-point',
          },
        ),
        step('Ne2', 'The knight steps aside.', 'c3e2'),
        step(
          'Nf6',
          'Black develops with a solid space advantage on the queenside and pressure on c2.',
          'g8f6',
          'd4',
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'sicilian-richter-rauzer-1',
      lineId: 'richter-rauzer',
      ply: 6,
      prompt: 'Why does Black play 3…cxd4?',
      correctAnswer: 'To trade a wing pawn for a central pawn',
      distractors: [
        'To open the d-file for the queen',
        'To attack the f3 knight',
        'To prepare …e5',
      ],
      explanation: 'Black gets a central pawn majority and the half-open c-file.',
    },
    {
      id: 'sicilian-richter-rauzer-2',
      lineId: 'richter-rauzer',
      ply: 12,
      prompt: 'Why does Black play 6…e6 against the Bg5 pin?',
      correctAnswer: 'To prepare …Be7 and limit the damage of Bxf6',
      distractors: ['To prepare …e5', 'To stop White’s Bb5', 'To give the queen the e7 square'],
      explanation: '…e6 opens the f8 bishop and keeps the structure healthy.',
    },
    {
      id: 'sicilian-richter-rauzer-3',
      lineId: 'richter-rauzer',
      ply: 14,
      prompt: 'Why does Black play 7…a6?',
      correctAnswer: 'To prepare the …b5 queenside expansion',
      distractors: ['To stop White’s f4', 'To give the rook the a7 square', 'To prepare …Qa5'],
      explanation: 'The …a6 and …b5 plan is Black’s main counterplay.',
    },
    {
      id: 'sicilian-richter-rauzer-4',
      lineId: 'richter-rauzer',
      ply: 18,
      prompt: 'Why does Black play 9…b5?',
      correctAnswer: 'To start queenside counterplay with …b4 kicking the c3 knight',
      distractors: [
        'To win the c4 square for the knight',
        'To defend the a6 pawn',
        'To prepare …Bb7',
      ],
      explanation: 'With opposite-side castling, Black must attack quickly.',
    },
    {
      id: 'sicilian-taimanov-1',
      lineId: 'taimanov',
      ply: 10,
      prompt: 'Why does Black play 5…Qc7?',
      correctAnswer: 'To control e5 and use the c-file',
      distractors: ['To prepare …Qxh2', 'To defend the f7 pawn', 'To pin the c3 knight'],
      explanation: 'The queen covers e5 and lines up on the c-file.',
    },
    {
      id: 'sicilian-taimanov-2',
      lineId: 'taimanov',
      ply: 12,
      prompt: 'Why does Black play 6…a6?',
      correctAnswer: 'To stop Ndb5 hitting the queen',
      distractors: [
        'To prepare …Ra7',
        'To give the bishop the a7 square',
        'To stop White’s queenside castling',
      ],
      explanation: 'Ndb5 would harass the c7 queen and the d6 square.',
    },
    {
      id: 'sicilian-taimanov-3',
      lineId: 'taimanov',
      ply: 16,
      prompt: 'Why does Black play 8…Bb4?',
      correctAnswer: 'To pin the c3 knight and pressure e4',
      distractors: ['To trade off the e3 bishop', 'To prepare …Ba5', 'To stop White’s f3'],
      explanation: 'The pin makes e4 hard to defend.',
    },
    {
      id: 'sicilian-taimanov-4',
      lineId: 'taimanov',
      ply: 18,
      prompt: 'Why does Black play 9…Ne5?',
      correctAnswer: 'To head for c4 and hit White’s queen and bishop',
      distractors: ['To attack the e4 pawn', 'To prepare …Ng6', 'To defend the d6 square'],
      explanation: 'A knight on c4 forks or trades White’s key pieces.',
    },
    {
      id: 'sicilian-alapin-1',
      lineId: 'alapin',
      ply: 4,
      prompt: 'Why does Black play 2…Nf6 against the Alapin?',
      correctAnswer: 'To attack e4 before White can play d4',
      distractors: ['To prepare …Nxe4 and …d5', 'To defend the c5 pawn', 'To prepare …g6'],
      explanation: 'With the pawn on c3, White’s knight cannot use c3 to defend e4.',
    },
    {
      id: 'sicilian-alapin-2',
      lineId: 'alapin',
      ply: 6,
      prompt: 'Why does the knight go to d5?',
      correctAnswer: 'It is the most active retreat, hitting c3 and eyeing b4 and f4',
      distractors: [
        'It is a square no White pawn can ever challenge',
        'It attacks the e5 pawn',
        'It defends the c5 pawn',
      ],
      explanation:
        'The knight had to move and d5 is its best central post. White can kick it with c4, but that loosens White’s pawns.',
    },
    {
      id: 'sicilian-alapin-3',
      lineId: 'alapin',
      ply: 12,
      prompt: 'Why does Black play 6…d6?',
      correctAnswer: 'To break up White’s e5 pawn and centre',
      distractors: [
        'To defend the d5 knight',
        'To prepare …Bg4',
        'To open the a5–e1 diagonal for the queen',
      ],
      explanation: 'Black challenges the head of White’s centre.',
    },
    {
      id: 'sicilian-alapin-4',
      lineId: 'alapin',
      ply: 14,
      prompt: 'Why does Black retreat 7…Nb6?',
      correctAnswer: 'To escape the attack with tempo on the c4 bishop',
      distractors: ['To prepare …Na4', 'To defend the c5 square', 'To block the b-file'],
      explanation: 'The knight retreats while hitting the bishop.',
    },
    {
      id: 'sicilian-grand-prix-1',
      lineId: 'grand-prix',
      ply: 6,
      prompt: 'Why does Black play 3…g6?',
      correctAnswer: 'To fianchetto the bishop toward d4',
      distractors: ['To stop White’s Bc4', 'To prepare …h5', 'To give the king the g7 square'],
      explanation: 'The g7 bishop controls the long diagonal.',
    },
    {
      id: 'sicilian-grand-prix-2',
      lineId: 'grand-prix',
      ply: 10,
      prompt: 'Why does Black play 5…Nd4?',
      correctAnswer: 'To occupy the key d4 square and avoid Bxc6',
      distractors: ['To attack the e4 pawn', 'To win the b5 bishop', 'To prepare …Nf5'],
      explanation: 'The knight is strong on d4 and sidesteps the doubled-pawn trade.',
    },
    {
      id: 'sicilian-grand-prix-3',
      lineId: 'grand-prix',
      ply: 12,
      prompt: 'Why does Black play 6…a6?',
      correctAnswer: 'To ask White’s bishop to decide',
      distractors: ['To prepare …Ra7', 'To defend the b7 pawn', 'To stop Nc3–a4'],
      explanation: 'White must retreat or trade the bishop.',
    },
    {
      id: 'sicilian-grand-prix-4',
      lineId: 'grand-prix',
      ply: 16,
      prompt: 'What does 8…cxd4 give Black?',
      correctAnswer: 'Space and a half-open c-file',
      distractors: [
        'A passed pawn on the d-file',
        'A winning attack on White’s king',
        'An extra pawn',
      ],
      explanation: 'The pawn on d4 cramps White and the c-file is open.',
    },
  ],
  modelGame: {
    title: 'Richter-Rauzer: the d4 knight goes unprotected',
    white: 'White',
    black: 'Black',
    year: null,
    event: 'Instructive game composed for Magnum-Chess (not a historical game)',
    result: '0-1',
    summary:
      'A composed game in the Richter-Rauzer. White’s natural-looking Bd3 blocks the queen’s defence of the d4 knight, and Black simply takes it. Black then follows the Sicilian Plan — …b5 on the queenside, central counterplay with …Nd5 — and trades into a position a clean piece up. Moves after the mistake follow Stockfish’s best play. It is labelled as composed because no historical score could be verified for this course.',
    moves: modelGameMoves(
      '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 Nc6 6.Bg5 e6 7.Qd2 a6 8.O-O-O Bd7 9.Bd3 Nxd4 10.f4 Nc6 11.Rhe1 h6 12.Bh4 Be7 13.Kb1 b5 14.e5 dxe5 15.fxe5 Nd5 16.Bxe7 Nxc3+ 17.Qxc3 Nxe7',
      {
        '5...': ['The Classical Sicilian: …Nc6 pressures d4.', 'b8c6 c6d4:r'],
        '9.': [
          'Bd3? blocks the d-file: the queen on d2 no longer defends the d4 knight.',
          'f1d3',
          'd4:r d3:r',
        ],
        '9...': ['…Nxd4 wins a whole piece.', 'c6d4:r'],
        '13...': ['…b5: the queenside expansion of the Sicilian Plan.', 'b7b5 b5b4:b'],
        '15...': ['…Nd5 uses the central outpost and attacks c3.', 'f6d5 d5c3:r', 'd5'],
        '16...': ['…Nxc3+ trades with check before recapturing on e7.', 'd5c3'],
        '17...': ['Black is a clean piece up with a safe position. White resigned.', 'c6e7'],
      },
    ),
  },
};
