import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const caroStart = [
  step('e4', 'White claims the centre with the king’s pawn.', 'e2e4'),
  step(
    'c6',
    'The Caro-Kann: Black prepares …d5 while keeping the c8 bishop’s diagonal open.',
    'c7c6 c6d5:b',
    'd5',
    {
      details:
        'Unlike 1…e6, the c-pawn supports …d5 without shutting in the c8 bishop. The price is that the c-pawn no longer reaches c5 in one move, so Black is slower to hit d4.',
    },
  ),
  step('d4', 'White builds the two-pawn centre.', 'd2d4', 'd4 e4'),
  step('d5', 'Black challenges e4, supported by the c6 pawn.', 'd7d5 d5e4:r', 'e4:r'),
];

export const caroKann: OpeningCourse = {
  id: 'caro-kann',
  name: 'Caro-Kann Defense',
  side: 'black',
  skillLevel: 'Beginner',
  eco: 'B12–B19',
  tagline: 'Rock-solid …c6/…d5: develop the light bishop first, then …e6 and …c5.',
  thumbnail: courseThumbnail(['e4', 'c6', 'd4', 'd5']),
  history: {
    origin:
      'Named after Horatio Caro (Berlin) and Marcus Kann (Vienna), who analysed 1…c6 in the 1880s. Kann famously used it to beat Jacques Mieses in just 17 moves at Hamburg 1885, proving the quiet-looking move had teeth.',
    eraAndMasters:
      'World Champions Capablanca and Botvinnik gave it respectability, and Botvinnik used it in his title matches. Petrosian and Karpov made it a symbol of unbreakable defence, while Anand, Carlsen and Caruana have all used it at the very top level.',
    modernRole:
      'Today the Caro-Kann is one of Black’s most reliable answers to 1.e4, popular from club level to elite play. White’s sharpest tries are the Advance Variation with an early g4 or c4, while the Classical and Two Knights lines test Black’s endgame technique.',
  },
  plan: {
    summary:
      'Black supports …d5 with the c-pawn so the light-squared bishop can develop to f5 or g4 before …e6 closes its diagonal. With a sound pawn structure and few weaknesses, Black completes development, castles, and challenges White’s centre with …c5 (or …e5), aiming for a healthy middlegame or a favourable endgame.',
    strategicGoals: [
      'Develop the c8 bishop outside the pawn chain before playing …e6.',
      'Keep a compact, weakness-free pawn structure.',
      'Challenge White’s centre with the …c5 break once development is complete.',
      'Trade the light-squared bishops when White’s attack depends on them.',
    ],
    pawnStructure:
      'After …dxe4 Black gets a solid c6/e6 structure against White’s d4 pawn. In the Advance Variation the chains are d4–e5 against d5–e6, and Black hits d4 with …c5. The Exchange and Panov lines lead to Carlsbad and isolated-queen’s-pawn structures.',
    keyIdeas: [
      '…Bf5 (or …Bg4) before …e6 — the main reason to choose the Caro-Kann.',
      'Meet h4–h5 by retreating the bishop to h7 and trading it on d3.',
      'In the Advance, …c5, …Nc6 and …Nge7–g6 attack d4 and e5.',
      'Against an isolated d4 pawn, blockade d5 with a knight.',
    ],
    piecePlacement: [
      'Light-squared bishop on f5 or g4 before …e6; trade it on d3 or f3 when White’s attack depends on the opposite bishop.',
      'Knights on d7 and f6 (Classical), or …Nc6 and …Nge7–g6/f5 against the Advance chain.',
      'Dark-squared bishop on e7 or d6 — d6 is excellent once the bishops can be traded.',
      'Queen on c7 or b6; rooks to the d- and c-files, aiming at d4 or the half-open c-file.',
      'King castles short in most lines, but …O-O-O is normal in the Classical after h4–h5.',
    ],
    opponentCounterplay: [
      'The space-grabbing Advance (3.e5), followed by g4 to harass the f5 bishop.',
      'h4–h5 in the Classical, chasing the bishop and gaining kingside space.',
      'The Panov Attack (c4), giving Black an isolated-pawn battle with active pieces.',
      'Quick development with Qb3 or Qe2 to target b7 and the light squares.',
    ],
    commonMistakes: [
      'Playing …e6 before the c8 bishop is out, leaving it locked behind its own pawns.',
      'Allowing h4–h5 to trap the bishop on g6 instead of preparing …h6 and …Bh7.',
      'Delaying …c5 in the Advance, letting White consolidate the d4–e5 chain.',
      'Grabbing pawns with the queen and falling behind in development.',
    ],
  },
  lines: [
    {
      id: 'classical-main-line',
      name: 'Classical: 4…Bf5 main line',
      summary: 'Black develops the bishop to f5, meets h4–h5 calmly, and castles after trading it.',
      moves: [
        ...caroStart,
        step('Nc3', 'White defends e4.', 'b1c3'),
        step(
          'dxe4',
          'Black releases the tension so that the bishop can come out with tempo.',
          'd5e4',
        ),
        step('Nxe4', 'White recaptures with a centralised knight.', 'c3e4'),
        step(
          'Bf5',
          'The classical move: the bishop develops outside the chain and hits the knight.',
          'c8f5 f5e4:r',
          'f5',
          {
            details:
              'This is the point of the whole opening: the bishop sits actively on the b1–h7 diagonal before …e6 is played, so Black will never have the French “bad bishop”.',
            whyNot:
              '4…Nf6 allows 5.Nxf6+ with doubled pawns after …gxf6 or …exf6; playable, but it changes the character of the game completely.',
            badge: 'key-idea',
          },
        ),
        step('Ng3', 'White gains time on the bishop.', 'e4g3 g3f5:r'),
        step('Bg6', 'The bishop stays on the b1–h7 diagonal.', 'f5g6'),
        step('h4', 'White threatens h5 to trap or chase the bishop.', 'h2h4 h4h5:r', 'g6:r'),
        step('h6', 'Black gives the bishop a retreat square on h7.', 'h7h6', 'h7', {
          details:
            'Without …h6, h5 would trap or drive the bishop to a passive square. Now Bh7 keeps it on the same diagonal, and h6 also stops a later Ng5.',
          whyNot:
            'Ignoring the threat with 6…Nd7? loses the bishop after 7.h5: h7 is blocked by Black’s own pawn and the g3 knight covers f5.',
          badge: 'critical-defense',
        }),
        step('Nf3', 'White develops.', 'g1f3'),
        step('Nd7', 'Black prevents Ne5 and keeps f6 for the other knight.', 'b8d7', 'e5', {
          details:
            'The b8 knight goes to d7 first so the g8 knight can land on f6 without being hit by Ne5 ideas. It also keeps …Ngf6 and …e6 flexible.',
        }),
        step('h5', 'White gains kingside space.', 'h4h5'),
        step('Bh7', 'The bishop retreats, still on its best diagonal.', 'g6h7 h7d3:b'),
        step('Bd3', 'White offers to trade the light-squared bishops.', 'f1d3'),
        step('Bxd3', 'Black accepts: White’s attacking bishop disappears.', 'h7d3', undefined, {
          details:
            'Once the light-squared bishops are traded, Black’s structure on the light squares is very solid and White’s kingside space becomes less dangerous.',
          badge: 'turning-point',
        }),
        step('Qxd3', 'White recaptures.', 'd1d3'),
        step('e6', 'Now …e6 costs nothing — the bishop is already traded.', 'e7e6', undefined, {
          details:
            'The c8 bishop has already left, so …e6 no longer locks a piece in. It opens the f8 bishop and strengthens control of d5.',
        }),
        step('Bd2', 'White prepares long castling.', 'c1d2'),
        step('Ngf6', 'Black develops the last minor piece.', 'g8f6'),
        step('O-O-O', 'White castles long.', 'e1c1'),
        step(
          'Be7',
          'Black prepares to castle short; …c5 or …Qc7 and …O-O-O are the next ideas.',
          'f8e7 e8g8:b',
        ),
      ],
    },
    {
      id: 'advance-short',
      name: 'Advance Variation: Short System',
      summary: 'Against 3.e5 Black develops the bishop to f5 and hits d4 with …c5.',
      moves: [
        ...caroStart,
        step('e5', 'The Advance Variation: White gains space.', 'e4e5', 'e5'),
        step('Bf5', 'The bishop develops before …e6 locks it in.', 'c8f5', 'f5', {
          details:
            'Against the Advance, the bishop is even more important outside the chain, because after …e6 it would be stuck behind d5 and e6.',
          whyNot:
            '3…c5 straight away is also played, but 3…e6? transposes to a poor French where the light bishop is shut in.',
          badge: 'key-idea',
        }),
        step('Nf3', 'White develops calmly.', 'g1f3'),
        step('e6', 'Black solidifies d5 and opens the f8 bishop.', 'e7e6'),
        step('Be2', 'White prepares to castle.', 'f1e2'),
        step('c5', 'Black strikes at d4, the base of White’s chain.', 'c6c5 c5d4:r', 'd4:r', {
          details:
            'Attack a pawn chain at its base: d4 supports e5, and once it falls the e5 pawn becomes weak.',
          whyNot:
            'Waiting with …Nd7 lets White play c3, Nbd2 and h3 with no tension, consolidating the space advantage.',
          badge: 'pawn-break',
        }),
        step('O-O', 'White castles.', 'e1g1'),
        step('Nc6', 'More pressure on d4.', 'b8c6 c6d4:r'),
        step('c3', 'White supports d4.', 'c2c3'),
        step('cxd4', 'Black opens the c-file.', 'c5d4'),
        step('cxd4', 'White recaptures.', 'c3d4'),
        step('Nge7', 'The knight heads for g6 or c8–b6.', 'g8e7 e7g6:b', undefined, {
          details:
            'e7 is the right square because the f6 square is controlled by e5. From e7 the knight reaches g6 or f5 to attack the e5 pawn and d4.',
        }),
        step('Nc3', 'White develops.', 'b1c3'),
        step(
          'Ng6',
          'The knight attacks e5 and covers f4 — Black has a comfortable French-style position with the good bishop outside.',
          'e7g6 g6e5:r',
          'e5:r f4',
          {
            details:
              'Ng6 hits e5 and controls f4, so Bf4 runs into …Nxf4. Black has pressure on both central pawns and an active light-squared bishop.',
            badge: 'key-idea',
          },
        ),
      ],
    },
    {
      id: 'exchange-variation',
      name: 'Exchange Variation',
      summary: 'Black meets the symmetrical Carlsbad structure with …Bg4 and quick development.',
      moves: [
        ...caroStart,
        step('exd5', 'The Exchange Variation.', 'e4d5'),
        step('cxd5', 'Black recaptures and gets a half-open c-file.', 'c6d5', 'd5'),
        step('Bd3', 'White develops toward h7.', 'f1d3'),
        step('Nc6', 'Black develops and pressures d4.', 'b8c6 c6d4:r', undefined, {
          details:
            'Black develops toward the centre and prepares …Nf6 and …Bg4, putting pressure on d4 and e5.',
        }),
        step('c3', 'White supports d4.', 'c2c3'),
        step('Nf6', 'Black develops.', 'g8f6'),
        step('Bf4', 'White develops the dark-squared bishop.', 'c1f4'),
        step(
          'Bg4',
          'The light-squared bishop comes out actively and eyes White’s queen.',
          'c8g4 g4d1:r',
          undefined,
          {
            details:
              'As in every Caro-Kann, the bishop comes out before …e6. On g4 it pins nothing yet but annoys the queen and prepares …Bxf3 to weaken e5.',
            badge: 'key-idea',
          },
        ),
        step('Qb3', 'White attacks b7.', 'd1b3 b3b7:r', 'b7:r'),
        step('Qd7', 'Black defends b7 and connects toward long or short castling.', 'd8d7', 'b7', {
          details:
            'The queen guards b7 and stays flexible. It can later recapture on d6 after …Bd6 and a bishop trade.',
          whyNot: 'Leaving b7 unprotected with something like 7…e6? just loses a pawn to Qxb7.',
          badge: 'critical-defense',
        }),
        step('Nd2', 'White develops.', 'b1d2'),
        step('e6', 'Black opens the f8 bishop.', 'e7e6'),
        step('Ngf3', 'White develops the last knight.', 'g1f3'),
        step(
          'Bxf3',
          'Black trades the bishop to weaken White’s control of e5.',
          'g4f3',
          undefined,
          {
            details:
              'Giving up the bishop removes a defender of e5, so Black’s …Bd6 can challenge White’s good dark-squared bishop with no tactical problems.',
          },
        ),
        step('Nxf3', 'White recaptures.', 'd2f3'),
        step('Bd6', 'Black challenges the f4 bishop.', 'f8d6 d6f4:r', undefined, {
          details:
            'White’s f4 bishop is its best minor piece; trading it leaves White with no dark-squared control and Black with a pleasant Carlsbad structure.',
          badge: 'turning-point',
        }),
        step('Bxd6', 'White trades.', 'f4d6'),
        step('Qxd6', 'Black recaptures with a fine centralised queen.', 'd7d6'),
        step('O-O', 'White castles.', 'e1g1'),
        step(
          'O-O',
          'Black castles — the queenside minority attack with …b5–b4 is the plan.',
          'e8g8 b7b5:b',
        ),
      ],
    },
    {
      id: 'panov-attack',
      name: 'Panov Attack',
      summary: 'Black accepts an isolated-pawn position and blockades d5 with a knight.',
      moves: [
        ...caroStart,
        step('exd5', 'White exchanges first…', 'e4d5'),
        step('cxd5', 'Black recaptures.', 'c6d5'),
        step('c4', '…and the Panov Attack: White attacks d5 again.', 'c2c4 c4d5:r'),
        step('Nf6', 'Black defends d5.', 'g8f6 f6d5:b', undefined, {
          details:
            'The knight defends d5 with development; Black is ready to meet cxd5 with …Nxd5.',
          badge: 'critical-defense',
        }),
        step('Nc3', 'White adds pressure on d5.', 'b1c3'),
        step('e6', 'Black supports d5 solidly.', 'e7e6', undefined, {
          details:
            '…e6 gives up the bishop’s diagonal but keeps d5 safe and opens f8. Black plans …Be7 and …O-O before deciding on the centre.',
        }),
        step('Nf3', 'White develops.', 'g1f3'),
        step('Be7', 'Black prepares to castle.', 'f8e7'),
        step('cxd5', 'White resolves the tension.', 'c4d5'),
        step(
          'Nxd5',
          'Black recaptures with the knight: White now has an isolated d4 pawn.',
          'f6d5',
          'd4:r d5:g',
          {
            details:
              'The square in front of an isolated pawn is a perfect outpost: a knight on d5 cannot be challenged by a pawn and blocks the d-pawn’s advance.',
            whyNot:
              '7…exd5 is possible, but recapturing with the knight is the classical way to fight the isolated pawn.',
            badge: 'key-idea',
          },
        ),
        step('Bd3', 'White aims at the kingside.', 'f1d3 d3h7:r'),
        step('Nc6', 'Black develops and attacks d4.', 'b8c6 c6d4:r'),
        step('O-O', 'White castles.', 'e1g1'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Re1', 'White prepares the d4–d5 break.', 'f1e1'),
        step(
          'Bf6',
          'The bishop pressures d4 — Black has a classic, comfortable game against the isolated pawn.',
          'e7f6 f6d4:r',
          'd4:r',
          {
            details:
              'Every Black piece now hits or blockades d4. If White ever runs out of active ideas, the isolated pawn becomes a long-term weakness.',
            badge: 'turning-point',
          },
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'caro-kann-classical-main-line-1',
      lineId: 'classical-main-line',
      ply: 8,
      prompt: 'Why does Black play 4…Bf5?',
      correctAnswer:
        'To develop the light bishop before …e6 locks it in, gaining time on the e4 knight',
      distractors: [
        'To prepare queenside castling immediately',
        'To stop White from playing Nf3',
        'To attack the d4 pawn',
      ],
      explanation:
        'The c8 bishop comes out actively on f5 while hitting the knight — the main purpose of the Caro-Kann.',
    },
    {
      id: 'caro-kann-classical-main-line-2',
      lineId: 'classical-main-line',
      ply: 12,
      prompt: 'Why does Black answer 6.h4 with 6…h6?',
      correctAnswer: 'To give the bishop a retreat on h7 so h5 will not trap it',
      distractors: [
        'To prepare …g5 and a kingside attack',
        'To stop White castling kingside',
        'To open the h-file for the rook',
      ],
      explanation: 'After h5 the bishop simply drops back to h7, keeping its diagonal.',
    },
    {
      id: 'caro-kann-classical-main-line-3',
      lineId: 'classical-main-line',
      ply: 14,
      prompt: 'Why does Black play 7…Nd7?',
      correctAnswer: 'To control e5 so White’s knight cannot jump there',
      distractors: ['To prepare …Nb6 and …Nc4', 'To defend the b7 pawn', 'To unpin the e-pawn'],
      explanation: 'The knight covers e5 and keeps f6 free for the other knight.',
    },
    {
      id: 'caro-kann-classical-main-line-4',
      lineId: 'classical-main-line',
      ply: 18,
      prompt: 'Why does Black play 9…Bxd3?',
      correctAnswer: 'To trade off White’s best attacking bishop',
      distractors: ['To win a pawn on d3', 'To open the c-file', 'To double White’s pawns'],
      explanation:
        'Without its light-squared bishop, White’s kingside space is far less dangerous.',
    },
    {
      id: 'caro-kann-advance-short-1',
      lineId: 'advance-short',
      ply: 6,
      prompt: 'Why does Black play 3…Bf5 against the Advance?',
      correctAnswer: 'To develop the bishop before …e6 shuts it in',
      distractors: ['To attack the e5 pawn', 'To prepare …Qb6', 'To stop White from playing c3'],
      explanation:
        'In the Advance the bishop would be very passive behind d5 and e6, so it comes out first.',
    },
    {
      id: 'caro-kann-advance-short-2',
      lineId: 'advance-short',
      ply: 10,
      prompt: 'Why does Black play 5…c5?',
      correctAnswer: 'To strike at d4, the base of White’s pawn chain',
      distractors: [
        'To gain space on the queenside for …b5',
        'To open the a7–g1 diagonal for the bishop',
        'To prevent White from castling',
      ],
      explanation: 'Attack the chain at its base: d4 supports e5.',
    },
    {
      id: 'caro-kann-advance-short-3',
      lineId: 'advance-short',
      ply: 16,
      prompt: 'Why does Black play 8…Nge7?',
      correctAnswer: 'To route the knight to g6 or f5 where it hits e5 and d4',
      distractors: ['To protect the d5 pawn from Nc3', 'To prepare …f6', 'To block the e-file'],
      explanation: 'f6 is unavailable because of e5, so the knight travels via e7.',
    },
    {
      id: 'caro-kann-advance-short-4',
      lineId: 'advance-short',
      ply: 18,
      prompt: 'What does 9…Ng6 achieve?',
      correctAnswer: 'It attacks e5 and controls f4, so Bf4 runs into …Nxf4',
      distractors: [
        'It prepares …Nh4 and a mating attack',
        'It defends the d5 pawn',
        'It protects the king against Qd3',
      ],
      explanation: 'The g6 knight pressures e5 and covers f4.',
    },
    {
      id: 'caro-kann-exchange-variation-1',
      lineId: 'exchange-variation',
      ply: 8,
      prompt: 'Why does Black play 4…Nc6?',
      correctAnswer: 'To develop and add pressure to d4',
      distractors: ['To prepare …e5 at once', 'To block White’s c-pawn', 'To defend the b7 pawn'],
      explanation: 'The knight develops naturally and eyes d4 and e5.',
    },
    {
      id: 'caro-kann-exchange-variation-2',
      lineId: 'exchange-variation',
      ply: 12,
      prompt: 'Why does Black play 6…Bg4?',
      correctAnswer: 'To develop the light bishop actively before …e6',
      distractors: ['To win the d4 pawn', 'To trap White’s queen', 'To prepare kingside castling'],
      explanation: 'In the Caro-Kann the c8 bishop comes out before …e6 closes its path.',
    },
    {
      id: 'caro-kann-exchange-variation-3',
      lineId: 'exchange-variation',
      ply: 14,
      prompt: 'Why does Black play 7…Qd7 after 7.Qb3?',
      correctAnswer: 'To defend b7 while keeping development flexible',
      distractors: ['To prepare …Qh3', 'To attack the f4 bishop', 'To block a check on the e-file'],
      explanation: 'White’s queen hits b7; the queen guards it and later recaptures on d6.',
    },
    {
      id: 'caro-kann-exchange-variation-4',
      lineId: 'exchange-variation',
      ply: 20,
      prompt: 'Why does Black play 10…Bd6?',
      correctAnswer: 'To trade off White’s strong dark-squared bishop',
      distractors: [
        'To attack h2 directly',
        'To prepare …e5 immediately',
        'To defend the f6 knight',
      ],
      explanation: 'Trading the f4 bishop leaves Black very comfortable in the Carlsbad structure.',
    },
    {
      id: 'caro-kann-panov-attack-1',
      lineId: 'panov-attack',
      ply: 10,
      prompt: 'Why does Black play 5…e6 in the Panov?',
      correctAnswer: 'To support d5 solidly and open the f8 bishop',
      distractors: ['To prepare …e5 next move', 'To stop White’s Bg5', 'To trap the c4 pawn'],
      explanation: 'Black keeps the centre secure and gets ready to castle.',
    },
    {
      id: 'caro-kann-panov-attack-2',
      lineId: 'panov-attack',
      ply: 14,
      prompt: 'Why does Black recapture 7…Nxd5?',
      correctAnswer: 'To blockade the isolated d4 pawn on the square in front of it',
      distractors: [
        'To attack the c3 knight with tempo',
        'To open the e-file for the rook',
        'To trap White’s queen',
      ],
      explanation: 'A knight on d5 is the ideal blockader against an isolated d-pawn.',
    },
    {
      id: 'caro-kann-panov-attack-3',
      lineId: 'panov-attack',
      ply: 16,
      prompt: 'Why does Black play 8…Nc6?',
      correctAnswer: 'To develop and attack the d4 pawn',
      distractors: ['To prepare …Nb4 and …Nc2', 'To protect the e6 pawn', 'To block the c-file'],
      explanation: 'Pressuring the isolated pawn is Black’s main strategic plan.',
    },
    {
      id: 'caro-kann-panov-attack-4',
      lineId: 'panov-attack',
      ply: 20,
      prompt: 'What is the idea of 10…Bf6?',
      correctAnswer: 'To pile pressure on the isolated d4 pawn',
      distractors: ['To prepare …e5', 'To defend g7 against Qh7+', 'To trap White’s rook on e1'],
      explanation: 'The bishop joins the knights in targeting d4.',
    },
  ],
  modelGame: {
    title: 'Advance Caro-Kann: the g6 knight strikes',
    white: 'White',
    black: 'Black',
    year: null,
    event: 'Instructive game composed for Magnum-Chess (not a historical game)',
    result: '0-1',
    summary:
      'A composed game in the Short System of the Advance Variation. Black follows the Plan — …Bf5, …e6, …c5, …Nc6 and …Nge7–g6 — and when White carelessly puts a bishop on f4 the knight snaps it off. Black then uses the half-open b-file to win more material. Moves after the mistake follow Stockfish’s best play. It is labelled as composed because no historical score could be verified for this course.',
    moves: modelGameMoves(
      '1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 c5 6.O-O Nc6 7.c3 cxd4 8.cxd4 Nge7 9.Nc3 Ng6 10.Bf4 Nxf4 11.Bb5 Be7 12.Ne2 Nxe2+ 13.Qxe2 O-O 14.Rfc1 Rc8 15.Bxc6 bxc6 16.Qa6 Qb6 17.Qe2 Rb8 18.Rc3 Qxb2 19.Qxb2 Rxb2',
      {
        '3...': ['The point of the Caro-Kann: the bishop develops before …e6.', 'c8f5', 'f5'],
        '5...': ['…c5! hits the base of White’s pawn chain.', 'c6c5 c5d4:r', 'd4:r'],
        '9...': ['…Ng6 attacks e5 and controls f4.', 'e7g6 g6e5:r g6f4:r', 'e5:r f4'],
        '10.': ['Bf4? puts the bishop on a square the g6 knight controls.', 'c1f4', 'f4:r'],
        '10...': ['…Nxf4 wins a whole piece.', 'g6f4:r'],
        '12...': ['…Nxe2+ trades off another attacker with check.', 'f4e2'],
        '15...': ['…bxc6 opens the b-file toward b2.', 'b7c6', 'b2:r'],
        '18...': ['…Qxb2 forces the queens off.', 'b6b2:r'],
        '19...': [
          'Black is a piece and a pawn up with a rook on the seventh rank. White resigned.',
          'b2a2:r b2f2:r',
          'b2',
        ],
      },
    ),
  },
};
