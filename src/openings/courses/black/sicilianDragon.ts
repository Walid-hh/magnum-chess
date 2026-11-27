import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const dragonStart = [
  step('e4', 'White claims the centre.', 'e2e4'),
  step('c5', 'The Sicilian: Black fights for d4 from the side.', 'c7c5 c5d4:b', 'd4'),
  step('Nf3', 'White prepares d4.', 'g1f3 f3d4'),
  step('d6', 'Black controls e5 and frees the c8 bishop.', 'd7d6'),
  step('d4', 'White opens the centre.', 'd2d4'),
  step('cxd4', 'Black trades a wing pawn for a centre pawn.', 'c5d4'),
  step('Nxd4', 'White recaptures with a centralised knight.', 'f3d4'),
  step('Nf6', 'Black attacks e4 with tempo.', 'g8f6 f6e4:r'),
  step('Nc3', 'White defends e4.', 'b1c3'),
  step(
    'g6',
    'The Dragon: the bishop will go to g7 and breathe fire down the long diagonal.',
    'g7g6 f8g7:b',
    'g7',
    {
      details:
        'The bishop on g7 will be Black’s strongest piece, attacking the long diagonal and protecting the king. The g6 pawn, however, is also a hook for White’s h-pawn.',
    },
  ),
];

const yugoslavStart = [
  ...dragonStart,
  step('Be3', 'White prepares Qd2 and long castling.', 'c1e3'),
  step(
    'Bg7',
    'The Dragon bishop takes the long diagonal, ready to fire once the f6 knight moves.',
    'f8g7',
  ),
  step('f3', 'The Yugoslav Attack: f3 stops …Ng4 and supports g4.', 'f2f3 g2g4:r', 'g4'),
  step(
    'O-O',
    'Black castles into the coming storm, relying on fast counterplay.',
    'e8g8',
    undefined,
    {
      details:
        'Black castles short even though White plans to attack there. Black relies on the g7 bishop and fast counterplay on the c-file.',
    },
  ),
  step('Qd2', 'White prepares Bh6 to trade off the Dragon bishop.', 'd1d2 e3h6:r', 'h6:r'),
  step('Nc6', 'Black develops and pressures d4.', 'b8c6 c6d4:r'),
];

export const sicilianDragon: OpeningCourse = {
  id: 'sicilian-dragon',
  name: 'Sicilian Dragon',
  side: 'black',
  skillLevel: 'Advanced',
  eco: 'B70–B79',
  tagline: 'Fianchetto the Dragon bishop, open the c-file, and race White on the queenside.',
  thumbnail: courseThumbnail(['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6']),
  history: {
    origin:
      'The Dragon was named around 1901 by the Russian master and amateur astronomer Fyodor Dus-Chotimirsky, who thought Black’s pawn shape on d6, e7, f7, g6 and h7 resembled the Draco constellation. Louis Paulsen and Henry Bird had already played the fianchetto in the 19th century.',
    eraAndMasters:
      'The Yugoslav Attack, developed in the 1950s and 60s, made the Dragon a race of opposite-side attacks; Fischer’s win against Larsen in 1958 was a famous early example. Kasparov used it in his 1995 world title match against Anand, and Andrew Soltis, Tony Miles and Chris Ward were among its devoted defenders.',
    modernRole:
      'The Dragon is now rarer at elite level because the Yugoslav Attack is so heavily analysed, but it remains a thrilling, highly practical weapon in club and open tournaments, where knowing the typical sacrifices matters more than memory.',
  },
  plan: {
    summary:
      'Black fianchettoes the dark-squared bishop on g7, where it bears down the long diagonal toward White’s queenside. Against the Yugoslav Attack (opposite-side castling) Black races: …Rc8, …Ne5–c4, …Qa5 and the thematic exchange sacrifice …Rxc3 to rip open White’s king, while defending the g7 bishop against Bh6.',
    strategicGoals: [
      'Keep the g7 bishop: it is both the best attacker and the best defender.',
      'Use the half-open c-file: …Rc8, …Ne5–c4 and …Qa5.',
      'Sacrifice the exchange on c3 when it shatters White’s king cover.',
      'In quiet lines, strike in the centre with …d5 to free the position.',
    ],
    pawnStructure:
      'The Sicilian structure: Black’s c-pawn is traded for White’s d-pawn, giving Black a half-open c-file and a pawn majority in the centre (d6/e7). The g6 pawn is a target for White’s h4–h5 lever.',
    keyIdeas: [
      '…Rxc3! — the exchange sacrifice that wrecks White’s queenside.',
      '…Ne5–c4 trades White’s attacking bishop on e3 or b3.',
      '…h5 (the Soltis Variation) slows White’s h-pawn storm.',
      'If White plays Bh6, meet it with …Bxh6 or keep the bishop with …Bh8 only when forced.',
    ],
    piecePlacement: [
      'The bishop on g7 is the Dragon: it attacks along the a1–h8 diagonal and guards the king.',
      'Knight on c6 heads for e5 and c4; the f6 knight defends h7 and hits e4.',
      'Rooks on c8 and the c-file, often lifted to c5 or c4 for a sacrifice on c3.',
      'Queen on a5 or c8/c7, and the light-squared bishop on d7 or e6 supporting …Rc8 and …Nc4.',
    ],
    opponentCounterplay: [
      'h4–h5 to open the h-file against Black’s castled king.',
      'Bh6 to trade off the Dragon bishop, followed by Qh6 and mate on h7.',
      'A bishop on c4 or b3 pinning f7 and controlling d5.',
      'A knight jump to d5 that blocks Black’s pieces and trades the f6 defender.',
    ],
    commonMistakes: [
      'Allowing Bh6 and the trade of the g7 bishop without counterplay.',
      'Playing slowly on the queenside while White’s h-pawn storm arrives.',
      'Being afraid of the …Rxc3 exchange sacrifice when it destroys White’s king cover.',
      'Moving the f6 knight away when Qh6 and mate on h7 are possible.',
    ],
  },
  lines: [
    {
      id: 'yugoslav-soltis',
      name: 'Yugoslav Attack: Soltis Variation',
      summary: 'Against 9.Bc4 Black brings the knight to e5 and stops the h-pawn with …h5.',
      moves: [
        ...yugoslavStart,
        step('Bc4', 'White aims the bishop at f7 and keeps it off …d5.', 'f1c4 c4f7:r'),
        step('Bd7', 'Black connects the rooks and prepares …Rc8.', 'c8d7'),
        step('O-O-O', 'White castles long — opposite-side castling means a race.', 'e1c1'),
        step(
          'Rc8',
          'The rook takes the c-file behind the c6 knight and defends it.',
          'a8c8 c8c6:b',
          'c4',
          {
            details:
              'The c6 knight still blocks the file, so the rook does not hit c4 yet; for now it defends c6. Once the knight jumps to e5, the rook and knight will both hit the c4 bishop, so White retreats it to b3 in advance.',
            badge: 'key-idea',
          },
        ),
        step('Bb3', 'The bishop steps back before …Ne5 can hit it with knight and rook.', 'c4b3'),
        step(
          'Ne5',
          'The knight eyes c4 to trade White’s bishop and opens the c-file.',
          'c6e5 e5c4:b c8c4:b',
          'c4',
          {
            details:
              'From e5 the knight heads for c4, where it can trade White’s dangerous b3 bishop or the e3 bishop. With the knight gone from c6, the c8 rook now sees all the way down the c-file.',
            badge: 'key-idea',
          },
        ),
        step('h4', 'White starts the h-pawn storm.', 'h2h4 h4h5:r'),
        step('h5', 'The Soltis: Black stops h4–h5 in its tracks.', 'h7h5', 'h5 g4', {
          details:
            'By putting a pawn on h5, Black stops White from opening the h-file with h5. White now needs g4 to open lines, which costs time.',
          whyNot:
            '12…Nc4 is the main alternative, but allowing h5 gives White a quick attack on the h-file.',
          badge: 'critical-defense',
        }),
        step('Bg5', 'White pressures f6 and e7.', 'e3g5 g5f6:r'),
        step(
          'Rc5',
          'The rook lifts to c5, guarding the e5 knight and preparing the sacrifice on c3.',
          'c8c5 c5e5:b c5c3:r',
          'c3',
          {
            details:
              'On c5 the rook protects the e5 knight along the fifth rank and prepares the exchange sacrifice …Rxc3 when it wrecks White’s king. It does not reach g5 yet, because its own knight on e5 blocks the rank.',
            badge: 'key-idea',
          },
        ),
        step('Kb1', 'White tucks the king away.', 'c1b1'),
        step('Re8', 'Black prepares …Bh6 or …Qa5 while keeping e7 protected.', 'f8e8 c5c3:b'),
      ],
    },
    {
      id: 'yugoslav-d5',
      name: 'Yugoslav Attack: 9.O-O-O d5',
      summary: 'Against immediate long castling Black strikes in the centre with a pawn offer.',
      moves: [
        ...yugoslavStart,
        step('O-O-O', 'White castles long immediately.', 'e1c1'),
        step(
          'd5',
          'The central break: Black opens lines toward White’s king before the kingside attack lands.',
          'd6d5 d5e4:r',
          'd5',
          {
            details:
              'Black offers a pawn to open the centre. After …Nxd5 the f6 square is cleared, so the g7 bishop sees down the long diagonal toward White’s queenside king.',
            whyNot: 'Slow moves like 9…Bd7 allow White to play Bc4 or g4 with the attack.',
            badge: 'pawn-break',
          },
        ),
        step('exd5', 'White takes the pawn.', 'e4d5'),
        step(
          'Nxd5',
          'Black recaptures, unmasking the g7 bishop against the d4 knight.',
          'f6d5 g7d4:r d5c3:r d5e3:r',
          'd4:r',
          {
            details:
              'With f6 cleared, the g7 bishop hits the d4 knight, which blocks the diagonal toward b2. The c6 knight attacks d4 as well, and the d5 knight hits c3 and e3. If the d4 knight moves away, the bishop’s diagonal opens toward b2.',
          },
        ),
        step('Nxc6', 'White trades knights.', 'd4c6'),
        step(
          'bxc6',
          'Black recaptures toward the centre; the b-file opens.',
          'b7c6 b8b2:b',
          undefined,
          {
            details: 'The b-file opens toward b2 and White’s king. The c6 pawn also controls d5.',
            badge: 'key-idea',
          },
        ),
        step('Bd4', 'White blocks the long diagonal.', 'e3d4', 'd4'),
        step('e5', 'Black kicks the blocker.', 'e7e5 e5d4:r'),
        step('Bc5', 'The bishop escapes with pressure on f8.', 'd4c5 c5f8:r'),
        step(
          'Be6',
          'Black ignores the exchange offer and develops with a strong centre.',
          'c8e6',
          'd5 e5',
          {
            details:
              'Black keeps the strong central pawns and develops. White can take the exchange, but Black gets lots of activity in return.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'classical-dragon',
      name: 'Classical Dragon',
      summary: 'Against 6.Be2 and kingside castling Black develops and prepares …d5.',
      moves: [
        ...dragonStart,
        step('Be2', 'The quiet Classical: White castles short.', 'f1e2'),
        step('Bg7', 'The Dragon bishop takes the long diagonal.', 'f8g7'),
        step('O-O', 'White castles.', 'e1g1'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Be3', 'White develops.', 'c1e3'),
        step('Nc6', 'Black develops and pressures d4.', 'b8c6 c6d4:r'),
        step('Nb3', 'The knight steps back to avoid trades.', 'd4b3'),
        step('Be6', 'Black prepares …d5 and …Rc8.', 'c8e6 d6d5:b', undefined, {
          details:
            'The bishop prepares …d5 and covers c4. In the quiet Classical, Black aims to free the position in the centre.',
          whyNot:
            '9…Bd7 also clears c8 for a rook, but the bishop on e6 controls c4, a useful outpost on the half-open c-file.',
          badge: 'key-idea',
        }),
        step('f4', 'White gains kingside space.', 'f2f4'),
        step(
          'Qc8',
          'Black backs up the e6 bishop and prepares …Bg4 to trade White’s good bishop.',
          'd8c8 e6g4:b',
          'g4',
          {
            details:
              'The queen lines up behind the e6 bishop on the c8–h3 diagonal, so after …Bg4 the bishop is supported and can trade White’s e2 bishop. The queen does not see c4 yet, because the c6 knight blocks the c-file.',
            badge: 'key-idea',
          },
        ),
      ],
    },
    {
      id: 'levenfish',
      name: 'Levenfish Variation',
      summary: 'Against 6.f4 Black blocks the e-file pressure and develops with …Nbd7–c5.',
      moves: [
        ...dragonStart,
        step('f4', 'The Levenfish: White threatens e5 at once.', 'f2f4 e4e5:r'),
        step('Nbd7', 'Black covers e5 with the knight.', 'b8d7 d7e5:b', 'e5', {
          details:
            'White threatens e5 kicking the f6 knight. The d7 knight covers e5 and stops it.',
          whyNot:
            '6…Bg7? runs into 7.e5, when the f6 knight is driven away and White’s centre gains time.',
          badge: 'critical-defense',
        }),
        step('Nf3', 'White adds support for e5.', 'd4f3'),
        step('Bg7', 'The Dragon bishop takes the long diagonal.', 'f8g7'),
        step('Bd3', 'White defends e4.', 'f1d3'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('O-O', 'White castles.', 'e1g1'),
        step(
          'Nc5',
          'The knight targets e4 and the d3 bishop — Black has comfortable play.',
          'd7c5 c5d3:r c5e4:r',
          undefined,
          {
            details:
              'The c5 knight hits the e4 pawn and the d3 bishop. Black has comfortable play and has neutralised White’s early aggression.',
            badge: 'turning-point',
          },
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'dragon-yugoslav-soltis-1',
      lineId: 'yugoslav-soltis',
      ply: 20,
      prompt: 'Why does Black play 10…Rc8?',
      correctAnswer: 'To take the c-file and guard c6, ready to hit c4 once the knight moves',
      distractors: [
        'To attack the c4 bishop at once',
        'To prepare …Rc5 immediately',
        'To support …b5 from c8',
      ],
      explanation:
        'The c6 knight still blocks the file, so the rook defends it for now. After …Ne5 the rook and knight both hit c4, which is why White plays Bb3.',
    },
    {
      id: 'dragon-yugoslav-soltis-2',
      lineId: 'yugoslav-soltis',
      ply: 22,
      prompt: 'Why does Black play 11…Ne5?',
      correctAnswer: 'To head for c4 and trade White’s attacking bishop',
      distractors: ['To attack the d4 knight', 'To prepare …Ng4', 'To defend the d7 bishop'],
      explanation:
        'The knight on c4 exchanges a key attacker, and the c-file opens for the c8 rook.',
    },
    {
      id: 'dragon-yugoslav-soltis-3',
      lineId: 'yugoslav-soltis',
      ply: 24,
      prompt: 'Why does Black play 12…h5?',
      correctAnswer: 'To stop h4–h5 from opening the h-file',
      distractors: ['To prepare …h4', 'To open the h-file for Black’s rook', 'To prepare …Bh6'],
      explanation: 'The Soltis blocks White’s main attacking lever.',
    },
    {
      id: 'dragon-yugoslav-soltis-4',
      lineId: 'yugoslav-soltis',
      ply: 26,
      prompt: 'Why does Black play 13…Rc5?',
      correctAnswer: 'To guard the e5 knight and prepare the …Rxc3 sacrifice',
      distractors: ['To attack the c2 pawn', 'To attack the g5 bishop', 'To prepare …Rb5'],
      explanation:
        'The rook defends e5 along the fifth rank (its own knight blocks the way to g5) and supports the exchange sacrifice on c3.',
    },
    {
      id: 'dragon-yugoslav-d5-1',
      lineId: 'yugoslav-d5',
      ply: 18,
      prompt: 'Why does Black play 9…d5?',
      correctAnswer: 'To open lines in the centre before White’s attack lands',
      distractors: ['To win the e4 pawn for free', 'To prepare …e5', 'To trap White’s knight'],
      explanation: 'Black sacrifices a pawn to open the g7 bishop toward White’s king.',
    },
    {
      id: 'dragon-yugoslav-d5-2',
      lineId: 'yugoslav-d5',
      ply: 20,
      prompt: 'Why does Black recapture 10…Nxd5?',
      correctAnswer: 'To unmask the g7 bishop against the d4 knight and hit c3 and e3',
      distractors: [
        'To open the g7 bishop’s diagonal all the way to b2 at once',
        'To defend the c6 knight',
        'To prepare …Nb4',
      ],
      explanation:
        'With f6 cleared, the g7 bishop attacks d4, but White’s d4 knight still blocks the diagonal toward b2.',
    },
    {
      id: 'dragon-yugoslav-d5-3',
      lineId: 'yugoslav-d5',
      ply: 24,
      prompt: 'Why does Black play 12…e5?',
      correctAnswer: 'To kick the d4 bishop that blocks the long diagonal',
      distractors: ['To prepare …e4', 'To defend the d5 knight', 'To open the f8 bishop'],
      explanation: 'Black drives away the blocker and gains a strong centre.',
    },
    {
      id: 'dragon-yugoslav-d5-4',
      lineId: 'yugoslav-d5',
      ply: 26,
      prompt: 'Why does Black play 13…Be6?',
      correctAnswer: 'To develop and keep a strong centre instead of saving the exchange',
      distractors: ['To prepare …Bh3', 'To prepare …Bxa2', 'To stop White’s Bc4'],
      explanation: 'The activity is worth more than the exchange.',
    },
    {
      id: 'dragon-classical-dragon-1',
      lineId: 'classical-dragon',
      ply: 12,
      prompt: 'Why does Black play 6…Bg7?',
      correctAnswer: 'To place the bishop on the long diagonal',
      distractors: ['To prepare …Bh6', 'To pin the c3 knight', 'To stop White’s f4'],
      explanation: 'The Dragon bishop is Black’s key piece.',
    },
    {
      id: 'dragon-classical-dragon-2',
      lineId: 'classical-dragon',
      ply: 16,
      prompt: 'Why does Black play 8…Nc6?',
      correctAnswer: 'To develop and pressure d4',
      distractors: ['To prepare …Nb4', 'To stop White’s Nb5', 'To prepare …Na5'],
      explanation: 'The knight develops with pressure on White’s knight.',
    },
    {
      id: 'dragon-classical-dragon-3',
      lineId: 'classical-dragon',
      ply: 18,
      prompt: 'Why does Black play 9…Be6?',
      correctAnswer: 'To prepare …d5 and …Rc8',
      distractors: ['To prepare …Bh3', 'To prepare …f5', 'To stop White’s f4'],
      explanation: 'The bishop covers c4 and prepares the central break.',
    },
    {
      id: 'dragon-classical-dragon-4',
      lineId: 'classical-dragon',
      ply: 20,
      prompt: 'Why does Black play 10…Qc8?',
      correctAnswer: 'To back up the e6 bishop and prepare …Bg4',
      distractors: ['To prepare …Qc7', 'To attack the c2 pawn', 'To attack the c4 square'],
      explanation:
        'The queen supports the bishop on the c8–h3 diagonal; …Bg4 then trades White’s good e2 bishop. The c6 knight blocks the queen from c4.',
    },
    {
      id: 'dragon-levenfish-1',
      lineId: 'levenfish',
      ply: 12,
      prompt: 'Why does Black play 6…Nbd7?',
      correctAnswer: 'To cover e5 and stop White’s e5 thrust',
      distractors: ['To prepare …Nb6', 'To defend the d6 pawn', 'To prepare …e5'],
      explanation: 'White threatened e5 hitting the f6 knight.',
    },
    {
      id: 'dragon-levenfish-2',
      lineId: 'levenfish',
      ply: 14,
      prompt: 'Why does Black play 7…Bg7?',
      correctAnswer: 'To develop the Dragon bishop on the long diagonal',
      distractors: ['To prepare …Bh6', 'To pin the c3 knight', 'To stop White’s f5'],
      explanation: 'Now that e5 is covered, Black develops.',
    },
    {
      id: 'dragon-levenfish-3',
      lineId: 'levenfish',
      ply: 16,
      prompt: 'Why does Black play 8…O-O?',
      correctAnswer: 'To get the king safe before opening the position',
      distractors: ['To prepare …f5', 'To unpin the d7 knight', 'To prepare …Re8'],
      explanation: 'King safety first in an open position.',
    },
    {
      id: 'dragon-levenfish-4',
      lineId: 'levenfish',
      ply: 18,
      prompt: 'Why does Black play 9…Nc5?',
      correctAnswer: 'To hit the e4 pawn and the d3 bishop',
      distractors: ['To prepare …Na4', 'To defend the d6 pawn', 'To prepare …b5'],
      explanation: 'The knight puts pressure on White’s centre.',
    },
  ],
  modelGame: {
    title: 'Dragon miniature: the exchange sacrifice on c3',
    white: 'White',
    black: 'Black',
    year: null,
    event: 'Instructive miniature composed for Magnum-Chess (not a historical game)',
    result: '0-1',
    summary:
      'A short composed game showing the Dragon’s queenside race in the Yugoslav Attack: …Ne5–c4 trades White’s attacking bishop, …Qa5 and …Rxc3 rip open the long-castled king, and White’s slow h-pawn capture allows a queen mate on a1. It is labelled as composed because no historical Dragon score could be verified for this course.',
    moves: modelGameMoves(
      '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3 Ne5 12.g4 Nc4 13.Bxc4 Rxc4 14.h4 Qa5 15.h5 Rxc3 16.bxc3 Qxa2 17.hxg6 Qa1#',
      {
        '7.': ['The Yugoslav Attack: f3, Qd2 and long castling.', 'f2f3 g2g4:r'],
        '10...': ['…Rc8 takes the half-open c-file at once.', 'a8c8 c8c3:r'],
        '12...': ['…Nc4 forces the trade of White’s most dangerous attacker.', 'e5c4 c4b3:r'],
        '14...': ['…Qa5 joins the attack, eyeing a2 and c3.', 'd8a5 a5a2:r a5c3:r'],
        '15...': [
          '…Rxc3! The thematic exchange sacrifice shatters White’s king cover.',
          'c4c3:r',
          'c3:r',
        ],
        '16...': ['…Qxa2 threatens …Qa1 mate.', 'a5a2 a2a1:r', 'a1:r'],
        '17.': ['White opens the h-file, but it is too slow.', 'h5g6'],
        '17...': [
          '…Qa1# — the king has no escape squares. The Dragon bishop and queen ruled the queenside.',
          'a2a1:r',
          'c1:r b2 b1',
        ],
      },
    ),
  },
};
