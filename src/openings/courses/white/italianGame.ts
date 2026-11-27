import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const intro = [
  step(
    'e4',
    'Claims the centre and opens lines for the queen and the f1 bishop.',
    'e2e4 f1c4:b',
    'e4 d5',
    {
      details:
        'The king’s pawn takes d5 and f5 from Black’s pieces and opens two diagonals at once: d1–h5 for the queen and f1–a6 for the bishop that will soon land on c4.',
    },
  ),
  step('e5', 'Black mirrors, staking an equal claim to the centre.', 'e7e5'),
  step(
    'Nf3',
    'Develops toward the centre with tempo by attacking the e5 pawn.',
    'g1f3 f3e5:r',
    'e5:r',
    {
      details:
        'Every developing move that also makes a threat gains time. Black must spend the next move defending e5, so White keeps the initiative.',
    },
  ),
  step('Nc6', 'Defends e5 with a developing move.', 'b8c6 c6e5:b'),
  step(
    'Bc4',
    'The Italian bishop: it eyes the f7 square, guarded only by Black’s king.',
    'f1c4 c4f7:r',
    'f7:r',
    {
      details:
        'f7 is the soft spot in Black’s camp: only the king defends it. The bishop on c4 also controls d5, making Black’s freeing …d5 break harder to achieve.',
      whyNot:
        '3.Bb5 (the Ruy Lopez) is the other main choice; it pressures e5 indirectly but leads to longer, more theoretical battles.',
    },
  ),
];

export const italianGame: OpeningCourse = {
  id: 'italian-game',
  name: 'Italian Game',
  side: 'white',
  skillLevel: 'Beginner',
  eco: 'C50–C54',
  tagline: 'Develop toward f7, castle fast, and open the centre with c3 and d4.',
  thumbnail: courseThumbnail(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']),
  history: {
    origin:
      'One of the oldest recorded openings. It appears in the Göttingen manuscript of the 1490s and was analysed by the Italian masters of the 16th and 17th centuries, above all Gioachino Greco, whose brilliant miniatures with 3…Bc5 gave the Giuoco Piano (“quiet game”) its name.',
    eraAndMasters:
      'It ruled 19th-century romantic chess, where the c3–d4 centre and attacks on f7 decided many games, and it spawned the Evans Gambit and the Møller Attack. During the 20th century elite players came to regard the Ruy Lopez as the more testing try and the Italian was seen as harmless at top level.',
    modernRole:
      'From the 2010s the slow Giuoco Pianissimo (c3, d3, a4, h3 and Nbd2–f1–g3) became a main weapon of Carlsen, Caruana, So and Giri, partly to avoid the Berlin. Today it is a top-level mainstay and the ideal first e4 opening for improving players.',
  },
  plan: {
    summary:
      'White develops quickly, points the bishop at f7, castles, and then prepares d4 with c3 to build a broad pawn centre. In quieter lines White plays slowly with d3, a4 and a knight tour (Nbd2–f1–g3) before striking in the centre or on the kingside.',
    strategicGoals: [
      'Castle early and connect the rooks before opening the position.',
      'Prepare d4 with c3 so a capture on d4 can be met by cxd4, keeping two centre pawns.',
      'Use the Bc4 + Ng5 / Qb3 battery against f7 whenever Black loosens it.',
      'In slow lines, gain queenside space with a4 and reroute the b1 knight to g3.',
    ],
    pawnStructure:
      'Either a classical e4–d4 centre (often becoming an isolated d4 pawn after exchanges) or a compact c3–d3–e4 “Pianissimo” chain that keeps options for a later d4 break.',
    keyIdeas: [
      'f7 is the weakest point in Black’s camp early on.',
      'c3 takes the d4/b4 squares from Black’s pieces and supports d4.',
      'Re1, h3 and Nbd2–f1–g3 is the standard regrouping in the Giuoco Pianissimo.',
      'Against the Two Knights (3…Nf6) Ng5 is tempting, but Black gets real compensation for the pawn.',
    ],
    piecePlacement: [
      'Light-squared bishop on c4, dropping to b3 or a2 when …d5, …Na5 or …Be6 challenges it.',
      'King’s knight on f3; the b1 knight goes d2–f1–g3 (or e3) in slow lines, or to c3/d2 after cxd4.',
      'Rook on e1 behind the e4 pawn, queen on b3 (against f7 and b7) or e2.',
      'Dark-squared bishop waits on c1, then goes to g5 to pin, e3 to challenge …Bc5, or d2 to block checks.',
    ],
    opponentCounterplay: [
      'The freeing …d5 break, which hits e4 and opens Black’s c8 bishop.',
      '…Bb4+ after cxd4 to trade pieces and question White’s centre.',
      '…Nxe4 tactics whenever e4 is left under-protected in the open c3–d4 lines.',
      'In the Two Knights, …Na5, …h6 and …e4 to chase White’s pieces and win time for the pawn.',
      'In slow lines, …Be6 to trade off the Italian bishop and …Nh5–f4 or …d5 to seize the initiative.',
    ],
    commonMistakes: [
      'Launching Ng5 or Qh5 one-move attacks before development is finished: they are easily parried and lose time.',
      'Pushing d4 before c3 in the Giuoco Piano, so after …exd4 there is no pawn to recapture with.',
      'Forgetting h3 in slow lines, allowing …Bg4 to pin the f3 knight and pressure d4/e4.',
      'Neglecting a4, letting …b5 and …Na5 chase the c4 bishop and gain queenside space for free.',
    ],
  },
  lines: [
    {
      id: 'giuoco-piano-c3-d4',
      name: 'Giuoco Piano: c3 and d4',
      summary:
        'The classical plan of building a big centre, leading to an isolated d-pawn middlegame.',
      moves: [
        ...intro,
        step('Bc5', 'Black’s bishop also aims at the weak f-pawn, on f2.', 'f8c5 c5f2:r'),
        step(
          'c3',
          'Prepares d4 and takes the d4 square away from Black’s knight.',
          'c2c3 c3d4',
          'd4',
          {
            details:
              'With c3 in place, d4 can be answered by …exd4 cxd4 and White keeps two pawns side by side in the centre. The pawn also takes d4 and b4 away from Black’s pieces.',
            whyNot:
              '4.d4 at once gives up the pawn centre after …exd4, because there is no c-pawn to recapture with.',
            badge: 'key-idea',
          },
        ),
        step('Nf6', 'Develops and counter-attacks the e4 pawn.', 'g8f6 f6e4:r', 'e4:r'),
        step(
          'd4',
          'Strikes in the centre, attacking both e5 and the c5 bishop’s diagonal.',
          'd2d4 d4e5:r',
          undefined,
          {
            details:
              'The point of c3. If Black ignores it, dxe5 kicks the f6 knight; if Black takes, cxd4 builds the ideal e4–d4 centre and the c5 bishop is pushed off its diagonal.',
            badge: 'pawn-break',
          },
        ),
        step('exd4', 'Black releases the tension rather than letting White take on e5.', 'e5d4'),
        step('cxd4', 'Recaptures toward the centre: two strong centre pawns.', 'c3d4', 'd4 e4'),
        step('Bb4+', 'Black gains time with a check.', 'c5b4 b4e1:r', undefined, {
          details:
            'The bishop is attacked by d4, so Black retreats with check and invites trades that relieve the pressure of White’s centre.',
        }),
        step('Bd2', 'Blocks the check and offers to trade bishops.', 'c1d2', undefined, {
          details:
            'A sound, simple answer: the centre stays intact and after the trade the b1 knight recaptures with development.',
          whyNot:
            '7.Nc3 is the razor-sharp Møller Attack: after 7…Nxe4 8.O-O White sacrifices material and must know deep theory.',
        }),
        step('Bxd2+', 'Black trades off a pair of minor pieces.', 'b4d2'),
        step('Nbxd2', 'Recaptures with development; the knight will also guard e4.', 'b1d2 d2e4:b'),
        step(
          'd5',
          'The thematic break: Black hits e4 and frees the light-squared bishop.',
          'd7d5 d5e4:r',
          'd5',
          {
            details:
              'Without …d5 Black would be squeezed by e4–e5. Breaking now forces White to resolve the centre, at the cost of leaving White with an isolated d4 pawn.',
            badge: 'critical-defense',
          },
        ),
        step('exd5', 'White trades rather than allowing …dxe4.', 'e4d5'),
        step('Nxd5', 'Black recaptures, centralising the knight.', 'f6d5'),
        step(
          'Qb3',
          'Lines up the queen behind the c4 bishop against d5 and also eyes b7.',
          'd1b3 b3b7:r c4d5:r',
          'd5:r b7:r',
          {
            details:
              'Queen and bishop form a battery on the a2–g8 diagonal against d5, while the queen also attacks the undefended b7 pawn. Black must spend a tempo defending.',
          },
        ),
        step('Nce7', 'Reinforces d5 with the other knight.', 'c6e7 e7d5:b'),
        step('O-O', 'Castles before opening any more lines.', 'e1g1'),
        step('O-O', 'Black castles too.', 'e8g8'),
        step('Rfe1', 'The rook takes the half-open e-file, pressing on e7.', 'f1e1 e1e7:r', 'e7'),
        step(
          'c6',
          'Black solidifies d5. White now has an isolated d4 pawn and active pieces.',
          'c7c6',
          'd4:b d5',
          {
            details:
              'This is a typical isolated queen’s pawn middlegame: White should use the activity (Ne5, Rac1, Ne4) before the d4 pawn becomes a weakness in an endgame.',
          },
        ),
      ],
    },
    {
      id: 'giuoco-pianissimo',
      name: 'Giuoco Pianissimo: slow build-up',
      summary: 'The modern grandmaster approach: d3, a4, h3 and the knight tour to g3.',
      moves: [
        ...intro,
        step('Bc5', 'Black develops the bishop to its most active diagonal.', 'f8c5'),
        step('c3', 'Keeps the option of d4 and prepares a later b4 or d4 push.', 'c2c3'),
        step('Nf6', 'Natural development, putting pressure on e4.', 'g8f6 f6e4:r'),
        step(
          'd3',
          'The quiet approach: e4 is solidly protected and the centre stays closed for now.',
          'd2d3',
          'e4:b',
          {
            details:
              'White postpones d4 and keeps a flexible c3–d3–e4 chain. The fight becomes a manoeuvring game where the better-prepared d3–d4 break comes later, with all pieces ready.',
            whyNot:
              '5.d4 is the open Giuoco Piano; it is fine, but it releases the tension early and Black knows the forcing lines well.',
            badge: 'key-idea',
          },
        ),
        step('d6', 'Black mirrors with a solid setup.', 'd7d6'),
        step('O-O', 'King safety first.', 'e1g1'),
        step('a6', 'Gives the c5 bishop a retreat square on a7 in case of b4/d4.', 'a7a6', 'a7'),
        step(
          'a4',
          'Gains queenside space and prevents …b5 from harassing the c4 bishop.',
          'a2a4',
          'b5',
          {
            details:
              'Without a4, Black could play …b5 and …Na5 to trade off the Italian bishop. The a-pawn also gives the bishop a2 as a safe retreat later.',
            badge: 'key-idea',
          },
        ),
        step('O-O', 'Black completes kingside development.', 'e8g8'),
        step('Re1', 'Supports e4 and prepares Nbd2–f1 by clearing f1.', 'f1e1', 'f1'),
        step('Ba7', 'Retreats in advance so d4 will not come with tempo.', 'c5a7'),
        step(
          'h3',
          'Prevents …Bg4 pinning the f3 knight and gives the king a square.',
          'h2h3',
          'g4',
          {
            details:
              'The f3 knight is a key defender of the kingside and of d4. Keeping it unpinned makes the coming knight manoeuvre and d3–d4 break much safer.',
          },
        ),
        step('h6', 'Black mirrors, keeping White’s bishop off g5.', 'h7h6', 'g5'),
        step('Nbd2', 'Starts the knight tour toward the kingside.', 'b1d2 d2f1'),
        step('Re8', 'Black supports e5 and eyes the e-file.', 'f8e8'),
        step('Nf1', 'The knight heads for g3, where it eyes f5 and h5.', 'd2f1 f1g3', 'g3', {
          details:
            'On d2 the knight blocks the c1 bishop; via f1 it reaches g3 (or e3), joining the kingside and eyeing the f5 hole.',
        }),
        step('Be6', 'Black challenges White’s strong c4 bishop.', 'c8e6 e6c4:r', undefined, {
          details:
            'Trading off the Italian bishop is Black’s main equalising idea: it removes White’s best attacker of f7.',
          badge: 'critical-defense',
        }),
        step('Bxe6', 'White exchanges to give Black a rook on e6 and a looser structure.', 'c4e6'),
        step('Rxe6', 'Black recaptures with the rook.', 'e8e6'),
        step(
          'Ng3',
          'The knight reaches g3, where it can jump to f5 for a kingside attack.',
          'f1g3 g3f5',
          'f5',
          {
            details:
              'The knight has travelled from b1 via d2 and f1. On g3 it can settle on f5, where it attacks h6 and e7 and can support an attack near Black’s king.',
            badge: 'key-idea',
          },
        ),
      ],
    },
    {
      id: 'two-knights-ng5',
      name: 'Two Knights Defence: 4.Ng5',
      summary: 'Attacking f7 directly. White wins a pawn; Black gets development and initiative.',
      moves: [
        ...intro,
        step(
          'Nf6',
          'The Two Knights Defence: counter-attacks e4 instead of copying with …Bc5.',
          'g8f6 f6e4:r',
        ),
        step(
          'Ng5',
          'Doubles the attack on f7 with knight and bishop.',
          'f3g5 g5f7:r c4f7:r',
          'f7:r',
          {
            details:
              'It breaks the “don’t move a piece twice” rule, but the threat of Nxf7 forking queen and rook forces Black to react at once.',
            whyNot:
              '4.d3 or 4.d4 are calmer alternatives; 4.Ng5 is the only try that wins material by force.',
            badge: 'key-idea',
          },
        ),
        step('d5', 'The best reply: blocks the bishop’s diagonal to f7.', 'd7d5 d5c4:b', 'd5', {
          details:
            'Black gives up a pawn to cut the c4 bishop off from f7 and to gain time for development.',
          badge: 'critical-defense',
        }),
        step('exd5', 'White captures and renews the threat on f7.', 'e4d5'),
        step(
          'Na5',
          'Black avoids …Nxd5? (Fried Liver danger) and hits the c4 bishop.',
          'c6a5 a5c4:r',
          undefined,
          {
            details:
              'The knight goes to the rim to attack the bishop, so White must spend time saving it. Black has given a pawn but will gain several tempi.',
            whyNot:
              '5…Nxd5? allows 6.Nxf7! Kxf7 7.Qf3+ (the Fried Liver Attack) or 6.d4, with a dangerous attack against the exposed king.',
            badge: 'critical-defense',
          },
        ),
        step('Bb5+', 'Keeps the bishop active with a check.', 'c4b5 b5e8:r', undefined, {
          details:
            'Retreating with check forces …c6 or …Bd7, so the bishop is not simply chased away for nothing.',
        }),
        step('c6', 'Black blocks while attacking the d5 pawn and the bishop.', 'c7c6'),
        step('dxc6', 'White accepts the material.', 'd5c6'),
        step('bxc6', 'Black opens the b-file and gains time on the bishop.', 'b7c6'),
        step('Be2', 'Retreats to a safe square; White is a pawn up.', 'b5e2'),
        step('h6', 'Kicks the g5 knight to gain more time.', 'h7h6 h6g5:r'),
        step('Nf3', 'The knight returns to the centre.', 'g5f3'),
        step('e4', 'Black gains space and chases the knight again.', 'e5e4 e4f3:r'),
        step('Ne5', 'The knight finds a strong central outpost.', 'f3e5', 'e5', {
          details:
            'Black has chased White’s pieces with gain of time; White’s job now is to consolidate the extra pawn with d4, O-O and f4.',
        }),
        step('Bd6', 'Black develops and challenges the e5 knight.', 'f8d6 d6e5:r'),
        step(
          'd4',
          'Supports the knight and grabs space. White keeps the extra pawn; Black has activity.',
          'd2d4 d4e5:b',
          'e5:b',
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'italian-game-piano-1',
      lineId: 'giuoco-piano-c3-d4',
      ply: 7,
      prompt: 'Why does White play c3 here?',
      correctAnswer: 'To prepare d4, so that …exd4 can be met by cxd4 keeping two centre pawns.',
      distractors: [
        'To open the d1–a4 diagonal for an immediate Qa4 attack on e8.',
        'To prepare b4 and trap the c5 bishop on the next move.',
        'To defend the e4 pawn against …Nf6.',
      ],
      explanation:
        'c3 supports the d4 advance: after …exd4 cxd4 White owns the centre with pawns on e4 and d4.',
    },
    {
      id: 'italian-game-piano-2',
      lineId: 'giuoco-piano-c3-d4',
      ply: 9,
      prompt: 'What is the purpose of d4 now?',
      correctAnswer: 'To strike the centre, hitting e5 and blocking the c5 bishop’s diagonal.',
      distractors: [
        'To open the d-file for an immediate queen trade on d8.',
        'To win the e5 pawn by force because it cannot be defended.',
        'To prepare d5 and trap the c6 knight on the rim.',
      ],
      explanation:
        'With c3 prepared, d4 challenges e5 and the c5 bishop; after …exd4 cxd4 White has the ideal centre.',
    },
    {
      id: 'italian-game-piano-3',
      lineId: 'giuoco-piano-c3-d4',
      ply: 16,
      prompt: 'Why does Black play …d5?',
      correctAnswer: 'It is the thematic freeing break: it hits e4 and opens the c8 bishop.',
      distractors: [
        'It wins the d4 pawn by force.',
        'It prepares …Qd6 and queenside castling.',
        'It blocks the e-file so White cannot use Re1.',
      ],
      explanation:
        'Without …d5 Black would be cramped by e4–e5; the break frees Black’s game and leaves White with an isolated d4 pawn.',
    },
    {
      id: 'italian-game-piano-4',
      lineId: 'giuoco-piano-c3-d4',
      ply: 19,
      prompt: 'What does Qb3 achieve?',
      correctAnswer: 'It forms a queen-and-bishop battery against d5 and also attacks the b7 pawn.',
      distractors: [
        'It prepares queenside castling.',
        'It pins the d5 knight to Black’s queen on d8.',
        'It defends the d4 pawn from the knight on c6.',
      ],
      explanation:
        'Qb3 lines up behind the c4 bishop against d5 and hits the loose b7 pawn, forcing Black to spend time defending.',
    },
    {
      id: 'italian-game-pianissimo-1',
      lineId: 'giuoco-pianissimo',
      ply: 9,
      prompt: 'Why does White choose the quiet d3 instead of d4?',
      correctAnswer:
        'To protect e4 solidly and keep the centre closed for a slow build-up before any d4 break.',
      distractors: [
        'To prepare f4 and a kingside pawn storm next move.',
        'To clear d2 for the queen to join a quick attack on h7.',
        'To stop Black from ever playing …d5.',
      ],
      explanation:
        'The Giuoco Pianissimo keeps a flexible c3–d3–e4 chain and plays d3–d4 only once all pieces are ready.',
    },
    {
      id: 'italian-game-pianissimo-2',
      lineId: 'giuoco-pianissimo',
      ply: 13,
      prompt: 'Why does White push a4?',
      correctAnswer: 'To gain queenside space and stop …b5 from harassing the c4 bishop.',
      distractors: [
        'To prepare Ra3 and swing the rook to the kingside.',
        'To win the a6 pawn with a5 and Bxa6.',
        'To prepare b4 and trap the c5 bishop.',
      ],
      explanation:
        'Black’s …a6 prepared …b5 and …Na5 to trade off the Italian bishop; a4 prevents it and gives the bishop a2 later.',
    },
    {
      id: 'italian-game-pianissimo-3',
      lineId: 'giuoco-pianissimo',
      ply: 17,
      prompt: 'What is the main point of h3?',
      correctAnswer: 'To prevent …Bg4 pinning the f3 knight and to give the king a flight square.',
      distractors: [
        'To prepare g4–g5 and kick the f6 knight.',
        'To give the f1 bishop an h3 retreat square.',
        'To threaten the h6 pawn with h4–h5.',
      ],
      explanation:
        'The f3 knight guards d4 and the kingside; h3 keeps it free of an annoying …Bg4 pin.',
    },
    {
      id: 'italian-game-pianissimo-4',
      lineId: 'giuoco-pianissimo',
      ply: 21,
      prompt: 'Where is the knight heading with Nf1?',
      correctAnswer: 'To g3, where it eyes f5 and h5 and joins the kingside.',
      distractors: [
        'To h2, to support a g4 pawn push.',
        'Back to d2 next move, to cover e4 again.',
        'To e3 and then d5, to win the d6 pawn.',
      ],
      explanation:
        'Nbd2–f1–g3 is the signature Pianissimo knight tour: from g3 the knight eyes the f5 hole.',
    },
    {
      id: 'italian-game-two-knights-1',
      lineId: 'two-knights-ng5',
      ply: 7,
      prompt: 'What is White threatening with Ng5?',
      correctAnswer: 'Nxf7, attacking f7 twice with knight and bishop and forking queen and rook.',
      distractors: [
        'Nxh7, winning a pawn and opening the h-file.',
        'Qf3, setting up mate on f7 next move.',
        'Ne6, trapping Black’s queen on d8.',
      ],
      explanation:
        'Knight and bishop both hit f7, which only the king defends; Nxf7 would fork the d8 queen and h8 rook.',
    },
    {
      id: 'italian-game-two-knights-2',
      lineId: 'two-knights-ng5',
      ply: 8,
      prompt: 'Why does Black reply …d5?',
      correctAnswer: 'To block the c4 bishop’s diagonal to f7, giving a pawn for time.',
      distractors: [
        'To win the e4 pawn by force.',
        'To open the c8 bishop so it can trap the g5 knight.',
        'To prepare …Qd6 and queenside castling.',
      ],
      explanation:
        '…d5 cuts the bishop off from f7; Black accepts losing a pawn in return for rapid development.',
    },
    {
      id: 'italian-game-two-knights-3',
      lineId: 'two-knights-ng5',
      ply: 10,
      prompt: 'Why does Black play …Na5 instead of recapturing with …Nxd5?',
      correctAnswer: 'To hit the c4 bishop and avoid the Fried Liver Attack (Nxf7) after …Nxd5.',
      distractors: [
        'To prepare …c5 and a queenside pawn storm.',
        'To defend the b7 pawn against Qb3.',
        'To trap White’s queen on d1.',
      ],
      explanation:
        '…Nxd5 allows Nxf7! with a vicious attack; …Na5 gains a tempo on the bishop instead.',
    },
    {
      id: 'italian-game-two-knights-4',
      lineId: 'two-knights-ng5',
      ply: 11,
      prompt: 'Why does White retreat the bishop with Bb5+?',
      correctAnswer:
        'To save the bishop with check, forcing …c6 rather than being chased for nothing.',
      distractors: [
        'To prepare Bxc6 and double Black’s pawns.',
        'To pin the a5 knight to the king.',
        'To prepare queenside castling.',
      ],
      explanation:
        'The bishop must move; doing so with check forces Black to block and keeps White’s pieces active.',
    },
  ],
  modelGame: {
    title: 'Greco’s Italian Game miniature',
    white: 'Gioachino Greco',
    black: 'NN',
    year: 1620,
    event: 'Recorded in Greco’s manuscript',
    result: '1-0',
    summary:
      'One of the oldest recorded games: White sacrifices material to open lines, exploits the f7 weakness and finishes with mate on f7.',
    moves: modelGameMoves(
      '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Nc3 Nxe4 8.O-O Nxc3 9.bxc3 Bxc3 10.Qb3 Bxa1 11.Bxf7+ Kf8 12.Bg5 Ne7 13.Ne5 Bxd4 14.Bg6 d5 15.Qf3+ Bf5 16.Bxf5 Bxe5 17.Be6+ Bf6 18.Bxf6 gxf6 19.Qxf6+ Ke8 20.Qf7#',
      {
        '4.': ['The c3 + d4 plan from the Plan section.', 'c2c3 d2d4'],
        '7.': ['White gambits the e4 pawn for rapid development.', '', 'e4:r'],
        '10.': ['The queen joins the attack, eyeing f7 with the bishop.', 'b3f7:r c4f7:r', 'f7:r'],
        '11.': ['Bxf7+! White ignores the rook and drives the king out.', 'c4f7:r'],
        '13.': ['The knight joins via e5, eyeing f7 and g6.', 'f3e5 e5f7:r'],
        '15.': ['Opening the f-file toward the stranded king.', 'f3f8:r'],
        '20.': ['Mate on f7, the very square White aimed at from move three.', '', 'f7:r'],
      },
    ),
  },
};
