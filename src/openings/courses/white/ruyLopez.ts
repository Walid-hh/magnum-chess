import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const start = [
  step('e4', 'Claims the centre.', 'e2e4'),
  step('e5', 'Black answers symmetrically.', 'e7e5'),
  step('Nf3', 'Develops with an attack on e5.', 'g1f3 f3e5:r'),
  step('Nc6', 'Defends e5.', 'b8c6 c6e5:b'),
  step(
    'Bb5',
    'The Ruy Lopez: attacks the defender of e5, building long-term pressure.',
    'f1b5 b5c6:r',
    'c6:r e5:r',
    {
      details:
        'There is no immediate threat to win e5 (Bxc6 dxc6 Nxe5? Qd4 regains it), but the pressure on c6 lasts the whole game and ties Black to the defence of e5.',
      whyNot:
        '3.Bc4 (the Italian) aims at f7 instead; it is more direct but easier for Black to neutralise with …Nf6 and …d5 ideas.',
      badge: 'key-idea',
    },
  ),
];

const morphy = [
  ...start,
  step('a6', 'The Morphy Defence: asks the bishop a question at once.', 'a7a6 a6b5:r', undefined, {
    details:
      'Black puts the question now so that …b5 later comes with gain of time. Taking on c6 is possible, but that is the Exchange Variation.',
  }),
  step('Ba4', 'Keeps the pin-like pressure on c6.', 'b5a4 a4e8:r'),
  step('Nf6', 'Develops and counterattacks e4.', 'g8f6 f6e4:r'),
  step(
    'O-O',
    'White castles: e4 is indirectly defended because …Nxe4 runs into Re1.',
    'e1g1',
    undefined,
    {
      details:
        'If Black grabs …Nxe4, Re1 and d4 regain the pawn with the e-file open toward Black’s uncastled king.',
    },
  ),
  step('Be7', 'The Closed Ruy Lopez: Black prepares to castle.', 'f8e7'),
  step('Re1', 'Defends e4, so Bxc6 followed by Nxe5 now becomes a real threat.', 'f1e1 e1e4:b'),
  step('b5', 'Black gets rid of the annoying bishop’s pressure.', 'b7b5 b5a4:r'),
  step('Bb3', 'The bishop retreats to its ideal diagonal toward f7.', 'a4b3 b3f7:r', 'f7'),
];

export const ruyLopez: OpeningCourse = {
  id: 'ruy-lopez',
  name: 'Ruy Lopez',
  side: 'white',
  skillLevel: 'Advanced',
  eco: 'C60–C99',
  tagline: 'Pressure the e5 pawn indirectly and win a long manoeuvring battle.',
  thumbnail: courseThumbnail(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']),
  history: {
    origin:
      'Named after Ruy López de Segura, a Spanish priest who analysed 3.Bb5 in his 1561 book on chess, which is why it is also called the Spanish Game. The move had already appeared in the Göttingen manuscript of the 1490s.',
    eraAndMasters:
      'From Steinitz onward it became the main battleground of 1.e4 e5. Capablanca, Lasker, Fischer (who revived the Exchange Variation), Karpov and Kasparov all built careers on it, and Frank Marshall unveiled his famous attack against Capablanca in New York 1918. The Breyer, named after Gyula Breyer, became a Spassky favourite.',
    modernRole:
      'Still the ultimate test of 1…e5. Kramnik’s Berlin Wall in his 2000 match with Kasparov forced new ideas such as the anti-Berlin 4.d3, and the Closed Ruy, Marshall and Berlin remain central in elite play today.',
  },
  plan: {
    summary:
      'White attacks the knight that defends e5, castles, and builds the c3–d4 centre with h3 to prevent …Bg4. In the Closed Ruy Lopez White reroutes the b1 knight via d2–f1–g3 toward the kingside while the c2 bishop eyes Black’s king. White also needs a clear answer to the Berlin and Marshall systems.',
    strategicGoals: [
      'Maintain pressure on e5 so Black is always tied to its defence.',
      'Build c3, h3 and d4 to own the centre without allowing …Bg4 or …Nxd4 tricks.',
      'Regroup with Nbd2–f1–g3 and attack on the kingside.',
      'In the Exchange Variation, use the 4-vs-3 kingside majority in the endgame.',
    ],
    pawnStructure:
      'The Closed Ruy Lopez keeps a big c3–d4–e4 centre against Black’s d6–e5. After d5 the centre locks and play moves to the wings; after dxe5 the d-file opens.',
    keyIdeas: [
      'h3 before d4 stops …Bg4 from pinning the f3 knight.',
      'The Spanish bishop retreats a4–b3–c2 to stay on the b1–h7 diagonal.',
      'Nbd2–f1–g3 is the signature knight manoeuvre.',
      'In the Exchange Variation, Bxc6 trades for a better pawn structure.',
    ],
    piecePlacement: [
      'The Spanish bishop travels b5–a4–b3, then c2 to guard e4 and aim at h7.',
      'Rook on e1 behind the e4 pawn; the queen stays on d1 or goes to e2/d3.',
      'The b1 knight goes d2–f1–g3 (or e3) toward f5 and h5.',
      'The dark-squared bishop goes to e3, g5 or b2 depending on the structure.',
    ],
    opponentCounterplay: [
      '…b5 and …Na5 to chase or trade off the Spanish bishop.',
      'The Marshall pawn sacrifice …d5 for a direct kingside attack.',
      '…Nxe4 counterattacks in the Berlin and Open variations.',
      '…Bg4 pins and …c5 or …exd4 pressure against White’s centre.',
      'Kingside play with …Nh5–f4 or …f5 once the centre is closed.',
    ],
    commonMistakes: [
      'Playing Bxc6 then Nxe5 too early: after 4.Bxc6 dxc6 5.Nxe5? Qd4 Black regains the pawn with the better game.',
      'Pushing d4 before h3, allowing …Bg4 to pin the f3 knight and pressure d4.',
      'Falling into the Noah’s Ark trap: after an early Nxd4, …c5 and …c4 can trap the bishop on b3.',
      'Forgetting the bishop’s c2 retreat, so …Na5 trades off White’s best attacking piece.',
    ],
  },
  lines: [
    {
      id: 'closed-breyer',
      name: 'Closed: Breyer Variation',
      summary: 'The deepest classical line: Black reroutes the c6 knight, White builds the centre.',
      moves: [
        ...morphy,
        step('d6', 'Supports e5 and opens the c8 bishop.', 'd7d6'),
        step('c3', 'Prepares d4 and gives the bishop a retreat square on c2.', 'c2c3', 'c2'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('h3', 'Prevents …Bg4 before White plays d4.', 'h2h3', 'g4', {
          details:
            'If d4 came first, …Bg4 would pin the f3 knight and add pressure on d4. h3 is slow but essential in the Closed Ruy.',
          whyNot: '9.d4 at once allows …Bg4, pinning the knight that defends d4.',
          badge: 'key-idea',
        }),
        step(
          'Nb8',
          'The Breyer: the knight returns to b8 to go to d7, keeping c-pawn flexible.',
          'c6b8 b8d7',
          undefined,
          {
            details:
              'Gyula Breyer’s paradoxical idea: from d7 the knight supports e5 and frees the c-pawn for …c5, while the b7 bishop gets the long diagonal.',
            badge: 'critical-defense',
          },
        ),
        step('d4', 'White builds the full centre.', 'd2d4', 'd4 e4', {
          details:
            'With the king safe and the rook on e1 supporting e4, White can challenge Black’s e5 pawn. The d4 pawn also opens the c1 bishop’s diagonal and lets White choose when to exchange in the centre.',
          badge: 'pawn-break',
        }),
        step('Nbd7', 'The knight supports e5 from d7.', 'b8d7 d7e5:b'),
        step('Nbd2', 'Begins White’s own knight manoeuvre.', 'b1d2 d2f1'),
        step('Bb7', 'Black’s bishop hits e4.', 'c8b7 b7e4:r'),
        step('Bc2', 'The bishop drops back to guard e4 and aim at h7.', 'b3c2 c2h7:r', 'e4:b', {
          details:
            'On c2 the bishop is safe from …Na5 and …c4 tricks, defends e4 against the b7 bishop and aims at Black’s king.',
        }),
        step('Re8', 'Black prepares …Bf8 and …g6.', 'f8e8'),
        step('Nf1', 'Heading for g3, where the knight eyes f5 and h5.', 'd2f1 f1g3', 'f5'),
      ],
    },
    {
      id: 'berlin-endgame',
      name: 'Berlin Defence: the endgame',
      summary:
        'Black’s solid “Berlin Wall”. White gets a kingside majority and a slight lasting edge.',
      moves: [
        ...start,
        step('Nf6', 'The Berlin: counterattacks e4 immediately.', 'g8f6 f6e4:r', undefined, {
          details:
            'Instead of …a6, Black hits e4 at once. It leads to the famously solid “Berlin Wall” endgame.',
          badge: 'critical-defense',
        }),
        step('O-O', 'White castles, allowing the capture.', 'e1g1', undefined, {
          whyNot:
            '4.d3 (the anti-Berlin) keeps queens on and avoids the endgame, at the cost of a quieter game.',
        }),
        step('Nxe4', 'Black accepts.', 'f6e4'),
        step('d4', 'White opens the centre to exploit Black’s uncastled king.', 'd2d4 d4e5:r'),
        step('Nd6', 'The knight attacks the b5 bishop.', 'e4d6 d6b5:r'),
        step('Bxc6', 'White trades the bishop.', 'b5c6'),
        step('dxc6', 'Black recaptures toward the centre, opening the d-file.', 'd7c6'),
        step('dxe5', 'White chases the knight.', 'd4e5 e5d6:r'),
        step('Nf5', 'The knight retreats to f5.', 'd6f5'),
        step('Qxd8+', 'Queens are traded: the famous Berlin endgame.', 'd1d8', undefined, {
          details:
            'Black loses the right to castle and has doubled c-pawns, but gets the bishop pair and a solid position. White plays for the healthy kingside majority.',
          badge: 'turning-point',
        }),
        step('Kxd8', 'Black loses castling rights but has the bishop pair.', 'e8d8', 'd8'),
        step('Nc3', 'Develops and covers e4.', 'b1c3'),
        step('Ke8', 'The king walks back to safety.', 'd8e8'),
        step(
          'h3',
          'Takes g4 from Black’s pieces; White plans g4 and a kingside pawn majority push.',
          'h2h3 g2g4:b',
          'e5:b',
          {
            details:
              'White’s kingside majority (e5, f2, g2, h2 vs f7, g7, h7) is the long-term trump; h3 and g4 kick the f5 knight and gain space.',
          },
        ),
      ],
    },
    {
      id: 'exchange-variation',
      name: 'Exchange Variation',
      summary: 'Fischer’s weapon: give up the bishop for a healthier pawn majority.',
      moves: [
        ...start,
        step('a6', 'The Morphy Defence.', 'a7a6'),
        step('Bxc6', 'White exchanges, doubling Black’s c-pawns.', 'b5c6', undefined, {
          details:
            'White gives up the bishop pair for a lasting structural edge: Black’s doubled c-pawns cannot create a passed pawn, while White’s kingside majority can.',
          badge: 'turning-point',
        }),
        step('dxc6', 'Recapturing toward the centre opens the d-file for Black.', 'd7c6'),
        step('O-O', 'Castles; Nxe5 is now a threat.', 'e1g1 f3e5:r', undefined, {
          details:
            'Grabbing at once with Nxe5? fails to …Qd4. After castling, Nxe5 is a real threat because …Qd4 can be met by Nf3 and Re1 ideas.',
          whyNot: '5.Nxe5? Qd4 forks e5 and e4, and Black regains the pawn with a good game.',
        }),
        step('f6', 'Black defends e5 with the f-pawn.', 'f7f6', 'e5'),
        step('d4', 'Opens the centre and heads for an endgame.', 'd2d4'),
        step('exd4', 'Black captures.', 'e5d4'),
        step(
          'Nxd4',
          'White recaptures; the 4-vs-3 kingside majority is established.',
          'f3d4',
          'e4 f2 g2 h2',
          {
            details:
              'With the queens likely coming off, White plays for a long endgame where the healthy kingside majority can create a passed pawn.',
            badge: 'key-idea',
          },
        ),
        step('c5', 'Black kicks the knight.', 'c6c5'),
        step('Nb3', 'The knight retreats, offering a queen trade.', 'd4b3'),
        step('Qxd1', 'Black trades queens.', 'd8d1'),
        step('Rxd1', 'Recaptures with the rook on the open d-file.', 'f1d1'),
        step('Bg4', 'Black develops with tempo on the rook.', 'c8g4 g4d1:r'),
        step('f3', 'Blocks and supports e4.', 'f2f3'),
        step('Be6', 'The bishop retreats.', 'g4e6'),
        step('Nc3', 'Develops.', 'b1c3'),
        step('Bd6', 'Black develops.', 'f8d6'),
        step(
          'Be3',
          'Completes development. White plays for the healthy kingside majority.',
          'c1e3',
          'e4 f3 g2 h2',
        ),
      ],
    },
    {
      id: 'marshall-attack',
      name: 'Facing the Marshall Attack',
      summary: 'Black sacrifices a pawn for a kingside attack. White must know how to defend.',
      moves: [
        ...morphy,
        step('O-O', 'Black castles, inviting the Marshall.', 'e8g8'),
        step('c3', 'Prepares d4; also gives the bishop c2.', 'c2c3', undefined, {
          whyNot:
            'Anti-Marshall moves like 8.a4 or 8.h3 avoid the gambit entirely; c3 accepts the challenge.',
        }),
        step(
          'd5',
          'The Marshall Attack: a pawn sacrifice to open lines.',
          'd7d5 d5e4:r',
          undefined,
          {
            details:
              'Black gives a pawn to open lines toward White’s king while White’s queenside pieces are still at home.',
            badge: 'pawn-break',
          },
        ),
        step('exd5', 'White accepts.', 'e4d5'),
        step('Nxd5', 'Black recaptures.', 'f6d5'),
        step('Nxe5', 'White wins a pawn.', 'f3e5'),
        step('Nxe5', 'Black trades knights.', 'c6e5'),
        step('Rxe5', 'White is a pawn up.', 'e1e5'),
        step('c6', 'Supports d5 and prepares …Bd6.', 'c7c6'),
        step('d4', 'Opens the c1 bishop and supports the rook.', 'd2d4'),
        step('Bd6', 'Attacks the rook with tempo.', 'e7d6 d6e5:r'),
        step('Re1', 'The rook retreats to defend the back rank.', 'e5e1', undefined, {
          details:
            'The rook returns to guard the first rank and the e-file; White must now meet …Qh4 and …Qh3 threats against h2 and g2.',
          badge: 'critical-defense',
        }),
        step('Qh4', 'Black’s queen swings to the kingside.', 'd8h4 h4h2:r', 'h2:r'),
        step('g3', 'Covers h2 and kicks the queen.', 'g2g3', undefined, {
          details:
            'g3 stops …Qxh2+ but weakens the light squares around White’s king, which is why Black’s queen heads for h3.',
          badge: 'critical-defense',
        }),
        step(
          'Qh3',
          'The queen settles on h3. White must defend accurately with Be3, Qd3 and Nd2.',
          'h4h3 h3h2:r',
          'g2:r h2:r',
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'ruy-lopez-breyer-1',
      lineId: 'closed-breyer',
      ply: 5,
      prompt: 'Why does White play Bb5 in the Ruy Lopez?',
      correctAnswer: 'To pressure the c6 knight, the defender of e5, for the long term.',
      distractors: [
        'To win the e5 pawn by force with Bxc6 and Nxe5.',
        'To pin the c6 knight to Black’s queen.',
        'To prepare Ba4 and b4 attacking the a-pawn.',
      ],
      explanation:
        'There is no immediate threat, but the pressure on c6 ties Black to e5 throughout the game.',
    },
    {
      id: 'ruy-lopez-breyer-2',
      lineId: 'closed-breyer',
      ply: 11,
      prompt: 'What threat does Re1 create?',
      correctAnswer: 'Bxc6 followed by Nxe5, since e4 is now defended.',
      distractors: [
        'Rxe5 winning a pawn immediately.',
        'Re3–g3 and a rook attack on g7.',
        'Bxf7+ winning the f7 pawn.',
      ],
      explanation: 'With e4 guarded by the rook, removing the c6 defender really would win e5.',
    },
    {
      id: 'ruy-lopez-breyer-3',
      lineId: 'closed-breyer',
      ply: 17,
      prompt: 'Why does White play h3 before d4?',
      correctAnswer: 'To prevent …Bg4 pinning the f3 knight, which defends d4.',
      distractors: [
        'To prepare g4 and a kingside pawn storm.',
        'To prepare Nh2 and an immediate f4 break.',
        'To prepare Bh2 and a kingside fianchetto.',
      ],
      explanation:
        'With …Bg4 ruled out, White can build the d4 centre without the f3 knight being pinned.',
    },
    {
      id: 'ruy-lopez-breyer-4',
      lineId: 'closed-breyer',
      ply: 18,
      prompt: 'What is the idea of Black’s paradoxical …Nb8?',
      correctAnswer: 'To reroute the knight to d7, freeing the c-pawn and the long diagonal.',
      distractors: [
        'To prepare …Nc6–a5 trapping the b3 bishop.',
        'To defend the a6 pawn.',
        'To prepare …c6 and …Qc7 queenside castling.',
      ],
      explanation:
        'From d7 the knight supports e5; the c-pawn can go to c5 and the b7 bishop gets the long diagonal.',
    },
    {
      id: 'ruy-lopez-breyer-5',
      lineId: 'closed-breyer',
      ply: 23,
      prompt: 'Why does the bishop drop back to c2?',
      correctAnswer: 'To guard e4 against the b7 bishop and aim at h7.',
      distractors: [
        'To escape a pin from Black’s queen.',
        'To prepare Bb1 and a queenside attack.',
        'To defend the c3 pawn against …b4.',
      ],
      explanation: 'On c2 the bishop is safe, defends e4 and points at Black’s kingside.',
    },
    {
      id: 'ruy-lopez-berlin-1',
      lineId: 'berlin-endgame',
      ply: 9,
      prompt: 'Why does White play d4 after …Nxe4?',
      correctAnswer: 'To open the centre while Black’s king is still uncastled.',
      distractors: [
        'To trap the e4 knight with f3.',
        'To defend the b5 bishop.',
        'To prepare d5 and win the c6 knight.',
      ],
      explanation:
        'White regains the pawn with an open centre; Black answers …Nd6 to hit the b5 bishop.',
    },
    {
      id: 'ruy-lopez-berlin-2',
      lineId: 'berlin-endgame',
      ply: 11,
      prompt: 'Why does White exchange with Bxc6?',
      correctAnswer:
        'The bishop is attacked by the d6 knight, and the trade gives Black doubled c-pawns.',
      distractors: [
        'To win the c6 knight for nothing.',
        'To prepare Bxd7+ and a check.',
        'To open the b-file for White’s rook.',
      ],
      explanation:
        'After …dxc6 Black’s queenside majority is crippled, which matters in the coming endgame.',
    },
    {
      id: 'ruy-lopez-berlin-3',
      lineId: 'berlin-endgame',
      ply: 15,
      prompt: 'What does Qxd8+ lead to?',
      correctAnswer:
        'The Berlin endgame: Black loses castling rights, White plays for the kingside majority.',
      distractors: [
        'A forced mate after Kxd8 and Rd1.',
        'The win of Black’s f5 knight.',
        'A drawn ending by force.',
      ],
      explanation:
        'Black gets the bishop pair; White has the healthier pawn majority and the slightly better long-term chances.',
    },
    {
      id: 'ruy-lopez-berlin-4',
      lineId: 'berlin-endgame',
      ply: 19,
      prompt: 'What is the idea behind h3 in the Berlin endgame?',
      correctAnswer: 'To prepare g4, kicking the f5 knight and advancing the kingside majority.',
      distractors: [
        'To stop …Bb4 pinning the c3 knight.',
        'To prepare Bh6 trading bishops.',
        'To stop …h5–h4 trapping White’s knight.',
      ],
      explanation: 'White’s trump is the 4-vs-3 kingside majority; h3 and g4 put it to work.',
    },
    {
      id: 'ruy-lopez-exchange-1',
      lineId: 'exchange-variation',
      ply: 7,
      prompt: 'Why does White give up the bishop with Bxc6?',
      correctAnswer: 'To double Black’s c-pawns and get a healthier pawn majority for the endgame.',
      distractors: [
        'To win the e5 pawn by force next move.',
        'Because the bishop was trapped on b5.',
        'To open the b-file for White’s rook.',
      ],
      explanation:
        'Fischer’s weapon: the structural edge (a 4-vs-3 kingside majority) lasts into the endgame.',
    },
    {
      id: 'ruy-lopez-exchange-2',
      lineId: 'exchange-variation',
      ply: 9,
      prompt: 'Why doesn’t White take on e5 immediately, playing O-O first?',
      correctAnswer:
        'Nxe5 at once fails to …Qd4 forking e5 and e4; after castling it is a real threat.',
      distractors: [
        'Because Black threatens …Bb4+ winning the e4 pawn.',
        'To prepare Re1 and win the e5 pawn with a pin.',
        'Because Black threatens …Bg4 winning the queen.',
      ],
      explanation:
        'After O-O, …Qd4 can be met by Nf3, so Black must defend e5 with …f6 or similar.',
    },
    {
      id: 'ruy-lopez-exchange-3',
      lineId: 'exchange-variation',
      ply: 13,
      prompt: 'What does Nxd4 establish?',
      correctAnswer: 'A 4-vs-3 kingside pawn majority for White.',
      distractors: [
        'An isolated queen’s pawn for Black.',
        'A passed d-pawn for White.',
        'A knight outpost on f5 that cannot be challenged.',
      ],
      explanation:
        'White’s e, f, g and h pawns face only three Black pawns; Black’s doubled c-pawns cannot make a passer.',
    },
    {
      id: 'ruy-lopez-marshall-1',
      lineId: 'marshall-attack',
      ply: 16,
      prompt: 'What is Black’s idea with …d5?',
      correctAnswer: 'The Marshall Attack: sacrifice a pawn to open lines toward White’s king.',
      distractors: [
        'To win the e4 pawn for free.',
        'To trap the b3 bishop with …c4.',
        'To prepare …d4 and a queenside space grab.',
      ],
      explanation: 'Black gives a pawn for rapid development and a dangerous kingside initiative.',
    },
    {
      id: 'ruy-lopez-marshall-2',
      lineId: 'marshall-attack',
      ply: 25,
      prompt: 'Why does the rook retreat to e1?',
      correctAnswer: 'To guard the back rank and the e-file against Black’s coming attack.',
      distractors: [
        'To prepare Re3–h3 attacking h7.',
        'To defend the d4 pawn from …Bxh2+.',
        'To unpin the f2 pawn.',
      ],
      explanation:
        'With Black’s queen about to swing to h4/h3, the rook is needed on the first rank.',
    },
    {
      id: 'ruy-lopez-marshall-3',
      lineId: 'marshall-attack',
      ply: 27,
      prompt: 'Why does White play g3 against …Qh4?',
      correctAnswer: 'To cover h2 and kick the queen, at the cost of weakening the light squares.',
      distractors: [
        'To prepare Bg2 and a fianchetto attack.',
        'To trap Black’s queen on h4.',
        'To open the g-file for a rook.',
      ],
      explanation:
        '…Qxh2+ was threatened; after g3 the queen settles on h3 and White must defend accurately.',
    },
  ],
  modelGame: {
    title: 'The Tarrasch Trap',
    white: 'Siegbert Tarrasch',
    black: 'Georg Marco',
    year: 1892,
    event: 'Dresden',
    result: '1-0',
    summary:
      'Tarrasch shows the power of pressure on e5: after Black castles too early, White trades on c6, wins the e5 pawn and traps Black’s pieces in a rook-and-bishop combination.',
    moves: modelGameMoves(
      '1.e4 e5 2.Nf3 Nc6 3.Bb5 d6 4.d4 Bd7 5.Nc3 Nf6 6.O-O Be7 7.Re1 O-O 8.Bxc6 Bxc6 9.dxe5 dxe5 10.Qxd8 Raxd8 11.Nxe5 Bxe4 12.Nxe4 Nxe4 13.Nd3 f5 14.f3 Bc5+ 15.Nxc5 Nxc5 16.Bg5 Rd5 17.Be7 Re8 18.c4',
      {
        '3.': ['The Ruy Lopez: pressure on e5 through the c6 knight.', 'b5c6:r', 'e5:r'],
        '7...': ['Castling here is the error: the e5 pawn falls.', '', 'e5:r'],
        '8.': ['Removing the defender of e5.', 'b5c6'],
        '11.': ['White wins the e5 pawn.', 'f3e5'],
        '13.': ['Nd3 pins the e4 knight on the e-file against e7.', 'e1e8:r', 'e4:r'],
        '17.': ['Be7! attacks the rook on f8 and the knight on c5.', 'e7f8:r e7c5:r'],
        '18.': ['c4 wins material: the rook on d5 and knight on c5 are both caught.', 'c4d5:r'],
      },
    ),
  },
};
