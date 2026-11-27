import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const start = [
  step('d4', 'Claims the centre.', 'd2d4'),
  step('Nf6', 'Flexible development.', 'g8f6'),
  step('c4', 'Gains space and controls d5.', 'c2c4 c4d5'),
  step('e6', 'Prepares …d5 or …Bb4.', 'e7e6'),
  step(
    'g3',
    'The Catalan: the light-squared bishop will go to g2, aimed at the long diagonal.',
    'g2g3 f1g2:b',
    'g2',
    {
      details:
        'White combines the Queen’s Gambit centre with a kingside fianchetto. From g2 the bishop presses on d5, c6 and b7 for the whole game, and it also shields White’s king.',
      whyNot:
        '3.Nc3 allows the Nimzo-Indian (…Bb4), and 3.Nf3 allows the Queen’s Indian; 3.g3 steers toward Catalan structures.',
      badge: 'key-idea',
    },
  ),
  step('d5', 'Black takes the centre.', 'd7d5'),
  step('Nf3', 'Develops and prepares to castle.', 'g1f3'),
];

export const catalan: OpeningCourse = {
  id: 'catalan',
  name: 'Catalan',
  side: 'white',
  skillLevel: 'Advanced',
  eco: 'E01–E09',
  tagline: 'Queen’s Gambit plus a fianchetto: long-diagonal pressure on b7 and the queenside.',
  thumbnail: courseThumbnail(['d4', 'Nf6', 'c4', 'e6', 'g3', 'd5', 'Bg2']),
  history: {
    origin:
      'Named after Catalonia: the organisers of the Barcelona 1929 tournament asked for an opening to honour the region, and Savielly Tartakower obliged by playing d4, c4 and the g2 fianchetto there.',
    eraAndMasters:
      'Soviet champions such as Botvinnik and Smyslov developed its positional ideas, and later Kasparov, Karpov and Kramnik used it to squeeze opponents for many moves. Kramnik played it in his 2006 match with Topalov, and Anand scored key wins with it against Kramnik in 2008 and Topalov in 2010.',
    modernRole:
      'It is one of the most respected 1.d4 systems at elite level, valued because White keeps a risk-free pull with long-term pressure. It suits players who enjoy positional squeezes more than forcing tactics.',
  },
  plan: {
    summary:
      'White combines d4 and c4 with a kingside fianchetto. The g2 bishop pressures the long h1–a8 diagonal and Black’s queenside. If Black takes on c4, White often delays regaining it, castling and using Qa4/Qc2 to win it back with interest. The middlegame is about long-term queenside pressure, the c-file, and squeezing Black’s light-squared bishop.',
    strategicGoals: [
      'Keep the g2 bishop powerful on the long diagonal, pressuring b7 and c6.',
      'Against …dxc4, regain the pawn with Qa4+/Qc2 or a4, without rushing.',
      'Prevent Black from freeing the position with …c5 or …e5 on good terms.',
      'Play on the queenside with Rc1, Rd1 and a b3/e4 central expansion when ready.',
    ],
    pawnStructure:
      'A queen’s-pawn centre (d4, often c4/e3 or e4) with a kingside fianchetto. In the Open Catalan Black gives up the centre for the c4 pawn; in the Closed Catalan Black keeps …d5 with …c6.',
    keyIdeas: [
      'The g2 bishop makes …b5 and …c6 awkward for Black.',
      'Qc2 and Qxc4 regain the gambit pawn in the Open Catalan.',
      'Black’s light-squared bishop is the problem piece; White tries to keep it passive.',
      'e4 is the central break once White has finished development.',
    ],
    piecePlacement: [
      'Light-squared bishop on g2, the soul of the opening, pressing down the h1–a8 diagonal.',
      'Queen on c2 (or a4) to regain c4 and control e4.',
      'Knights on f3 and d2 or c3, supporting e4.',
      'Dark-squared bishop on d2, f4 or b2 after b3; rooks on d1 and c1.',
    ],
    opponentCounterplay: [
      '…dxc4 followed by …b5 or …a6 to try to keep the extra pawn.',
      'The freeing breaks …c5 and …e5.',
      '…Bb4+ checks to trade or misplace White’s dark-squared bishop.',
      '…b6 with …Bb7 or …Ba6 to challenge the long diagonal and hit c4.',
      '…Ne4 to trade pieces and ease the pressure.',
    ],
    commonMistakes: [
      'Rushing to regain c4 with early queen moves and falling behind in development.',
      'Pushing e4 before the pieces support it, leaving d4 weak.',
      'Allowing Black to trade off the g2 bishop with …Bb7–e4 or …Bh3 without a fight.',
      'Neglecting the c1 bishop, which can stay passive behind the pawns.',
    ],
  },
  lines: [
    {
      id: 'open-catalan',
      name: 'Open Catalan: 4…dxc4',
      summary: 'Black grabs c4; White regains it with the queen and keeps diagonal pressure.',
      moves: [
        ...start,
        step(
          'dxc4',
          'The Open Catalan: Black takes the pawn, opening the long diagonal.',
          'd5c4',
          'c4',
          {
            details:
              'Black gives up the centre to grab c4 and gain time. White’s bishop now has a free diagonal, so Black must handle the queenside pressure carefully.',
            badge: 'turning-point',
          },
        ),
        step(
          'Bg2',
          'The bishop arrives, aimed down the long diagonal at b7 and a8.',
          'f1g2 g2a8:r',
          'b7:r',
        ),
        step('Be7', 'Black develops calmly.', 'f8e7'),
        step('O-O', 'White castles; c4 can be regained later.', 'e1g1', undefined, {
          details:
            'There is no rush: the c4 pawn is hard for Black to hold, so White completes development first.',
          whyNot:
            'An early Qa4+ regains the pawn but spends queen moves before castling and lets Black develop with tempo.',
        }),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Qc2', 'Heads for c4 to regain the pawn.', 'd1c2 c2c4'),
        step('a6', 'Prepares …b5 to defend c4.', 'a7a6'),
        step('Qxc4', 'White regains the pawn.', 'c2c4', undefined, {
          details:
            'Material is level; Black will gain a tempo with …b5, but that loosens the c6 square and the long diagonal.',
          badge: 'key-idea',
        }),
        step('b5', 'Black gains space with tempo.', 'b7b5 b5c4:r'),
        step('Qc2', 'The queen returns to c2, still eyeing c6 and the h7 square.', 'c4c2'),
        step('Bb7', 'Black challenges the long diagonal.', 'c8b7 b7g2:r'),
        step('Bd2', 'Develops and prepares Ba5 or Rc1 pressure on c7.', 'c1d2 d2a5', undefined, {
          details:
            'The bishop heads for a5 to fix the c7 pawn, combining with the queen and a rook on c1 on the half-open c-file.',
        }),
        step('Be4', 'Black hits the queen.', 'b7e4 e4c2:r'),
        step(
          'Qc1',
          'The queen steps to c1, supporting Bd2 and the c-file. White has lasting queenside pressure.',
          'c2c1 c1c7:r',
          'c7:r',
        ),
      ],
    },
    {
      id: 'closed-catalan',
      name: 'Closed Catalan',
      summary: 'Black keeps the d5 pawn; White prepares the e4 break.',
      moves: [
        ...start,
        step('Be7', 'Black keeps …d5 and develops.', 'f8e7'),
        step('Bg2', 'Fianchettoes.', 'f1g2'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('O-O', 'White castles.', 'e1g1'),
        step('Nbd7', 'Black prepares …c6 and …b6.', 'b8d7'),
        step('Qc2', 'Controls e4 and prepares the e4 break.', 'd1c2 c2e4', 'e4', {
          details:
            'The queen supports e4 and stays on the c-file. With Nbd2 next, White will have enough support to push e2–e4.',
          badge: 'key-idea',
        }),
        step('c6', 'Solidifies d5.', 'c7c6'),
        step('Nbd2', 'Supports e4, keeping the c-file and diagonal open.', 'b1d2 d2e4', undefined, {
          details:
            'On d2 rather than c3 the knight does not block the c-pawn or the queen, and it backs up the e4 advance.',
        }),
        step('b6', 'Prepares …Bb7 or …Ba6.', 'b7b6'),
        step('e4', 'The central break: White gains space and opens lines.', 'e2e4 e4d5:r', 'e4', {
          details:
            'Once fully developed, White strikes in the centre. The long-diagonal bishop gains even more power if the centre opens.',
          badge: 'pawn-break',
        }),
        step('Bb7', 'Black develops the problem bishop.', 'c8b7'),
        step(
          'b3',
          'Protects c4 and prepares Bb2: all pieces now point at the centre.',
          'b2b3 c1b2:b',
        ),
      ],
    },
    {
      id: 'bogo-check',
      name: '4…Bb4+ check',
      summary:
        'Black checks to exchange or misplace White’s bishop; White keeps a comfortable edge.',
      moves: [
        ...start,
        step('Bb4+', 'A Bogo-Indian-style check.', 'f8b4 b4e1:r', undefined, {
          details:
            'Black wants to trade dark-squared bishops or lure White’s bishop to the passive d2 square.',
        }),
        step('Bd2', 'Blocks and offers a bishop trade.', 'c1d2', undefined, {
          details:
            'The simplest answer: it blocks with a developing move, and if Black trades on d2 White recaptures and keeps a harmonious setup with Nbd2 or Nc3 options.',
          whyNot: 'Nbd2 is also playable, but it blocks the c1 bishop’s development for a while.',
          badge: 'key-idea',
        }),
        step('Be7', 'Black retreats, arguing the d2 bishop is now passive.', 'b4e7'),
        step('Bg2', 'Fianchettoes.', 'f1g2'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('O-O', 'White castles.', 'e1g1'),
        step('c6', 'Supports d5.', 'c7c6'),
        step('Qc2', 'Prepares Rd1 and e4.', 'd1c2'),
        step('b6', 'Prepares to develop the c8 bishop.', 'b7b6'),
        step('Rd1', 'The rook takes the d-file to support e4/d5 breaks.', 'f1d1', undefined, {
          details:
            'The rook backs up the d4 pawn and any central break; once the centre opens, it faces Black’s queen on the d-file.',
        }),
        step('Ba6', 'Black attacks c4.', 'c8a6 a6c4:r'),
        step('b3', 'Defends c4 calmly; White keeps space and the long diagonal.', 'b2b3', 'c4:b', {
          details:
            'b3 supports c4 for good and keeps all White’s pieces flexible; the long-diagonal pressure remains.',
          badge: 'critical-defense',
        }),
      ],
    },
  ],
  quiz: [
    {
      id: 'catalan-open-1',
      lineId: 'open-catalan',
      ply: 5,
      prompt: 'What defines the Catalan with g3?',
      correctAnswer: 'A kingside fianchetto so the g2 bishop presses down the long diagonal.',
      distractors: [
        'Preparing g4 and a kingside pawn storm.',
        'Preparing Bh3 to trade light-squared bishops.',
        'Giving the king a flight square on g2.',
      ],
      explanation: 'From g2 the bishop pressures d5, c6 and b7 for the whole game.',
    },
    {
      id: 'catalan-open-2',
      lineId: 'open-catalan',
      ply: 11,
      prompt: 'Why does White castle instead of regaining c4 at once?',
      correctAnswer: 'The c4 pawn is hard to hold, so White completes development first.',
      distractors: [
        'Because the c4 pawn can never be regained.',
        'To prepare Re1 and e4 next move.',
        'Because Qa4+ is illegal in this position.',
      ],
      explanation:
        'Rushing with queen moves costs time; after castling, Qc2 and Qxc4 regain the pawn comfortably.',
    },
    {
      id: 'catalan-open-3',
      lineId: 'open-catalan',
      ply: 13,
      prompt: 'What is the purpose of Qc2?',
      correctAnswer: 'To regain the c4 pawn with Qxc4.',
      distractors: [
        'To prepare an immediate e4–e5 pawn storm.',
        'To attack h7 with Bd3.',
        'To defend the d4 pawn against …c5.',
      ],
      explanation:
        'The queen attacks c4; Black’s …a6 and …b5 try to hold it but only gain a tempo.',
    },
    {
      id: 'catalan-open-4',
      lineId: 'open-catalan',
      ply: 19,
      prompt: 'What is the idea behind Bd2?',
      correctAnswer: 'To develop and head for a5, pressuring c7 on the c-file.',
      distractors: [
        'To prepare Bh6 and an attack on g7.',
        'To defend the c3 square against …Bb4.',
        'To prepare Bb4 trading off Black’s dark-squared bishop.',
      ],
      explanation:
        'Ba5 fixes the c7 pawn, and the queen and a rook on the c-file pile up against it.',
    },
    {
      id: 'catalan-closed-1',
      lineId: 'closed-catalan',
      ply: 13,
      prompt: 'Why does White play Qc2 in the Closed Catalan?',
      correctAnswer: 'To control e4 and prepare the e2–e4 central break.',
      distractors: [
        'To prepare Qa4 winning the a7 pawn.',
        'To trap Black’s c8 bishop.',
        'To defend the c4 pawn from …dxc4 forever.',
      ],
      explanation:
        'The queen supports e4; together with Nbd2 White is ready to strike in the centre.',
    },
    {
      id: 'catalan-closed-2',
      lineId: 'closed-catalan',
      ply: 15,
      prompt: 'Why does the knight go to d2 instead of c3?',
      correctAnswer: 'It supports e4 while keeping the c-file and the queen’s lines open.',
      distractors: [
        'It prepares Nb3 and Na5 to attack b7.',
        'It stops …Bb4 pinning the knight.',
        'It defends the f3 knight.',
      ],
      explanation: 'From d2 the knight backs up e4 without blocking the c-pawn or the queen on c2.',
    },
    {
      id: 'catalan-closed-3',
      lineId: 'closed-catalan',
      ply: 17,
      prompt: 'What does e4 achieve?',
      correctAnswer: 'It is the central break, gaining space and opening lines for White’s pieces.',
      distractors: [
        'It wins the d5 pawn outright.',
        'It prepares e5 and f4 for a kingside attack only.',
        'It traps Black’s queen on d8.',
      ],
      explanation:
        'After full development, e4 is White’s main way to increase pressure in the Closed Catalan.',
    },
    {
      id: 'catalan-closed-4',
      lineId: 'closed-catalan',
      ply: 19,
      prompt: 'Why does White play b3?',
      correctAnswer: 'To protect c4 and prepare Bb2, so every piece points at the centre.',
      distractors: [
        'To prepare a4–a5 against Black’s queenside.',
        'To stop …Ba6 forever.',
        'To give the queen the b2 square.',
      ],
      explanation:
        'With c4 secure and the bishop on b2, White’s whole army supports the central tension.',
    },
    {
      id: 'catalan-bogo-1',
      lineId: 'bogo-check',
      ply: 8,
      prompt: 'Why does Black give the check …Bb4+?',
      correctAnswer: 'To trade dark-squared bishops or lure White’s bishop to a passive square.',
      distractors: [
        'To win the c4 pawn by force.',
        'To prepare …Bxc3 doubling White’s pawns.',
        'To stop White from castling.',
      ],
      explanation: 'After Bd2 Black can trade or retreat, arguing the bishop on d2 is less active.',
    },
    {
      id: 'catalan-bogo-2',
      lineId: 'bogo-check',
      ply: 9,
      prompt: 'Why is Bd2 White’s simplest answer?',
      correctAnswer:
        'It blocks with development and offers a bishop trade, keeping a flexible setup.',
      distractors: [
        'It wins the b4 bishop because it is undefended.',
        'It prepares Bh6 against Black’s kingside.',
        'It defends the c4 pawn.',
      ],
      explanation:
        'Bd2 develops and leaves the knights free; Nbd2 would shut in the c1 bishop for a while.',
    },
    {
      id: 'catalan-bogo-3',
      lineId: 'bogo-check',
      ply: 17,
      prompt: 'What is the rook doing on d1?',
      correctAnswer: 'Supporting d4 and central breaks along the d-file.',
      distractors: [
        'Preparing Rd3–h3 for a rook lift.',
        'Defending the d2 bishop from …Ne4.',
        'Preparing to double on the c-file next.',
      ],
      explanation:
        'Rd1 backs up the centre; when lines open, it faces Black’s queen on the d-file.',
    },
    {
      id: 'catalan-bogo-4',
      lineId: 'bogo-check',
      ply: 19,
      prompt: 'How does White answer the attack on c4, and why?',
      correctAnswer: 'With b3, defending c4 calmly while keeping space and the long diagonal.',
      distractors: [
        'With b3, preparing a4–a5 against the a6 bishop.',
        'With b3, opening the b-file for the queen.',
        'With b3, preparing Ba3 to trade dark bishops.',
      ],
      explanation: 'b3 supports c4 for good and keeps all White’s pieces flexible.',
    },
  ],
  modelGame: {
    title: 'Catalan Nine Tails',
    white: 'Viswanathan Anand',
    black: 'Veselin Topalov',
    year: 2010,
    event: 'World Championship, Sofia (Game 4)',
    result: '1-0',
    summary:
      'Anand plays the Open Catalan, regains the pawn in modern style with a4 and Na3, then breaks through with Nxh6+ and a long-diagonal finish in a World Championship match game.',
    moves: modelGameMoves(
      '1.d4 Nf6 2.c4 e6 3.Nf3 d5 4.g3 dxc4 5.Bg2 Bb4+ 6.Bd2 a5 7.Qc2 Bxd2+ 8.Qxd2 c6 9.a4 b5 10.Na3 Bd7 11.Ne5 Nd5 12.e4 Nb4 13.O-O O-O 14.Rfd1 Be8 15.d5 Qd6 16.Ng4 Qc5 17.Ne3 N8a6 18.dxc6 bxa4 19.Naxc4 Bxc6 20.Rac1 h6 21.Nd6 Qa7 22.Ng4 Rad8 23.Nxh6+ gxh6 24.Qxh6 f6 25.e5 Bxg2 26.exf6 Rxd6 27.Rxd6 Be4 28.Rxe6 Nd3 29.Rc2 Qh7 30.f7+ Qxf7 31.Rxe4 Qf5 32.Re7',
      {
        '4...': ['The Open Catalan: Black grabs c4.', 'd5c4'],
        '5.': ['The Catalan bishop on the long diagonal.', 'g2a8:r'],
        '9.': ['a4 undermines Black’s queenside pawn chain.', 'a2a4 a4b5:r'],
        '15.': ['d5! opens the long diagonal for the g2 bishop.', 'd4d5 g2a8:r'],
        '23.': ['Nxh6+! rips open the king’s shelter.', 'g4h6:r'],
        '25.': ['e5 adds the pawn to the attack and unleashes the long diagonal.', 'e4e5'],
        '32.': ['Re7: mate threats on g7 and h7; Topalov resigned.', 'e4e7', 'g7:r h7:r'],
      },
    ),
  },
};
