import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const najdorfStart = [
  step('e4', 'White claims the centre.', 'e2e4'),
  step('c5', 'The Sicilian: Black fights for d4 from the side.', 'c7c5 c5d4:b'),
  step('Nf3', 'White prepares d4.', 'g1f3'),
  step('d6', 'Black controls e5 and frees the c8 bishop.', 'd7d6'),
  step('d4', 'White opens the centre.', 'd2d4'),
  step('cxd4', 'Black trades a wing pawn for a centre pawn.', 'c5d4'),
  step('Nxd4', 'White recaptures.', 'f3d4'),
  step('Nf6', 'Black attacks e4.', 'g8f6 f6e4:r'),
  step('Nc3', 'White defends e4.', 'b1c3'),
  step(
    'a6',
    'The Najdorf: a quiet but deep move — it takes b5 from White’s pieces and prepares …e5 or …b5.',
    'a7a6 b7b5:b',
    'b5',
    {
      details:
        '…a6 stops Nb5 and Bb5 and prepares …b5 or …e5. It waits one move to see which set-up White chooses before Black commits the e-pawn.',
    },
  ),
];

export const sicilianNajdorf: OpeningCourse = {
  id: 'sicilian-najdorf',
  name: 'Sicilian Najdorf',
  side: 'black',
  skillLevel: 'Advanced',
  eco: 'B90–B99',
  tagline: 'The flexible …a6: choose …e5 or …e6, expand with …b5, and counterattack.',
  thumbnail: courseThumbnail(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']),
  history: {
    origin:
      'The quiet 5…a6 was played by the Czech master Karel Opočenský in the 1930s and 40s, but it is named after the Polish-Argentine grandmaster Miguel Najdorf, who adopted it in the late 1940s and showed how flexible and dangerous it could be.',
    eraAndMasters:
      'Bobby Fischer made the Najdorf his lifelong weapon, including the famous Poisoned Pawn line, and Garry Kasparov used it as his main answer to 1.e4 throughout his world championship career. Both showed that Black can play for a win against the very best.',
    modernRole:
      'The Najdorf is still the most prestigious and deeply analysed Sicilian. Maxime Vachier-Lagrave and many elite players rely on it, while White’s main tries are the English Attack (Be3), 6.Bg5 and quieter systems with Be2 or h3.',
  },
  plan: {
    summary:
      'With 5…a6 Black keeps every option open: …e5 to gain central space and the d4 square, or …e6 for the Scheveningen “small centre”. Black expands on the queenside with …b5–b4 to kick the c3 knight, uses the c-file, and meets White’s kingside attack with fast counterplay. Precise move-order knowledge matters, so it is an Advanced Opening Course.',
    strategicGoals: [
      'Use …a6 and …b5 to gain queenside space and harass the c3 knight.',
      'Against Be3/Be2 lines, play …e5 and fight for the d5 square.',
      'Against Bg5 and f4, keep the …e6 structure and counterattack quickly.',
      'Use the c-file and, when it works, the …Rxc3 exchange sacrifice.',
    ],
    pawnStructure:
      'Two main structures: after …e5, Black has d6/e5 against e4 with a backward d6 pawn but control of d4 and play for …d5; after …e6, Black has the flexible Scheveningen d6/e6 centre. In both, the c-file is half-open for Black.',
    keyIdeas: [
      'The d5 square is the key battleground after …e5 — control it with …Be6 and …Nbd7–b6.',
      '…b5–b4 kicks the c3 knight away from e4 and d5.',
      'Against the Sozin bishop on c4/b3, block it with …e6 and attack it with …b5.',
      'Do not grab material if it lets White’s pieces flood toward your king.',
    ],
    piecePlacement: [
      'Pawns on a6 and d6 with either …e5 (control of d4, fight for d5) or …e6 (the Scheveningen centre).',
      'Bishops on e7 and e6 (after …e5) or b7 (after …e6 and …b5).',
      'Knights on f6 and d7, sometimes heading to b6 or c5; the queen on c7 eyes the c-file and e5.',
      'Rooks on c8 and the c-file; the king usually castles short, though it may wait in the centre.',
    ],
    opponentCounterplay: [
      'The English Attack: Be3, f3, Qd2, O-O-O and a g4–g5 pawn storm.',
      'The sharp 6.Bg5 with f4 and e5 ideas, often with piece sacrifices on e6 or b5.',
      'Knight jumps to d5 when Black loses control of that square after …e5.',
      'Bc4–b3 aiming at e6 and f7, followed by f4–f5.',
    ],
    commonMistakes: [
      'Allowing a White knight to settle on d5 without exchanging it.',
      'Delaying queenside counterplay while White’s pawns roll toward Black’s king.',
      'Playing the wrong move order and falling into a known trap — precise preparation matters.',
      'Grabbing pawns, such as on b2, when it lets White’s pieces flood toward Black’s king.',
    ],
  },
  lines: [
    {
      id: 'english-attack',
      name: 'English Attack: 6.Be3 e5',
      summary: 'Black gains central space with …e5, castles, and races with …b5–b4.',
      moves: [
        ...najdorfStart,
        step('Be3', 'The English Attack: Be3, f3, Qd2 and g4.', 'c1e3'),
        step('e5', 'Black kicks the d4 knight and gains central space.', 'e7e5 e5d4:r', 'd5', {
          details:
            '…e5 gains central space and drives the knight away from d4. The price is a backward d6 pawn and a weak d5 square, which Black must control.',
          whyNot:
            '6…Ng4 is a sharp alternative that hits the e3 bishop; …e5 is the classical, strategic choice.',
          badge: 'key-idea',
        }),
        step('Nb3', 'The knight retreats to b3.', 'd4b3'),
        step('Be6', 'The bishop fights for d5.', 'c8e6 e6d5:b', 'd5'),
        step('f3', 'White supports e4 and prepares g4.', 'f2f3 g2g4:r'),
        step('Be7', 'Black develops and prepares to castle.', 'f8e7'),
        step('Qd2', 'White prepares long castling.', 'd1d2'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('O-O-O', 'White castles long — opposite wings.', 'e1c1'),
        step('Nbd7', 'The knight supports …b5 and can come to b6.', 'b8d7 d7b6:b', undefined, {
          details:
            'From d7 the knight supports …b5 and can come to b6 to control d5, or retreat to f6 after g5.',
        }),
        step('g4', 'White launches the kingside pawn storm.', 'g2g4 g4g5:r'),
        step('b5', 'Black starts the queenside race.', 'b7b5 b5b4:r', undefined, {
          details:
            'With kings on opposite wings, it is all about speed. Black’s pawns must open lines toward White’s king as fast as White’s do.',
          badge: 'pawn-break',
        }),
        step('g5', 'White kicks the f6 knight.', 'g4g5 g5f6:r'),
        step('b4', 'Black ignores it and kicks the c3 knight.', 'b5b4 b4c3:r', 'c3:r', {
          details:
            'Black ignores the attack on the f6 knight and kicks the c3 knight. In a race, counterattack is often better than defence.',
          badge: 'turning-point',
        }),
        step('Ne2', 'The knight steps aside.', 'c3e2'),
        step(
          'Ne8',
          'The knight retreats to cover the kingside; …a5–a4 is the next step in the race.',
          'f6e8 a6a5:b',
          undefined,
          {
            details:
              'The knight retreats to e8 to cover g7 and c7. Black’s queenside pawns will keep advancing with …a5–a4.',
            badge: 'critical-defense',
          },
        ),
      ],
    },
    {
      id: 'bg5-main-line',
      name: '6.Bg5: main line with …Qc7',
      summary: 'Black meets Bg5 and f4 with …e6, …Be7, …Qc7 and a fast …b5.',
      moves: [
        ...najdorfStart,
        step('Bg5', 'White pins the f6 knight.', 'c1g5 g5f6:r'),
        step('e6', 'Black solidifies and opens the f8 bishop.', 'e7e6', undefined, {
          details:
            '…e6 keeps the d5 square controlled and opens the f8 bishop to break the pin with …Be7.',
          whyNot: '6…e5 is possible, but after Bxf6 and Nd5 White gets a strong grip on d5.',
          badge: 'critical-defense',
        }),
        step('f4', 'White prepares e5.', 'f2f4 e4e5:r'),
        step('Be7', 'Black breaks the pin.', 'f8e7'),
        step('Qf3', 'White supports e4 and prepares long castling.', 'd1f3'),
        step('Qc7', 'The queen covers e5 and eyes the c-file.', 'd8c7 c7e5:b', undefined, {
          details:
            'The queen covers e5 and lines up on the c-file, preparing …b5 and queenside counterplay.',
          badge: 'key-idea',
        }),
        step('O-O-O', 'White castles long.', 'e1c1'),
        step('Nbd7', 'Black supports f6 and e5.', 'b8d7'),
        step('g4', 'White starts the pawn storm.', 'g2g4 g4g5:r'),
        step('b5', 'Black counterattacks on the queenside.', 'b7b5 b5b4:r', undefined, {
          details:
            'Black pushes …b5–b4 to drive away the c3 knight and open lines toward White’s king on c1.',
          badge: 'pawn-break',
        }),
        step('Bxf6', 'White removes a defender.', 'g5f6'),
        step('Nxf6', 'Black recaptures with the knight.', 'd7f6'),
        step('g5', 'White kicks the knight.', 'g4g5'),
        step(
          'Nd7',
          'The knight retreats and prepares …Nc5 or …b4 — a sharp, balanced race.',
          'f6d7 d7c5:b b5b4:b',
          undefined,
          {
            details:
              'The knight heads for c5 or b6, while …b4 will drive away the c3 knight. Both sides are racing.',
          },
        ),
      ],
    },
    {
      id: 'opocensky',
      name: 'Opočenský: 6.Be2 e5',
      summary: 'Against quiet development Black plays …e5 and fights for d5 calmly.',
      moves: [
        ...najdorfStart,
        step('Be2', 'The quiet Classical system.', 'f1e2'),
        step('e5', 'Black gains central space.', 'e7e5 e5d4:r', undefined, {
          details:
            'Against quiet development, …e5 gains central space and makes White’s knight retreat. Black then focuses on controlling d5.',
          whyNot:
            '6…e6 keeps d5 covered and preserves both pawn breaks. With …e5 Black gains space immediately, at the cost of leaving d5 weaker.',
          badge: 'key-idea',
        }),
        step('Nb3', 'The knight retreats.', 'd4b3'),
        step('Be7', 'Black develops.', 'f8e7'),
        step('O-O', 'White castles.', 'e1g1'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Be3', 'White develops.', 'c1e3'),
        step('Be6', 'The bishop fights for d5.', 'c8e6 e6d5:b', 'd5'),
        step('Qd2', 'White connects the rooks.', 'd1d2'),
        step('Nbd7', 'The knight can go to b6 to control d5 too.', 'b8d7 d7b6:b', undefined, {
          details: 'From d7 the knight can go to b6 to control d5 and a4, or support …d5 later.',
          badge: 'key-idea',
        }),
        step('a4', 'White stops …b5.', 'a2a4', 'b5'),
        step(
          'Rc8',
          'The rook takes the half-open c-file, eyeing c3 and c2.',
          'a8c8 c8c3:r',
          undefined,
          {
            details:
              'The rook takes the half-open c-file, eyeing c3 and c2. Black is ready for …Qc7 and an eventual …d5 break.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'fischer-sozin',
      name: 'Fischer-Sozin: 6.Bc4',
      summary: 'Black blunts the bishop with …e6 and attacks it with …b5.',
      moves: [
        ...najdorfStart,
        step('Bc4', 'The Sozin: the bishop aims at e6 and f7.', 'f1c4 c4f7:r'),
        step('e6', 'Black blunts the bishop.', 'e7e6', 'e6', {
          details: '…e6 shuts down the c4 bishop’s diagonal toward f7 and controls d5.',
          whyNot: '6…e5? leaves d5 and f7 weak against the c4 bishop.',
          badge: 'critical-defense',
        }),
        step('Bb3', 'The bishop retreats before …b5 or …d5 hits it.', 'c4b3'),
        step(
          'b5',
          'Black expands, threatening …b4 to kick the c3 knight.',
          'b7b5 b5b4:r',
          undefined,
          {
            details: 'The pawn gains space and threatens …b4, kicking the c3 knight from e4.',
            badge: 'pawn-break',
          },
        ),
        step('O-O', 'White castles.', 'e1g1'),
        step('Be7', 'Black develops.', 'f8e7'),
        step('Qf3', 'White eyes a8 and prepares Qg3.', 'd1f3 f3a8:r'),
        step('Qc7', 'Black defends and eyes c3 and h2.', 'd8c7', undefined, {
          details:
            'The queen guards e5 so that White’s e5 thrust is not dangerous, and it eyes c3 and h2.',
        }),
        step('Qg3', 'White attacks g7.', 'f3g3 g3g7:r', 'g7:r'),
        step('O-O', 'Black castles, ready to defend g7 with the knight.', 'e8g8'),
        step('Bh6', 'White hits g7 again.', 'c1h6 h6g7:r'),
        step(
          'Ne8',
          'The knight defends g7; Black is solid and ready for …Bb7 and …Nd7.',
          'f6e8',
          'g7',
          {
            details:
              'The knight defends g7 against the Qg3 and Bh6 battery. Black is now solid and ready to develop with …Bb7 and …Nd7.',
            badge: 'critical-defense',
          },
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'najdorf-english-attack-1',
      lineId: 'english-attack',
      ply: 12,
      prompt: 'Why does Black play 6…e5?',
      correctAnswer: 'To gain central space and drive the d4 knight away',
      distractors: ['To attack the e3 bishop', 'To prepare …e4', 'To defend the d6 pawn'],
      explanation: '…e5 gains space and controls d4.',
    },
    {
      id: 'najdorf-english-attack-2',
      lineId: 'english-attack',
      ply: 14,
      prompt: 'Why does Black play 7…Be6?',
      correctAnswer: 'To fight for the key d5 square',
      distractors: ['To prepare …Bxb3', 'To defend the f7 pawn', 'To stop White’s f4'],
      explanation: 'After …e5, d5 is the critical square.',
    },
    {
      id: 'najdorf-english-attack-3',
      lineId: 'english-attack',
      ply: 22,
      prompt: 'Why does Black play 11…b5?',
      correctAnswer: 'To start the queenside pawn race',
      distractors: ['To prepare …Bb7', 'To defend the a6 pawn', 'To stop White’s a4'],
      explanation: 'With opposite-side castling, Black attacks quickly.',
    },
    {
      id: 'najdorf-english-attack-4',
      lineId: 'english-attack',
      ply: 24,
      prompt: 'Why does Black play 12…b4 instead of moving the attacked knight?',
      correctAnswer: 'To kick the c3 knight and continue the counterattack',
      distractors: ['To win the a2 pawn', 'To defend the f6 knight', 'To prepare …a5'],
      explanation: 'In a race, counterattack is often better than defence.',
    },
    {
      id: 'najdorf-bg5-main-line-1',
      lineId: 'bg5-main-line',
      ply: 12,
      prompt: 'Why does Black play 6…e6 against 6.Bg5?',
      correctAnswer: 'To control d5 and prepare …Be7',
      distractors: ['To prepare …e5', 'To stop White’s Bb5', 'To open the c8 bishop'],
      explanation: 'Black keeps d5 under control and prepares to break the pin.',
    },
    {
      id: 'najdorf-bg5-main-line-2',
      lineId: 'bg5-main-line',
      ply: 16,
      prompt: 'Why does Black play 8…Qc7?',
      correctAnswer: 'To cover e5 and use the c-file',
      distractors: ['To prepare …Qxc3', 'To defend the b7 pawn', 'To prepare long castling'],
      explanation: 'The queen covers e5 and lines up on the c-file.',
    },
    {
      id: 'najdorf-bg5-main-line-3',
      lineId: 'bg5-main-line',
      ply: 20,
      prompt: 'Why does Black play 10…b5?',
      correctAnswer: 'To counterattack against White’s king on the queenside',
      distractors: ['To prepare …Bb7', 'To stop White’s a4', 'To defend the a6 pawn'],
      explanation: 'Black must push pawns toward White’s king.',
    },
    {
      id: 'najdorf-bg5-main-line-4',
      lineId: 'bg5-main-line',
      ply: 24,
      prompt: 'Why does Black retreat 12…Nd7?',
      correctAnswer: 'To head for c5 or b6 while …b4 is prepared',
      distractors: ['To defend the e5 square', 'To prepare …f6', 'To trap White’s queen'],
      explanation: 'The knight regroups and Black keeps up the counterplay.',
    },
    {
      id: 'najdorf-opocensky-1',
      lineId: 'opocensky',
      ply: 12,
      prompt: 'Why does Black play 6…e5?',
      correctAnswer: 'To gain central space and push the knight back',
      distractors: ['To attack the e2 bishop', 'To prepare …e4', 'To open the f8 bishop'],
      explanation: 'Black gains space and control of d4.',
    },
    {
      id: 'najdorf-opocensky-2',
      lineId: 'opocensky',
      ply: 18,
      prompt: 'Why does Black play 9…Be6?',
      correctAnswer: 'To fight for the d5 square',
      distractors: ['To prepare …Bxb3', 'To defend the f7 pawn', 'To prepare …Bc4'],
      explanation: 'd5 is the key square after …e5.',
    },
    {
      id: 'najdorf-opocensky-3',
      lineId: 'opocensky',
      ply: 20,
      prompt: 'Why does Black play 10…Nbd7?',
      correctAnswer: 'To head to b6 and control d5',
      distractors: ['To prepare …Nc5', 'To defend the e5 pawn', 'To prepare …f5'],
      explanation: 'Another piece joins the fight for d5.',
    },
    {
      id: 'najdorf-opocensky-4',
      lineId: 'opocensky',
      ply: 22,
      prompt: 'Why does Black play 11…Rc8?',
      correctAnswer: 'To take the half-open c-file',
      distractors: ['To prepare …Rc4', 'To defend the c7 square', 'To prepare …Qc7'],
      explanation: 'The rook eyes c3 and c2.',
    },
    {
      id: 'najdorf-fischer-sozin-1',
      lineId: 'fischer-sozin',
      ply: 12,
      prompt: 'Why does Black play 6…e6 against 6.Bc4?',
      correctAnswer: 'To blunt the bishop’s diagonal toward f7',
      distractors: ['To prepare …e5', 'To stop White’s Bb5', 'To open the c8 bishop'],
      explanation: 'The e6 pawn shuts down the bishop.',
    },
    {
      id: 'najdorf-fischer-sozin-2',
      lineId: 'fischer-sozin',
      ply: 14,
      prompt: 'Why does Black play 7…b5?',
      correctAnswer: 'To gain space and threaten …b4',
      distractors: ['To prepare …Bb7', 'To defend the a6 pawn', 'To stop White’s a4'],
      explanation: 'Black expands and attacks the c3 knight.',
    },
    {
      id: 'najdorf-fischer-sozin-3',
      lineId: 'fischer-sozin',
      ply: 18,
      prompt: 'Why does Black play 9…Qc7?',
      correctAnswer: 'To cover e5 and defend the queenside',
      distractors: ['To prepare …Qxc3', 'To defend the b5 pawn', 'To prepare long castling'],
      explanation: 'The queen covers e5 and eyes c3.',
    },
    {
      id: 'najdorf-fischer-sozin-4',
      lineId: 'fischer-sozin',
      ply: 22,
      prompt: 'Why does Black play 11…Ne8?',
      correctAnswer: 'To defend g7 against Qg3 and Bh6',
      distractors: ['To prepare …f5', 'To defend the e6 pawn', 'To prepare …Nc7'],
      explanation: 'The knight protects g7 from the battery.',
    },
  ],
  modelGame: {
    title: 'Najdorf: refuting the Nd5 sacrifice',
    white: 'White',
    black: 'Black',
    year: null,
    event: 'Instructive game composed for Magnum-Chess (not a historical game)',
    result: '0-1',
    summary:
      'A composed game in the 6.Bg5 main line. White tries the thematic knight sacrifice on d5 a move too early; Black accepts, later gives the piece back for two pawns and a lasting initiative, and uses the queenside Plan — …Rb8, …b4 and the open b-file — to build a decisive attack against White’s long-castled king. Moves after the sacrifice follow Stockfish’s best play. It is labelled as composed because no historical score could be verified for this course.',
    moves: modelGameMoves(
      '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Be7 8.Qf3 Qc7 9.O-O-O Nbd7 10.g4 b5 11.Bxf6 Nxf6 12.Nd5 exd5 13.g5 dxe4 14.Qe3 O-O 15.gxf6 Bxf6 16.a3 Rb8 17.c3 b4 18.axb4 Rxb4 19.Nc2 Rb6 20.Bc4 Bf5 21.Na3 Rfb8 22.Rd2 Be6 23.Bxe6 fxe6 24.Rg1 d5 25.Rc2 Kh8 26.Qg3 Qb7 27.Rgg2 Rb3 28.Qh3 d4 29.Nc4 Qb5 30.Qxe6 dxc3 31.Rge2 Qa4',
      {
        '5...': ['The Najdorf move …a6.', 'a7a6', 'b5'],
        '10...': ['…b5: the queenside race begins.', 'b7b5 b5b4:r'],
        '12.': ['Nd5?! — a thematic sacrifice, but here it does not work.', 'c3d5:r'],
        '12...': ['…exd5 accepts the piece.', 'e6d5'],
        '14...': ['…O-O: Black returns the king to safety before counterattacking.', 'e8g8'],
        '16...': ['…Rb8 aims the rook at White’s king along the b-file.', 'a8b8 b8b2:r'],
        '17...': ['…b4! opens the b-file.', 'b5b4:r'],
        '21...': [
          'Both rooks on the b-file — the Najdorf’s queenside Plan in action.',
          'f8b8 b6b2:r',
        ],
        '28...': ['…d4 opens lines against c3 and c2.', 'd5d4 d4c3:r'],
        '31...': [
          '…Qa4: …Qa1+ and …Rb1+ are coming and White’s king cannot be defended. White resigned.',
          'b5a4 a4a1:r b3b1:r',
          'c1:r',
        ],
      },
    ),
  },
};
