import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const kidStart = [
  step('d4', 'White claims the centre with the queen’s pawn.', 'd2d4'),
  step('Nf6', 'Black develops and stops e4 for now.', 'g8f6 f6e4:b'),
  step('c4', 'White gains space and controls d5.', 'c2c4'),
  step(
    'g6',
    'The King’s Indian: Black will fianchetto and let White build a big centre — then attack it.',
    'g7g6 f8g7:b',
    'g7',
    {
      details:
        'Black lets White build a big centre on purpose. The g7 bishop and the …e5 or …c5 breaks will later attack it.',
    },
  ),
];

const classicalStart = [
  ...kidStart,
  step('Nc3', 'White prepares e4.', 'b1c3 e2e4'),
  step('Bg7', 'The bishop takes the long diagonal toward d4 and the queenside.', 'f8g7 g7a1:b'),
  step('e4', 'White builds the full pawn centre.', 'e2e4', 'c4 d4 e4'),
  step('d6', 'Black stops e5 and prepares …e5 of its own.', 'd7d6', 'e5', {
    details:
      '…d6 keeps White’s e-pawn from advancing to e5 and supports Black’s central strike …e5.',
  }),
];

export const kingsIndianDefense: OpeningCourse = {
  id: 'kings-indian-defense',
  name: 'King’s Indian Defense',
  side: 'black',
  skillLevel: 'Intermediate',
  eco: 'E60–E99',
  tagline: 'Let White take the centre, strike with …e5, and storm the kingside with …f5–f4.',
  thumbnail: courseThumbnail(['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6']),
  history: {
    origin:
      'Fianchetto set-ups against 1.d4 were tried in the 19th century, but the King’s Indian was long considered dubious because it hands White the centre. The hypermodern school of the 1920s, with players like Réti and Nimzowitsch, showed that a big pawn centre can become a target.',
    eraAndMasters:
      'Soviet players Boleslavsky, Bronstein and Geller turned it into a fighting weapon in the late 1940s. The Mar del Plata Variation is named after the 1953 Argentine tournament where it was tested. Fischer and Kasparov made it a world-championship opening, and Radjabov and Nakamura became its modern champions.',
    modernRole:
      'The King’s Indian is the choice of players who want to unbalance the game against 1.d4. White’s Bayonet Attack (b4) and the Sämisch keep it under pressure, but it remains a dangerous, fighting defence at every level.',
  },
  plan: {
    summary:
      'Black fianchettoes the king’s bishop, castles, and allows White a broad pawn centre. Then Black strikes with …e5 (or …c5). When White closes the centre with d5, the game becomes a race: White attacks on the queenside with c5, while Black storms the kingside with …Ne8/…Nd7, …f5–f4 and …g5–g4, aiming the whole army at White’s king.',
    strategicGoals: [
      'Challenge the centre with …e5 once development is complete.',
      'After d5, prepare …f5 by moving the f6 knight.',
      'Push …f5–f4 and …g5–g4 to open lines toward White’s king.',
      'Keep the g7 bishop; it often becomes a monster once the position opens.',
    ],
    pawnStructure:
      'The Mar del Plata structure: White pawns c4–d5–e4 against Black’s d6–e5. White attacks on the queenside with c5, Black on the kingside with …f5–f4 and …g5. Lines with …c5 lead to Benoni-like structures instead.',
    keyIdeas: [
      'Attack where your pawns point: Black’s chain points at White’s kingside.',
      '…f4 gains space and closes the c1–h6 diagonal of White’s bishop.',
      '…Rf7, …Bf8 and …Rg7 regroup to defend while attacking.',
      'Against the Sämisch (f3), …Nh5 and …f5 hit the weakened dark squares.',
    ],
    piecePlacement: [
      'King’s bishop on g7 — Black’s most important piece; do not trade it lightly.',
      'Knights on f6 and c6/d7; after d5 the f6 knight steps back (…Ne8 or …Nd7) to free the f-pawn.',
      'The c6 knight goes to e7 and then g6 or f5 to join the kingside attack.',
      'Rook on f7 or f8 behind the f-pawn; queen on e8 or e7 supporting the pawn storm.',
    ],
    opponentCounterplay: [
      'The queenside pawn storm with c5, b4 and Nb5 to break through on c7.',
      'Closing the centre with d5 and fixing Black’s pawns before attacking on the queenside.',
      'In the Sämisch, long castling plus g4 and h4–h5 against Black’s king.',
      'Central breaks with e5 or f5 in the Four Pawns Attack.',
    ],
    commonMistakes: [
      'Delaying …f5 after White closes the centre, letting White’s queenside attack arrive first.',
      'Trading the g7 bishop and leaving the dark squares around the king weak.',
      'Playing …e5 too early and allowing dxe5 with a favourable queen trade.',
      'Defending passively on the queenside instead of racing on the kingside.',
    ],
  },
  lines: [
    {
      id: 'mar-del-plata',
      name: 'Classical: Mar del Plata',
      summary: 'The main line: d5 closes the centre and Black storms the kingside.',
      moves: [
        ...classicalStart,
        step('Nf3', 'White develops.', 'g1f3'),
        step('O-O', 'Black castles first.', 'e8g8'),
        step('Be2', 'The Classical Variation.', 'f1e2'),
        step('e5', 'The thematic central strike.', 'e7e5 e5d4:r', 'd4:r', {
          details:
            'Black stakes a claim in the centre. If White trades on e5, the queens come off; if White closes with d5, the race begins.',
          whyNot: '6…c5 is possible but leads to Benoni structures, a different strategic world.',
          badge: 'pawn-break',
        }),
        step('O-O', 'White castles.', 'e1g1'),
        step('Nc6', 'Black increases pressure on d4.', 'b8c6 c6d4:r'),
        step('d5', 'White closes the centre with tempo.', 'd4d5 d5c6:r'),
        step('Ne7', 'The knight heads for the kingside.', 'c6e7 e7g6:b', undefined, {
          details:
            'After d5 the knight has no future on c6. On e7 it heads for g6 or f5, supporting the kingside pawn storm.',
        }),
        step('Ne1', 'White re-routes the knight to d3 to support c5.', 'f3e1 e1d3:b'),
        step('Nd7', 'Black clears the f-pawn for …f5.', 'f6d7 f7f5:b', undefined, {
          details:
            'The f6 knight steps back so that the f-pawn can advance. From d7 it can go to f6 again after …f5.',
        }),
        step('Nd3', 'The knight eyes c5 and f4.', 'e1d3'),
        step('f5', 'Black starts the kingside play.', 'f7f5 f5e4:r', undefined, {
          details:
            'This is Black’s main counterplay: the f-pawn hits e4 and will gain space toward White’s king.',
          badge: 'pawn-break',
        }),
        step('Bd2', 'White prepares c5 and keeps the bishop flexible.', 'c1d2'),
        step('Nf6', 'The knight returns, pressuring e4.', 'd7f6 f6e4:r'),
        step('f3', 'White supports e4.', 'f2f3'),
        step('f4', 'Black gains space and locks the kingside.', 'f5f4', 'f4 g3 e3', {
          details:
            '…f4 gains space and shuts in White’s dark-squared bishop. Black now prepares …g5–g4 to open lines.',
          badge: 'key-idea',
        }),
        step('g4', 'White tries to halt …g4.', 'g2g4'),
        step(
          'g5',
          'Black prepares …h5 and …g4 to break open the kingside — the race is on.',
          'g6g5 h7h5:b g5g4:r',
          'g4',
          {
            details:
              'The g-pawn is the battering ram. With …h5 and …g4 Black opens files toward White’s king while White races on the queenside.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'samisch',
      name: 'Sämisch: …e5 and …Nh5',
      summary: 'Against f3 Black closes the centre and attacks the dark squares with …f5.',
      moves: [
        ...classicalStart,
        step('f3', 'The Sämisch: White supports e4 and prepares Be3, Qd2.', 'f2f3'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Be3', 'White develops.', 'c1e3'),
        step('e5', 'Black strikes the centre.', 'e7e5 e5d4:r', undefined, {
          details:
            'Even against the Sämisch, …e5 is a natural plan: it challenges d4 and gives Black space in the centre.',
          badge: 'pawn-break',
        }),
        step('d5', 'White closes it.', 'd4d5'),
        step('Nh5', 'The knight clears the f-pawn and eyes g3 and f4.', 'f6h5 h5g3:r', 'f4 g3', {
          details:
            'After d5 Black prepares …f5. The knight on h5 eyes f4 and g3 and supports the pawn break.',
          whyNot:
            '7…Ne8 also prepares …f5 but is more passive; …Nh5 uses the g3 and f4 squares weakened by f3.',
          badge: 'key-idea',
        }),
        step('Qd2', 'White prepares long castling and stops …Qh4+.', 'd1d2'),
        step('f5', 'Black opens the f-file against e4.', 'f7f5 f5e4:r', undefined, {
          details:
            'With the knight on h5, …f5 attacks e4 at once. Black aims to open the f-file toward White’s king, which is about to castle long.',
          badge: 'pawn-break',
        }),
        step('O-O-O', 'White castles long.', 'e1c1'),
        step(
          'Nd7',
          'Black develops, ready for …Nf4 or …f4 depending on White’s play.',
          'b8d7 h5f4:b',
          'f4',
        ),
      ],
    },
    {
      id: 'fianchetto',
      name: 'Fianchetto Variation',
      summary: 'Against g3 Black plays …Nbd7, …e5 and …c6 with queenside pressure.',
      moves: [
        ...kidStart,
        step('Nf3', 'White develops.', 'g1f3'),
        step('Bg7', 'The bishop takes the long diagonal.', 'f8g7'),
        step('g3', 'The Fianchetto Variation.', 'g2g3 f1g2:b'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Bg2', 'White completes the fianchetto.', 'f1g2'),
        step('d6', 'Black prepares …e5.', 'd7d6'),
        step('O-O', 'White castles.', 'e1g1'),
        step('Nbd7', 'The knight supports …e5.', 'b8d7 d7e5:b', undefined, {
          details:
            'From d7 the knight supports the …e5 break without blocking the c-pawn, which will go to c6.',
          whyNot:
            '6…Nc6 is playable, but it blocks …c6 and points toward a different plan, often with …a6 and …Rb8.',
          badge: 'key-idea',
        }),
        step('Nc3', 'White develops.', 'b1c3'),
        step('e5', 'The central strike.', 'e7e5 e5d4:r', undefined, {
          details:
            'Against the Fianchetto there is no space-race; Black fights in the centre with …e5 and queenside play.',
          badge: 'pawn-break',
        }),
        step('e4', 'White claims more of the centre.', 'e2e4'),
        step('c6', 'Black prepares …Qb6 or …a5 and gives the queen room.', 'c7c6', undefined, {
          details:
            '…c6 takes d5 from White’s knight and prepares …Qb6 or …Qa5. It is the main plan against the Fianchetto Variation.',
        }),
        step('h3', 'White stops …Ng4.', 'h2h3', 'g4'),
        step(
          'Qb6',
          'The queen pressures d4 and b2 — Black has active queenside play.',
          'd8b6 b6d4:r b6b2:r',
          undefined,
          {
            details:
              'From b6 the queen hits d4 and b2. White must spend time defending, while Black keeps a healthy, active position.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'four-pawns',
      name: 'Four Pawns Attack',
      summary: 'Against the huge f4 centre Black hits back with …c5 and Benoni-style play.',
      moves: [
        ...classicalStart,
        step('f4', 'The Four Pawns Attack: White grabs maximum space.', 'f2f4', 'c4 d4 e4 f4'),
        step('O-O', 'Black castles first.', 'e8g8'),
        step('Nf3', 'White develops.', 'g1f3'),
        step('c5', 'Black hits the overextended centre immediately.', 'c7c5 c5d4:r', 'd4:r', {
          details:
            'White’s four central pawns are impressive but overextended. …c5 hits d4 before White can complete development.',
          whyNot:
            '6…e5 is also possible but runs into dxe5 dxe5 and Qxd8, where White’s space is still useful.',
          badge: 'pawn-break',
        }),
        step('d5', 'White gains more space.', 'd4d5'),
        step('e6', 'Black undermines d5.', 'e7e6 e6d5:r', undefined, {
          details:
            '…e6 attacks the d5 pawn from the side, opening the e-file and creating a Benoni structure.',
          badge: 'pawn-break',
        }),
        step('Be2', 'White develops.', 'f1e2'),
        step('exd5', 'Black opens the e-file.', 'e6d5'),
        step('cxd5', 'White recaptures with the c-pawn.', 'c4d5'),
        step('Bg4', 'Black pins the f3 knight that supports e5.', 'c8g4 g4f3:r', 'e5', {
          details:
            'The pin weakens White’s control of e5 and prepares …Bxf3, removing a key defender.',
          badge: 'key-idea',
        }),
        step('O-O', 'White castles.', 'e1g1'),
        step(
          'Nbd7',
          'Black develops, preparing …Re8 and …Bxf3 to fight for e5.',
          'b8d7 f8e8:b',
          'e5',
          {
            details:
              'The knight heads to e5 or supports …Re8; Black plans to fight for the e5 square.',
          },
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'kid-mar-del-plata-1',
      lineId: 'mar-del-plata',
      ply: 12,
      prompt: 'Why does Black play 6…e5?',
      correctAnswer: 'To strike at the centre and challenge d4',
      distractors: ['To prepare …f5 immediately', 'To open the g7 bishop', 'To stop White’s Bg5'],
      explanation: 'The thematic King’s Indian break.',
    },
    {
      id: 'kid-mar-del-plata-2',
      lineId: 'mar-del-plata',
      ply: 18,
      prompt: 'Why does Black play 9…Nd7?',
      correctAnswer: 'To clear the f-pawn for …f5',
      distractors: ['To prepare …Nb6', 'To defend the e5 pawn', 'To prepare …c5'],
      explanation: 'The knight steps back so the f-pawn can advance.',
    },
    {
      id: 'kid-mar-del-plata-3',
      lineId: 'mar-del-plata',
      ply: 20,
      prompt: 'Why does Black play 10…f5?',
      correctAnswer: 'To start the kingside attack by hitting e4',
      distractors: ['To defend the e5 pawn', 'To prepare …Kh8', 'To open the long diagonal'],
      explanation: 'The f-pawn is Black’s main lever against White’s centre and king.',
    },
    {
      id: 'kid-mar-del-plata-4',
      lineId: 'mar-del-plata',
      ply: 24,
      prompt: 'Why does Black play 12…f4?',
      correctAnswer: 'To gain kingside space and prepare …g5–g4',
      distractors: [
        'To open the f-file',
        'To win the e3 square for the knight',
        'To defend the e5 pawn',
      ],
      explanation: 'Black locks the kingside and prepares the pawn storm.',
    },
    {
      id: 'kid-samisch-1',
      lineId: 'samisch',
      ply: 12,
      prompt: 'Why does Black play 6…e5 against the Sämisch?',
      correctAnswer: 'To challenge White’s centre directly',
      distractors: ['To prepare …Nh5 at once', 'To open the c8 bishop', 'To stop White’s Nge2'],
      explanation: 'Black fights in the centre before White completes development.',
    },
    {
      id: 'kid-samisch-2',
      lineId: 'samisch',
      ply: 14,
      prompt: 'Why does Black play 7…Nh5?',
      correctAnswer: 'To prepare …f5 and eye the weakened g3 and f4 squares',
      distractors: ['To attack the d5 pawn', 'To prepare …Bh6', 'To defend the e5 pawn'],
      explanation: 'f3 weakened the dark squares, which the knight targets.',
    },
    {
      id: 'kid-samisch-3',
      lineId: 'samisch',
      ply: 16,
      prompt: 'Why does Black play 8…f5?',
      correctAnswer: 'To open the f-file and attack e4',
      distractors: ['To defend the h5 knight', 'To prepare …f4–f3', 'To stop White’s g4'],
      explanation: 'The f-pawn break hits White’s centre.',
    },
    {
      id: 'kid-samisch-4',
      lineId: 'samisch',
      ply: 18,
      prompt: 'What is the idea of 9…Nd7?',
      correctAnswer: 'To develop while keeping …Nf4 or …f4 available',
      distractors: ['To prepare …Nb6', 'To defend the f5 pawn', 'To prepare …c5'],
      explanation: 'Black finishes development and chooses a plan depending on White’s play.',
    },
    {
      id: 'kid-fianchetto-1',
      lineId: 'fianchetto',
      ply: 12,
      prompt: 'Why does Black play 6…Nbd7?',
      correctAnswer: 'To support the …e5 break',
      distractors: ['To prepare …Nb6', 'To protect the c7 pawn', 'To prepare …c5'],
      explanation: 'The knight supports …e5 without blocking the c-pawn.',
    },
    {
      id: 'kid-fianchetto-2',
      lineId: 'fianchetto',
      ply: 14,
      prompt: 'Why does Black play 7…e5?',
      correctAnswer: 'To fight for the centre',
      distractors: ['To prepare …f5', 'To open the c8 bishop', 'To attack the c3 knight'],
      explanation: 'Against the Fianchetto, Black fights in the centre.',
    },
    {
      id: 'kid-fianchetto-3',
      lineId: 'fianchetto',
      ply: 16,
      prompt: 'Why does Black play 8…c6?',
      correctAnswer: 'To prepare …Qb6 and take d5 from White',
      distractors: ['To prepare …b5', 'To defend the d6 pawn', 'To open the c-file'],
      explanation: 'The c6 pawn controls d5 and frees the queen.',
    },
    {
      id: 'kid-fianchetto-4',
      lineId: 'fianchetto',
      ply: 18,
      prompt: 'Why does Black play 9…Qb6?',
      correctAnswer: 'To pressure d4 and b2',
      distractors: ['To prepare …Qxb2', 'To defend the c6 pawn', 'To prepare queenside castling'],
      explanation: 'The queen ties White down to defending d4 and b2.',
    },
    {
      id: 'kid-four-pawns-1',
      lineId: 'four-pawns',
      ply: 12,
      prompt: 'Why does Black play 6…c5?',
      correctAnswer: 'To hit White’s overextended centre immediately',
      distractors: ['To prepare …b5', 'To defend the d6 pawn', 'To open the c-file'],
      explanation: 'Four central pawns can become a target.',
    },
    {
      id: 'kid-four-pawns-2',
      lineId: 'four-pawns',
      ply: 14,
      prompt: 'Why does Black play 7…e6?',
      correctAnswer: 'To undermine d5 and open the e-file',
      distractors: ['To defend the f5 square', 'To prepare …e5', 'To stop White’s f5'],
      explanation: 'Black creates a Benoni structure with active play.',
    },
    {
      id: 'kid-four-pawns-3',
      lineId: 'four-pawns',
      ply: 18,
      prompt: 'Why does Black play 9…Bg4?',
      correctAnswer: 'To pin the f3 knight that supports e5',
      distractors: ['To prepare …Bxe2', 'To defend the d5 square', 'To stop White’s castling'],
      explanation: 'The pin weakens White’s control of e5.',
    },
    {
      id: 'kid-four-pawns-4',
      lineId: 'four-pawns',
      ply: 20,
      prompt: 'Why does Black play 10…Nbd7?',
      correctAnswer: 'To develop and prepare …Re8 to fight for e5',
      distractors: ['To prepare …Nb6', 'To defend the c5 pawn', 'To prepare …f5'],
      explanation: 'Black fights for the e5 square.',
    },
  ],
  modelGame: {
    title: 'Mar del Plata: the knight sacrifice that fails',
    white: 'White',
    black: 'Black',
    year: null,
    event: 'Instructive game composed for Magnum-Chess (not a historical game)',
    result: '0-1',
    summary:
      'A composed game in the Mar del Plata. White tries to break Black’s kingside bind with a knight sacrifice on f4, but Black keeps the extra piece, opens the g-file and uses the g7 bishop and knights against White’s king. Moves after the mistake follow Stockfish’s best play. It is labelled as composed because no historical score could be verified for this course.',
    moves: modelGameMoves(
      '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.O-O Nc6 8.d5 Ne7 9.Ne1 Nd7 10.Nd3 f5 11.Bd2 Nf6 12.f3 f4 13.g4 g5 14.Nxf4 exf4 15.h4 Ng6 16.e5 Nxe5 17.Rf2 h5 18.hxg5 Nh7 19.gxh5 Qxg5+ 20.Kh1 Nf6 21.Qg1 Qxg1+ 22.Rxg1 Nxh5 23.c5 Ng3+ 24.Rxg3 fxg3',
      {
        '6...': ['…e5: the King’s Indian central strike.', 'e7e5 e5d4:r'],
        '9...': ['…Nd7 clears the way for …f5.', 'f6d7 f7f5:b'],
        '12...': ['…f4 grabs kingside space — Black’s attack begins.', 'f5f4', 'f4'],
        '13...': ['…g5, preparing …h5 and …g4.', 'g6g5 g5g4:b'],
        '14.': ['Nxf4? tries to break the bind by force, but costs a piece.', 'd3f4:r'],
        '14...': [
          '…exf4 keeps the extra piece and opens the long diagonal for the g7 bishop.',
          'e5f4 g7c3:b',
        ],
        '16...': ['…Nxe5 returns a pawn but centralises the knight.', 'g6e5'],
        '19...': ['…Qxg5+ — the open g-file points straight at White’s king.', 'd8g5:r'],
        '23...': ['…Ng3+! forks the king and wins material.', 'h5g3:r', 'h1:r'],
        '24...': ['Black has won the exchange on top of the extra piece. White resigned.', 'f4g3'],
      },
    ),
  },
};
