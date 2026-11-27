import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const start = [
  step('e4', 'Claims the centre.', 'e2e4'),
  step('e5', 'Black answers symmetrically.', 'e7e5'),
  step('Nf3', 'Develops with an attack on e5.', 'g1f3 f3e5:r'),
  step('Nc6', 'Defends e5.', 'b8c6'),
  step('Bc4', 'Italian bishop aiming at f7.', 'f1c4 c4f7:r'),
  step('Bc5', 'Black mirrors with the bishop.', 'f8c5'),
  step(
    'b4',
    'The Evans Gambit: offers a pawn to deflect the bishop and gain time for c3 and d4.',
    'b2b4 b4c5:r',
    'b4',
    {
      details:
        'If Black takes, c3 comes with tempo on the bishop and d4 follows, so White builds the ideal centre while Black spends moves with the bishop. The open b-file and a3–f8 diagonal are bonuses.',
      whyNot:
        '4.c3 at once is the slower Giuoco Piano; b4 first makes c3 arrive with gain of time.',
      badge: 'key-idea',
    },
  ),
];

export const evansGambit: OpeningCourse = {
  id: 'evans-gambit',
  name: 'Evans Gambit',
  side: 'white',
  skillLevel: 'Intermediate',
  eco: 'C51–C52',
  tagline: 'Sacrifice the b-pawn to build c3–d4 with tempo and launch a fast attack.',
  thumbnail: courseThumbnail(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4']),
  history: {
    origin:
      'Invented by the Welsh sea captain William Davies Evans in the 1820s, who used it to beat Alexander McDonnell in London in 1827. It quickly became the fashionable weapon of the day.',
    eraAndMasters:
      'The 19th century was its golden age: Anderssen, Morphy and Chigorin all played it, and Anderssen’s “Evergreen Game” of 1852 is its most famous win. Emanuel Lasker’s defence, which returns the pawn for a safe endgame, cooled its popularity around 1900.',
    modernRole:
      'Garry Kasparov revived it spectacularly against Viswanathan Anand at Riga in 1995, and it remains a respected surprise weapon at all levels. It is ideal for learning initiative, development and attacking play.',
  },
  plan: {
    summary:
      'White gives up the b4 pawn so that c3 arrives with tempo on Black’s bishop, followed by d4 and quick castling. White uses the open lines, the a3–f8 diagonal for the c1 bishop and pressure on f7 to attack before Black can untangle.',
    strategicGoals: [
      'Play c3 and d4 with gain of time against the c5/b4 bishop.',
      'Castle quickly and open the centre while Black’s king is still on e8.',
      'Use Ba3 to stop Black castling short and Qb3 to hit f7 and b7.',
      'Return the pawn when it buys a lasting initiative or a better endgame.',
    ],
    pawnStructure:
      'White is often a pawn down with a broad c3–d4–e4 centre or open c/d files. Black’s extra pawn is usually on the queenside, which matters only if White’s attack fizzles.',
    keyIdeas: [
      '…Ba5 is the main retreat, keeping the bishop out of the way of c3 and d4.',
      'Ba3 pins Black to the centre by covering f8.',
      'Qb3 creates a battery with Bc4 against f7.',
      'In the Lasker Defence (…d6 and …Bb6) White often heads for a slightly better queenless middlegame.',
    ],
    piecePlacement: [
      'Bishop on c4 against f7, backed by the queen on b3 to form a battery.',
      'Dark-squared bishop on a3, covering f8 and keeping Black’s king in the centre.',
      'Knights on f3 and c3 (or d2), supporting e4–e5 and d4–d5 breaks.',
      'Rooks on e1 and d1, ready for the centre to open.',
    ],
    opponentCounterplay: [
      '…Ba5 pinning the c3 pawn to the e1 king, making d4 and cxd4 awkward.',
      'Returning material with …d5 or …d6 to finish development.',
      '…Na5 to trade off the dangerous c4 bishop.',
      'Queen trades, after which Black’s extra pawn and White’s missing b-pawn tell.',
    ],
    commonMistakes: [
      'Delaying castling to win back material, letting Black consolidate.',
      'Trading queens while a pawn down without a concrete endgame plus.',
      'Allowing …Na5xc4 to remove the Italian bishop for free.',
      'Playing Qb3 too early when …Qf6 or …Na5 meets the threat with tempo.',
    ],
  },
  lines: [
    {
      id: 'accepted-ba5-nge7',
      name: 'Accepted: 5…Ba5 7…Nge7',
      summary: 'The main line where Black gives back material to finish development.',
      moves: [
        ...start,
        step('Bxb4', 'Black accepts the gambit.', 'c5b4'),
        step('c3', 'Gains time on the bishop and prepares d4.', 'c2c3 c3b4:r', 'd4', {
          details:
            'This is the payoff of the gambit: the pawn chases the bishop and supports d4, so White builds a centre with tempo.',
        }),
        step(
          'Ba5',
          'The bishop retreats but keeps pinning the c3 pawn to the e1 king.',
          'b4a5 a5e1:r',
        ),
        step('d4', 'Opens the centre while Black is undeveloped.', 'd2d4 d4e5:r', undefined, {
          details:
            'White strikes before Black can castle. If …exd4, castling first and recapturing later keeps the initiative.',
          badge: 'pawn-break',
        }),
        step('exd4', 'Black takes a second pawn.', 'e5d4'),
        step('O-O', 'White castles first: development before material.', 'e1g1', undefined, {
          whyNot:
            'Because the a5 bishop pins the c3 pawn to the e1 king, 7.cxd4 is actually illegal; castling unpins c3 so White can recapture on d4 next.',
        }),
        step(
          'Nge7',
          'Black covers d5 and prepares …d5 to return material and catch up.',
          'g8e7 e7d5',
        ),
        step('cxd4', 'Recaptures; White has the ideal centre.', 'c3d4', 'd4 e4'),
        step('d5', 'Black returns a pawn to blunt the c4 bishop.', 'd7d5 d5c4:r', undefined, {
          details:
            'A key defensive idea: by giving a pawn back, Black cuts the c4 bishop off from f7 and opens lines for development.',
          badge: 'critical-defense',
        }),
        step('exd5', 'White takes back.', 'e4d5'),
        step('Nxd5', 'Black centralises the knight.', 'e7d5'),
        step(
          'Ba3',
          'The key Evans idea: the bishop prevents Black from castling short.',
          'c1a3 a3f8:r',
          'f8:r e8',
          {
            details:
              'The bishop covers f8, so Black cannot castle kingside. With the king stuck on e8, Re1 and Qb3 can follow with real threats.',
            badge: 'key-idea',
          },
        ),
      ],
    },
    {
      id: 'lasker-defence',
      name: 'Lasker Defence: 6…d6 7…Bb6',
      summary: 'Black gives back the pawn for a solid position; White aims for a lasting edge.',
      moves: [
        ...start,
        step('Bxb4', 'Black accepts the pawn.', 'c5b4'),
        step('c3', 'Gains a tempo on the bishop.', 'c2c3'),
        step('Ba5', 'The most popular retreat.', 'b4a5'),
        step('d4', 'Strikes in the centre.', 'd2d4'),
        step('d6', 'Black holds e5 instead of capturing.', 'd7d6', 'e5', {
          details:
            'Black keeps a pawn on e5 so the centre stays partly closed, which reduces White’s attacking chances.',
          badge: 'critical-defense',
        }),
        step('O-O', 'White castles and keeps the tension.', 'e1g1'),
        step(
          'Bb6',
          'The bishop eyes d4 from b6 and steps out of a later Qa4 or Qb3 pin.',
          'a5b6 b6d4:r',
          undefined,
          {
            details:
              'Lasker’s idea: the bishop leaves the a5–e1 diagonal before White can exploit it, and Black is ready to return the pawn for a safe position.',
          },
        ),
        step('dxe5', 'White releases the tension and opens the d-file.', 'd4e5', undefined, {
          details:
            'White heads for a queenless middlegame where White regains the e5 pawn and keeps the more active pieces.',
          badge: 'turning-point',
        }),
        step('dxe5', 'Black recaptures; the queens face off.', 'd6e5'),
        step('Qxd8+', 'Trades queens with check.', 'd1d8'),
        step('Nxd8', 'Black recaptures with the knight.', 'c6d8'),
        step(
          'Nxe5',
          'White regains the pawn. Material is level but White is more active.',
          'f3e5',
          'e5 f7:r',
        ),
      ],
    },
    {
      id: 'accepted-bc5-d6',
      name: 'Accepted: 5…Bc5 and the normal position',
      summary: 'Black keeps the bishop on the a7–g1 diagonal; White builds a perfect centre.',
      moves: [
        ...start,
        step('Bxb4', 'Black accepts.', 'c5b4'),
        step('c3', 'Gaining time.', 'c2c3'),
        step('Bc5', 'Black returns the bishop to c5, but d4 will hit it again.', 'b4c5'),
        step('d4', 'Opens the centre with tempo.', 'd2d4 d4c5:r', undefined, {
          details:
            'The pawn attacks the bishop for a second time; every tempo Black spends with the bishop is a tempo White uses to develop.',
          badge: 'pawn-break',
        }),
        step('exd4', 'Black captures.', 'e5d4'),
        step('O-O', 'White castles first.', 'e1g1'),
        step('d6', 'Black supports the bishop and opens the c8 bishop.', 'd7d6'),
        step('cxd4', 'White builds the classical centre.', 'c3d4', 'd4 e4', {
          details:
            'This is the so-called “normal position”: White has e4 and d4 side by side for the pawn, with d5 and e5 breaks in the air.',
          badge: 'key-idea',
        }),
        step('Bb6', 'The bishop retreats before d5 or Qa4 ideas.', 'c5b6'),
        step(
          'Nc3',
          'Develops and supports e4–e5 and d5 breaks. White has full compensation for the pawn.',
          'b1c3 d4d5:b e4e5:b',
        ),
      ],
    },
    {
      id: 'declined-bb6',
      name: 'Declined: 4…Bb6',
      summary: 'Black refuses the pawn; White gains queenside space instead.',
      moves: [
        ...start,
        step(
          'Bb6',
          'Black declines the gambit and keeps the bishop on the a7–g1 diagonal.',
          'c5b6',
          undefined,
          {
            details:
              'Declining avoids all the gambit theory, but White gets the b4 pawn’s space for free and can use it to chase the bishop.',
            badge: 'critical-defense',
          },
        ),
        step('a4', 'Threatens a5 to trap or chase the bishop.', 'a2a4 a4a5', 'b6:r'),
        step('a6', 'Gives the bishop a retreat square on a7.', 'a7a6', 'a7'),
        step('Nc3', 'Develops and eyes d5.', 'b1c3 c3d5'),
        step('Nf6', 'Black develops.', 'g8f6'),
        step('Nd5', 'Jumps into d5, challenging the f6 knight.', 'c3d5', 'd5', {
          details:
            'The knight attacks the b6 bishop and f6 knight; exchanges on d5 bring a White pawn to d5 that hits c6.',
          badge: 'key-idea',
        }),
        step('Nxd5', 'Black trades knights.', 'f6d5'),
        step('exd5', 'Recaptures, now hitting the c6 knight.', 'e4d5 d5c6:r'),
        step('Nd4', 'The knight goes to the centre.', 'c6d4'),
        step('a5', 'Gains more space with tempo.', 'a4a5 a5b6:r'),
        step('Ba7', 'The bishop retreats.', 'b6a7'),
        step(
          'd6',
          'A pawn wedge that cramps Black’s queenside development.',
          'd5d6 d6c7:r',
          'd6 c7:r',
          {
            details:
              'The pawn on d6 splits Black’s position: …cxd6 leaves a weak pawn and the c8 bishop and a8 rook struggle to develop.',
            badge: 'turning-point',
          },
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'evans-gambit-ba5-1',
      lineId: 'accepted-ba5-nge7',
      ply: 7,
      prompt: 'What is the purpose of the gambit move b4?',
      correctAnswer: 'To deflect the c5 bishop so that c3 and d4 come with gain of time.',
      distractors: [
        'To prepare b5 and win the c6 knight.',
        'To open the b-file for an immediate rook attack on b7.',
        'To stop Black from castling queenside.',
      ],
      explanation:
        'After …Bxb4 c3 hits the bishop and prepares d4: White builds the centre with tempo for the pawn.',
    },
    {
      id: 'evans-gambit-ba5-2',
      lineId: 'accepted-ba5-nge7',
      ply: 10,
      prompt: 'Why does Black retreat to a5?',
      correctAnswer: 'The bishop stays active and pins the c3 pawn to the e1 king.',
      distractors: [
        'To prepare …Bxc3 winning a second pawn at once.',
        'To defend the b7 pawn from Qb3.',
        'To trap White’s queen after Qa4.',
      ],
      explanation:
        'On a5 the bishop keeps the c3 pawn pinned, making d4 and a later cxd4 more awkward for White.',
    },
    {
      id: 'evans-gambit-ba5-3',
      lineId: 'accepted-ba5-nge7',
      ply: 13,
      prompt: 'Why does White castle instead of recapturing on d4?',
      correctAnswer:
        'Because the a5 bishop pins the c3 pawn to the e1 king, so castling first unpins c3 and completes king safety.',
      distractors: [
        'To defend the f2 pawn against …Qf6.',
        'To prepare Rb1 attacking b7.',
        'Because cxd4 would lose a piece to …Nxd4.',
      ],
      explanation:
        'With the king moved off the a5–e1 diagonal, c3 is unpinned and White is ready to recapture on d4 next move.',
    },
    {
      id: 'evans-gambit-ba5-4',
      lineId: 'accepted-ba5-nge7',
      ply: 19,
      prompt: 'What does Ba3 achieve?',
      correctAnswer: 'It covers f8 and stops Black from castling kingside.',
      distractors: [
        'It wins the d5 knight by force.',
        'It defends the d4 pawn against …Nxd4.',
        'It prepares Bb2 to the long diagonal.',
      ],
      explanation:
        'With the king stuck on e8, the open centre and lead in development become decisive factors.',
    },
    {
      id: 'evans-gambit-lasker-1',
      lineId: 'lasker-defence',
      ply: 12,
      prompt: 'What is the idea of Black’s …d6 here?',
      correctAnswer: 'To hold e5 and keep the centre from opening.',
      distractors: [
        'To prepare …Bg4 winning the f3 knight.',
        'To open the d-file for an immediate queen trade.',
        'To attack the c4 bishop with …d5 next.',
      ],
      explanation: 'By keeping a pawn on e5 Black blunts the open lines that power White’s attack.',
    },
    {
      id: 'evans-gambit-lasker-2',
      lineId: 'lasker-defence',
      ply: 15,
      prompt: 'Why does White release the tension with dxe5?',
      correctAnswer:
        'To head for a queenless middlegame where White regains the e5 pawn with more active pieces.',
      distractors: [
        'To open the long diagonal for the c1 bishop.',
        'To win the b6 bishop with a fork on c5.',
        'To prepare e6 attacking f7.',
      ],
      explanation:
        'After the queen trade and Nxe5 material is level and White has the more active pieces.',
    },
    {
      id: 'evans-gambit-lasker-3',
      lineId: 'lasker-defence',
      ply: 19,
      prompt: 'What has White achieved with Nxe5?',
      correctAnswer: 'White regains the gambit pawn with the more active position.',
      distractors: [
        'White wins a whole piece.',
        'White forces mate on f7.',
        'White traps Black’s b6 bishop.',
      ],
      explanation: 'Material is equal again; White’s knight is centralised and pressures f7.',
    },
    {
      id: 'evans-gambit-bc5-1',
      lineId: 'accepted-bc5-d6',
      ply: 11,
      prompt: 'What does d4 accomplish here?',
      correctAnswer: 'It opens the centre and hits the c5 bishop again, gaining another tempo.',
      distractors: [
        'It defends the e4 pawn against …Nf6.',
        'It prepares d5 trapping the c6 knight.',
        'It wins the e5 pawn by force.',
      ],
      explanation:
        'Black has already moved the bishop three times; White keeps developing with tempo.',
    },
    {
      id: 'evans-gambit-bc5-2',
      lineId: 'accepted-bc5-d6',
      ply: 15,
      prompt: 'Why is cxd4 so important in this line?',
      correctAnswer: 'White builds the classical e4–d4 centre as compensation for the pawn.',
      distractors: [
        'It wins back the gambit pawn with interest.',
        'It opens the c-file for the queen to attack c7.',
        'It traps the c5 bishop.',
      ],
      explanation:
        'Two central pawns, open lines and a lead in development are White’s compensation in the “normal position”.',
    },
    {
      id: 'evans-gambit-bc5-3',
      lineId: 'accepted-bc5-d6',
      ply: 17,
      prompt: 'What breaks does Nc3 support?',
      correctAnswer: 'The central breaks e4–e5 and d4–d5.',
      distractors: [
        'The queenside break a4–a5.',
        'The kingside pawn storm g4–g5.',
        'The f2–f4 break against e5.',
      ],
      explanation: 'The knight supports both central pushes, which open lines toward Black’s king.',
    },
    {
      id: 'evans-gambit-declined-1',
      lineId: 'declined-bb6',
      ply: 8,
      prompt: 'What does Black achieve by declining with …Bb6?',
      correctAnswer: 'Black avoids gambit theory and keeps the bishop on the a7–g1 diagonal.',
      distractors: [
        'Black wins the b4 pawn on the next move.',
        'Black prepares …Bxf2+ with a winning attack.',
        'Black traps the c4 bishop.',
      ],
      explanation: 'Declining is safe, but White gets free queenside space with the b4 pawn.',
    },
    {
      id: 'evans-gambit-declined-2',
      lineId: 'declined-bb6',
      ply: 9,
      prompt: 'Why does White play a4?',
      correctAnswer: 'To threaten a5, chasing or trapping the b6 bishop.',
      distractors: [
        'To prepare Ra3 and a rook lift.',
        'To defend the b4 pawn against …Nxb4.',
        'To prepare Ba3 on the next move.',
      ],
      explanation:
        'The b4 pawn supports a5, so Black must make room with …a6 to give the bishop a7.',
    },
    {
      id: 'evans-gambit-declined-3',
      lineId: 'declined-bb6',
      ply: 19,
      prompt: 'Why is the pawn push d6 strong?',
      correctAnswer: 'It creates a wedge that cramps Black’s queenside development.',
      distractors: [
        'It promotes by force after d7.',
        'It wins the a7 bishop.',
        'It opens the d-file for an immediate queen check.',
      ],
      explanation:
        'The d6 pawn splits Black’s position; …cxd6 leaves weaknesses and the c8 bishop and a8 rook stay passive.',
    },
  ],
  modelGame: {
    title: 'The Evergreen Game',
    white: 'Adolf Anderssen',
    black: 'Jean Dufresne',
    year: 1852,
    event: 'Casual game, Berlin',
    result: '1-0',
    summary:
      'The most famous Evans Gambit ever played. Anderssen uses the gambit’s lead in development and the open e-file to finish with a cascade of sacrifices and mate.',
    moves: modelGameMoves(
      '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O d3 8.Qb3 Qf6 9.e5 Qg6 10.Re1 Nge7 11.Ba3 b5 12.Qxb5 Rb8 13.Qa4 Bb6 14.Nbd2 Bb7 15.Ne4 Qf5 16.Bxd3 Qh5 17.Nf6+ gxf6 18.exf6 Rg8 19.Rad1 Qxf3 20.Rxe7+ Nxe7 21.Qxd7+ Kxd7 22.Bf5+ Ke8 23.Bd7+ Kf8 24.Bxe7#',
      {
        '4.': ['The Evans Gambit.', 'b2b4'],
        '8.': ['Qb3 forms the battery against f7.', 'b3f7:r', 'f7:r'],
        '11.': ['Ba3: the trademark Evans bishop, keeping Black’s king in the centre.', 'a3e7:r'],
        '17.': ['Nf6+! opening the e-file and the g-file.', 'e4f6'],
        '19.': ['Rad1!! — the quiet move that ignores the threat to the queen.', 'a1d1', 'd7:r'],
        '21.': ['Qxd7+!! the queen sacrifice.', 'a4d7:r'],
        '24.': ['A double-bishop mate.', 'a3e7', 'f8:r'],
      },
    ),
  },
};
