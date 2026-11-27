import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const qgdStart = [
  step('d4', 'White claims the centre with the queen’s pawn.', 'd2d4'),
  step('d5', 'Black takes an equal share of the centre and blocks the d-pawn.', 'd7d5', 'd5'),
  step('c4', 'The Queen’s Gambit: White offers the c-pawn to deflect d5.', 'c2c4 c4d5:r', 'd5:r'),
  step(
    'e6',
    'The Queen’s Gambit Declined: Black supports d5 with a pawn and opens the f8 bishop.',
    'e7e6 e6d5:b',
    'd5',
    {
      details:
        'Black keeps a firm pawn on d5 and opens the f8 bishop. The trade-off is that the c8 bishop is temporarily shut in, which shapes the whole plan.',
    },
  ),
  step('Nc3', 'White adds a third attacker to d5.', 'b1c3 c3d5:r'),
  step('Nf6', 'Black defends d5 a second time with a developing move.', 'g8f6 f6d5:b'),
];

const orthodoxStart = [
  ...qgdStart,
  step('Bg5', 'White pins the f6 knight, which guards d5.', 'c1g5 g5d8:r', 'f6:r'),
  step('Be7', 'Black breaks the pin calmly and prepares to castle.', 'f8e7', 'f6', {
    details:
      'With the bishop on e7 the f6 knight is no longer pinned to the queen, and Black can castle on the next move.',
  }),
  step('e3', 'White opens the f1 bishop and supports d4.', 'e2e3'),
  step('O-O', 'Black castles: king safety first, then the freeing break.', 'e8g8', 'g8'),
  step('Nf3', 'White develops and controls e5.', 'g1f3 f3e5:r'),
];

export const queensGambitDeclined: OpeningCourse = {
  id: 'queens-gambit-declined',
  name: 'Queen’s Gambit Declined',
  side: 'black',
  skillLevel: 'Beginner',
  eco: 'D30–D69',
  tagline: 'Hold d5 with …e6, develop solidly, castle, then free the game with …c5 or …e5.',
  thumbnail: courseThumbnail(['d4', 'd5', 'c4', 'e6']),
  history: {
    origin:
      'The Queen’s Gambit already appears in the Göttingen manuscript of about 1490, but declining it with …e6 only became Black’s standard reply in the late 19th century, when Steinitz and his successors showed that holding d5 was sounder than grabbing the pawn.',
    eraAndMasters:
      'Lasker, Capablanca and Alekhine made it the opening of their era: all but two games of the 1927 Capablanca–Alekhine world title match were Queen’s Gambits. Tartakower, Botvinnik, Spassky, Karpov and Kramnik refined the Orthodox, Lasker, Tartakower and Ragozin systems.',
    modernRole:
      'The QGD remains one of the most trusted defences at elite level, a staple for Carlsen, Caruana and many top players. It is also a model opening for improvers, teaching development, king safety and the classic freeing breaks …c5 and …e5.',
  },
  plan: {
    summary:
      'Black keeps a pawn on d5 with …e6, develops the kingside pieces, castles, and only then frees the position. The light-squared bishop is the problem piece, so Black either trades pieces to relieve the cramp (…Ne4 or …Nd5) or strikes with …c5/…e5 to open lines for it.',
    strategicGoals: [
      'Keep the d5 pawn firmly supported by …e6, …Nf6 and, when needed, …c6.',
      'Develop and castle before opening the position.',
      'Trade a pair of minor pieces with …Ne4 or …Nd5 to ease the space disadvantage.',
      'Free the c8 bishop with the …c5 or …e5 break, or develop it on b7 after …b6.',
    ],
    pawnStructure:
      'Black’s pawns on d5 and e6 face White’s d4 and c4. After cxd5 exd5 Black gets the Carlsbad structure (pawns d5/c6 against d4/e3) with a half-open e-file; after …dxc4 Black aims for …c5 or …e5 to challenge White’s centre.',
    keyIdeas: [
      'Do not rush to take on c4 — …dxc4 is best when White has already spent a tempo on Bd3.',
      'Capablanca’s freeing manoeuvre: …dxc4, …Nd5 and a double piece trade.',
      'Lasker’s idea …h6 and …Ne4 trades the dark-squared bishops.',
      'In the Exchange Variation, re-route the knight …Nbd7–f8–g6/e6 and meet the minority attack calmly.',
    ],
    piecePlacement: [
      'Knight on f6 and bishop on e7 — classical, solid development that defends d5 and prepares castling.',
      'The b8 knight to d7, supporting …c5 or …e5; in the Exchange it travels …Nf8–g6 or e6.',
      'The c8 bishop is freed by …e5/…c5, fianchettoed with …b6 and …Bb7, or developed on f5/g4 in Carlsbad lines.',
      'Queen on e7 or c7 after the dark-squared bishops are traded; rooks on d8, e8 or c8.',
    ],
    opponentCounterplay: [
      'The minority attack (b4–b5) against c6 in the Exchange Variation.',
      'Pressure on the c-file with Rc1 while Black is cramped.',
      'The pin Bg5 against the f6 knight, adding pressure on d5.',
      'Central expansion with f3 and e4 when White castles long or keeps the king in the centre.',
    ],
    commonMistakes: [
      'Taking on c4 too early, giving White the centre without gaining time.',
      'Forgetting to free the c8 bishop, leaving it a spectator for the whole game.',
      'Playing …c5 before development is complete and getting an isolated pawn without activity.',
      'Meeting the minority attack passively and letting White create a weak c6 pawn.',
    ],
  },
  lines: [
    {
      id: 'orthodox-capablanca',
      name: 'Orthodox: Capablanca’s freeing manoeuvre',
      summary:
        'Black meets the classical Bg5 setup with …Nbd7, …c6, …dxc4 and …Nd5 to free the game.',
      moves: [
        ...orthodoxStart,
        step('Nbd7', 'Black supports …c5 or …e5 and keeps the c-pawn free.', 'b8d7 d7e5:b'),
        step('Rc1', 'White puts the rook on the c-file before it opens.', 'a1c1 c1c7:r'),
        step('c6', 'Black reinforces d5 and blunts the c-file.', 'c7c6', 'c6 d5', {
          details:
            '…c6 gives d5 extra support and closes the c-file White just occupied. It also prepares the …dxc4 and …Nd5 manoeuvre.',
          whyNot:
            '7…c5 opens the centre while Black’s queenside is still undeveloped and can leave Black with an isolated pawn under pressure.',
        }),
        step('Bd3', 'White develops toward h7.', 'f1d3 d3h7:r'),
        step(
          'dxc4',
          'Now that White has spent a tempo on Bd3, Black takes on c4 to gain a tempo back.',
          'd5c4',
          undefined,
          {
            details:
              'Black waited for the bishop to move before capturing on c4, so White must spend a second tempo recapturing. This is the famous fight for the tempo in the Orthodox.',
            badge: 'turning-point',
          },
        ),
        step('Bxc4', 'White recaptures with the bishop.', 'd3c4'),
        step(
          'Nd5',
          'Capablanca’s freeing manoeuvre: Black offers trades to relieve the cramp.',
          'f6d5 d5c3:r e7g5:r',
          undefined,
          {
            details:
              'Every trade eases Black’s lack of space. After the bishops and knights come off, Black’s remaining pieces have enough room and …e5 becomes possible.',
            whyNot:
              '9…b5 grabs space but loosens c6 and the light squares badly while Black is behind in development.',
            badge: 'key-idea',
          },
        ),
        step('Bxe7', 'White trades the dark-squared bishops.', 'g5e7'),
        step('Qxe7', 'Black recaptures, centralising the queen.', 'd8e7'),
        step('O-O', 'White castles.', 'e1g1'),
        step('Nxc3', 'A second trade: each exchange makes Black’s position easier.', 'd5c3'),
        step('Rxc3', 'White recaptures with the rook.', 'c1c3'),
        step(
          'e5',
          'The freeing break: the c8 bishop is finally open and Black has equalised.',
          'e6e5',
          'e5',
          {
            details:
              'With pieces traded and the centre opened, the c8 bishop finally develops toward g4 or f5. Black has solved the main problem of the opening.',
            badge: 'pawn-break',
          },
        ),
      ],
    },
    {
      id: 'lasker-defence',
      name: 'Lasker Defence',
      summary: 'Black kicks the bishop with …h6 and trades it with …Ne4 to simplify.',
      moves: [
        ...orthodoxStart,
        step('h6', 'Black asks the bishop to decide.', 'h7h6 h6g5:r', 'g5', {
          details:
            '…h6 forces White to choose: Bxf6 gives Black the bishop pair, while Bh4 allows Lasker’s …Ne4 trade.',
        }),
        step('Bh4', 'White keeps the pin.', 'g5h4'),
        step(
          'Ne4',
          'Lasker’s idea: the knight jumps forward to force the trade of the dark-squared bishops.',
          'f6e4 e7h4:r',
          'e4',
          {
            details:
              'Since the h4 bishop is attacked by the e7 bishop once the f6 knight moves, White must trade the dark-squared bishops. Trades relieve Black’s cramp.',
            whyNot:
              '7…b6 is a useful developing move in its own right, but it leaves the pin in place. With …Ne4, Black challenges the h4 bishop immediately.',
            badge: 'key-idea',
          },
        ),
        step('Bxe7', 'White trades bishops.', 'h4e7'),
        step('Qxe7', 'Black recaptures, again with the queen.', 'd8e7'),
        step('cxd5', 'White releases the central tension.', 'c4d5'),
        step('Nxc3', 'Black trades knights first.', 'e4c3'),
        step('bxc3', 'White recaptures toward the centre.', 'b2c3'),
        step(
          'exd5',
          'Black recaptures and opens the c8 bishop’s diagonal.',
          'e6d5 c8g4:b',
          undefined,
          {
            details:
              'Recapturing toward the centre keeps a pawn on d5 and opens the c8–h3 diagonal, so the problem bishop is free.',
          },
        ),
        step('Qb3', 'White eyes b7 and d5.', 'd1b3 b3b7:r'),
        step('Rd8', 'The rook protects d5 indirectly and prepares …c5.', 'f8d8', 'd5', {
          details:
            'The rook supports the d-pawn and prepares the …dxc4 opening of the d-file, where White’s isolated d4 pawn will become the target.',
          badge: 'critical-defense',
        }),
        step('c4', 'White challenges d5.', 'c3c4'),
        step('dxc4', 'Black takes, opening the d-file for the rook.', 'd5c4 d8d4:b'),
        step('Bxc4', 'White recaptures; d4 is now isolated.', 'f1c4', 'd4:r'),
        step(
          'Nc6',
          'Black develops with pressure on the isolated d4 pawn — a fully equal game.',
          'b8c6 c6d4:r',
          'd4:r',
          {
            details:
              'White has an isolated d-pawn and Black’s pieces are actively placed against it. The game is level and Black has a clear plan.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'tartakower',
      name: 'Tartakower Defence',
      summary: 'Black fianchettoes the problem bishop with …b6 and …Bb7.',
      moves: [
        ...orthodoxStart,
        step('h6', 'Black first asks the bishop to commit.', 'h7h6'),
        step('Bh4', 'White keeps the pin.', 'g5h4'),
        step(
          'b6',
          'The Tartakower: the light-squared bishop will develop on b7 instead of staying blocked.',
          'b7b6 c8b7:b',
          undefined,
          {
            details:
              'Instead of fighting to free the bishop through …e5, Black develops it on the long diagonal where it supports a later …c5.',
            whyNot:
              '7…Nbd7 is the Orthodox, more solid but more passive; …b6 solves the bishop problem directly.',
            badge: 'key-idea',
          },
        ),
        step('Be2', 'White develops modestly.', 'f1e2'),
        step('Bb7', 'The bishop takes the long diagonal.', 'c8b7 b7e4:b', 'e4'),
        step('Bxf6', 'White gives up the bishop pair to damage Black’s centre control.', 'h4f6'),
        step(
          'Bxf6',
          'Black recaptures with the bishop and gets the bishop pair.',
          'e7f6',
          undefined,
          {
            details:
              'Black has the two bishops and no pawn weaknesses. The f6 bishop eyes d4 and the long diagonal toward b2.',
            badge: 'turning-point',
          },
        ),
        step('cxd5', 'White fixes the structure.', 'c4d5'),
        step('exd5', 'Black recaptures; the b7 bishop will support …c5 later.', 'e6d5', 'd5'),
        step('O-O', 'White castles.', 'e1g1'),
        step('Qe7', 'Black connects the rooks.', 'd8e7'),
        step('Qb3', 'White presses on d5.', 'd1b3 b3d5:r'),
        step(
          'Rd8',
          'Black guards d5 and prepares …c5 to activate the bishops.',
          'f8d8 c7c5:b',
          'd5',
          {
            details:
              'With d5 secure, …c5 opens lines for both bishops. Hanging pawns on c5 and d5 are typical and give Black active play.',
            badge: 'critical-defense',
          },
        ),
      ],
    },
    {
      id: 'exchange-carlsbad',
      name: 'Exchange Variation: Carlsbad structure',
      summary: 'Black re-routes the knight to g6 and meets the minority attack with …a6.',
      moves: [
        ...qgdStart,
        step('cxd5', 'White fixes the pawn structure.', 'c4d5'),
        step(
          'exd5',
          'Black recaptures toward the centre — the Carlsbad structure, with a half-open e-file.',
          'e6d5 e8e1:b',
          'd5',
          {
            details:
              'The Carlsbad pawn structure gives Black a half-open e-file and a free c8 bishop. White usually responds with the minority attack on the queenside.',
          },
        ),
        step('Bg5', 'White pins the knight.', 'c1g5 g5d8:r'),
        step('c6', 'Black supports d5 and frees the queen.', 'c7c6', 'd5', {
          details:
            '…c6 secures d5 and gives the queen a path to a5 or b6. It is also the pawn White’s minority attack will later target.',
          whyNot:
            '5…Be7 develops sooner, but leaves d5 without pawn support for another turn. Playing …c6 now makes the centre harder to dislodge.',
          badge: 'critical-defense',
        }),
        step('Qc2', 'White stops …Bf5 and eyes h7.', 'd1c2 c2h7:r', 'f5'),
        step('Be7', 'Black breaks the pin.', 'f8e7'),
        step('e3', 'White opens the f1 bishop.', 'e2e3'),
        step('Nbd7', 'Black develops toward f8.', 'b8d7 d7f8:b'),
        step('Bd3', 'White develops on the b1–h7 diagonal.', 'f1d3'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Nge2', 'White keeps f3 open for a possible f3/e4 plan.', 'g1e2'),
        step(
          'Re8',
          'The rook uses the half-open e-file and frees f8 for the knight.',
          'f8e8',
          'e3',
        ),
        step('O-O', 'White castles.', 'e1g1'),
        step('Nf8', 'The knight starts its manoeuvre to g6, guarding h7.', 'd7f8 f8g6:b', 'h7', {
          details:
            'In the Carlsbad structure the d7 knight is best re-routed to g6 or e6. From g6 it defends the kingside and eyes e5, f4 and h4.',
          badge: 'key-idea',
        }),
        step('Rab1', 'White prepares the minority attack with b4–b5.', 'a1b1 b2b4:r'),
        step('Ng6', 'The knight arrives on g6, covering the kingside.', 'f8g6', 'h4 e5'),
        step('b4', 'White launches the minority attack.', 'b2b4 b4b5:r', 'c6:r', {
          details:
            'White pushes the b-pawn to b5 to exchange it for the c6 pawn, leaving Black with a weak backward c-pawn or an isolated d5 pawn.',
          badge: 'pawn-break',
        }),
        step('a6', 'Black slows b4–b5 so that c6 is not weakened quickly.', 'a7a6', 'b5', {
          details:
            'After …a6, b5 needs a4 first, which gives Black time. If b5 comes anyway, Black can meet it with …axb5 or …cxb5 and avoid a weak c6 pawn.',
          badge: 'critical-defense',
        }),
      ],
    },
  ],
  quiz: [
    {
      id: 'qgd-orthodox-capablanca-1',
      lineId: 'orthodox-capablanca',
      ply: 14,
      prompt: 'Why does Black play 7…c6?',
      correctAnswer: 'To reinforce d5 and blunt White’s rook on the c-file',
      distractors: [
        'To prepare …c5 next move',
        'To open the d8–a5 diagonal for a queen attack',
        'To prepare …b5 and …Bb7',
      ],
      explanation: '…c6 secures d5 and closes the c-file before White can use it.',
    },
    {
      id: 'qgd-orthodox-capablanca-2',
      lineId: 'orthodox-capablanca',
      ply: 16,
      prompt: 'Why does Black capture 8…dxc4 only now?',
      correctAnswer: 'White has spent a tempo on Bd3 and must use another to recapture',
      distractors: [
        'To win the c4 pawn for good',
        'To open the d-file for the queen',
        'To prevent White from castling',
      ],
      explanation: 'Black wins the fight for the tempo by waiting for Bd3.',
    },
    {
      id: 'qgd-orthodox-capablanca-3',
      lineId: 'orthodox-capablanca',
      ply: 18,
      prompt: 'What is the idea of 9…Nd5?',
      correctAnswer: 'To trade pieces and relieve Black’s cramped position',
      distractors: [
        'To attack the c4 bishop',
        'To prepare …Nb4 and …Nxa2',
        'To defend the e7 bishop',
      ],
      explanation: 'Capablanca’s freeing manoeuvre: each trade gives Black more room.',
    },
    {
      id: 'qgd-orthodox-capablanca-4',
      lineId: 'orthodox-capablanca',
      ply: 24,
      prompt: 'Why does Black play 12…e5?',
      correctAnswer: 'To free the c8 bishop and challenge the centre',
      distractors: [
        'To attack the c3 rook',
        'To prepare a kingside pawn storm',
        'To win the d4 pawn immediately',
      ],
      explanation: 'The thematic freeing break: the bishop finally gets an open diagonal.',
    },
    {
      id: 'qgd-lasker-defence-1',
      lineId: 'lasker-defence',
      ply: 12,
      prompt: 'Why does Black play 6…h6?',
      correctAnswer: 'To force the g5 bishop to decide between Bxf6 and Bh4',
      distractors: [
        'To prepare …g5 and a kingside attack',
        'To give the king an escape square',
        'To stop White’s knight from going to g5',
      ],
      explanation: 'Either choice suits Black: the bishop pair or Lasker’s …Ne4.',
    },
    {
      id: 'qgd-lasker-defence-2',
      lineId: 'lasker-defence',
      ply: 14,
      prompt: 'Why does Black play 7…Ne4?',
      correctAnswer: 'To force a trade of the dark-squared bishops',
      distractors: [
        'To attack the c3 knight and win a pawn',
        'To prepare …f5 and a Stonewall',
        'To open the e-file',
      ],
      explanation: 'With the knight off f6, the e7 bishop attacks h4 and the bishops come off.',
    },
    {
      id: 'qgd-lasker-defence-3',
      lineId: 'lasker-defence',
      ply: 22,
      prompt: 'Why does Black play 11…Rd8?',
      correctAnswer: 'To protect d5 and prepare the opening of the d-file',
      distractors: ['To prepare …Rd6–h6', 'To defend the b7 pawn', 'To allow the king to go to f8'],
      explanation: 'The rook supports d5 and will pressure d4 after …dxc4.',
    },
    {
      id: 'qgd-lasker-defence-4',
      lineId: 'lasker-defence',
      ply: 26,
      prompt: 'Why does Black play 13…Nc6?',
      correctAnswer: 'To develop and attack the isolated d4 pawn',
      distractors: [
        'To prepare …Na5 trapping the queen',
        'To defend the b7 pawn',
        'To prepare …e5',
      ],
      explanation: 'White’s d4 pawn is isolated, and Black piles up against it.',
    },
    {
      id: 'qgd-tartakower-1',
      lineId: 'tartakower',
      ply: 14,
      prompt: 'What is the idea of 7…b6?',
      correctAnswer: 'To develop the light-squared bishop on the long diagonal',
      distractors: ['To prepare …c5 immediately', 'To stop White’s Bb5', 'To prepare …a5–a4'],
      explanation: 'The Tartakower solves the problem bishop by fianchettoing it on b7.',
    },
    {
      id: 'qgd-tartakower-2',
      lineId: 'tartakower',
      ply: 16,
      prompt: 'Why does Black play 8…Bb7?',
      correctAnswer: 'To aim the bishop at the e4 square and the long diagonal',
      distractors: [
        'To defend the a8 rook',
        'To prepare …Ba6 next move',
        'To stop White’s queen from reaching b3',
      ],
      explanation: 'From b7 the bishop controls e4 and supports …c5 later.',
    },
    {
      id: 'qgd-tartakower-3',
      lineId: 'tartakower',
      ply: 18,
      prompt: 'Why does Black recapture 9…Bxf6?',
      correctAnswer: 'To keep the bishop pair and a healthy pawn structure',
      distractors: [
        'To open the g-file for an attack',
        'To defend the d5 pawn directly',
        'To prepare …Bg5',
      ],
      explanation: 'Black now has two bishops and no weaknesses.',
    },
    {
      id: 'qgd-tartakower-4',
      lineId: 'tartakower',
      ply: 24,
      prompt: 'Why does Black play 12…Rd8?',
      correctAnswer: 'To guard d5 and prepare …c5',
      distractors: [
        'To prepare …Rd6 and a rook lift',
        'To defend the f8 square',
        'To pin White’s d-pawn',
      ],
      explanation: 'With d5 secure, …c5 opens lines for both bishops.',
    },
    {
      id: 'qgd-exchange-carlsbad-1',
      lineId: 'exchange-carlsbad',
      ply: 10,
      prompt: 'Why does Black play 5…c6?',
      correctAnswer: 'To support d5 and give the queen access to the queenside',
      distractors: [
        'To prepare …c5 next move',
        'To stop White’s knight reaching b5',
        'To prepare …b5',
      ],
      explanation: 'A solid support of d5 in the Carlsbad structure.',
    },
    {
      id: 'qgd-exchange-carlsbad-2',
      lineId: 'exchange-carlsbad',
      ply: 18,
      prompt: 'Why does Black play 9…Re8?',
      correctAnswer: 'To use the half-open e-file and free f8 for the knight',
      distractors: [
        'To defend the e7 bishop from Qe2',
        'To prepare …e5',
        'To prepare …Bf8 and …g6',
      ],
      explanation: 'The rook is active and f8 becomes available for …Nf8.',
    },
    {
      id: 'qgd-exchange-carlsbad-3',
      lineId: 'exchange-carlsbad',
      ply: 20,
      prompt: 'Why does Black play 10…Nf8?',
      correctAnswer: 'To re-route the knight to g6 or e6 where it guards the kingside',
      distractors: ['To prepare …Ne6–c7', 'To protect the d5 pawn', 'To free the queen for …Qd6'],
      explanation: 'The d7 knight has no future there; from g6 it guards h7 and eyes e5.',
    },
    {
      id: 'qgd-exchange-carlsbad-4',
      lineId: 'exchange-carlsbad',
      ply: 24,
      prompt: 'Why does Black play 12…a6?',
      correctAnswer: 'To slow the minority attack so that c6 is not weakened quickly',
      distractors: [
        'To prepare …b5 at once',
        'To stop White’s queen reaching a4',
        'To give the rook the a7 square',
      ],
      explanation: 'After …a6, White needs a4 before b5, which gives Black time.',
    },
  ],
  modelGame: {
    title: 'Rubinstein’s “Immortal” rook sacrifices',
    white: 'Georg Rotlewi',
    black: 'Akiba Rubinstein',
    year: 1907,
    event: 'Łódź',
    result: '0-1',
    summary:
      'A Queen’s Gambit Declined reached by transposition. Black develops patiently, frees the game with …dxc4 and …b5, aims both bishops at White’s king, and finishes with one of the most famous combinations ever played: …Rxc3, …Rd2 and …Rh3.',
    moves: modelGameMoves(
      '1.d4 d5 2.Nf3 e6 3.e3 c5 4.c4 Nc6 5.Nc3 Nf6 6.dxc5 Bxc5 7.a3 a6 8.b4 Bd6 9.Bb2 O-O 10.Qd2 Qe7 11.Bd3 dxc4 12.Bxc4 b5 13.Bd3 Rd8 14.Qe2 Bb7 15.O-O Ne5 16.Nxe5 Bxe5 17.f4 Bc7 18.e4 Rac8 19.e5 Bb6+ 20.Kh1 Ng4 21.Be4 Qh4 22.g3 Rxc3 23.gxh4 Rd2 24.Qxd2 Bxe4+ 25.Qg2 Rh3',
      {
        '2...': ['The …e6 / …d5 setup of the Queen’s Gambit Declined.', 'e7e6', 'd5'],
        '11...': ['…dxc4 only after White has moved the f1 bishop — Black gains a tempo.', 'd5c4'],
        '12...': ['…b5 gains queenside space and prepares …Bb7.', 'b7b5 c8b7:b'],
        '14...': [
          'The b7 bishop now rakes the long diagonal toward White’s king.',
          'b7g2:r',
          'g2:r',
        ],
        '19...': ['…Bb6+ — both bishops aim at White’s king.', 'c7b6 b6g1:r b7h1:r'],
        '20...': ['…Ng4 threatens …Qh4 and mate on h2.', 'f6g4 g4h2:r', 'h2:r'],
        '22...': ['…Rxc3!! deflects the defenders; the queen on h4 is offered.', 'c8c3:r', 'c3:r'],
        '23...': ['…Rd2!! — a second rook offer, decoying the white queen.', 'd8d2:r'],
        '25...': ['…Rh3! White cannot stop …Rxh2 mate; White resigned.', 'c3h3:r h3h2:r', 'h2:r'],
      },
    ),
  },
};
