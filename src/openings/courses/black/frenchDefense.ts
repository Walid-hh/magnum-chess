import { courseThumbnail, modelGameMoves, step } from '../../authoring';
import type { OpeningCourse } from '../../types';

const frenchStart = [
  step('e4', 'White claims the centre with the king’s pawn.', 'e2e4'),
  step(
    'e6',
    'The French Defence: Black prepares …d5 so that e6 will support it.',
    'e7e6 e6d5:b',
    'd5',
    {
      details:
        'The e6 pawn supports …d5 and opens the f8 bishop, but it also blocks the c8 bishop. That bishop is the long-term problem of the French.',
    },
  ),
  step('d4', 'White builds the classical two-pawn centre.', 'd2d4', 'd4 e4'),
  step('d5', 'Black challenges e4 at once.', 'd7d5 d5e4:r', 'e4:r'),
];

export const frenchDefense: OpeningCourse = {
  id: 'french-defense',
  name: 'French Defense',
  side: 'black',
  skillLevel: 'Intermediate',
  eco: 'C00–C19',
  tagline: 'Solid …e6/…d5 chain, then hit the base of White’s centre with …c5 and …f6.',
  thumbnail: courseThumbnail(['e4', 'e6', 'd4', 'd5']),
  history: {
    origin:
      'The French Defence takes its name from a correspondence match between London and Paris in 1834, in which the Paris team, led by Chamouillet, adopted 1…e6 and won. The move itself had been analysed earlier, but that match made it famous.',
    eraAndMasters:
      'Nimzowitsch built his theory of pawn chains around French structures, and Botvinnik made the Winawer a world-championship weapon. Petrosian, Korchnoi, Uhlmann and Vaganian refined it, and Morozevich kept it sharp and creative in the modern era.',
    modernRole:
      'The French remains a combative, strategically rich answer to 1.e4. The Winawer and Classical systems still appear in elite games, while the Tarrasch and Advance Variations are White’s most popular attempts to keep an edge.',
  },
  plan: {
    summary:
      'Black builds the e6–d5 pawn chain and accepts a little less space. When White advances e4–e5, the centre locks and Black attacks the base of White’s chain with …c5 (against d4) and later …f6 (against e5). The queenside is Black’s side of the board; the light-squared bishop is the long-term problem piece.',
    strategicGoals: [
      'Strike at d4 immediately with …c5, supported by …Nc6 and …Qb6.',
      'Undermine e5 with …f6 once d4 is under pressure.',
      'Use the half-open c-file and queenside space after …cxd4.',
      'Activate or trade the c8 bishop (…b6/…Ba6, or …Bd7–b5).',
    ],
    pawnStructure:
      'The locked French chain: White pawns d4–e5 against Black’s d5–e6. Black hits d4 with …c5 and e5 with …f6. In the Tarrasch and Exchange lines an isolated or symmetrical d-pawn structure can appear instead.',
    keyIdeas: [
      'Attack a pawn chain at its base: …c5 first, …f6 second.',
      '…Qb6 adds pressure to d4 and b2 at the same time.',
      'In the Winawer, …Bxc3+ doubles White’s c-pawns in exchange for the dark-squared bishop.',
      'Do not leave the king in the centre when the position opens — castle quickly after …f6.',
    ],
    piecePlacement: [
      'Queen on b6 against d4 and b2 in the Advance; on c7 in the Winawer, hitting c3 and e5.',
      'Knights on c6 and e7 (Advance, Winawer) or d7 and c6 after …Nfd7 in the Tarrasch and Classical.',
      'The dark-squared bishop on b4 (Winawer), d6 (Tarrasch) or c5 (Steinitz) — active outside the chain.',
      'The light-squared bishop goes to d7 and b5/a4, or is traded with …b6 and …Ba6.',
    ],
    opponentCounterplay: [
      'Space and a kingside attack behind the e5 pawn, often with Bd3, Qg4 or f4–f5.',
      'The Greek Gift Bxh7+ when Black castles short and the f6 knight has been driven away.',
      'Grabbing the g7 and h7 pawns with Qg4 in the Winawer.',
      'Keeping the centre with c3 and Nf3, then gaining queenside space with a3 and b4.',
    ],
    commonMistakes: [
      'Delaying …c5, which lets White consolidate d4 and attack on the kingside freely.',
      'Castling short too early when White’s bishop on d3 and queen can aim at h7.',
      'Leaving the light-squared bishop passive behind the chain for the whole game.',
      'Playing …f6 without first pressuring d4, so White can simply defend e5.',
    ],
  },
  lines: [
    {
      id: 'advance-qb6',
      name: 'Advance Variation',
      summary: 'Against 3.e5 Black hits d4 with …c5, …Nc6 and …Qb6, then gains queenside space.',
      moves: [
        ...frenchStart,
        step('e5', 'The Advance Variation: White gains space and locks the centre.', 'e4e5', 'e5'),
        step('c5', 'Black strikes at the base of White’s chain at once.', 'c7c5 c5d4:r', 'd4:r', {
          details:
            'In the Advance the d4 pawn holds up the whole chain. Hitting it immediately is the fundamental French plan.',
          whyNot:
            'Slow moves like 3…Nc6 or 3…Bd7 allow White to support d4 comfortably and start a kingside attack.',
          badge: 'pawn-break',
        }),
        step('c3', 'White supports d4 with another pawn.', 'c2c3'),
        step('Nc6', 'Second attacker on d4.', 'b8c6 c6d4:r'),
        step('Nf3', 'White defends d4 again.', 'g1f3 f3d4:b'),
        step(
          'Qb6',
          'The queen backs up the c5 pawn against d4 and hits b2.',
          'd8b6 b6b2:r c5d4:r c6d4:r',
          'd4:r b2',
          {
            details:
              'The c5 pawn and c6 knight are the two direct attackers of d4. The queen stands behind the c5 pawn, so it does not hit d4 yet, but after …cxd4 cxd4 it bears down the open diagonal. It also hits b2: White cannot easily develop the c1 bishop, since b2 would hang.',
            badge: 'key-idea',
          },
        ),
        step('a3', 'White prepares b4 to gain queenside space.', 'a2a3 b2b4'),
        step(
          'c4',
          'Black closes the queenside and takes space before b4 can come with tempo.',
          'c5c4',
          'b3',
          {
            details:
              '…c4 ends the pawn tension and opens the b6 queen’s diagonal to d4, which the c6 knight also attacks. The advance gains queenside space and creates a target on b3 for …Na5.',
            badge: 'turning-point',
          },
        ),
        step('Nbd2', 'The knight heads for f1 or b1 to reinforce the kingside.', 'b1d2'),
        step('Na5', 'The knight eyes the b3 hole and guards c4.', 'c6a5 a5b3:b a5c4:b', 'b3 c4', {
          details:
            'After …c4 the b3 square cannot be covered by a pawn. A knight landing there would bind White’s queenside. From a5 the knight also adds a second guard to the c4 pawn, alongside d5.',
        }),
        step('Be2', 'White develops.', 'f1e2'),
        step('Bd7', 'Black develops the problem bishop, ready for …Bb5 or …Bc6.', 'c8d7 d7b5:b'),
        step('O-O', 'White castles.', 'e1g1'),
        step('Ne7', 'The knight heads for c6 or f5, and Black can castle next.', 'g8e7 e7f5:b'),
      ],
    },
    {
      id: 'winawer-poisoned-pawn',
      name: 'Winawer: Poisoned Pawn',
      summary: 'Black pins with …Bb4, doubles White’s pawns, and counterattacks the centre.',
      moves: [
        ...frenchStart,
        step('Nc3', 'White defends e4 with the knight.', 'b1c3 c3e4:b'),
        step(
          'Bb4',
          'The Winawer: Black pins the knight that defends e4.',
          'f8b4 b4e1:r',
          'c3:r e4',
          {
            details:
              'The pin increases pressure on e4. Black is ready to give up the dark-squared bishop to wreck White’s queenside pawns.',
            whyNot:
              '3…dxe4 (the Rubinstein) is solid but gives up the centre; the Winawer keeps the tension and plays for a win.',
            badge: 'key-idea',
          },
        ),
        step('e5', 'White releases the tension by gaining space.', 'e4e5'),
        step('c5', 'Black hits the base of the chain.', 'c7c5 c5d4:r'),
        step('a3', 'White asks the bishop to decide.', 'a2a3 a3b4:r'),
        step('Bxc3+', 'Black gives the bishop to double White’s c-pawns.', 'b4c3', 'c3:r c2:r', {
          details:
            'White gets the bishop pair and dark-square chances, but the doubled c-pawns are a long-term weakness and Black gets play on the queenside.',
          badge: 'turning-point',
        }),
        step('bxc3', 'White recaptures, gaining the bishop pair but weak queenside pawns.', 'b2c3'),
        step('Ne7', 'Black develops without blocking the f-pawn.', 'g8e7'),
        step(
          'Qg4',
          'White attacks g7, the weakness left by the bishop’s departure.',
          'd1g4 g4g7:r',
          'g7:r',
        ),
        step(
          'Qc7',
          'Black hits e5 and lines up on the c-file instead of defending g7.',
          'd8c7 c7e5:r c5d4:r',
          'c3',
          {
            details:
              'In the Poisoned Pawn Black lets White take g7 and h7. The queen hits e5 at once, and after …cxd4 the c-file opens so the queen also bears down on c3. In return Black destroys White’s centre and gets a strong passed c-pawn.',
            whyNot:
              'Defending with 7…O-O walks into a powerful attack with Bd3; 7…Kf8 is solid but passive.',
            badge: 'critical-defense',
          },
        ),
        step('Qxg7', 'White takes the pawn.', 'g4g7'),
        step('Rg8', 'The rook gains time on the queen.', 'h8g8 g8g7:r', undefined, {
          details: 'The g-file is open, and the rook will use it against White’s kingside later.',
        }),
        step('Qxh7', 'White takes a second pawn.', 'g7h7'),
        step('cxd4', 'Black destroys the centre in return.', 'c5d4'),
        step('Ne2', 'White defends c3.', 'g1e2 e2c3:b'),
        step('Nbc6', 'Black develops and attacks e5.', 'b8c6 c6e5:r'),
        step('f4', 'White supports e5.', 'f2f4'),
        step('Bd7', 'Black prepares …O-O-O.', 'c8d7 e8c8:b'),
        step('Qd3', 'The queen returns to defend.', 'h7d3'),
        step(
          'dxc3',
          'Black wins back a pawn and has a strong passed pawn on c3 for the coming fight.',
          'd4c3',
          'c3:g',
        ),
      ],
    },
    {
      id: 'tarrasch-closed',
      name: 'Tarrasch: …Nf6 and the …f6 break',
      summary: 'Against 3.Nd2 Black hits the e5 pawn with …f6 and gets free piece play.',
      moves: [
        ...frenchStart,
        step('Nd2', 'The Tarrasch: White avoids the Winawer pin.', 'b1d2'),
        step('Nf6', 'Black attacks e4.', 'g8f6 f6e4:r'),
        step('e5', 'White gains space with tempo.', 'e4e5'),
        step('Nfd7', 'The knight retreats, ready to support …c5 and …f6.', 'f6d7'),
        step('Bd3', 'White develops toward h7.', 'f1d3 d3h7:r'),
        step('c5', 'First break: hit d4.', 'c7c5 c5d4:r', undefined, {
          details:
            'As in every French, Black attacks the base of the chain first. Here …c5 also opens the c-file for the rooks.',
          badge: 'pawn-break',
        }),
        step('c3', 'White supports d4.', 'c2c3'),
        step('Nc6', 'More pressure on d4.', 'b8c6 c6d4:r'),
        step('Ne2', 'White guards d4 and keeps f3 free for the other knight.', 'g1e2'),
        step('cxd4', 'Black opens the c-file.', 'c5d4'),
        step('cxd4', 'White recaptures.', 'c3d4'),
        step(
          'f6',
          'Second break: hit e5 so that Black’s pieces can breathe.',
          'f7f6 f6e5:r',
          'e5:r',
          {
            details:
              'Once d4 is no longer supported by the c-pawn, Black challenges e5 with …f6. After the exchange Black’s knights and rooks gain free squares.',
            whyNot:
              'Castling short first allows the classic Bxh7+ ideas while the f6 knight is still away from the kingside.',
            badge: 'pawn-break',
          },
        ),
        step('exf6', 'White exchanges.', 'e5f6'),
        step('Nxf6', 'Black recaptures, controlling e4.', 'd7f6 f6e4:b', 'e4', {
          details:
            'The f6 knight returns to defend the kingside and controls e4. Black has a slightly weak e6 pawn but excellent piece activity.',
          badge: 'key-idea',
        }),
        step('Nf3', 'White develops.', 'd2f3'),
        step('Bd6', 'The bishop takes an active diagonal toward h2.', 'f8d6 d6h2:b', undefined, {
          details: 'The d6 bishop aims at h2 and controls the important f4 square.',
        }),
        step('O-O', 'White castles.', 'e1g1'),
        step(
          'O-O',
          'Black castles with free piece play; the half-open f-file and …e5 break are Black’s plans.',
          'e8g8 f8f1:b e6e5:b',
        ),
      ],
    },
    {
      id: 'classical-steinitz',
      name: 'Classical: Steinitz Variation',
      summary: 'Black meets the f4 support of e5 with …c5, …Nc6 and an active bishop on c5.',
      moves: [
        ...frenchStart,
        step('Nc3', 'White defends e4.', 'b1c3'),
        step('Nf6', 'The Classical French: Black attacks e4 again.', 'g8f6 f6e4:r'),
        step('e5', 'The Steinitz Variation: White gains space.', 'e4e5'),
        step('Nfd7', 'The knight retreats to support the breaks.', 'f6d7', undefined, {
          details: 'From d7 the knight supports both …c5 and …f6 and can later go to b6 or b8–c6.',
        }),
        step('f4', 'White reinforces e5 with the f-pawn.', 'f2f4', 'e5'),
        step('c5', 'Black hits d4 at once.', 'c7c5 c5d4:r', undefined, {
          details:
            'With f4 played, the d4 pawn is even more important as the anchor of the chain. Black attacks it immediately.',
          whyNot:
            '5…Nc6 would block the c-pawn. Playing …c5 first opens the c-file after an exchange and still leaves c6 available for the knight.',
          badge: 'pawn-break',
        }),
        step('Nf3', 'White supports d4.', 'g1f3'),
        step('Nc6', 'More pressure on d4.', 'b8c6 c6d4:r'),
        step('Be3', 'White defends d4 again.', 'c1e3'),
        step('cxd4', 'Black releases the tension.', 'c5d4'),
        step('Nxd4', 'White recaptures with the knight.', 'f3d4'),
        step(
          'Bc5',
          'The bishop pins the knight against e3 and the g1 king square.',
          'f8c5 c5g1:r',
          'd4:r',
          {
            details:
              'The bishop pins the d4 knight to the e3 bishop and eyes g1. White must keep defending, which slows down White’s attack.',
            badge: 'key-idea',
          },
        ),
        step('Qd2', 'White protects the knight.', 'd1d2'),
        step('O-O', 'Black castles quickly.', 'e8g8'),
        step('O-O-O', 'White castles long — the kings are on opposite wings.', 'e1c1'),
        step('a6', 'Black prepares …b5 to attack White’s king.', 'a7a6 b7b5:b', 'b5', {
          details:
            'With opposite-side castling, Black pushes pawns at White’s king: …b5, …b4 and possibly …Qa5.',
          badge: 'key-idea',
        }),
      ],
    },
  ],
  quiz: [
    {
      id: 'french-advance-qb6-1',
      lineId: 'advance-qb6',
      ply: 6,
      prompt: 'Why does Black play 3…c5?',
      correctAnswer: 'To attack d4, the base of White’s pawn chain',
      distractors: ['To gain space for …b5', 'To prepare …Qa5+', 'To stop White from playing Nf3'],
      explanation: 'In the French, …c5 is the first and most important break.',
    },
    {
      id: 'french-advance-qb6-2',
      lineId: 'advance-qb6',
      ply: 10,
      prompt: 'Why does Black play 5…Qb6?',
      correctAnswer: 'To back up the c5 pawn against d4 and hit b2',
      distractors: [
        'To attack d4 directly as a third attacker',
        'To attack the f2 pawn',
        'To stop White from castling',
      ],
      explanation:
        'The c5 pawn and c6 knight are the direct attackers of d4; the queen stands behind the c5 pawn, adding pressure after …cxd4, and hits b2 at the same time.',
    },
    {
      id: 'french-advance-qb6-3',
      lineId: 'advance-qb6',
      ply: 12,
      prompt: 'Why does Black play 6…c4?',
      correctAnswer: 'To gain queenside space before b4 comes with tempo',
      distractors: ['To win the c3 pawn', 'To prepare …cxd4 next', 'To open the c-file'],
      explanation: '…c4 stops b4 with tempo and creates a hole on b3.',
    },
    {
      id: 'french-advance-qb6-4',
      lineId: 'advance-qb6',
      ply: 14,
      prompt: 'Why does Black play 7…Na5?',
      correctAnswer: 'To eye the b3 hole and guard the c4 pawn',
      distractors: ['To attack the e5 pawn', 'To prepare …Nc6–e7', 'To attack the d2 knight'],
      explanation:
        'The b3 square was weakened by …c4 and makes a great knight post; from a5 the knight also protects c4.',
    },
    {
      id: 'french-winawer-poisoned-pawn-1',
      lineId: 'winawer-poisoned-pawn',
      ply: 6,
      prompt: 'Why does Black play 3…Bb4?',
      correctAnswer: 'To pin the knight that defends e4',
      distractors: [
        'To attack the b2 pawn',
        'To stop White from castling',
        'To defend the d5 pawn',
      ],
      explanation: 'The Winawer pin increases pressure on e4.',
    },
    {
      id: 'french-winawer-poisoned-pawn-2',
      lineId: 'winawer-poisoned-pawn',
      ply: 10,
      prompt: 'Why does Black play 5…Bxc3+?',
      correctAnswer: 'To double White’s c-pawns in exchange for the bishop',
      distractors: [
        'To win a pawn on c3',
        'To force White’s king to move',
        'To avoid losing the bishop to b4',
      ],
      explanation: 'The doubled c-pawns give Black long-term queenside targets.',
    },
    {
      id: 'french-winawer-poisoned-pawn-3',
      lineId: 'winawer-poisoned-pawn',
      ply: 14,
      prompt: 'Why does Black play 7…Qc7 instead of defending g7?',
      correctAnswer: 'To hit e5 and prepare pressure on c3 in return for the kingside pawns',
      distractors: [
        'To prepare …Qxc3+ and mate',
        'To defend the h7 pawn',
        'To prepare queenside castling immediately',
      ],
      explanation:
        'The Poisoned Pawn: Black gives g7 and h7 for central destruction. The queen hits e5 now and bears down on c3 once …cxd4 opens the c-file.',
    },
    {
      id: 'french-winawer-poisoned-pawn-4',
      lineId: 'winawer-poisoned-pawn',
      ply: 16,
      prompt: 'Why does Black play 8…Rg8?',
      correctAnswer: 'To gain time on the queen and use the open g-file',
      distractors: ['To defend the h7 pawn', 'To prepare …Kf8', 'To trap White’s queen'],
      explanation: 'The rook attacks the queen and later uses the g-file.',
    },
    {
      id: 'french-tarrasch-closed-1',
      lineId: 'tarrasch-closed',
      ply: 10,
      prompt: 'Why does Black play 5…c5?',
      correctAnswer: 'To attack d4, the base of White’s chain',
      distractors: ['To prepare …Qa5+', 'To defend the d5 pawn', 'To stop White’s Bb5'],
      explanation: 'The first French break, opening the c-file too.',
    },
    {
      id: 'french-tarrasch-closed-2',
      lineId: 'tarrasch-closed',
      ply: 16,
      prompt: 'Why does Black play 8…f6?',
      correctAnswer: 'To challenge e5 and free Black’s pieces',
      distractors: ['To prepare …g5', 'To protect the e6 pawn', 'To stop White’s Bb5'],
      explanation: 'The second break hits the head of the chain.',
    },
    {
      id: 'french-tarrasch-closed-3',
      lineId: 'tarrasch-closed',
      ply: 18,
      prompt: 'Why does Black recapture 9…Nxf6?',
      correctAnswer: 'To bring the knight back to defend the kingside and control e4',
      distractors: [
        'To attack the d3 bishop',
        'To open the f-file for the rook',
        'To prepare …Ng4',
      ],
      explanation: 'The knight controls e4 and defends h7.',
    },
    {
      id: 'french-tarrasch-closed-4',
      lineId: 'tarrasch-closed',
      ply: 20,
      prompt: 'Why does Black play 10…Bd6?',
      correctAnswer: 'To develop actively toward h2 and control f4',
      distractors: ['To prepare …Bb4+', 'To defend e5', 'To pin the f3 knight'],
      explanation: 'The bishop is active on d6 and Black castles next.',
    },
    {
      id: 'french-classical-steinitz-1',
      lineId: 'classical-steinitz',
      ply: 8,
      prompt: 'Why does Black retreat 4…Nfd7?',
      correctAnswer: 'To support the …c5 and …f6 breaks',
      distractors: ['To prepare …Nb6', 'To defend the e6 pawn', 'To avoid a pin with Bg5'],
      explanation: 'The d7 knight supports both breaks against White’s chain.',
    },
    {
      id: 'french-classical-steinitz-2',
      lineId: 'classical-steinitz',
      ply: 10,
      prompt: 'Why does Black play 5…c5?',
      correctAnswer: 'To attack d4 as the base of the chain',
      distractors: ['To gain space for …b5', 'To prepare …Qa5', 'To protect the d5 pawn'],
      explanation: 'Hitting d4 is the standard French plan.',
    },
    {
      id: 'french-classical-steinitz-3',
      lineId: 'classical-steinitz',
      ply: 16,
      prompt: 'Why does Black play 8…Bc5?',
      correctAnswer: 'To pin the d4 knight against the e3 bishop and eye g1',
      distractors: [
        'To trade the bishop for the knight at once',
        'To prepare …Bb4',
        'To defend the f8 rook',
      ],
      explanation: 'The pin slows White down and develops actively.',
    },
    {
      id: 'french-classical-steinitz-4',
      lineId: 'classical-steinitz',
      ply: 20,
      prompt: 'Why does Black play 10…a6?',
      correctAnswer: 'To prepare …b5 and attack White’s long-castled king',
      distractors: ['To stop White’s f5', 'To give the rook the a7 square', 'To prepare …Qa5'],
      explanation: 'With opposite-side castling, Black pushes pawns at the White king.',
    },
  ],
  modelGame: {
    title: 'The “gold coins” game',
    white: 'Stepan Levitsky',
    black: 'Frank Marshall',
    year: 1912,
    event: 'Breslau',
    result: '0-1',
    summary:
      'A French Defence by transposition. Black counterattacks the centre with …c5, gets active pieces around an isolated d-pawn, and wins with the legendary queen offer …Qg3!!, after which spectators reportedly showered the board with gold coins.',
    moves: modelGameMoves(
      '1.d4 e6 2.e4 d5 3.Nc3 c5 4.Nf3 Nc6 5.exd5 exd5 6.Be2 Nf6 7.O-O Be7 8.Bg5 O-O 9.dxc5 Be6 10.Nd4 Bxc5 11.Nxe6 fxe6 12.Bg4 Qd6 13.Bh3 Rae8 14.Qd2 Bb4 15.Bxf6 Rxf6 16.Rad1 Qc5 17.Qe2 Bxc3 18.bxc3 Qxc3 19.Rxd5 Nd4 20.Qh5 Ref8 21.Re5 Rh6 22.Qg5 Rxh3 23.Rc5 Qg3',
      {
        '2...': ['A French Defence by transposition: …e6 and …d5.', 'd7d5', 'd5'],
        '3...': ['…c5! hits the base of White’s centre immediately.', 'c7c5 c5d4:r', 'd4:r'],
        '11...': [
          '…fxe6 opens the f-file for Black’s rooks — the French counterattacking idea.',
          'f8f1:b',
        ],
        '17...': ['…Bxc3 wrecks White’s queenside pawns.', 'b4c3'],
        '19...': ['…Nd4 jumps into the heart of White’s position.', 'c6d4 d4e2:r'],
        '22...': ['…Rxh3 removes the bishop and opens the king.', 'h6h3:r'],
        '23...': [
          '…Qg3!! — the queen can be taken three ways, and each one loses. White resigned.',
          'c3g3:r',
          'g3:r h2 f2',
        ],
      },
    ),
  },
};
