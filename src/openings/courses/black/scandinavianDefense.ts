import { modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const scandiStart = [
  step('e4', 'White claims the centre with the king’s pawn.', 'e2e4'),
  step('d5', 'The Scandinavian: Black challenges e4 on move one.', 'd7d5 d5e4:r', 'e4:r'),
  step('exd5', 'White takes the pawn.', 'e4d5'),
];

const queenStart = [
  ...scandiStart,
  step('Qxd5', 'Black recaptures at once with the queen.', 'd8d5', 'd5'),
  step('Nc3', 'White develops with tempo on the queen.', 'b1c3 c3d5:r'),
];

export const scandinavianDefense: OpeningCourse = {
  id: 'scandinavian-defense',
  name: 'Scandinavian Defense',
  side: 'black',
  skillLevel: 'Beginner',
  eco: 'B01',
  tagline: 'Trade off White’s e-pawn at once, develop fast, and build a solid …c6/…e6 shell.',
  plan: {
    summary:
      'Black removes White’s e-pawn immediately with …d5. After the queen recaptures and is chased, it settles on a5 or d6, the light-squared bishop develops to f5 or g4, and Black builds a sturdy …c6/…e6 structure. The result is a Caro-Kann-like position where Black has rapid, harmonious development.',
    strategicGoals: [
      'Put the queen on a safe, active square (a5 or d6) after Nc3.',
      'Develop the c8 bishop to f5 or g4 before …e6.',
      'Build the solid …c6 and …e6 pawn shell.',
      'Castle (often long against a long-castled White king, with care) and challenge the centre.',
    ],
    pawnStructure:
      'Black has no e-pawn opposite White’s d4: typically c6/e6 against d4, giving Black a compact, hard-to-attack structure and White a slight space edge.',
    keyIdeas: [
      'The queen on a5 pins the c3 knight once White’s d-pawn moves.',
      '…Bb4 adds pressure to the pinned c3 knight.',
      'In the 2…Nf6 Modern line, Black recaptures with the knight and fianchettoes.',
      'Watch out for Bd2 + Nd5 tricks against the queen on a5.',
    ],
  },
  lines: [
    {
      id: 'main-line-qa5',
      name: 'Main line: 3…Qa5',
      summary: 'The queen goes to a5; …Bf5, …c6 and …e6 complete a sturdy setup.',
      moves: [
        ...queenStart,
        step('Qa5', 'The queen escapes to a5 where it pins the c3 knight later.', 'd5a5 a5e1:r'),
        step('d4', 'White takes the centre.', 'd2d4'),
        step('Nf6', 'Black develops toward the centre.', 'g8f6'),
        step('Nf3', 'White develops.', 'g1f3'),
        step('Bf5', 'The bishop develops before …e6.', 'c8f5', 'f5'),
        step('Bc4', 'White points the bishop at f7.', 'f1c4 c4f7:r'),
        step('e6', 'Black blocks the diagonal and opens the f8 bishop.', 'e7e6'),
        step('Bd2', 'White unpins the knight, preparing Nd5 tricks.', 'c1d2'),
        step(
          'c6',
          'Black takes d5 away from the knight and gives the queen a retreat.',
          'c7c6',
          'd5',
        ),
        step('Qe2', 'White prepares long castling.', 'd1e2'),
        step('Bb4', 'Black increases the pressure on the pinned knight.', 'f8b4 b4c3:r', 'c3:r'),
        step('O-O-O', 'White castles long.', 'e1c1'),
        step('Nbd7', 'Black completes development; …O-O and …Nb6 or …Nd5 follow.', 'b8d7'),
      ],
    },
    {
      id: 'modern-qd6',
      name: 'Modern: 3…Qd6',
      summary: 'The queen goes to d6 and Black aims for …a6, …Nc6, …Bf5 and long castling.',
      moves: [
        ...queenStart,
        step('Qd6', 'The modern retreat: the queen controls e5 and b4.', 'd5d6', 'e5 b4'),
        step('d4', 'White takes the centre.', 'd2d4'),
        step('Nf6', 'Black develops.', 'g8f6'),
        step('Nf3', 'White develops.', 'g1f3'),
        step('a6', 'Black stops Nb5 and Bb5 ideas.', 'a7a6', 'b5'),
        step('Be3', 'White develops, preparing Qd2.', 'c1e3'),
        step('Nc6', 'Black develops and pressures d4.', 'b8c6 c6d4:r'),
        step('Qd2', 'White prepares long castling.', 'd1d2'),
        step('Bf5', 'The bishop develops actively.', 'c8f5'),
        step('O-O-O', 'White castles long.', 'e1c1'),
        step(
          'O-O-O',
          'Black castles long too, putting the rook opposite White’s queen on the d-file.',
          'e8c8 d8d2:r',
          'd4',
        ),
      ],
    },
    {
      id: 'knight-recapture',
      name: '2…Nf6: knight recapture and fianchetto',
      summary: 'Black recaptures d5 with the knight and fianchettoes the bishop.',
      moves: [
        ...scandiStart,
        step('Nf6', 'Black delays the recapture and develops first.', 'g8f6 f6d5:b'),
        step('d4', 'White takes the centre.', 'd2d4'),
        step('Nxd5', 'Black regains the pawn with the knight.', 'f6d5', 'd5'),
        step('Nf3', 'White develops.', 'g1f3'),
        step('g6', 'Black prepares the fianchetto.', 'g7g6 f8g7:b'),
        step('Be2', 'White develops.', 'f1e2'),
        step('Bg7', 'The bishop hits d4 down the long diagonal.', 'f8g7 g7d4:r', 'd4'),
        step('O-O', 'White castles.', 'e1g1'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('c4', 'White gains space and kicks the knight.', 'c2c4 c4d5:r'),
        step('Nb6', 'The knight retreats, eyeing c4.', 'd5b6 b6c4:r'),
        step('Nc3', 'White develops.', 'b1c3'),
        step('Nc6', 'Black hits d4 again.', 'b8c6 c6d4:r'),
        step('d5', 'White gains space with tempo.', 'd4d5'),
        step('Ne5', 'The knight jumps to the centre.', 'c6e5'),
        step('Nxe5', 'White trades knights.', 'f3e5'),
        step(
          'Bxe5',
          'Black recaptures with an active bishop and pressure against White’s queenside.',
          'g7e5 e5h2:b',
        ),
      ],
    },
  ],
  modelGame: {
    title: 'Scandinavian pin: the c3 knight collapses',
    white: 'White',
    black: 'Black',
    year: null,
    event: 'Instructive game composed for Magnum-Chess (not a historical game)',
    result: '0-1',
    summary:
      'A composed game in the 3…Qa5 main line. White castles long and plays the careless Bg5, letting Black exploit the pinned c3 knight. The queen invades on a1 and b2, and a knight fork followed by …exf5 wins White’s queen. Moves after the mistake follow Stockfish’s best play. It is labelled as composed because no historical score could be verified for this course.',
    moves: modelGameMoves(
      '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 Bf5 6.Bc4 e6 7.Bd2 c6 8.Qe2 Bb4 9.O-O-O Nbd7 10.Bg5 Bxc3 11.Bxf6 Nxf6 12.a3 Bb4 13.axb4 Qa1+ 14.Kd2 Qxb2 15.Bb3 O-O 16.Rb1 Qa3 17.Qe5 Qxb4+ 18.Ke2 Ne4 19.Qxf5 Nc3+ 20.Kd3 Nxb1 21.Rxb1 exf5',
      {
        '3...': ['…Qa5: the queen escapes with gain of tempo on the pin.', 'd5a5 a5e1:r'],
        '8...': ['…Bb4 piles up on the pinned c3 knight.', 'f8b4 b4c3:r', 'c3:r'],
        '10.': ['Bg5? leaves d2 and the queenside undefended.', 'd2g5', 'c3:r'],
        '10...': ['…Bxc3 removes the knight that guarded a2 and b1.', 'b4c3:r'],
        '12...': ['…Bb4! offers the bishop to open the a-file for the queen.', 'c3b4 a5a1:r'],
        '13...': ['…Qa1+ drives the king into the open.', 'a5a1:r'],
        '19...': [
          '…Nc3+! forks the king and the b1 rook, and the e6 pawn still attacks the queen.',
          'e4c3:r c3b1:r e6f5:r',
          'f5:r',
        ],
        '21...': [
          '…exf5 wins White’s queen, leaving Black far ahead in material. White resigned.',
          'e6f5',
        ],
      },
    ),
  },
};
