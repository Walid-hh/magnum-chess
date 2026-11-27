import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

export const londonSystem: OpeningCourse = {
  id: 'london-system',
  name: 'London System',
  side: 'white',
  skillLevel: 'Beginner',
  eco: 'D02 / A46',
  tagline: 'One reliable setup: d4, Bf4, e3, c3, Nd2, Ngf3 and Bd3 against almost anything.',
  thumbnail: courseThumbnail(['d4', 'd5', 'Bf4']),
  history: {
    origin:
      'The early Bf4 setup was played in the 1880s by James Mason, and the name stuck after the great London 1922 tournament, where the system appeared in several games as a sound way to avoid the main Queen’s Gambit theory.',
    eraAndMasters:
      'For most of the 20th century it was seen as solid but harmless, a quiet choice for club players. A few specialists such as Vlastimil Jansa and later Gata Kamsky kept refining it, showing that the simple pyramid hides real attacking ideas.',
    modernRole:
      'In the 2010s Magnus Carlsen and many elite players adopted it, often with an immediate 2.Bf4 (the “Accelerated London”). It is now one of the most popular openings online and at club level thanks to its low theory load and clear, repeatable plans.',
  },
  plan: {
    summary:
      'White builds the same solid pyramid (d4–e3–c3) behind an active dark-squared bishop on f4, develops the knights to d2 and f3 and the bishop to d3, castles, and then attacks the kingside with Ne5, f4, Qf3 or a timely h4.',
    strategicGoals: [
      'Get the c1 bishop outside the pawn chain to f4 before playing e3.',
      'Complete the setup: e3, c3, Nd2, Ngf3, Bd3, O-O.',
      'Use the e5 outpost for a knight, often backed by f4 (a “Stonewall” grip).',
      'Aim the d3 bishop and the queen at h7 for kingside attacks.',
    ],
    pawnStructure:
      'A d4–e3–c3 triangle that is hard to break. Against …c5 White keeps c3 to meet …cxd4 with exd4, opening the e-file for the rooks.',
    keyIdeas: [
      'Bg3 (or h3) keeps the bishop when Black offers …Bd6 or …Nh5.',
      'If Black attacks b2 with …Qb6, answer with Qb3 or Qc1 rather than grabbing material.',
      'Ne5 + f4 locks in a kingside space advantage.',
      'The Bxh7+ sacrifice appears whenever Black castles short without a knight on f6.',
    ],
    piecePlacement: [
      'Dark-squared bishop on f4, dropping to g3 or h2 when …Bd6 or …Nh5 challenges it.',
      'Light-squared bishop on d3 aiming at h7 (on e2 against King’s Indian setups).',
      'Knights on d2 and f3, with the f3 knight jumping to e5 at the right moment.',
      'Queen on e2, c2 or f3; rooks on e1 and d1 (or f1 behind an f4 push).',
    ],
    opponentCounterplay: [
      '…c5 and …Qb6 to hit d4 and the b2 pawn left undefended by the bishop.',
      '…Bd6 offering to trade off White’s best minor piece.',
      '…Nh5 to hunt the f4 bishop and win the bishop pair.',
      '…e5 in King’s Indian setups to undermine the centre.',
      'Queenside expansion with …c4, …b5–b4 when White plays too slowly.',
    ],
    commonMistakes: [
      'Playing e3 before Bf4, locking the dark-squared bishop inside the pawn chain.',
      'Ignoring an early …Qb6 and simply losing the b2 pawn.',
      'Trading on d6 automatically, giving Black easy development and a good bishop.',
      'Launching Ne5 and f4 before castling, leaving e3 and the e-file weak.',
    ],
  },
  lines: [
    {
      id: 'classical-d5-c5',
      name: 'Classical: …d5 and …c5',
      summary: 'Black plays symmetrically in the centre; White completes the setup and grabs e5.',
      moves: [
        step('d4', 'Claims the centre and frees the c1 bishop.', 'd2d4 c1f4:b'),
        step('d5', 'Black takes an equal share of the centre.', 'd7d5'),
        step(
          'Bf4',
          'The signature move: the bishop develops before e3 locks it in.',
          'c1f4 f4b8',
          'f4',
          {
            details:
              'In the Queen’s Gambit Declined White’s dark-squared bishop often struggles; in the London it comes out first, controls e5 and only then does e3 close the pawn chain.',
            whyNot: '2.e3 first would bury the c1 bishop behind its own pawns.',
            badge: 'key-idea',
          },
        ),
        step('Nf6', 'Natural development.', 'g8f6'),
        step('e3', 'Supports d4 and opens the f1 bishop.', 'e2e3 f1d3:b'),
        step(
          'c5',
          'Black challenges d4, the usual plan against the London.',
          'c7c5 c5d4:r',
          undefined,
          {
            details:
              'This is Black’s most principled try: it attacks White’s centre before the setup is finished and opens the c-file and the a5–e1 diagonal for Black’s queen.',
            badge: 'pawn-break',
          },
        ),
        step('c3', 'Bolsters d4 so a capture can be met by exd4.', 'c2c3', 'd4:b', {
          details:
            'After …cxd4 exd4 White keeps a pawn on d4, gains the half-open e-file and frees e3 for the bishop’s retreat if needed.',
        }),
        step('Nc6', 'Black adds a second attacker on d4.', 'b8c6 c6d4:r'),
        step('Nd2', 'Develops while keeping the option of Ngf3 and covering e4.', 'b1d2 d2e4'),
        step('e6', 'Black opens the f8 bishop.', 'e7e6'),
        step(
          'Ngf3',
          'Completes knight development; d4 is now defended three times.',
          'g1f3',
          'd4:b',
        ),
        step('Bd6', 'Black offers to trade off White’s best bishop.', 'f8d6 d6f4:r'),
        step(
          'Bg3',
          'Declines the trade: if …Bxg3 then hxg3 opens the h-file for White’s rook.',
          'f4g3 h1h7:b',
          undefined,
          {
            details:
              'The London bishop is White’s pride; keeping it means Black must decide whether to trade, and if Black does, hxg3 gives White a half-open h-file toward the black king.',
            whyNot:
              'Bxd6 Qxd6 helps Black develop the queen with tempo and gives up White’s most active minor piece.',
            badge: 'key-idea',
          },
        ),
        step('O-O', 'Black castles.', 'e8g8'),
        step(
          'Bd3',
          'Points the bishop at h7, the classic London attacking diagonal.',
          'f1d3 d3h7:r',
          'h7:r',
        ),
        step('b6', 'Black prepares …Bb7 to fight for e4.', 'b7b6'),
        step('Ne5', 'Plants the knight on the e5 outpost.', 'f3e5', 'e5', {
          details:
            'From e5 the knight eyes f7, d7 and c6, and it cannot be challenged by a pawn easily because …f6 would weaken e6 and the king.',
          badge: 'turning-point',
        }),
        step('Bb7', 'Black develops the last minor piece.', 'c8b7'),
        step(
          'f4',
          'The Stonewall grip: the knight on e5 is rock solid and f5 is the next lever.',
          'f2f4 f4f5:b',
          'e5:b',
        ),
      ],
    },
    {
      id: 'kings-indian-setup',
      name: 'Against the King’s Indian setup',
      summary: 'Black fianchettoes; White keeps the solid shell and prepares to meet …c5 and …e5.',
      moves: [
        step('d4', 'Claims the centre.', 'd2d4'),
        step('Nf6', 'Flexible: Black keeps …d5, …g6 and …e6 setups open.', 'g8f6'),
        step('Bf4', 'The London bishop comes out immediately.', 'c1f4'),
        step(
          'g6',
          'Black chooses a fianchetto, aiming the bishop at d4 from g7.',
          'g7g6',
          undefined,
          {
            details:
              'Against a fianchetto the g7 bishop will press on d4 and b2, so White keeps the centre compact and avoids opening the long diagonal.',
          },
        ),
        step('e3', 'Opens the f1 bishop and supports d4.', 'e2e3'),
        step('Bg7', 'The bishop eyes the long diagonal toward d4 and b2.', 'f8g7 g7b2:r'),
        step('Nf3', 'Develops and covers e5 against a quick …e5.', 'g1f3 f3e5'),
        step('O-O', 'Black castles.', 'e8g8'),
        step(
          'Be2',
          'Against the King’s Indian the bishop is safer on e2 than d3 (no …e5 fork ideas).',
          'f1e2',
          undefined,
          {
            details:
              'With …d6 and …e5 coming, a bishop on d3 could be hit by a pawn fork with …e5–e4. On e2 it is safe and supports a later c4 or h3.',
            whyNot:
              'Bd3 is natural, but here it walks into …e5–e4 tempo gains and has no target on h7 behind the g6 pawn.',
            badge: 'key-idea',
          },
        ),
        step('d6', 'Black prepares …e5 or …c5.', 'd7d6'),
        step(
          'h3',
          'Gives the f4 bishop an h2 retreat and stops …Nh5 or …Bg4 hassle.',
          'h2h3',
          'h2',
          {
            details:
              'Against a fianchetto, Black’s typical ideas are …Nh5 to grab the bishop and …Bg4 to pin the f3 knight. h3 deals with both before they happen.',
            badge: 'critical-defense',
          },
        ),
        step('c5', 'Black hits the d4 pawn.', 'c7c5 c5d4:r', undefined, {
          details:
            'With White’s bishop already outside the pawn chain, …c5 attacks its base on d4. If White reinforces with c3, …Nc6 adds a second attacker and Black can choose when to exchange.',
          badge: 'pawn-break',
        }),
        step('c3', 'Keeps the pyramid intact.', 'c2c3', 'd4:b'),
        step('Nc6', 'Increases pressure on d4.', 'b8c6'),
        step('O-O', 'White castles; the setup is complete.', 'e1g1'),
        step('b6', 'Black prepares …Bb7.', 'b7b6'),
        step('Nbd2', 'The last minor piece develops, covering e4 and c4.', 'b1d2'),
        step('Bb7', 'Black’s bishops now both aim at White’s centre.', 'c8b7'),
        step(
          'a4',
          'Gains queenside space and prepares a4–a5 to unsettle the b6 pawn.',
          'a2a4 a4a5',
          'b6:r',
          {
            details:
              'With the centre stable, White looks for play on the wing: a5 can open the a-file for the a1 rook against Black’s queenside.',
          },
        ),
      ],
    },
    {
      id: 'early-qb6',
      name: 'Early …Qb6 attacking b2',
      summary:
        'The most common try to punish the early Bf4: the b2 pawn is left without the bishop.',
      moves: [
        step('d4', 'Claims the centre.', 'd2d4'),
        step('d5', 'Black mirrors.', 'd7d5'),
        step('Bf4', 'Out comes the bishop — but b2 is now undefended.', 'c1f4', 'b2:r', {
          details:
            'Every opening move has a cost: with the c1 bishop gone, b2 is protected by nothing, which Black will try to exploit.',
        }),
        step('c5', 'Black immediately challenges d4.', 'c7c5'),
        step('e3', 'Supports d4.', 'e2e3'),
        step('Nc6', 'More pressure on d4.', 'b8c6'),
        step('c3', 'Keeps the centre solid.', 'c2c3'),
        step(
          'Qb6',
          'The queen attacks b2, which the f4 bishop no longer guards.',
          'd8b6 b6b2:r',
          'b2:r',
          {
            details:
              'The queen also pressures d4 along the b6–g1 diagonal. If White ignores it, …Qxb2 wins a pawn and threatens to trap the a1 rook.',
            badge: 'typical-trap',
          },
        ),
        step(
          'Qb3',
          'Covers b2 and offers a queen trade that would damage Black’s structure.',
          'd1b3 b3b6:r',
          'b2:b',
          {
            details:
              'If Black trades with …Qxb3, axb3 gives White a half-open a-file and extra control of c4. Black usually avoids that with …c4.',
            whyNot:
              'Nd2? or Nf3? ignores the threat: …Qxb2 wins a pawn and the queen gets active on the queenside.',
            badge: 'critical-defense',
          },
        ),
        step('c4', 'Black gains queenside space with tempo on the queen.', 'c5c4 c4b3:r'),
        step('Qc2', 'The queen steps aside, still guarding b2 along the rank.', 'b3c2 c2b2:b'),
        step('Bf5', 'Black develops with another tempo on the queen.', 'c8f5 f5c2:r'),
        step(
          'Qc1',
          'The queen finds a quiet square that keeps b2 defended.',
          'c2c1 c1b2:b',
          undefined,
          {
            details:
              'Retreating to c1 looks passive, but it guards b2 and leaves Black’s c4 pawn as a target for b3 or e4 later.',
            badge: 'key-idea',
          },
        ),
        step('e6', 'Black opens the f8 bishop.', 'e7e6'),
        step('Nd2', 'Prepares to challenge the c4 pawn with b3 or e4 later.', 'b1d2 d2c4'),
        step('Nf6', 'Black develops.', 'g8f6'),
        step('Ngf3', 'Completes development; the structure is intact.', 'g1f3'),
        step('Be7', 'Black prepares to castle.', 'f8e7'),
        step(
          'Be2',
          'White castles next; b3 or e4 will challenge Black’s queenside space.',
          'f1e2 b2b3:b e3e4:b',
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'london-system-classical-1',
      lineId: 'classical-d5-c5',
      ply: 3,
      prompt: 'Why does White play Bf4 so early?',
      correctAnswer: 'To develop the dark-squared bishop before e3 locks it inside the pawn chain.',
      distractors: [
        'To attack the b8 knight and stop it from developing.',
        'To prepare an immediate Bxc7 winning a pawn.',
        'To defend the b2 pawn against …Qb6.',
      ],
      explanation:
        'The London’s defining idea: the c1 bishop gets outside the d4–e3 chain first, controlling e5.',
    },
    {
      id: 'london-system-classical-2',
      lineId: 'classical-d5-c5',
      ply: 7,
      prompt: 'What is the main purpose of c3 here?',
      correctAnswer: 'To bolster d4 so that …cxd4 can be met by exd4, keeping a centre pawn.',
      distractors: [
        'To prepare c4 and transpose into a Queen’s Gambit.',
        'To open the a4–e8 diagonal for a queen check on a4.',
        'To stop …Nc6 by controlling the b4 square.',
      ],
      explanation:
        'c3 completes the d4–e3–c3 pyramid; after …cxd4 exd4 White keeps d4 and gains the half-open e-file.',
    },
    {
      id: 'london-system-classical-3',
      lineId: 'classical-d5-c5',
      ply: 13,
      prompt: 'Why does White answer …Bd6 with Bg3?',
      correctAnswer:
        'To keep the London bishop; if …Bxg3 then hxg3 opens the h-file for White’s rook.',
      distractors: [
        'To prepare Bh4 pinning the f6 knight.',
        'To defend the e5 square against …Ne4.',
        'To avoid …Bxh2 winning a pawn.',
      ],
      explanation:
        'Bxd6 would help Black develop; Bg3 keeps White’s best minor piece and turns any trade into an h-file for White.',
    },
    {
      id: 'london-system-classical-4',
      lineId: 'classical-d5-c5',
      ply: 17,
      prompt: 'Why is Ne5 a key moment in this line?',
      correctAnswer:
        'The knight takes the e5 outpost, and f4 next will lock it in as a Stonewall grip.',
      distractors: [
        'It wins the c6 knight with Nxc6.',
        'It threatens an immediate Nxf7 sacrifice.',
        'It clears f3 so the queen can go to f3 and h5.',
      ],
      explanation:
        'Ne5 backed by f4 gives White a lasting kingside space advantage and a strong attacking piece.',
    },
    {
      id: 'london-system-kid-1',
      lineId: 'kings-indian-setup',
      ply: 9,
      prompt: 'Why does White put the bishop on e2 rather than d3 here?',
      correctAnswer:
        'Against a King’s Indian setup, e2 avoids …e5–e4 tempo gains and h7 is shielded by g6 anyway.',
      distractors: [
        'To prepare Bxa6 after Black plays …a6.',
        'To defend the c4 square against …Ne4.',
        'To stop …Bg4 from ever pinning the f3 knight.',
      ],
      explanation:
        'On d3 the bishop has no h7 target behind the g6 pawn and can be hit by a pawn fork; e2 is the safer square.',
    },
    {
      id: 'london-system-kid-2',
      lineId: 'kings-indian-setup',
      ply: 11,
      prompt: 'What does h3 prevent?',
      correctAnswer:
        '…Nh5 hunting the f4 bishop and …Bg4 pinning the f3 knight, while giving the bishop h2.',
      distractors: [
        '…g5 trapping the f4 bishop immediately.',
        '…Qb6 attacking b2.',
        '…e5 breaking in the centre.',
      ],
      explanation:
        'h3 prepares a safe h2 retreat for the London bishop and takes g4 from Black’s pieces.',
    },
    {
      id: 'london-system-kid-3',
      lineId: 'kings-indian-setup',
      ply: 13,
      prompt: 'How does White respond to …c5, and why?',
      correctAnswer: 'c3 keeps the pyramid intact so d4 stays protected by a pawn.',
      distractors: [
        'c3 prepares b4 to win the c5 pawn.',
        'c3 opens the a4–e8 diagonal for an attack on the black king.',
        'c3 stops the g7 bishop from reaching the long diagonal.',
      ],
      explanation:
        'With c3, a capture on d4 is met by exd4 (or cxd4) and White’s centre holds against the g7 bishop.',
    },
    {
      id: 'london-system-kid-4',
      lineId: 'kings-indian-setup',
      ply: 19,
      prompt: 'What is the idea behind a4?',
      correctAnswer: 'To gain queenside space and prepare a5, unsettling Black’s b6 pawn.',
      distractors: [
        'To give the a1 rook a path to the kingside via a3.',
        'To prepare Bb5 pinning the c6 knight.',
        'To stop …Nb4 from attacking c2.',
      ],
      explanation:
        'With the centre stable, a4–a5 opens the a-file and creates targets on Black’s queenside.',
    },
    {
      id: 'london-system-qb6-1',
      lineId: 'early-qb6',
      ply: 8,
      prompt: 'Why does Black play …Qb6?',
      correctAnswer: 'To attack the b2 pawn, which the f4 bishop no longer defends.',
      distractors: [
        'To prepare queenside castling.',
        'To pin the c3 pawn to the king.',
        'To defend the d5 pawn from White’s queen.',
      ],
      explanation: 'The early Bf4 left b2 loose; …Qb6 also adds pressure on d4.',
    },
    {
      id: 'london-system-qb6-2',
      lineId: 'early-qb6',
      ply: 9,
      prompt: 'Why is Qb3 White’s best answer to …Qb6?',
      correctAnswer:
        'It defends b2 and offers a queen trade that would hand White the half-open a-file.',
      distractors: [
        'It attacks the d5 pawn three times and wins it.',
        'It prepares Qxb7 winning a pawn.',
        'It pins Black’s queen to the black king.',
      ],
      explanation:
        'After …Qxb3 axb3 White’s structure improves; ignoring the threat would just lose b2.',
    },
    {
      id: 'london-system-qb6-3',
      lineId: 'early-qb6',
      ply: 13,
      prompt: 'Why does the queen retreat all the way to c1?',
      correctAnswer: 'It keeps b2 defended on a safe square, away from more tempo-gaining attacks.',
      distractors: [
        'To prepare Bh6 and an attack on the black king.',
        'To defend the e3 pawn from …Bxe3.',
        'To connect the rooks for a quick queenside castle.',
      ],
      explanation:
        'Black chased the queen with …c4 and …Bf5; c1 is quiet but safe and still guards b2.',
    },
  ],
  modelGame: {
    title: 'Carlsen’s London squeeze',
    white: 'Magnus Carlsen',
    black: 'Evgeny Tomashevsky',
    year: 2016,
    event: 'Tata Steel Masters, Wijk aan Zee',
    result: '1-0',
    summary:
      'The World Champion uses the quiet London setup, takes the e5 outpost, opens the f-file with f4 and converts a better endgame with active rooks.',
    moves: modelGameMoves(
      '1.d4 Nf6 2.Nf3 e6 3.Bf4 b6 4.e3 Bb7 5.h3 Be7 6.Bd3 O-O 7.O-O c5 8.c3 Nc6 9.Nbd2 d5 10.Qe2 Bd6 11.Rfe1 Ne7 12.Rad1 Ng6 13.Bxg6 hxg6 14.Bxd6 Qxd6 15.Ne5 g5 16.f4 gxf4 17.Rf1 Nd7 18.Qh5 Nf6 19.Qh4 Qd8 20.Rxf4 Ne4 21.Nxe4 Qxh4 22.Rxh4 dxe4 23.dxc5 bxc5 24.Rd7 Rab8 25.b3 a5 26.Rc7 a4 27.bxa4 Ba8 28.a5 Rb7 29.Rxc5 Ra7 30.Nc4',
      {
        '3.': ['The London bishop arrives on f4.', 'c1f4'],
        '5.': ['h3 keeps the bishop safe from …Nh5 and gives it h2.', '', 'h2'],
        '8.': ['The c3–d4–e3 pyramid is complete.', '', 'c3 d4 e3'],
        '13.': ['Carlsen gives up the bishop pair to double Black’s g-pawns.', 'd3g6'],
        '15.': ['The knight lands on the classic e5 outpost.', 'f3e5', 'e5'],
        '16.': [
          'f4! prepares to open the f-file toward f7; the rook will return to f1.',
          'f2f4 f4f7:r',
          'f7:r',
        ],
        '24.': ['A rook on the seventh rank paralyses Black.', 'd1d7', 'd7'],
        '30.': ['Nc4 wins further material; Black resigned.', 'e5c4'],
      },
    ),
  },
};
