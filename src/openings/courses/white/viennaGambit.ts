import { modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const start = [
  step('e4', 'Claims the centre.', 'e2e4'),
  step('e5', 'Black answers symmetrically.', 'e7e5'),
  step('Nc3', 'The Vienna: guards e4 and keeps the f-pawn free to advance.', 'b1c3 c3e4:b', 'f2'),
  step('Nf6', 'Black develops and prepares …d5.', 'g8f6 f6e4:r'),
  step(
    'f4',
    'The Vienna Gambit: a King’s Gambit with the knight already on c3, hitting e5.',
    'f2f4 f4e5:r',
    'e5:r',
  ),
];

export const viennaGambit: OpeningCourse = {
  id: 'vienna-gambit',
  name: 'Vienna Gambit',
  side: 'white',
  skillLevel: 'Intermediate',
  eco: 'C25–C29',
  tagline: 'An improved King’s Gambit: Nc3 first, then f4 to open the f-file.',
  plan: {
    summary:
      'White guards e4 with Nc3, then plays f4 to attack e5 and open the f-file. After fxe5 White gains space and a pawn wedge on e5 that drives Black’s knights back, followed by d4/d3, Nf3, Bd3 and quick castling to aim pieces at the black king.',
    strategicGoals: [
      'Use the e5 pawn wedge to take f6 and d6 from Black’s pieces.',
      'Open the f-file and castle short so the rook joins the attack.',
      'Undermine Black’s centralised knight on e4 with d3 or Qf3.',
      'Recover any sacrificed pawn on f4 with Bxf4 or by exchanging into a better endgame.',
    ],
    pawnStructure:
      'After 3…d5 4.fxe5, White has a pawn on e5 cramping the kingside while Black has a strong d5 pawn. After 3…exf4 4.e5, the e5 pawn chases the f6 knight away.',
    keyIdeas: [
      'Against 3…d5, 4.fxe5 is the critical move; the e4 knight is then challenged with Nf3, d4 or Qf3.',
      'Against 3…exf4, 4.e5 kicks the knight and later Bxf4 recovers the pawn.',
      'The Würzburger trap: greedy …Qh4+ and …Nxg3 can lose to Nf3 and Nxd5.',
      'The f-file is the main attacking highway after O-O.',
    ],
  },
  lines: [
    {
      id: 'main-line-3-d5',
      name: 'Main line: 3…d5 4.fxe5',
      summary: 'Black counters in the centre; White gains a kingside space wedge.',
      moves: [
        ...start,
        step('d5', 'The principled reply: counter-strike in the centre.', 'd7d5 d5e4:r'),
        step('fxe5', 'Captures and gains a strong e5 pawn that hits f6.', 'f4e5', 'e5'),
        step(
          'Nxe4',
          'The knight jumps into the centre; it looks strong but can become a target.',
          'f6e4',
          'e4',
        ),
        step('Nf3', 'Develops, guards e5 and prepares d4.', 'g1f3 f3e5:b'),
        step('Be7', 'Black develops quietly and prepares to castle.', 'f8e7'),
        step('d4', 'Builds a broad centre and opens the c1 bishop.', 'd2d4 c1g5:b', 'd4 e5'),
        step('O-O', 'Black castles.', 'e8g8'),
        step('Bd3', 'Aims at the centralised knight and at h7.', 'f1d3 d3e4:r d3h7:r'),
        step('f5', 'Black supports the e4 knight with the f-pawn.', 'f7f5 f5e4:b'),
        step(
          'exf6',
          'En passant! White removes the knight’s support and opens lines.',
          'e5f6',
          'f6',
        ),
        step('Nxf6', 'Black recaptures with the knight, keeping a solid kingside.', 'e4f6'),
        step('O-O', 'White castles onto the now half-open f-file.', 'e1g1 f1f6:r'),
        step('Nc6', 'Black develops.', 'b8c6'),
        step(
          'Bg5',
          'Pins the f6 knight; White’s pieces are poised against the kingside.',
          'c1g5 g5f6:r',
          'f6:r',
        ),
      ],
    },
    {
      id: 'gambit-accepted-3-exf4',
      name: 'Gambit accepted: 3…exf4 4.e5',
      summary: 'Black takes the pawn; White gains space and regains it with Bxf4.',
      moves: [
        ...start,
        step('exf4', 'Black accepts the gambit pawn.', 'e5f4'),
        step('e5', 'Kicks the f6 knight; its only safe square is g8.', 'e4e5 e5f6:r', 'f6:r'),
        step('Ng8', 'Retreat; Black has lost time but kept the pawn for now.', 'f6g8'),
        step('Nf3', 'Develops and stops …Qh4+.', 'g1f3 f3h4', 'h4'),
        step('d6', 'Black strikes back at White’s e5 spearhead.', 'd7d6 d6e5:r'),
        step('d4', 'Supports e5 and opens the c1 bishop toward f4.', 'd2d4 c1f4:b'),
        step('dxe5', 'Black removes the wedge.', 'd6e5'),
        step('dxe5', 'Recaptures; the queens face each other on the open d-file.', 'd4e5 d1d8:r'),
        step('Qxd1+', 'Black trades queens to blunt White’s initiative.', 'd8d1'),
        step(
          'Nxd1',
          'Recapturing with the knight keeps White’s king in the centre for the endgame.',
          'c3d1',
        ),
        step('Nc6', 'Black develops and eyes the e5 pawn.', 'b8c6 c6e5:r'),
        step(
          'Bxf4',
          'White regains the pawn with a comfortable space advantage on e5.',
          'c1f4',
          'e5:b f4',
        ),
      ],
    },
    {
      id: 'declined-3-d6',
      name: 'Declined: 3…d6',
      summary: 'Black keeps e5 solid; White develops harmoniously with an open f-file in reserve.',
      moves: [
        ...start,
        step('d6', 'Black supports e5 and declines the gambit.', 'd7d6', 'e5'),
        step('Nf3', 'Develops and adds pressure on e5.', 'g1f3 f3e5:r'),
        step('Nc6', 'Defends e5 again.', 'b8c6 c6e5:b'),
        step('Bc4', 'The bishop eyes f7, the target in all f4 openings.', 'f1c4 c4f7:r', 'f7:r'),
        step('Be7', 'Black prepares to castle.', 'f8e7'),
        step('d3', 'Solidifies e4 and opens the c1 bishop.', 'd2d3 c1g5:b'),
        step('O-O', 'Black castles.', 'e8g8'),
        step(
          'O-O',
          'White castles; if Black ever plays …exf4, the f1 rook is already on the f-file.',
          'e1g1 f1f7:r',
        ),
      ],
    },
    {
      id: 'wurzburger-trap',
      name: 'Würzburger Trap',
      summary: 'A tempting queen raid for Black that backfires against accurate play.',
      moves: [
        ...start,
        step('d5', 'The main reply.', 'd7d5'),
        step('fxe5', 'Gaining space on e5.', 'f4e5'),
        step('Nxe4', 'Black centralises the knight.', 'f6e4'),
        step('d3', 'Kicks the knight at once.', 'd2d3 d3e4:r'),
        step('Qh4+', 'Black lunges with a check along the opened e1–h4 diagonal.', 'd8h4 h4e1:r'),
        step('g3', 'Blocks the check, offering the g3 pawn as bait.', 'g2g3'),
        step('Nxg3', 'Black grabs and threatens the h1 rook.', 'e4g3 g3h1:r', 'h1:r'),
        step('Nf3', 'Develops with tempo on the queen.', 'g1f3 f3h4:r', 'h4:r'),
        step('Qh5', 'The queen keeps defending the g3 knight.', 'h4h5'),
        step(
          'Nxd5',
          'Threatens Nxc7+ forking king and rook; Black’s attack has run dry.',
          'c3d5 d5c7:r',
          'c7:r a8:r',
        ),
      ],
    },
  ],
  modelGame: {
    title: 'The Immortal Draw',
    white: 'Carl Hamppe',
    black: 'Philipp Meitner',
    year: 1872,
    event: 'Vienna',
    result: '1/2-1/2',
    summary:
      'A classic of the Vienna Game (2.Nc3), the opening family of the Vienna Gambit. Black sacrifices nearly everything to hunt White’s king up the board and draws by perpetual check — a warning about how dangerous open f-file and early king walks are in these 2.Nc3 openings. Note: this game features 2…Bc5, not the 3.f4 gambit itself.',
    moves: modelGameMoves(
      '1.e4 e5 2.Nc3 Bc5 3.Na4 Bxf2+ 4.Kxf2 Qh4+ 5.Ke3 Qf4+ 6.Kd3 d5 7.Kc3 Qxe4 8.Kb3 Na6 9.a3 Qxa4+ 10.Kxa4 Nc5+ 11.Kb4 a5+ 12.Kxc5 Ne7 13.Bb5+ Kd8 14.Bc6 b6+ 15.Kb5 Nxc6 16.Kxc6 Bb7+ 17.Kb5 Ba6+ 18.Kc6 Bb7+',
      {
        '2.': ['The Vienna move: the knight guards e4 and keeps f4 available.', 'b1c3'],
        '3...': [
          'Bxf2+! Black targets the weak f2 square — the same weakness White targets on f7.',
          'c5f2:r',
          'f2:r',
        ],
        '9...': ['Black gives up the queen to drag the king further forward.', 'e4a4:r'],
        '12.': ['White is a queen up, but the king stands on c5.', '', 'c5:r'],
        '16...': ['The bishop checks begin; the king cannot escape.', 'c8b7:r'],
        '18...': ['Perpetual check: a draw agreed.', 'a6b7:r'],
      },
    ),
  },
};
