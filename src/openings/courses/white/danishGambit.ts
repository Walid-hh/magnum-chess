import { modelGameMoves, step } from '../../authoring';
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
  ),
];

export const danishGambit: OpeningCourse = {
  id: 'danish-gambit',
  name: 'Danish Gambit',
  side: 'white',
  skillLevel: 'Intermediate',
  eco: 'C21',
  tagline: 'Give up two pawns for two raking bishops aimed at f7 and g7.',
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
  },
  lines: [
    {
      id: 'full-gambit-bb4',
      name: 'Full Danish: 5…Bb4+',
      summary: 'Two pawns down, White gets the bishop pair and a kingside initiative.',
      moves: [
        ...start,
        step('dxc3', 'Black accepts the first pawn.', 'd4c3'),
        step('Bc4', 'Offers a second pawn for faster development.', 'f1c4 c4f7:r', 'f7:r'),
        step('cxb2', 'Black grabs the second pawn.', 'c3b2'),
        step(
          'Bxb2',
          'Both bishops are now aimed at Black’s kingside.',
          'c1b2 b2g7:r c4f7:r',
          'g7:r f7:r',
        ),
        step('Bb4+', 'Black develops with check.', 'f8b4 b4e1:r'),
        step('Nc3', 'Blocks with a developing move.', 'b1c3'),
        step('Nf6', 'Black develops and attacks e4.', 'g8f6 f6e4:r'),
        step('Ne2', 'Keeps the f-pawn free and covers c3 again.', 'g1e2 e2c3:b'),
        step('Nxe4', 'Black takes a third pawn.', 'f6e4'),
        step('O-O', 'White castles; everything is ready for the attack.', 'e1g1'),
        step('Nxc3', 'Black trades off a defender.', 'e4c3'),
        step('Nxc3', 'Recaptures.', 'e2c3'),
        step('Bxc3', 'Black removes another piece.', 'b4c3'),
        step('Bxc3', 'White has the bishop pair aimed at g7 and f7.', 'b2c3 c3g7:r', 'g7:r'),
        step('O-O', 'Black hurries to castle.', 'e8g8'),
        step(
          'Qg4',
          'The queen joins, eyeing g7 together with the c3 bishop.',
          'd1g4 g4g7:r c3g7:r',
          'g7:r',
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
        ),
        step('Bxd5', 'White recaptures with the bishop.', 'c4d5'),
        step('Nf6', 'Black develops and challenges d5.', 'g8f6 f6d5:r'),
        step('Bxf7+', 'White grabs f7 with check.', 'd5f7:r'),
        step('Kxf7', 'The king captures; the d-file is now open.', 'e8f7'),
        step('Qxd8', 'Trades queens.', 'd1d8'),
        step('Bb4+', 'An important zwischenzug: Black checks before recapturing.', 'f8b4 b4e1:r'),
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
        step('d5', 'Black declines the pawn and counterattacks e4.', 'd7d5 d5e4:r'),
        step('exd5', 'White captures.', 'e4d5'),
        step('Qxd5', 'Black recaptures with the queen.', 'd8d5'),
        step(
          'cxd4',
          'White restores material; d4 is now an isolated queen’s pawn.',
          'c3d4',
          'd4:b',
        ),
        step('Nc6', 'Black develops and attacks d4.', 'b8c6 c6d4:r'),
        step('Nf3', 'Defends d4.', 'g1f3 f3d4:b'),
        step('Bg4', 'Black pins the defender.', 'c8g4 g4f3:r'),
        step('Nc3', 'Develops with tempo on the queen.', 'b1c3 c3d5:r'),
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
