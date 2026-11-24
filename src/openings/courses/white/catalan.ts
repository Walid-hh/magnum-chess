import { modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const start = [
  step('d4', 'Claims the centre.', 'd2d4'),
  step('Nf6', 'Flexible development.', 'g8f6'),
  step('c4', 'Gains space and controls d5.', 'c2c4 c4d5'),
  step('e6', 'Prepares …d5 or …Bb4.', 'e7e6'),
  step(
    'g3',
    'The Catalan: the light-squared bishop will go to g2, aimed at the long diagonal.',
    'g2g3 f1g2:b',
    'g2',
  ),
  step('d5', 'Black takes the centre.', 'd7d5'),
  step('Nf3', 'Develops and prepares to castle.', 'g1f3'),
];

export const catalan: OpeningCourse = {
  id: 'catalan',
  name: 'Catalan',
  side: 'white',
  skillLevel: 'Advanced',
  eco: 'E01–E09',
  tagline: 'Queen’s Gambit plus a fianchetto: long-diagonal pressure on b7 and the queenside.',
  plan: {
    summary:
      'White combines d4 and c4 with a kingside fianchetto. The g2 bishop pressures the long h1–a8 diagonal and Black’s queenside. If Black takes on c4, White often delays regaining it, castling and using Qa4/Qc2 to win it back with interest. The middlegame is about long-term queenside pressure, the c-file, and squeezing Black’s light-squared bishop.',
    strategicGoals: [
      'Keep the g2 bishop powerful on the long diagonal, pressuring b7 and c6.',
      'Against …dxc4, regain the pawn with Qa4+/Qc2 or a4, without rushing.',
      'Prevent Black from freeing the position with …c5 or …e5 on good terms.',
      'Play on the queenside with Rc1, Rd1 and a b3/e4 central expansion when ready.',
    ],
    pawnStructure:
      'A queen’s-pawn centre (d4, often c4/e3 or e4) with a kingside fianchetto. In the Open Catalan Black gives up the centre for the c4 pawn; in the Closed Catalan Black keeps …d5 with …c6.',
    keyIdeas: [
      'The g2 bishop makes …b5 and …c6 awkward for Black.',
      'Qc2 and Qxc4 regain the gambit pawn in the Open Catalan.',
      'Black’s light-squared bishop is the problem piece; White tries to keep it passive.',
      'e4 is the central break once White has finished development.',
    ],
  },
  lines: [
    {
      id: 'open-catalan',
      name: 'Open Catalan: 4…dxc4',
      summary: 'Black grabs c4; White regains it with the queen and keeps diagonal pressure.',
      moves: [
        ...start,
        step(
          'dxc4',
          'The Open Catalan: Black takes the pawn, opening the long diagonal.',
          'd5c4',
          'c4',
        ),
        step(
          'Bg2',
          'The bishop arrives, aimed down the long diagonal at b7 and a8.',
          'f1g2 g2a8:r',
          'b7:r',
        ),
        step('Be7', 'Black develops calmly.', 'f8e7'),
        step('O-O', 'White castles; c4 can be regained later.', 'e1g1'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Qc2', 'Heads for c4 to regain the pawn.', 'd1c2 c2c4'),
        step('a6', 'Prepares …b5 to defend c4.', 'a7a6'),
        step('Qxc4', 'White regains the pawn.', 'c2c4'),
        step('b5', 'Black gains space with tempo.', 'b7b5 b5c4:r'),
        step('Qc2', 'The queen returns to c2, still eyeing c6 and the h7 square.', 'c4c2'),
        step('Bb7', 'Black challenges the long diagonal.', 'c8b7 b7g2:r'),
        step('Bd2', 'Develops and prepares Ba5 or Rc1 pressure on c7.', 'c1d2 d2a5'),
        step('Be4', 'Black hits the queen.', 'b7e4 e4c2:r'),
        step(
          'Qc1',
          'The queen steps to c1, supporting Bd2 and the c-file. White has lasting queenside pressure.',
          'c2c1 c1c7:r',
          'c7:r',
        ),
      ],
    },
    {
      id: 'closed-catalan',
      name: 'Closed Catalan',
      summary: 'Black keeps the d5 pawn; White prepares the e4 break.',
      moves: [
        ...start,
        step('Be7', 'Black keeps …d5 and develops.', 'f8e7'),
        step('Bg2', 'Fianchettoes.', 'f1g2'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('O-O', 'White castles.', 'e1g1'),
        step('Nbd7', 'Black prepares …c6 and …b6.', 'b8d7'),
        step('Qc2', 'Controls e4 and prepares the e4 break.', 'd1c2 c2e4', 'e4'),
        step('c6', 'Solidifies d5.', 'c7c6'),
        step('Nbd2', 'Supports e4, keeping the c-file and diagonal open.', 'b1d2 d2e4'),
        step('b6', 'Prepares …Bb7 or …Ba6.', 'b7b6'),
        step('e4', 'The central break: White gains space and opens lines.', 'e2e4 e4d5:r', 'e4'),
        step('Bb7', 'Black develops the problem bishop.', 'c8b7'),
        step(
          'b3',
          'Protects c4 and prepares Bb2: all pieces now point at the centre.',
          'b2b3 c1b2:b',
        ),
      ],
    },
    {
      id: 'bogo-check',
      name: '4…Bb4+ check',
      summary:
        'Black checks to exchange or misplace White’s bishop; White keeps a comfortable edge.',
      moves: [
        ...start,
        step('Bb4+', 'A Bogo-Indian-style check.', 'f8b4 b4e1:r'),
        step('Bd2', 'Blocks and offers a bishop trade.', 'c1d2'),
        step('Be7', 'Black retreats, arguing the d2 bishop is now passive.', 'b4e7'),
        step('Bg2', 'Fianchettoes.', 'f1g2'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('O-O', 'White castles.', 'e1g1'),
        step('c6', 'Supports d5.', 'c7c6'),
        step('Qc2', 'Prepares Rd1 and e4.', 'd1c2'),
        step('b6', 'Prepares to develop the c8 bishop.', 'b7b6'),
        step('Rd1', 'The rook takes the d-file to support e4/d5 breaks.', 'f1d1'),
        step('Ba6', 'Black attacks c4.', 'c8a6 a6c4:r'),
        step('b3', 'Defends c4 calmly; White keeps space and the long diagonal.', 'b2b3', 'c4:b'),
      ],
    },
  ],
  modelGame: {
    title: 'Catalan Nine Tails',
    white: 'Viswanathan Anand',
    black: 'Veselin Topalov',
    year: 2010,
    event: 'World Championship, Sofia (Game 4)',
    result: '1-0',
    summary:
      'Anand plays the Open Catalan, regains the pawn in modern style with a4 and Na3, then breaks through with Nxh6+ and a long-diagonal finish in a World Championship match game.',
    moves: modelGameMoves(
      '1.d4 Nf6 2.c4 e6 3.Nf3 d5 4.g3 dxc4 5.Bg2 Bb4+ 6.Bd2 a5 7.Qc2 Bxd2+ 8.Qxd2 c6 9.a4 b5 10.Na3 Bd7 11.Ne5 Nd5 12.e4 Nb4 13.O-O O-O 14.Rfd1 Be8 15.d5 Qd6 16.Ng4 Qc5 17.Ne3 N8a6 18.dxc6 bxa4 19.Naxc4 Bxc6 20.Rac1 h6 21.Nd6 Qa7 22.Ng4 Rad8 23.Nxh6+ gxh6 24.Qxh6 f6 25.e5 Bxg2 26.exf6 Rxd6 27.Rxd6 Be4 28.Rxe6 Nd3 29.Rc2 Qh7 30.f7+ Qxf7 31.Rxe4 Qf5 32.Re7',
      {
        '4...': ['The Open Catalan: Black grabs c4.', 'd5c4'],
        '5.': ['The Catalan bishop on the long diagonal.', 'g2a8:r'],
        '9.': ['a4 undermines Black’s queenside pawn chain.', 'a2a4 a4b5:r'],
        '15.': ['d5! opens the long diagonal for the g2 bishop.', 'd4d5 g2a8:r'],
        '23.': ['Nxh6+! rips open the king’s shelter.', 'g4h6:r'],
        '25.': ['e5 adds the pawn to the attack and unleashes the long diagonal.', 'e4e5'],
        '32.': ['Re7: mate threats on g7 and h7; Topalov resigned.', 'e4e7', 'g7:r h7:r'],
      },
    ),
  },
};
