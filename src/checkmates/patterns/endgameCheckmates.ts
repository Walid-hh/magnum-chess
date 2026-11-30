import { defineCheckmatePattern, mateStep, mateThumbnail } from '../authoring';
import type { CheckmatePattern, CheckmateWalkthrough } from '../types';

/** Endgame Checkmates: forcing mate against a lone king from an open board. */

const queenWalkthrough: CheckmateWalkthrough = {
  startFen: '8/8/8/4k3/8/8/8/3QK3 w - - 0 1',
  summary:
    'Black has only the king, in the middle of the board. White shrinks its box with the queen a knight’s move away, then walks the king up to finish. The queen cannot mate alone.',
  moves: [
    mateStep(
      'Qd3',
      'Take up knight opposition: the queen stands a knight’s move from the king.',
      'd3e5:b d3d6:r d3f5:r',
      'd4:r d5:r d6:r e4:r f5:r e6:y f4:y f6:y',
      'From a knight’s jump away the queen cannot be captured, and it takes five of the eight squares around the king.',
    ),
    mateStep(
      'Kf6',
      'The defender stays as close to the centre as it can.',
      'e5f6 d3e4:y',
      'e6:y f4:y f6:y',
      'Whichever square the king picks, look for the queen move that restores the knight’s distance.',
    ),
    mateStep(
      'Qe4',
      'Copy the king’s step to keep the knight’s distance.',
      'e4f6:b e4e7:r e4g6:r',
      'e5:r e6:r e7:r f5:r g6:r f7:y g5:y g7:y',
      'The king moved one square diagonally up, and so did the queen. Its box is smaller and no check was needed.',
    ),
    mateStep('Kf7', 'Black gives ground.', 'f6f7 e4e5:y', 'f7:y g5:y g7:y'),
    mateStep(
      'Qe5',
      'Follow again: the box shrinks towards the top-right corner.',
      'e5f7:b e5e8:r e5g7:r',
      'e6:r e7:r e8:r f6:r g7:r f8:y g6:y g8:y',
      'The whole e-file and the long diagonal are now closed to the king.',
    ),
    mateStep('Kg6', 'The king tries to slip back out.', 'f7g6 e5f4:y', 'f8:y g6:y g8:y'),
    mateStep(
      'Qf4',
      'Mirror the move and the exit closes.',
      'f4g6:b f4f7:r f4h6:r',
      'f5:r f6:r f7:r g5:r h6:r g7:y h5:y h7:y',
    ),
    mateStep('Kg7', 'Black retreats towards the back rank.', 'g6g7 f4f5:y', 'g7:y h5:y h7:y'),
    mateStep(
      'Qf5',
      'Keep shadowing: only the corner area is left.',
      'f5g7:b f5f8:r f5h7:r',
      'f6:r f7:r f8:r g6:r h7:r g8:y h6:y h8:y',
    ),
    mateStep(
      'Kg8',
      'The king reaches the edge of the board.',
      'g7g8 f5d7:y',
      'g8:y h6:y h8:y',
      'Now stop following. One queen move can lock the king on its last rank.',
    ),
    mateStep(
      'Qd7',
      'Seal the seventh rank and leave the king two squares to move between.',
      'd7h7:r d7e8:r',
      'e7:r f7:r g7:r h7:r e8:r f8:y h8:y',
      'The queen’s job is done. From here only the white king needs to move, as long as Black always has a legal move.',
    ),
    mateStep(
      'Kh8',
      'Black steps into the corner, hoping for a stalemate.',
      'g8h8 d7f7:r',
      'g8:y h8:y f7:r',
      'Stalemate trap: Qf7?? would cover g8, g7 and h7 without giving check, and the game would be drawn.',
    ),
    mateStep(
      'Ke2',
      'Bring up the king. The corner king can still step to g8.',
      'e1e2 e2g6:b',
      'g8:y g6:g',
      'Leave the queen where it is and march towards the sixth rank.',
    ),
    mateStep('Kg8', 'Black can only shuffle along the back rank.', 'h8g8 e2f3:b', 'f8:y h8:y'),
    mateStep('Kf3', 'The king keeps walking.', 'e2f3 f3g6:b', 'g6:g'),
    mateStep('Kf8', 'Still only two squares at a time.', 'g8f8 f3g4:b', 'g8:y'),
    mateStep('Kg4', 'One more step up the board.', 'f3g4 g4g6:b', 'g6:g'),
    mateStep('Kg8', 'Black waits.', 'f8g8 g4g5:b', 'f8:y h8:y'),
    mateStep(
      'Kg5',
      'The king is nearly close enough to protect the queen beside the enemy king.',
      'g4g5 g5f6:b',
      'f6:g g7:g',
    ),
    mateStep('Kf8', 'Black moves away from the approaching king.', 'g8f8 g5f6:b', 'f6:g g8:y'),
    mateStep(
      'Kf6',
      'The supporting king arrives. Black still has exactly one move, to g8.',
      'g5f6 d7f7:r f6g7:b',
      'e7:r f7:r g7:r g8:y',
      'Always count the defender’s legal moves before a quiet move. Here g8 is free, so there is no stalemate.',
    ),
    mateStep('Kg8', 'Forced.', 'f8g8 d7g7:r', 'g8:y g7:r'),
    mateStep(
      'Qg7#',
      'Queen & King Mate: the protected queen mates on the square right in front of the king.',
      'g7g8:r f6g7:b',
      'g8:r f8:r h8:r f7:r h7:r g7:g',
      'The queen covers f8, h8, f7 and h7, and the white king defends the queen, so it cannot be captured.',
    ),
  ],
};

const queenAndKingMate = defineCheckmatePattern({
  id: 'queen-and-king-mate',
  name: 'Queen & King Mate',
  category: 'endgame-checkmates',
  skillLevel: 'Beginner',
  tagline: 'Shrink the box with the queen, bring up the king, and never stalemate.',
  matingPieces: ['Queen', 'King'],
  side: 'white',
  thumbnail: mateThumbnail(queenWalkthrough, 'The king-guarded queen mates on the edge'),
  walkthrough: queenWalkthrough,
  explanation: {
    howItWorks:
      'Place the queen a knight’s move from the enemy king and copy its moves, so its box keeps shrinking until it reaches an edge. Then use the queen to hold the rank or file next to that edge, leaving the king at least two squares to shuffle between. Walk your own king up, and mate with the queen next to the enemy king, protected by yours, or with a check along the edge.',
    whyItWorks:
      'A queen a knight’s move away takes many of the king’s squares while staying out of its reach. Against the edge the king has lost three of its eight squares already, and the queen and king together can cover the other five. The queen alone can never do it, because nothing would defend it.',
    defense:
      'Stay near the centre for as long as possible and step away from the edges. Take the queen if it ever lands next to your king unprotected. Once on the edge, head for the corner: a careless queen move there often stalemates you and saves the game.',
    keySquares: ['g7', 'f7', 'd7', 'f6', 'g6'],
    checklist: [
      'Is the queen a knight’s move from the enemy king while it is still away from the edge?',
      'Once the king is on the edge, have you stopped moving the queen and started moving your king?',
      'Stalemate check: before every quiet move, does the defending king still have a legal move?',
      'With the king in the corner, keep the queen at least a knight’s move away until yours arrives.',
      'Is the queen protected when it steps next to the enemy king?',
    ],
  },
  drill: [
    {
      id: 'queen-mate-no-stalemate',
      title: 'Avoid the stalemate',
      startFen: '7k/8/8/5QK1/8/8/8/8 w - - 0 1',
      side: 'white',
      solution: ['Kg6', 'Kg8', 'Qc8#'],
      hints: {
        concept:
          'Black has only one square left. Improve your position without taking it, or the game is stalemate.',
        piece: 'The queen already does enough. Move your king.',
        move: 'Kg6 leaves g8 open, and Qc8 is mate next move.',
      },
    },
    {
      mode: 'live',
      id: 'queen-mate-near-edge',
      title: 'Finish near the edge',
      instructions:
        'The king is already on its back rank. Hold it there, bring up your king and checkmate.',
      startFen: '5k2/8/8/8/3K4/8/1Q6/8 w - - 0 1',
      side: 'white',
      conceptHint:
        'Keep the king cut off with your queen, walk your own king closer, and always leave a legal reply until you give mate.',
    },
    {
      mode: 'live',
      id: 'queen-mate-open-board',
      title: 'Start from the open board',
      instructions:
        'Drive the king from the centre to an edge, bring up your king and checkmate without stalemating.',
      startFen: '8/8/8/3k4/8/8/8/Q3K3 w - - 0 1',
      side: 'white',
      conceptHint:
        'Shrink the box with your queen a knight’s move from the king; once it is on the edge, bring your king up.',
    },
  ],
});

const rookWalkthrough: CheckmateWalkthrough = {
  startFen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1',
  summary:
    'The rook builds a wall the king cannot cross, the white king helps push that wall forward, and each time the kings stand opposite each other a check shrinks the box. A final waiting move forces Black into the opposition.',
  moves: [
    mateStep(
      'Ra4',
      'Cut the king off along the fourth rank.',
      'a4h4:r',
      'd5:y e5:y f5:y d6:y e6:y f6:y',
      'The rook alone builds the wall: Black is now shut into ranks five to eight.',
    ),
    mateStep('Kf5', 'Black stays as close to your side of the board as it can.', 'e5f5 e1e2:b'),
    mateStep(
      'Ke2',
      'Bring up the king. The rook cannot push the defender back without help.',
      'e2e3:b',
      'e3:g',
    ),
    mateStep('Ke5', 'Black holds the centre.', 'f5e5 e2e3:b'),
    mateStep(
      'Ke3',
      'Take the opposition: the kings face each other with Black to move.',
      'e3e5:b a4h4:r',
      'e4:r d5:y f5:y',
      'Because it is Black’s turn, the king must step aside or give ground. Had it been your turn, a rook check would shrink the box at once.',
    ),
    mateStep('Kd5', 'Black steps aside to avoid the check.', 'e5d5 e3d3:b'),
    mateStep('Kd3', 'Shadow the enemy king, file by file.', 'd3d5:b', 'd4:r'),
    mateStep('Kc5', 'Black keeps sliding sideways.', 'd5c5 d3c3:b'),
    mateStep('Kc3', 'Follow again.', 'c3c5:b', 'c4:r'),
    mateStep(
      'Kb5',
      'The king attacks the rook.',
      'b5a4:r',
      'a4:r',
      'This is the defender’s main resource: chase the rook while it is close.',
    ),
    mateStep(
      'Rh4',
      'Swing the rook to the far side of the same rank.',
      'a4h4 h4a4:r',
      'h4:g',
      'The wall stays exactly where it was, and the rook is now too far away to be harassed. Black has to move.',
    ),
    mateStep(
      'Kc5',
      'Black walks back into the opposition.',
      'b5c5 c3c5:b',
      'c3:b c5:r',
      'The kings face each other again, and this time it is White to move. That is the signal to check.',
    ),
    mateStep(
      'Rh5+',
      'Opposition check: the box shrinks by a full rank.',
      'h5c5:r h5a5:r',
      'b4:b c4:b d4:b b6:y c6:y d6:y',
      'Your king covers the squares in front and the rook takes the whole fifth rank, so Black must retreat.',
    ),
    mateStep('Kc6', 'Black retreats to the sixth rank.', 'c5c6 c3d4:b'),
    mateStep('Kd4', 'The king advances to support the new wall.', 'd4d5:b h5a5:r', 'd5:g'),
    mateStep('Kd6', 'Black steps into the opposition again.', 'c6d6 d4d6:b', 'd4:b d6:r'),
    mateStep(
      'Rh6+',
      'Check again: only two ranks remain.',
      'h6d6:r h6a6:r',
      'c5:b d5:b e5:b c7:y d7:y e7:y',
    ),
    mateStep('Kd7', 'Black gives ground.', 'd6d7'),
    mateStep(
      'Rg6',
      'Waiting move: keep the sixth-rank wall and pass the turn.',
      'h6g6 g6a6:r',
      'c7:y d7:y e7:y c8:y d8:y e8:y',
      'Checking with Rh7+ now would let the king step back to the sixth rank. A quiet step along the rank keeps the wall, and Black must move.',
    ),
    mateStep('Ke8', 'Black slides towards the rook.', 'd7e8 g6g7:b'),
    mateStep(
      'Rg7',
      'Take the seventh rank. The king is locked on the back rank.',
      'g7a7:r',
      'd8:y f8:y',
      'The box is now a single rank. All that remains is to bring your king to the sixth rank.',
    ),
    mateStep('Kf8', 'Black attacks the rook again.', 'f8g7:r', 'g7:r'),
    mateStep('Rh7', 'Step out of reach while staying on the seventh.', 'g7h7 h7a7:r', 'h7:g'),
    mateStep('Kg8', 'Black keeps chasing.', 'g8h7:r', 'h7:r'),
    mateStep(
      'Rb7',
      'Go to the far side for good.',
      'h7b7 b7h7:r',
      'b7:g f8:y h8:y',
      'From the b-file the rook is safe for many moves, and your king can approach in peace.',
    ),
    mateStep('Kf8', 'Black can only shuffle along the back rank.', 'g8f8'),
    mateStep('Kd5', 'Walk the king towards the sixth rank.', 'd4d5 d5e6:b', 'e6:g'),
    mateStep('Kg8', 'Black runs towards the corner.', 'f8g8'),
    mateStep('Ke6', 'The supporting king arrives on the sixth rank.', 'e6f6:b', 'f6:g'),
    mateStep(
      'Kf8',
      'Black stays one file away from the opposition.',
      'g8f8 e6f8:b',
      'e6:b f8:r',
      'The kings are not facing each other, so a rook check on the eighth rank is not yet mate.',
    ),
    mateStep(
      'Rc7',
      'The waiting move: change nothing, but make Black move.',
      'b7c7 c7c8:b',
      'e8:y g8:y',
      'Rushing with Kf6 lets the king slip back to e8. After the quiet rook step, ...Ke8 walks into the opposition and loses to Rc8 mate, so Black must go the other way.',
    ),
    mateStep('Kg8', 'Black avoids the immediate mate and heads for the corner.', 'f8g8 e6f6:b'),
    mateStep(
      'Kf6',
      'Shadow the king: if it returns to f8, Rc8 is mate.',
      'f6f8:b c7c8:b',
      'f8:r h8:y',
    ),
    mateStep('Kh8', 'The king reaches the corner.', 'g8h8 f6g6:b', 'h8:r g8:y'),
    mateStep(
      'Kg6',
      'Black has only one move, and it leads into the opposition.',
      'g6g8:b c7c8:b',
      'g7:b h7:b g8:y',
      'Stalemate trap: Rg7?? instead would take every square without giving check, and the game would be drawn.',
    ),
    mateStep('Kg8', 'Forced: the kings now face each other.', 'h8g8 g6g8:b', 'g6:b g8:r'),
    mateStep(
      'Rc8#',
      'Rook & King Mate: the rook checks along the edge while the king guards the escape squares.',
      'c8g8:r',
      'g8:r f8:r h8:r f7:b g7:b h7:b',
      'The rook covers the whole eighth rank and your king covers f7, g7 and h7.',
    ),
  ],
};

const rookAndKingMate = defineCheckmatePattern({
  id: 'rook-and-king-mate',
  name: 'Rook & King Mate',
  category: 'endgame-checkmates',
  skillLevel: 'Intermediate',
  tagline: 'Wall the king in, check on the opposition, and use the waiting move.',
  matingPieces: ['Rook', 'King'],
  side: 'white',
  thumbnail: mateThumbnail(rookWalkthrough, 'Opposite kings and a rook check along the edge'),
  walkthrough: rookWalkthrough,
  explanation: {
    howItWorks:
      'Use the rook to cut the enemy king off on a rank or file, then walk your own king up to the other side of that wall. When the two kings face each other with one line between them and it is your move, check with the rook to push the defender back a line. Repeat until the king is on the edge. If the opposition is there but it is your turn at the wrong moment, make a quiet rook move along its line so that Black has to step into it.',
    whyItWorks:
      'The rook controls an entire line, and a king directly opposite covers the three squares in front of the defender. Together they take every square on two lines, so a check forces a retreat and, on the edge, there is nowhere left to retreat to. A rook can also lose a move at will, which lets you decide who has the opposition.',
    defense:
      'Keep your king near the centre and avoid ending your move directly opposite the enemy king. Attack the rook whenever it is unprotected and close, since capturing it draws at once. On the edge, stay a file away from the opposition and look for corner positions where a careless move stalemates you.',
    keySquares: ['g6', 'g8', 'c7', 'c8', 'f6'],
    checklist: [
      'Does your rook wall the king in on a rank or file?',
      'Check only when the kings face each other and your check pushes the defender back.',
      'Rook protection: if the king attacks your rook, move it to the far side of the same line or defend it with your king.',
      'Out of useful checks? Make a waiting move that keeps the wall.',
      'Stalemate check: before every quiet move, does the defending king still have a legal move?',
    ],
  },
  drill: [
    {
      id: 'rook-mate-waiting-move',
      title: 'The waiting move',
      startFen: '1k6/7R/2K5/8/8/8/8/8 w - - 0 1',
      side: 'white',
      solution: ['Rg7', 'Ka8', 'Kb6', 'Kb8', 'Rg8#'],
      hints: {
        concept:
          'Your king and rook are well placed but it is the wrong side’s turn. Keep the seventh rank and pass the move so that Black has to face your king.',
        piece: 'The rook makes the waiting move. Slide it along the seventh rank.',
        move: 'Rg7 waits. After ...Ka8, follow with Kb6 and mate on g8.',
      },
    },
    {
      mode: 'live',
      id: 'rook-mate-edge',
      title: 'King cut off on the edge',
      instructions:
        'The rook already holds the seventh rank. Bring up your king and checkmate on the back rank.',
      startFen: '4k3/R7/8/8/3K4/8/8/8 w - - 0 1',
      side: 'white',
      conceptHint:
        'Keep the rook on the seventh rank and out of the king’s reach, march your king to the sixth, and use a waiting move to force the opposition.',
    },
    {
      mode: 'live',
      id: 'rook-mate-open-board',
      title: 'Start from the centre',
      instructions:
        'Cut the king off, drive it to an edge one line at a time and checkmate without losing the rook or stalemating.',
      startFen: '8/8/8/4k3/8/8/8/4K2R w - - 0 1',
      side: 'white',
      conceptHint:
        'Wall the king in with your rook, bring your king up, and check when the kings face each other.',
    },
  ],
});

const twoBishopsWalkthrough: CheckmateWalkthrough = {
  startFen: '8/8/8/4k3/8/8/8/2B1KB2 w - - 0 1',
  summary:
    'The two bishops slice neighbouring diagonals into a barrier the king cannot cross. With the white king supporting them, the barrier closes in until Black is trapped in the h8 corner.',
  moves: [
    mateStep(
      'Bb2+',
      'Take the long diagonal with check.',
      'b2h8:r f1a6:b',
      'c3:r d4:r e5:r',
      'The dark-squared bishop immediately splits the board. Next the king comes up to help.',
    ),
    mateStep('Kd6', 'Black stays near the centre.', 'e5d6 e1d2:b'),
    mateStep('Kd2', 'Activate the king. Two bishops cannot mate without it.', 'd2c3:b', 'c3:g'),
    mateStep('Kd7', 'Black steps back.', 'd6d7 d2c3:b'),
    mateStep('Kc3', 'Keep centralising the king.', 'c3c4:b', 'c4:g'),
    mateStep('Ke8', 'Black heads towards the back rank.', 'd7e8 c3c4:b'),
    mateStep('Kc4', 'March on.', 'c4c5:b', 'c5:g'),
    mateStep('Kf8', 'Black moves away from your king.', 'e8f8 c4c5:b'),
    mateStep('Kc5', 'The king approaches from the side Black has left.', 'c5d6:b', 'd6:g'),
    mateStep('Kf7', 'Black tries to keep some space.', 'f8f7'),
    mateStep(
      'Kd6',
      'The king reaches the sixth rank and takes the squares beside it.',
      'd6e6:b',
      'e6:r e7:r',
    ),
    mateStep('Kg6', 'Black tries to break out down the side.', 'f7g6:r', 'g5:y h5:y h6:y'),
    mateStep(
      'Bh3',
      'Bring in the light-squared bishop and shut the exit through f5.',
      'f1h3 h3c8:r b2h8:r',
      'f5:r e6:r f6:r g7:r',
      'The two bishops control crossing diagonals from long range. The king cannot attack either of them.',
    ),
    mateStep('Kf7', 'The break-out fails and the king returns.', 'g6f7'),
    mateStep(
      'Bf5',
      'Parallel slicing diagonals: one bishop beside the other’s line.',
      'f5h7:r f5c8:r b2h8:r',
      'f6:r g7:r h8:r g6:r h7:r',
      'The a1–h8 and b1–h7 diagonals are neighbours, so the king cannot slip through either one. Only e8, f8 and g8 are left.',
    ),
    mateStep('Kf8', 'Black waits on the back rank.', 'f7f8 d6e6:b'),
    mateStep('Ke6', 'The king steps forward to take e7 and f7.', 'e6f6:b', 'e7:r f7:r'),
    mateStep('Ke8', 'Black tries to head for the queenside.', 'f8e8'),
    mateStep('Kf6', 'Hold the king on the h8 side with your own king.', 'f6g6:b', 'e7:r'),
    mateStep('Kd8', 'Black makes one last run to the left.', 'e8d8:r', 'c7:y d7:y c8:y'),
    mateStep(
      'Be5',
      'Stand the bishops side by side: a double diagonal wall.',
      'b2e5 e5b8:r f5c8:r',
      'c7:r d7:r c8:r b8:r d6:r e6:r',
      'Adjacent bishops cover two neighbouring diagonals. Black has only e8, back towards the corner.',
    ),
    mateStep('Ke8', 'Forced.', 'd8e8'),
    mateStep(
      'Bc7',
      'Take d8 so the king can only go towards the corner.',
      'e5c7 c7d8:r',
      'd8:r f8:y',
      'Each quiet bishop move leaves exactly one legal reply. Always check that there is one.',
    ),
    mateStep('Kf8', 'Forced.', 'e8f8'),
    mateStep(
      'Bd7',
      'Side by side again: e8 is now covered.',
      'f5d7 d7e8:r c7d8:r',
      'e8:r d8:r g8:y',
    ),
    mateStep('Kg8', 'Forced.', 'f8g8 f6g6:b'),
    mateStep(
      'Kg6',
      'The king takes its final post and covers f7, g7 and h7.',
      'g6g8:b',
      'f7:r g7:r h7:r f8:y h8:y',
      'The corner net is ready: a short series of checks will finish it. Black can still move, so this is not stalemate.',
    ),
    mateStep('Kf8', 'Black tries to leave the corner.', 'g8f8'),
    mateStep('Bd6+', 'First check: drive the king back.', 'd6f8:r d7e8:r', 'e7:r e8:r g8:y'),
    mateStep('Kg8', 'Forced.', 'f8g8'),
    mateStep('Be6+', 'Second check: into the corner.', 'e6g8:r d6f8:r', 'f7:r f8:r h8:y'),
    mateStep(
      'Kh8',
      'The only square left.',
      'g8h8 d6e5:b',
      'h8:r',
      'Stalemate trap: a quiet move such as Bf4?? leaves Black with no legal move and no check. The final move must be a check.',
    ),
    mateStep(
      'Be5#',
      'Two Bishops Mate: one bishop checks along the long diagonal while the other and the king seal the corner.',
      'e5h8:r e6g8:r',
      'h8:r g8:r g7:r h7:r g6:b',
      'The dark-squared bishop gives check and covers g7, the light-squared bishop covers g8, and the king covers h7 and g7.',
    ),
  ],
};

const twoBishopsMate = defineCheckmatePattern({
  id: 'two-bishops-mate',
  name: 'Two Bishops Mate',
  category: 'endgame-checkmates',
  skillLevel: 'Intermediate',
  tagline: 'Slice neighbouring diagonals, support with the king, and net a corner.',
  matingPieces: ['Bishop', 'Bishop', 'King'],
  side: 'white',
  thumbnail: mateThumbnail(twoBishopsWalkthrough, 'Two bishops seal the corner'),
  walkthrough: twoBishopsWalkthrough,
  explanation: {
    howItWorks:
      'Centralise your king and place the bishops so they control neighbouring diagonals, often side by side. This barrier cuts off a triangle of the board. Advance your king and the barrier together to push the defender towards any corner, take its escape squares one at a time, then finish with checks along the diagonals.',
    whyItWorks:
      'One bishop controls only one colour, but two on adjacent diagonals make a wall a king cannot cross in any direction. Because bishops work from long range they stay safe, while your king covers the squares on the other side of the net. In a corner there are only three escape squares to take away.',
    defense:
      'Stay in the centre as long as you can and run along the barrier looking for a gap. Attack any bishop that comes close without protection: capturing either one draws, since a single bishop cannot mate. In the corner, hope for a quiet move that stalemates you.',
    keySquares: ['g6', 'g8', 'h8', 'e5', 'e6'],
    checklist: [
      'Is your king active? The bishops cannot mate without it.',
      'Do the bishops control neighbouring diagonals so the king cannot slip through?',
      'Is each bishop out of the defending king’s reach or protected?',
      'Near the corner, take away one square at a time and leave a legal reply.',
      'Stalemate avoidance: with the king in the corner, never play a quiet move unless it can still move.',
    ],
  },
  drill: [
    {
      id: 'two-bishops-corner-net',
      title: 'Close the corner net',
      startFen: '2k5/4BB2/1K6/8/8/8/8/8 w - - 0 1',
      side: 'white',
      solution: ['Be6+', 'Kb8', 'Bd6+', 'Ka8', 'Bd5#'],
      hints: {
        concept:
          'Your king already guards the squares in front of the corner. Drive the king in with checks on neighbouring diagonals.',
        piece: 'Start with the light-squared bishop.',
        move: 'Be6+ pushes the king to b8; then check with the other bishop and return for mate.',
      },
    },
    {
      mode: 'live',
      id: 'two-bishops-near-edge',
      title: 'King near the edge',
      instructions:
        'The king is on its back rank. Keep it there, steer it into a corner and checkmate.',
      startFen: '4k3/8/8/4K3/8/8/8/2B2B2 w - - 0 1',
      side: 'white',
      conceptHint:
        'Place the bishops on neighbouring diagonals, keep your king close, and take away one square at a time towards a corner.',
    },
    {
      mode: 'live',
      id: 'two-bishops-open-board',
      title: 'Start from the open board',
      instructions:
        'Bring all three pieces forward, drive the king from the centre into a corner and checkmate.',
      startFen: '8/8/8/3k4/8/8/8/2B1KB2 w - - 0 1',
      side: 'white',
      conceptHint:
        'Centralise your king and bishops, form a diagonal wall, and advance it without leaving gaps.',
    },
  ],
});

const bishopAndKnightWalkthrough: CheckmateWalkthrough = {
  startFen: '7k/8/5K2/4N3/8/3B4/8/8 w - - 0 1',
  summary:
    'Black hides in h8, a dark corner your light-squared bishop cannot attack. Phase 1 forces the king out of it, Phase 2 uses the knight’s W-maneuver to escort the king across the back rank, and Phase 3 mates in the light corner a8.',
  moves: [
    mateStep(
      'Nf7+',
      'Phase 1: evict the king from the wrong corner.',
      'e5f7 f7h8:r',
      'h8:r a8:g h1:g g8:y',
      'Escaping the wrong corner. Only a8 and h1, the corners of your bishop’s colour, allow a forced mate. The knight covers h8, a dark square the bishop never can.',
    ),
    mateStep('Kg8', 'Forced.', 'h8g8 d3f5:b'),
    mateStep(
      'Bf5',
      'Phase 1: a waiting move that also takes h7.',
      'd3f5 f5h7:r',
      'h7:r h8:r f8:y',
      'Escaping the wrong corner. Black cannot return to h8 and has only f8.',
    ),
    mateStep('Kf8', 'Forced.', 'g8f8 f5h7:b'),
    mateStep(
      'Bh7',
      'Phase 1: take g8 and push the king away from the corner.',
      'f5h7 h7g8:r',
      'g8:r e8:y',
      'The wrong corner is now sealed off. The king must start the long walk towards a8.',
    ),
    mateStep('Ke8', 'Forced.', 'f8e8 f7e5:b'),
    mateStep(
      'Ne5',
      'Phase 2: the W-maneuver begins.',
      'f7e5 e5d7:b d7c5:b c5b7:b',
      'f7:y e5:g d7:y c5:y b7:y',
      'The W-maneuver across the edge: the knight travels f7–e5–d7–c5–b7, tracing a W while it covers the squares the bishop cannot.',
    ),
    mateStep(
      'Kd8',
      'Black runs towards the queenside.',
      'e8d8 f6e6:b',
      'a8:g',
      'If Black goes back with ...Kf8, Nd7+ forces it to e8 again.',
    ),
    mateStep(
      'Ke6',
      'Phase 2: the king keeps pace.',
      'f6e6',
      'd7:r e7:r',
      'The white king guards the seventh rank while the minor pieces control the back rank.',
    ),
    mateStep('Kc7', 'Black tries to break out along the queenside.', 'd8c7 e5d7:b'),
    mateStep(
      'Nd7',
      'Phase 2: the second point of the W.',
      'e5d7 d7c5:b',
      'b6:r b8:r c5:r',
      'The knight covers b6, b8 and c5 and is protected by your king.',
    ),
    mateStep(
      'Kc6',
      'Black attacks the knight and tries to escape down the board.',
      'c7c6 c6d7:r',
      'd7:g b5:y',
      'The knight is defended, so it stays. This is the critical moment: the bishop must shut the door.',
    ),
    mateStep(
      'Bd3',
      'Phase 2: the bishop cuts off the escape.',
      'h7d3 d3b5:r',
      'b5:r c4:r b7:y c7:y',
      'The bishop travels from h7 to take b5. Black can only turn back.',
    ),
    mateStep('Kc7', 'Black returns towards the back rank.', 'c6c7'),
    mateStep(
      'Be4',
      'Phase 2: tighten the diagonal wall.',
      'd3e4 e4b7:r',
      'b7:r c6:r d5:r c8:y d8:y',
    ),
    mateStep('Kc8', 'Black is back on the edge.', 'c7c8 e6d6:b'),
    mateStep('Kd6', 'Phase 2: the king shifts over.', 'e6d6', 'c7:r', 'Black has only d8.'),
    mateStep('Kd8', 'Forced.', 'c8d8'),
    mateStep(
      'Bg6',
      'Phase 2: waiting move, covering e8.',
      'e4g6 g6e8:r',
      'e8:r c8:y',
      'A bishop tempo hands Black the move. With e8 gone, the king must go left, towards the right-colored corner.',
    ),
    mateStep('Kc8', 'Forced.', 'd8c8 d7c5:b'),
    mateStep(
      'Nc5',
      'Phase 2: the knight swings on towards b7.',
      'd7c5 c5b7:b',
      'b7:r d7:r b8:y d8:y',
    ),
    mateStep('Kd8', 'Black tries to head back.', 'c8d8 c5b7:b'),
    mateStep(
      'Nb7+',
      'Phase 2: the W is complete.',
      'c5b7 b7d8:r',
      'b7:g c8:y',
      'From b7 the knight bars the way back through d8, and the king is driven towards a8.',
    ),
    mateStep('Kc8', 'Forced.', 'd8c8 d6c6:b'),
    mateStep(
      'Kc6',
      'Phase 3: the mating net in the right-colored corner.',
      'd6c6',
      'a8:g b8:y c7:r b7:b',
      'Mating net in the right-colored corner. The king protects the knight and Black has only b8.',
    ),
    mateStep('Kb8', 'Forced.', 'c8b8 c6b6:b'),
    mateStep(
      'Kb6',
      'Phase 3: the king takes its final post.',
      'c6b6',
      'a7:r c7:r a8:g c8:y',
      'From b6 the king covers a7 and c7 for the rest of the mate.',
    ),
    mateStep('Kc8', 'Black tries to slip out once more.', 'b8c8 g6f5:b'),
    mateStep('Bf5+', 'Phase 3: check the king back towards a8.', 'g6f5 f5c8:r', 'd7:r b8:y'),
    mateStep('Kb8', 'Forced.', 'c8b8 f5e6:b'),
    mateStep(
      'Be6',
      'Phase 3: waiting move that covers c8.',
      'f5e6 e6c8:r',
      'c8:r a8:g',
      'Black’s only move is into the corner.',
    ),
    mateStep('Ka8', 'The king enters the light corner.', 'b8a8 b7c5:b', 'a8:r'),
    mateStep(
      'Nc5',
      'Phase 3: reroute the knight to reach b8.',
      'b7c5 c5a6:b',
      'a6:g b8:y',
      'The knight leaves b7 so the bishop can use the long diagonal later. Black can still move to b8, so this is not stalemate.',
    ),
    mateStep('Kb8', 'Forced.', 'a8b8 c5a6:b'),
    mateStep('Na6+', 'Phase 3: check and take b8.', 'c5a6 a6b8:r', 'a8:y'),
    mateStep(
      'Ka8',
      'Back to the corner for the last time.',
      'b8a8 e6d5:b',
      'a8:r',
      'Stalemate trap: a quiet bishop move such as Bc4?? would leave Black with no legal move. Only a check will do.',
    ),
    mateStep(
      'Bd5#',
      'Bishop & Knight Mate: the bishop delivers check on its own corner colour.',
      'd5a8:r a6b8:r',
      'a8:r b8:r a7:r b7:r b6:b',
      'The bishop checks along the long diagonal, the knight covers b8, and the king covers a7 and b7.',
    ),
  ],
};

const bishopAndKnightMate = defineCheckmatePattern({
  id: 'bishop-and-knight-mate',
  name: 'Bishop & Knight Mate',
  category: 'endgame-checkmates',
  skillLevel: 'Intermediate',
  tagline: 'Drive the king to your bishop’s corner with the knight’s W-maneuver.',
  matingPieces: ['Bishop', 'Knight', 'King'],
  side: 'white',
  thumbnail: mateThumbnail(bishopAndKnightWalkthrough, 'Mate in the corner of the bishop’s colour'),
  walkthrough: bishopAndKnightWalkthrough,
  explanation: {
    howItWorks:
      'First push the king to an edge; it will run to a corner of the opposite colour to your bishop. Phase 1: use the knight and bishop to force it out of that wrong corner. Phase 2: move the knight in a W shape (here f7–e5–d7–c5–b7) while the king keeps pace and the bishop seals the gaps, escorting the defender along the edge. Phase 3: build the mating net in the corner that matches your bishop’s colour.',
    whyItWorks:
      'A forced mate needs the corner your bishop can check. The knight controls squares of both colours in turn, so each step of the W covers exactly the holes the bishop leaves, and your king supplies the rest. The defender is never given enough room to cross back to a safe corner.',
    defense:
      'Head for a corner of the opposite colour to the enemy bishop and stay there as long as possible. When driven out, try to break towards the centre or the other wrong corner during the W-maneuver. Capturing the bishop or knight draws, and so does surviving fifty moves without a capture.',
    keySquares: ['a8', 'h8', 'b7', 'd7', 'f7', 'b6'],
    checklist: [
      'Which corners match your bishop’s colour? Only there can you force mate.',
      'Is your king close to the defender and are both minor pieces protected or out of reach?',
      'Follow the knight’s W along the edge, and use quiet bishop moves to pass the turn.',
      'Watch the clock: the fifty-move rule leaves little room for wandering.',
      'Stalemate check: in or beside a corner, make sure every quiet move leaves Black a legal reply.',
    ],
  },
  drill: [
    {
      id: 'bishop-knight-corner-mate',
      title: 'Mate in the h1 corner',
      startFen: '8/8/8/5B2/8/8/5KN1/7k w - - 0 1',
      side: 'white',
      solution: ['Ne3', 'Kh2', 'Nf1+', 'Kh1', 'Be4#'],
      hints: {
        concept:
          'h1 matches your bishop’s colour. Reroute the knight to cover the neighbouring dark square, then open the long diagonal.',
        piece: 'Move the knight first; it is blocking your bishop’s diagonal.',
        move: 'Ne3, then Nf1+ and Be4 mate.',
      },
    },
    {
      mode: 'live',
      id: 'bishop-knight-wrong-corner',
      title: 'Escape the wrong corner',
      instructions:
        'The king hides in a1, a corner your bishop cannot attack. Force it out and mate it in a8 or h1.',
      startFen: '8/8/8/8/3N4/2K5/4B3/k7 w - - 0 1',
      side: 'white',
      conceptHint:
        'Use the knight and a waiting bishop move to evict the king, then escort it along the edge with the W-maneuver.',
    },
    {
      mode: 'live',
      id: 'bishop-knight-open-board',
      title: 'Start from the centre',
      instructions:
        'Coordinate all three pieces, drive the king to the edge and finish in a corner of your bishop’s colour.',
      startFen: '8/8/8/4k3/8/8/8/1N2KB2 w - - 0 1',
      side: 'white',
      conceptHint:
        'Centralise your king first, keep the bishop and knight working together, and aim for a light-squared corner.',
    },
  ],
});

export const ENDGAME_CHECKMATE_PATTERNS: readonly CheckmatePattern[] = [
  queenAndKingMate,
  rookAndKingMate,
  twoBishopsMate,
  bishopAndKnightMate,
];
