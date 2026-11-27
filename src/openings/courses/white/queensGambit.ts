import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const qgStart = [
  step('d4', 'Claims the centre and frees the c1 bishop.', 'd2d4'),
  step('d5', 'Black takes an equal share of the centre.', 'd7d5'),
  step(
    'c4',
    'The Queen’s Gambit: offers the c-pawn to deflect Black’s d5 pawn from the centre.',
    'c2c4 c4d5:r',
    'd5:r',
    {
      details:
        'It is not a true gambit: if Black takes on c4, White can usually regain the pawn with e3 and Bxc4. The real aim is to lure the d5 pawn away so White can build e4–d4.',
      badge: 'key-idea',
    },
  ),
];

export const queensGambit: OpeningCourse = {
  id: 'queens-gambit',
  name: 'Queen’s Gambit',
  side: 'white',
  skillLevel: 'Intermediate',
  eco: 'D06–D69',
  tagline: 'Pressure d5 with c4, win the centre, and squeeze with lasting structural plans.',
  thumbnail: courseThumbnail(['d4', 'd5', 'c4']),
  history: {
    origin:
      'One of the oldest openings on record: it appears in the Göttingen manuscript of the 1490s. In the 18th century Philip Stamma of Aleppo analysed it, which is why the accepted line was long called the “Aleppo Gambit”.',
    eraAndMasters:
      'It became the dominant opening of master chess from the late 19th century, shaped by Steinitz, Tarrasch, Rubinstein and Capablanca. In the 1927 Capablanca–Alekhine world championship match the Queen’s Gambit Declined was played in the vast majority of games.',
    modernRole:
      'It remains a backbone of elite 1.d4 repertoires, from Karpov and Kasparov to Kramnik, Carlsen and Ding. The 2020 series “The Queen’s Gambit” made its name famous far beyond the chess world.',
  },
  plan: {
    summary:
      'White attacks Black’s d5 pawn with c4 to win central control. Against the Declined White develops naturally (Nc3, Bg5, e3, Nf3, Rc1) and either presses on the c-file or, after an exchange on d5, runs the minority attack with b4–b5. Against the Accepted White regains the pawn and plays with a strong centre or an active isolated queen’s pawn.',
    strategicGoals: [
      'Pressure d5 with c4, Nc3 and Bg5 (pinning the f6 defender).',
      'Use the half-open c-file with Rc1 and Qc2.',
      'In the Exchange structure, push b4–b5 to create a weak c6 pawn (minority attack).',
      'Against the Queen’s Gambit Accepted, regain c4 with Bxc4 and build a mobile centre.',
    ],
    pawnStructure:
      'Carlsbad structure (after cxd5 exd5): White’s c-pawn is gone, Black has d5 and c6, and White attacks with b-pawn and a-pawn. QGA/Slav lines often lead to an isolated d4 pawn or a d4–e3 centre against …c6/…e6.',
    keyIdeas: [
      'The gambit pawn cannot be held by Black safely — …dxc4 gives up the centre.',
      'Bg5 pins the f6 knight and increases pressure on d5.',
      'Minority attack: Rab1, b4, b5 to create a backward c-pawn.',
      'Black’s freeing break is …c5 or …e5; delay it with accurate development.',
    ],
    piecePlacement: [
      'Knight on c3 pressuring d5; the king’s knight on f3, or e2 in the Exchange Variation.',
      'Dark-squared bishop on g5 pinning the f6 knight (or f4 in modern lines).',
      'Light-squared bishop on d3 toward h7, or c4 after regaining the gambit pawn.',
      'Queen on c2 or e2; rooks on c1 and d1, or b1 for the minority attack.',
    ],
    opponentCounterplay: [
      'Freeing breaks …c5 and …e5 to challenge White’s centre.',
      'Capablanca’s …dxc4 and …Nd5 manoeuvre to trade pieces and relieve the cramp.',
      'In the Accepted and Slav, …b5 to hold the c4 pawn and …Bf5/…Bg4 activity.',
      'Kingside play with …Ne4 or …Nf8–g6 in the Carlsbad structure.',
      '…Bb4 pins on the c3 knight to fight for e4.',
    ],
    commonMistakes: [
      'Trying to defend c4 with b3 or Qa4 too early instead of simply developing.',
      'Letting …b5 hold the extra c4 pawn in the Slav by forgetting a4.',
      'Grabbing on b7 with the queen and losing time while Black develops with tempo.',
      'Starting the minority attack before stopping …Ne4 or kingside counterplay.',
    ],
  },
  lines: [
    {
      id: 'qgd-orthodox',
      name: 'Declined: Orthodox Defence',
      summary: 'Classical development with Bg5 and Rc1, meeting Capablanca’s freeing manoeuvre.',
      moves: [
        ...qgStart,
        step('e6', 'Black supports d5 solidly — the Queen’s Gambit Declined.', 'e7e6', 'd5'),
        step('Nc3', 'Adds a third attacker to d5.', 'b1c3 c3d5:r'),
        step('Nf6', 'Defends d5.', 'g8f6 f6d5:b'),
        step('Bg5', 'Pins the knight that guards d5.', 'c1g5 g5d8:r', 'f6:r', {
          details:
            'The f6 knight is a key defender of d5. Pinning it adds indirect pressure and develops the bishop outside the e3 pawn chain.',
          whyNot:
            '5.e3 first would lock the c1 bishop behind the pawns; develop it before closing the chain.',
          badge: 'key-idea',
        }),
        step('Be7', 'Breaks the pin.', 'f8e7'),
        step('e3', 'Opens the f1 bishop and supports d4.', 'e2e3'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Nf3', 'Develops and controls e5.', 'g1f3 f3e5'),
        step('Nbd7', 'Prepares …c5 or …e5 to free the position.', 'b8d7'),
        step(
          'Rc1',
          'The rook takes the c-file early, anticipating its opening.',
          'a1c1 c1c7:r',
          undefined,
          {
            details:
              'The c-file will open after …dxc4 or cxd5, and the rook is already there to pressure c7 and support c4–c5 ideas.',
          },
        ),
        step('c6', 'Solidifies d5.', 'c7c6'),
        step('Bd3', 'Develops toward h7.', 'f1d3 d3h7:r'),
        step('dxc4', 'Black gives up the centre to gain time on the bishop.', 'd5c4'),
        step('Bxc4', 'White recaptures, developing with tempo.', 'd3c4'),
        step(
          'Nd5',
          'Capablanca’s freeing manoeuvre: trade pieces to relieve the cramp.',
          'f6d5',
          undefined,
          {
            details:
              'Black is short of space, so trading two pairs of minor pieces is the most reliable way to free the position before playing …e5.',
            badge: 'critical-defense',
          },
        ),
        step('Bxe7', 'White trades the bishops.', 'g5e7'),
        step('Qxe7', 'Recaptures.', 'd8e7'),
        step('O-O', 'Castles.', 'e1g1'),
        step('Nxc3', 'Another trade.', 'd5c3'),
        step(
          'Rxc3',
          'Recapturing with the rook keeps it active on the third rank.',
          'c1c3',
          undefined,
          {
            details:
              'On c3 the rook can swing along the third rank or support the c-file; a pawn recapture would weaken White’s structure.',
          },
        ),
        step('e5', 'Black’s freeing break; White keeps a small space edge.', 'e6e5', 'd4 e5', {
          details:
            'This is Black’s goal in the Orthodox: …e5 frees the c8 bishop. White keeps a slight edge thanks to better-placed pieces.',
          badge: 'pawn-break',
        }),
      ],
    },
    {
      id: 'exchange-minority-attack',
      name: 'Exchange Variation: Minority Attack',
      summary: 'White fixes the Carlsbad structure and attacks with the b-pawn.',
      moves: [
        ...qgStart,
        step('e6', 'Queen’s Gambit Declined.', 'e7e6'),
        step('Nc3', 'Adds pressure on d5.', 'b1c3'),
        step('Nf6', 'Defends.', 'g8f6'),
        step('cxd5', 'The Exchange Variation: White fixes the pawn structure.', 'c4d5', undefined, {
          details:
            'By exchanging on d5 White creates the Carlsbad structure, where plans are clear: Black has the e-file, White has the half-open c-file and the minority attack.',
          whyNot:
            '4.Nf3 keeps the central tension. Exchanging now invites …exd5 and gives White a clear target on the queenside once Black plays …c6.',
          badge: 'turning-point',
        }),
        step('exd5', 'Black recaptures, creating the Carlsbad structure.', 'e6d5', 'd5 d4'),
        step('Bg5', 'Pins the knight.', 'c1g5'),
        step('c6', 'Supports d5 and gives the queen access to the queenside.', 'c7c6'),
        step('Qc2', 'Controls the h7–b1 diagonal and keeps Black’s bishop off f5.', 'd1c2', 'f5', {
          details:
            'Black’s light-squared bishop wants f5 to trade off White’s good d3 bishop. Qc2 stops that and supports Bd3 toward h7.',
        }),
        step('Be7', 'Breaks the pin.', 'f8e7'),
        step('e3', 'Opens the f1 bishop.', 'e2e3'),
        step('Nbd7', 'Black develops.', 'b8d7'),
        step('Bd3', 'Bishop on its best diagonal.', 'f1d3'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Nge2', 'Keeps the f-pawn free for a possible f3/e4 plan.', 'g1e2', undefined, {
          details:
            'With the knight on e2 White keeps both plans: the minority attack on the queenside or f3 and e4 in the centre.',
        }),
        step('Re8', 'Black prepares …Nf8–g6.', 'f8e8'),
        step('O-O', 'White castles.', 'e1g1'),
        step('Nf8', 'The knight heads for g6 or e6.', 'd7f8'),
        step(
          'Rab1',
          'The minority attack begins: the rook supports b4–b5.',
          'a1b1 b2b4 b4b5',
          'c6:r',
          {
            details:
              'Two queenside pawns attack three: b4–b5 and bxc6 leave Black with a weak c-pawn or a backward pawn on c6.',
            badge: 'key-idea',
          },
        ),
        step('a5', 'Black tries to slow b4.', 'a7a5'),
        step('a3', 'Prepares b4 anyway; the c6 pawn will become a target.', 'a2a3 b2b4', 'c6:r'),
      ],
    },
    {
      id: 'qga-iqp',
      name: 'Accepted: classical with an isolated pawn',
      summary: 'White regains the pawn and plays an active isolated queen’s pawn middlegame.',
      moves: [
        ...qgStart,
        step('dxc4', 'The Queen’s Gambit Accepted.', 'd5c4'),
        step('Nf3', 'Prevents …e5 and develops.', 'g1f3 f3e5', undefined, {
          details:
            'Stopping …e5 first means Black cannot hit the centre at once; White will regain c4 with e3 and Bxc4.',
          whyNot:
            '3.e4 is also good, but allows …e5 or …Nf6 counter-strikes; Nf3 is the calm, classical choice.',
        }),
        step('Nf6', 'Black develops.', 'g8f6'),
        step('e3', 'Opens the f1 bishop to regain c4.', 'e2e3 f1c4'),
        step('e6', 'Black opens the f8 bishop.', 'e7e6'),
        step('Bxc4', 'White regains the pawn.', 'f1c4'),
        step('c5', 'Black challenges the centre at once.', 'c7c5 c5d4:r', undefined, {
          details:
            'The typical QGA break: Black attacks d4 so that White ends up with an isolated pawn or must give up the centre.',
          badge: 'pawn-break',
        }),
        step('O-O', 'White castles.', 'e1g1'),
        step('a6', 'Prepares …b5 to gain queenside space.', 'a7a6'),
        step('a4', 'Stops …b5.', 'a2a4', 'b5'),
        step('Nc6', 'More pressure on d4.', 'b8c6'),
        step('Qe2', 'Connects the rooks and prepares Rd1.', 'd1e2'),
        step('cxd4', 'Black releases the tension.', 'c5d4'),
        step('Rd1', 'The rook confronts the d-file before recapturing.', 'f1d1', undefined, {
          details:
            'The rook lines up against Black’s queen on d8, so recapturing on d4 later will come with pressure along the d-file.',
        }),
        step('Be7', 'Black develops.', 'f8e7'),
        step(
          'exd4',
          'White recaptures and gets an isolated d4 pawn with open lines.',
          'e3d4',
          'd4:b',
          {
            details:
              'The isolated queen’s pawn gives White space, outposts on e5 and c5, and attacking chances; Black will aim to blockade on d5.',
            badge: 'turning-point',
          },
        ),
        step('O-O', 'Black castles.', 'e8g8'),
        step(
          'Nc3',
          'Full development; the d4–d5 break and kingside attacks are White’s plans.',
          'b1c3 d4d5:b',
        ),
      ],
    },
    {
      id: 'slav-main-line',
      name: 'Slav Defence: main line',
      summary: 'Black supports d5 with …c6; White recovers c4 while keeping the centre.',
      moves: [
        ...qgStart,
        step('c6', 'The Slav: supports d5 without blocking the c8 bishop.', 'c7c6', 'd5', {
          details:
            'Unlike …e6, …c6 keeps the c8 bishop free, which is the Slav’s main advantage over the Queen’s Gambit Declined.',
        }),
        step('Nf3', 'Develops.', 'g1f3'),
        step('Nf6', 'Black develops.', 'g8f6'),
        step('Nc3', 'More pressure on d5.', 'b1c3'),
        step('dxc4', 'Black takes c4, intending …b5.', 'd5c4'),
        step('a4', 'Prevents …b5 so that White can regain c4.', 'a2a4', 'b5:r', {
          details:
            'With …c6 played, …b5 would hold the c4 pawn. a4 stops it, although it gives Black the b4 square.',
          whyNot: '5.e3?! allows …b5, and Black may keep the extra pawn.',
          badge: 'key-idea',
        }),
        step(
          'Bf5',
          'The point of the Slav: the c8 bishop develops outside the chain.',
          'c8f5',
          undefined,
          {
            details:
              'The bishop reaches f5 before …e6 closes its diagonal. From f5 it contests e4, the square White wants to occupy with a pawn after recovering c4.',
            badge: 'key-idea',
          },
        ),
        step('e3', 'Opens the f1 bishop.', 'e2e3'),
        step('e6', 'Black completes the setup.', 'e7e6'),
        step('Bxc4', 'White regains the pawn.', 'f1c4'),
        step('Bb4', 'Black pins the c3 knight to fight for e4.', 'f8b4 b4c3:r', 'e4'),
        step('O-O', 'White castles.', 'e1g1'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Qe2', 'Prepares e4 and Rd1.', 'd1e2 e3e4:b', undefined, {
          details:
            'White’s plan is the e3–e4 advance, gaining space and kicking the f5 bishop. Qe2 supports it and connects the rooks.',
        }),
      ],
    },
  ],
  quiz: [
    {
      id: 'queens-gambit-orthodox-1',
      lineId: 'qgd-orthodox',
      ply: 7,
      prompt: 'Why does White play Bg5?',
      correctAnswer: 'To pin the f6 knight, a key defender of d5, and develop the bishop actively.',
      distractors: [
        'To prepare Bxf6 winning the d5 pawn by force.',
        'To stop Black from castling kingside.',
        'To prepare Bh4–g3 against the c7 pawn.',
      ],
      explanation:
        'The pin adds pressure on d5 and gets the c1 bishop out before e3 closes its diagonal.',
    },
    {
      id: 'queens-gambit-orthodox-2',
      lineId: 'qgd-orthodox',
      ply: 13,
      prompt: 'What is the point of the early Rc1?',
      correctAnswer: 'The rook takes the c-file in advance, ready for it to open after …dxc4.',
      distractors: [
        'To prepare queenside castling.',
        'To defend the c3 knight against …Bb4.',
        'To support b4–b5 in a minority attack.',
      ],
      explanation:
        'The c-file opens once Black captures on c4, and the rook is already in place to press on c7.',
    },
    {
      id: 'queens-gambit-orthodox-3',
      lineId: 'qgd-orthodox',
      ply: 18,
      prompt: 'What is Black’s idea with …Nd5?',
      correctAnswer: 'Capablanca’s freeing manoeuvre: trade minor pieces to relieve the cramp.',
      distractors: [
        'To win the c4 bishop with …Nb6.',
        'To prepare …Nf4 and a kingside attack.',
        'To defend the c7 pawn from the rook.',
      ],
      explanation:
        'Black has less space; exchanging pieces before …e5 is the most reliable way to equalise.',
    },
    {
      id: 'queens-gambit-orthodox-4',
      lineId: 'qgd-orthodox',
      ply: 23,
      prompt: 'Why does White recapture with the rook on c3?',
      correctAnswer: 'The rook stays active on the third rank and the pawn structure stays intact.',
      distractors: [
        'To prepare Rc7 winning the b7 pawn at once.',
        'Because bxc3 is illegal here.',
        'To trap Black’s queen on e7.',
      ],
      explanation:
        'Rxc3 keeps the rook active along the third rank and on the c-file without weakening White’s pawns.',
    },
    {
      id: 'queens-gambit-exchange-1',
      lineId: 'exchange-minority-attack',
      ply: 7,
      prompt: 'Why does White exchange with cxd5?',
      correctAnswer: 'To fix the Carlsbad structure, with clear plans like the minority attack.',
      distractors: [
        'To win the d5 pawn outright.',
        'To open the long diagonal for a fianchettoed bishop.',
        'To prepare an immediate e4 break.',
      ],
      explanation:
        'After …exd5 the pawn structure is set, and White knows exactly where to play: the queenside.',
    },
    {
      id: 'queens-gambit-exchange-2',
      lineId: 'exchange-minority-attack',
      ply: 11,
      prompt: 'What does Qc2 prevent?',
      correctAnswer: '…Bf5, which would trade off White’s good light-squared bishop.',
      distractors: [
        '…Ne4 forking the queen and bishop.',
        '…Qa5 pinning the c3 knight.',
        '…c5 freeing Black’s position.',
      ],
      explanation:
        'Qc2 controls f5 along the b1–h7 diagonal, so Black’s problem bishop stays passive.',
    },
    {
      id: 'queens-gambit-exchange-3',
      lineId: 'exchange-minority-attack',
      ply: 17,
      prompt: 'Why does the knight go to e2 rather than f3?',
      correctAnswer: 'It keeps the f-pawn free for a possible f3 and e4 central plan.',
      distractors: [
        'It defends the d4 pawn against …c5.',
        'It prepares Ng3–f5 against the king immediately.',
        'It avoids …Bg4 pinning the knight to the queen.',
      ],
      explanation:
        'On e2 the knight keeps two plans open: the minority attack or the central f3–e4 expansion.',
    },
    {
      id: 'queens-gambit-exchange-4',
      lineId: 'exchange-minority-attack',
      ply: 21,
      prompt: 'What plan does Rab1 start?',
      correctAnswer: 'The minority attack: b4–b5 to create a weak pawn on c6.',
      distractors: [
        'A rook lift via b3 to the kingside.',
        'Doubling rooks on the b-file to win b7 at once.',
        'Preparing b3 to support c4.',
      ],
      explanation:
        'White’s two queenside pawns attack Black’s three to leave Black with a weakness on c6 or d5.',
    },
    {
      id: 'queens-gambit-qga-1',
      lineId: 'qga-iqp',
      ply: 5,
      prompt: 'Why does White play Nf3 after …dxc4?',
      correctAnswer: 'To prevent …e5 and develop before regaining the pawn.',
      distractors: [
        'To prepare Ne5 winning the c4 pawn at once.',
        'To defend d4 against …Qxd4.',
        'To prepare Ng5 attacking f7.',
      ],
      explanation:
        'Covering e5 stops Black’s quickest central counter; White regains c4 later with e3 and Bxc4.',
    },
    {
      id: 'queens-gambit-qga-2',
      lineId: 'qga-iqp',
      ply: 9,
      prompt: 'What has Bxc4 achieved?',
      correctAnswer: 'White has regained the gambit pawn while developing.',
      distractors: [
        'White has won a pawn for nothing.',
        'White has trapped Black’s queen.',
        'White has forced Black to give up castling.',
      ],
      explanation:
        'The Queen’s Gambit is not a real sacrifice: the c4 pawn usually comes back with development.',
    },
    {
      id: 'queens-gambit-qga-3',
      lineId: 'qga-iqp',
      ply: 13,
      prompt: 'Why does White play a4?',
      correctAnswer: 'To stop …b5 gaining queenside space with tempo on the c4 bishop.',
      distractors: [
        'To prepare Ra3 and a rook lift.',
        'To win the a6 pawn with a5.',
        'To prepare b4 and a minority attack.',
      ],
      explanation:
        '…b5 would chase the c4 bishop and let …Bb7 hit White’s centre; a4 rules it out.',
    },
    {
      id: 'queens-gambit-qga-4',
      lineId: 'qga-iqp',
      ply: 19,
      prompt: 'What kind of middlegame arises after exd4?',
      correctAnswer: 'An isolated queen’s pawn position with active pieces for White.',
      distractors: [
        'A closed position with a locked pawn chain.',
        'A Carlsbad structure with a minority attack.',
        'An endgame where Black has a passed c-pawn.',
      ],
      explanation:
        'The isolated d4 pawn gives White space and attacking chances; Black will blockade on d5.',
    },
    {
      id: 'queens-gambit-slav-1',
      lineId: 'slav-main-line',
      ply: 4,
      prompt: 'Why does Black choose …c6 (the Slav) instead of …e6?',
      correctAnswer: 'It supports d5 without blocking the c8 bishop.',
      distractors: [
        'It prepares …c5 a move later with tempo.',
        'It prepares …Qa5+ winning the c4 pawn.',
        'It stops White from ever playing Nc3.',
      ],
      explanation:
        'The Slav’s point is that the light-squared bishop can still develop to f5 or g4.',
    },
    {
      id: 'queens-gambit-slav-2',
      lineId: 'slav-main-line',
      ply: 9,
      prompt: 'Why does White play a4 after …dxc4?',
      correctAnswer: 'To prevent …b5 so that White can regain the c4 pawn.',
      distractors: [
        'To prepare a5 trapping the b8 knight.',
        'To give the rook the a3 square.',
        'To prepare Qa4+ winning material.',
      ],
      explanation: 'With …c6 played, …b5 would hold c4; a4 stops it, at the cost of the b4 square.',
    },
    {
      id: 'queens-gambit-slav-3',
      lineId: 'slav-main-line',
      ply: 17,
      prompt: 'What is White preparing with Qe2?',
      correctAnswer: 'The e3–e4 advance, supported by the queen, plus Rd1.',
      distractors: [
        'Qb5 attacking b7 and the b4 bishop.',
        'To prepare an immediate g4 kingside pawn storm.',
        'Qe1 to break the pin on the c3 knight.',
      ],
      explanation:
        'e4 gains space and kicks the f5 bishop; Qe2 supports it and connects the rooks.',
    },
  ],
  modelGame: {
    title: 'Fischer’s Queen’s Gambit masterpiece',
    white: 'Robert James Fischer',
    black: 'Boris Spassky',
    year: 1972,
    event: 'World Championship, Reykjavík (Game 6)',
    result: '1-0',
    summary:
      'Fischer, who almost never opened with 1.d4 or 1.c4, reaches the Queen’s Gambit Declined (Tartakower) by transposition and wins a model game: pressure on the c-file, a hanging-pawn structure for Black, then a decisive kingside push with f4–f5. Spassky applauded after the game.',
    moves: modelGameMoves(
      '1.c4 e6 2.Nf3 d5 3.d4 Nf6 4.Nc3 Be7 5.Bg5 O-O 6.e3 h6 7.Bh4 b6 8.cxd5 Nxd5 9.Bxe7 Qxe7 10.Nxd5 exd5 11.Rc1 Be6 12.Qa4 c5 13.Qa3 Rc8 14.Bb5 a6 15.dxc5 bxc5 16.O-O Ra7 17.Be2 Nd7 18.Nd4 Qf8 19.Nxe6 fxe6 20.e4 d4 21.f4 Qe7 22.e5 Rb8 23.Bc4 Kh8 24.Qh3 Nf8 25.b3 a5 26.f5 exf5 27.Rxf5 Nh7 28.Rcf1 Qd8 29.Qg3 Re7 30.h4 Rbb7 31.e6 Rbc7 32.Qe5 Qe8 33.a4 Qd8 34.R1f2 Qe8 35.R2f3 Qd8 36.Bd3 Qe8 37.Qe4 Nf6 38.Rxf6 gxf6 39.Rxf6 Kg8 40.Bc4 Kh8 41.Qf4',
      {
        '3.': ['By transposition, a Queen’s Gambit Declined.', 'd2d4'],
        '5.': ['Bg5 — the classical pin from the Orthodox line.', 'c1g5', 'f6:r'],
        '11.': ['Rc1: the rook takes the c-file early.', 'c1c8'],
        '15.': ['dxc5 saddles Black with hanging pawns on c5 and d5.', '', 'c5:r d5:r'],
        '20.': ['e4! breaks up the pawn centre.', 'e3e4 e4d5:r'],
        '26.': ['f5: the kingside breakthrough begins.', 'f4f5'],
        '38.': ['Rxf6! the exchange sacrifice crashes through.', 'f5f6:r'],
        '41.': ['Spassky resigned: mate or heavy material loss cannot be prevented.', 'f4f8:r'],
      },
    ),
  },
};
