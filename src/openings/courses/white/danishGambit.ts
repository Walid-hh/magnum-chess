import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const start = [
  step('e4', 'Claims the centre.', 'e2e4'),
  step('e5', 'Black answers symmetrically.', 'e7e5'),
  step('d4', 'Opens the centre immediately.', 'd2d4 d4e5:r'),
  step('exd4', 'Black captures.', 'e5d4'),
  step(
    'c3',
    'The Danish Gambit: offers a pawn to open lines for both bishops.',
    'c2c3 c3d4:r',
    'c3',
    {
      details:
        'Instead of recapturing on d4, White offers more material. If Black takes twice, the c1 bishop lands on b2 and the f1 bishop on c4, both aimed at Black’s kingside.',
      whyNot:
        '3.Qxd4 (the Centre Game) regains the pawn, but the queen is exposed to …Nc6 with tempo.',
      badge: 'key-idea',
    },
  ),
];

export const danishGambit: OpeningCourse = {
  id: 'danish-gambit',
  name: 'Danish Gambit',
  side: 'white',
  skillLevel: 'Intermediate',
  eco: 'C21',
  tagline: 'Give up two pawns for two raking bishops aimed at f7 and g7.',
  thumbnail: courseThumbnail(['e4', 'e5', 'd4', 'exd4', 'c3']),
  history: {
    origin:
      'The gambit takes its name from Danish players of the 19th century, such as Martin Severin From, who analysed and popularised it in Copenhagen; it is sometimes called the Nordic Gambit.',
    eraAndMasters:
      'It suited the romantic era perfectly, and players such as Jacques Mieses and Alexander Alekhine scored memorable wins with it. Carl Schlechter’s cool 5…d5, returning material to reach a level endgame, took much of the sting out of it at master level.',
    modernRole:
      'Today it is rare in elite play but a popular club and online weapon: Black must know the …d5 antidotes, and the fast attacks teach development, open lines and king safety better than almost any other opening.',
  },
  plan: {
    summary:
      'White sacrifices one or two pawns to open the c1–h6 and a1–h8 diagonals and the f1–a6 diagonal at once. With bishops on c4 and b2, fast development and castling, White hunts the black king before Black finishes development. Black’s best defence is to return material with …d5.',
    strategicGoals: [
      'Develop with gain of time: Bc4, Bb2, Nc3, Ne2/Nf3 and O-O.',
      'Aim the b2 bishop at g7 and the c4 bishop at f7.',
      'Push e5 to kick a knight off f6 and open the long diagonal.',
      'Know the …d5 antidote and be ready to steer into a level endgame when needed.',
    ],
    pawnStructure:
      'In the full gambit White has only the e4 pawn in the centre against Black’s intact structure; compensation is pure piece activity. In declined lines (…d5) White often gets an isolated d4 pawn.',
    keyIdeas: [
      'f7 and g7 are the targets; the two bishops cross the board toward them.',
      'Qb3 or Qd5 lines up with Bc4 against f7.',
      'Against the Schlechter Defence (5…d5) White must simplify accurately.',
      'If Black declines with 3…d5, White gets an open game with an isolated queen’s pawn.',
    ],
    piecePlacement: [
      'Bishops on c4 (against f7) and b2 (down the long diagonal toward g7).',
      'Knights on c3 and e2 or f3, ready to jump to d5 or support e5.',
      'Queen on b3, g4 or d5 to combine with the bishops.',
      'Rooks quickly to d1 and e1 on the open central files.',
    ],
    opponentCounterplay: [
      'Returning material with …d5 (the Schlechter Defence) to blunt the c4 bishop.',
      '…Bb4+ to trade off White’s attacking pieces.',
      '…Nf6 and …Nxe4 to grab a third pawn and hit White’s centre.',
      'Quick …O-O and queen trades to reach a material-up endgame.',
    ],
    commonMistakes: [
      'Hunting for traps before finishing development and castling.',
      'Allowing queen trades while two pawns down without real compensation.',
      'Pushing e5 before the pieces are ready, leaving the pawn as a target.',
      'Forgetting that the Schlechter line leads to an equal endgame — play it calmly, not for a win at all costs.',
    ],
  },
  lines: [
    {
      id: 'full-gambit-bb4',
      name: 'Full Danish: 5…Bb4+',
      summary: 'Two pawns down, White gets the bishop pair and a kingside initiative.',
      moves: [
        ...start,
        step('dxc3', 'Black accepts the first pawn.', 'd4c3'),
        step('Bc4', 'Offers a second pawn for faster development.', 'f1c4 c4f7:r', 'f7:r', {
          details:
            'White ignores the c3 pawn and develops toward f7. If Black also takes on b2, the c1 bishop recaptures straight onto the long diagonal.',
          whyNot:
            '4.Nxc3 is playable, but White is simply a pawn down with less activity; the true Danish gives a second pawn to open the b2 bishop’s diagonal.',
        }),
        step('cxb2', 'Black grabs the second pawn.', 'c3b2'),
        step(
          'Bxb2',
          'Both bishops are now aimed at Black’s kingside.',
          'c1b2 b2g7:r c4f7:r',
          'g7:r f7:r',
          {
            details:
              'Two pawns down, White has two bishops raking across the board at f7 and g7 and a big lead in development.',
            badge: 'key-idea',
          },
        ),
        step('Bb4+', 'Black develops with check.', 'f8b4 b4e1:r'),
        step('Nc3', 'Blocks with a developing move.', 'b1c3'),
        step('Nf6', 'Black develops and attacks e4.', 'g8f6 f6e4:r'),
        step(
          'Ne2',
          'Adds a second defender to the pinned c3 knight and keeps the f-pawn free.',
          'g1e2 e2c3:b',
          'c3',
          {
            details:
              'On e2 the knight joins the b2 bishop in defending the pinned c3 knight and keeps the f-pawn free to advance. For now it blocks the queen’s d1–h5 diagonal; the queen gets to g4 only after the knight leaves e2.',
            whyNot:
              '7.Nf3 also develops, but it blocks the f-pawn and does nothing to support the pinned c3 knight.',
          },
        ),
        step('Nxe4', 'Black takes a third pawn.', 'f6e4'),
        step('O-O', 'White castles; everything is ready for the attack.', 'e1g1'),
        step('Nxc3', 'Black trades off a defender.', 'e4c3'),
        step(
          'Nxc3',
          'Recaptures, which also clears the d1–g4 diagonal for the queen.',
          'e2c3 d1g4:b',
        ),
        step('Bxc3', 'Black removes another piece.', 'b4c3'),
        step('Bxc3', 'White has the bishop pair aimed at g7 and f7.', 'b2c3 c3g7:r', 'g7:r'),
        step('O-O', 'Black hurries to castle.', 'e8g8'),
        step(
          'Qg4',
          'The queen joins, eyeing g7 together with the c3 bishop.',
          'd1g4 g4g7:r c3g7:r',
          'g7:r',
          {
            details:
              'Queen and bishop both hit g7, so Black must defend at once (…Qf6 or …g6). The bishop pair and active pieces compensate for the material.',
            badge: 'turning-point',
          },
        ),
      ],
    },
    {
      id: 'schlechter-defence',
      name: 'Schlechter Defence: 5…d5',
      summary:
        'Black returns material to neutralise the attack. White must know the drawn-ish endgame.',
      moves: [
        ...start,
        step('dxc3', 'Black accepts.', 'd4c3'),
        step('Bc4', 'Offers the second pawn.', 'f1c4'),
        step('cxb2', 'Black accepts again.', 'c3b2'),
        step('Bxb2', 'The bishops are pointed at Black’s king.', 'c1b2'),
        step(
          'd5',
          'The antidote: Black gives a pawn back to block the c4 bishop and open lines for Black’s own pieces.',
          'd7d5 d5c4:r',
          'd5',
          {
            details:
              'Schlechter’s idea: returning material cuts the c4 bishop off from f7 and frees the c8 bishop and Black’s queen.',
            badge: 'critical-defense',
          },
        ),
        step('Bxd5', 'White recaptures with the bishop.', 'c4d5'),
        step('Nf6', 'Black develops and challenges d5.', 'g8f6 f6d5:r'),
        step('Bxf7+', 'White grabs f7 with check.', 'd5f7:r', undefined, {
          details:
            'This opens the d-file so White can trade queens. It is the most accurate way to steer into a balanced endgame.',
        }),
        step('Kxf7', 'The king captures; the d-file is now open.', 'e8f7'),
        step('Qxd8', 'Trades queens.', 'd1d8'),
        step(
          'Bb4+',
          'The bishop gives check and uncovers the h8 rook’s attack on the queen.',
          'f8b4 b4e1:r h8d8:r',
          undefined,
          {
            details:
              'Moving the f8 bishop gives the h8 rook a clear path to d8. After 9.Nc3 or 9.Kf1, Black takes the queen with …Rxd8. With 9.Qd2 Bxd2+ 10.Nxd2, White trades queens and keeps material level.',
            badge: 'critical-defense',
          },
        ),
        step('Qd2', 'White blocks with the queen.', 'd8d2'),
        step('Bxd2+', 'Black takes the queen with check.', 'b4d2'),
        step(
          'Nxd2',
          'Material is level, but Black has the better structure. A good line to know as White.',
          'b1d2',
          'e4:r',
        ),
      ],
    },
    {
      id: 'declined-3-d5',
      name: 'Declined: 3…d5',
      summary:
        'Black refuses the gambit and strikes back in the centre; White gets an IQP position.',
      moves: [
        ...start,
        step('d5', 'Black declines the pawn and counterattacks e4.', 'd7d5 d5e4:r', undefined, {
          details:
            'A sensible practical choice: Black hits e4 at once and avoids all the gambit theory.',
          badge: 'critical-defense',
        }),
        step('exd5', 'White captures.', 'e4d5'),
        step('Qxd5', 'Black recaptures with the queen.', 'd8d5'),
        step(
          'cxd4',
          'White restores material; d4 is now an isolated queen’s pawn.',
          'c3d4',
          'd4:b',
          {
            details:
              'Material is level. The isolated d4 pawn gives White free piece play and e5/c5 squares, but it can become a target later.',
            badge: 'turning-point',
          },
        ),
        step('Nc6', 'Black develops and attacks d4.', 'b8c6 c6d4:r'),
        step('Nf3', 'Defends d4.', 'g1f3 f3d4:b'),
        step('Bg4', 'Black pins the defender.', 'c8g4 g4f3:r'),
        step('Nc3', 'Develops with tempo on the queen.', 'b1c3 c3d5:r', undefined, {
          details:
            'Developing with tempo matters when the opponent’s queen is in the centre early.',
        }),
        step('Bb4', 'Pins the c3 knight, so the queen is safe for now.', 'f8b4 b4e1:r'),
        step('Be2', 'Unpins the f3 knight and prepares to castle.', 'f1e2'),
        step('Nf6', 'Black develops.', 'g8f6'),
        step('O-O', 'White castles; the c3 knight is now free to move.', 'e1g1'),
        step('Bxf3', 'Black removes a defender of d4.', 'g4f3'),
        step('Bxf3', 'Recapturing with tempo on the queen.', 'e2f3 f3d5:r'),
        step(
          'Qc4',
          'The queen steps out of the attack. White has active pieces for the isolated d-pawn.',
          'd5c4',
          'd4:b',
        ),
      ],
    },
  ],
  quiz: [
    {
      id: 'danish-gambit-full-1',
      lineId: 'full-gambit-bb4',
      ply: 5,
      prompt: 'What is the idea of the Danish Gambit move c3?',
      correctAnswer: 'To offer a pawn so that White’s bishops get open diagonals quickly.',
      distractors: [
        'To recapture on d4 with the pawn next move no matter what.',
        'To prepare Qa4+ and win the e8 king’s rook.',
        'To defend the e4 pawn.',
      ],
      explanation:
        'If Black takes on c3 and b2, the bishops land on c4 and b2 with enormous activity.',
    },
    {
      id: 'danish-gambit-full-2',
      lineId: 'full-gambit-bb4',
      ply: 7,
      prompt: 'Why does White play Bc4 instead of recapturing on c3?',
      correctAnswer: 'To offer a second pawn and develop fast, keeping the b2 bishop route open.',
      distractors: [
        'To prevent …cxb2 by attacking the c3 pawn.',
        'To prepare Bb5+ winning the c3 pawn back.',
        'To protect the e4 pawn against …Nf6.',
      ],
      explanation:
        'White plays for development and diagonals rather than material; after …cxb2 Bxb2 both bishops rake the kingside.',
    },
    {
      id: 'danish-gambit-full-3',
      lineId: 'full-gambit-bb4',
      ply: 9,
      prompt: 'What does White get for two pawns after Bxb2?',
      correctAnswer: 'Two bishops raking at f7 and g7 and a large lead in development.',
      distractors: [
        'A winning endgame with the better pawn structure.',
        'An immediate forced mate on f7.',
        'The win of Black’s queen after Bxg7.',
      ],
      explanation: 'The compensation is dynamic: open lines and active bishops, not material.',
    },
    {
      id: 'danish-gambit-full-4',
      lineId: 'full-gambit-bb4',
      ply: 13,
      prompt: 'Why does the king’s knight go to e2 rather than f3?',
      correctAnswer: 'It adds a second defender to the pinned c3 knight and keeps the f-pawn free.',
      distractors: [
        'It keeps the queen’s path to g4 and h5 open.',
        'It prepares Ng3 and a kingside fianchetto.',
        'It defends the b2 bishop.',
      ],
      explanation:
        'From e2 the knight supports c3 against the b4 bishop. It actually blocks the queen’s diagonal for now; the queen reaches g4 later, after Nxc3 clears e2.',
    },
    {
      id: 'danish-gambit-full-5',
      lineId: 'full-gambit-bb4',
      ply: 21,
      prompt: 'What does Qg4 threaten?',
      correctAnswer: 'Qxg7 mate, with the queen and the c3 bishop both hitting g7.',
      distractors: [
        'Qxd7, winning the c8 bishop with a fork.',
        'Qh4 and Qxh7 mate along the h-file.',
        'Qe4, forking the a8 rook and the h7 pawn.',
      ],
      explanation: 'The queen–bishop battery on g7 forces Black to defend at once.',
    },
    {
      id: 'danish-gambit-schlechter-1',
      lineId: 'schlechter-defence',
      ply: 10,
      prompt: 'Why is …d5 the antidote to the Danish?',
      correctAnswer: 'Black returns a pawn to block the c4 bishop and free Black’s own pieces.',
      distractors: [
        'It wins the c4 bishop by force.',
        'It defends the f7 pawn with the queen.',
        'It prepares …d4 trapping the b2 bishop.',
      ],
      explanation:
        'Schlechter’s 5…d5 gives material back to kill White’s attack and reach a sound position.',
    },
    {
      id: 'danish-gambit-schlechter-2',
      lineId: 'schlechter-defence',
      ply: 13,
      prompt: 'Why does White take on f7 with check?',
      correctAnswer: 'To open the d-file and trade queens, steering into a balanced endgame.',
      distractors: [
        'To start a mating attack against the exposed king.',
        'To win the h8 rook with Qh5+ next move.',
        'To trap the c8 bishop on its starting square.',
      ],
      explanation: 'After …Kxf7 Qxd8 the queens come off and the game simplifies toward equality.',
    },
    {
      id: 'danish-gambit-schlechter-3',
      lineId: 'schlechter-defence',
      ply: 16,
      prompt: 'Why is …Bb4+ essential after Qxd8?',
      correctAnswer: 'It gives check while uncovering the h8 rook’s attack on the queen on d8.',
      distractors: [
        'It pins the b2 bishop to the king.',
        'It prepares queenside castling.',
        'It traps the d8 queen in the corner.',
      ],
      explanation:
        'If White blocks with 9.Nc3 or moves the king to f1, …Rxd8 wins the queen. After 9.Qd2 Bxd2+ 10.Nxd2, both queens are off and material is level.',
    },
    {
      id: 'danish-gambit-declined-1',
      lineId: 'declined-3-d5',
      ply: 6,
      prompt: 'What does Black’s …d5 achieve?',
      correctAnswer: 'It declines the gambit and immediately counterattacks e4.',
      distractors: [
        'It defends the d4 pawn a second time.',
        'It prepares …dxc4 winning a bishop.',
        'It traps White’s queen on d1.',
      ],
      explanation: 'Black avoids the gambit theory and opens the centre on equal material terms.',
    },
    {
      id: 'danish-gambit-declined-2',
      lineId: 'declined-3-d5',
      ply: 9,
      prompt: 'What kind of position arises after cxd4?',
      correctAnswer: 'Material is level and White has an isolated queen’s pawn with active pieces.',
      distractors: [
        'White is a pawn up with a passed d-pawn.',
        'White has a pawn chain from c3 to e5.',
        'Black has doubled pawns on the d-file.',
      ],
      explanation:
        'The d4 pawn is isolated: it gives White space and outposts but can become a target.',
    },
    {
      id: 'danish-gambit-declined-3',
      lineId: 'declined-3-d5',
      ply: 13,
      prompt: 'Why is Nc3 a strong developing move here?',
      correctAnswer: 'It develops with tempo by attacking Black’s queen on d5.',
      distractors: [
        'It defends the d4 pawn a third time.',
        'It prepares Nb5 forking c7 and a7.',
        'It breaks the pin on the f3 knight.',
      ],
      explanation:
        'Gaining time on an early centralised queen is a key principle in open positions.',
    },
    {
      id: 'danish-gambit-declined-4',
      lineId: 'declined-3-d5',
      ply: 15,
      prompt: 'What is the purpose of Be2?',
      correctAnswer: 'It breaks the pin on the f3 knight and prepares castling.',
      distractors: [
        'It defends the d4 pawn directly.',
        'It prepares Bc4 hitting the queen next move.',
        'It stops …Qe4+ by covering e4.',
      ],
      explanation:
        'The f3 knight guards d4; unpinning it and castling releases the c3 knight from its own pin too.',
    },
  ],
  modelGame: {
    title: 'Danish Gambit miniature: the f7 shot',
    white: 'White',
    black: 'Black',
    year: null,
    event: 'Instructive miniature composed for Magnum-Chess (not a historical game)',
    result: '1-0',
    summary:
      'A short composed game showing the two Danish ideas — f7 and the long diagonal — punishing a natural but careless bishop move. It is labelled as composed because no historical Danish Gambit score could be verified for this course.',
    moves: modelGameMoves(
      '1.e4 e5 2.d4 exd4 3.c3 dxc3 4.Bc4 cxb2 5.Bxb2 Nc6 6.Nf3 Bc5 7.Bxf7+ Kxf7 8.Qd5+ Kf8 9.Qxc5+ d6 10.Qe3',
      {
        '5.': ['Both bishops are now aimed at f7 and g7.', 'c4f7:r b2g7:r', 'f7:r g7:r'],
        '6...': ['…Bc5? looks natural but leaves the bishop loose.', '', 'c5:r'],
        '7.': ['Bxf7+! deflects the king.', 'c4f7:r'],
        '8.': ['Qd5+ forks the king and the loose c5 bishop.', 'd5f7:r d5c5:r', 'c5:r'],
        '10.': [
          'White is a piece ahead with the safer king, and the b2 bishop still rakes the long diagonal.',
          'b2g7',
        ],
      },
    ),
  },
};
