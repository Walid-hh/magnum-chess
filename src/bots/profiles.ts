import type { BotProfile } from './types';

/** The named Bots, weakest first. */
export const BOT_PROFILES: readonly BotProfile[] = [
  {
    id: 'rookie-rosa',
    name: 'Rookie Rosa',
    rating: 600,
    skillLevel: 'Beginner',
    tagline: 'Just learned how the pieces move.',
    description:
      'Grabs material when she sees it, leaves pieces hanging, and often misses simple threats. A friendly first opponent.',
    stockfish: {
      skillLevel: 0,
      depth: 3,
      movetime: 150,
      multiPv: 6,
      noiseCp: 450,
      blunderChance: 0.3,
    },
  },
  {
    id: 'casual-cal',
    name: 'Casual Cal',
    rating: 900,
    skillLevel: 'Beginner',
    tagline: 'Plays for fun and loves to attack.',
    description:
      'Develops pieces and goes for quick attacks, but overlooks forks and back-rank tricks. Punish his loose pieces.',
    stockfish: {
      skillLevel: 1,
      depth: 5,
      movetime: 200,
      multiPv: 5,
      noiseCp: 260,
      blunderChance: 0.15,
    },
  },
  {
    id: 'club-clara',
    name: 'Club Clara',
    rating: 1200,
    skillLevel: 'Intermediate',
    tagline: 'Solid club player who knows her openings.',
    description:
      'Follows opening principles and spots one-move tactics, but drifts in quiet middlegames and the occasional endgame.',
    stockfish: {
      skillLevel: 3,
      depth: 7,
      movetime: 300,
      multiPv: 4,
      noiseCp: 150,
      blunderChance: 0.06,
    },
  },
  {
    id: 'steady-sam',
    name: 'Steady Sam',
    rating: 1500,
    skillLevel: 'Intermediate',
    tagline: 'Positional grinder who rarely hangs pieces.',
    description:
      'Keeps a sound pawn structure and trades into favourable endgames. Hard to beat without a real plan.',
    stockfish: {
      skillLevel: 7,
      elo: 1500,
      depth: 10,
      movetime: 400,
      multiPv: 3,
      noiseCp: 60,
      blunderChance: 0.02,
    },
  },
  {
    id: 'tactician-tariq',
    name: 'Tactician Tariq',
    rating: 1800,
    skillLevel: 'Intermediate',
    tagline: 'Sharp attacker who calculates combinations.',
    description:
      'Looks for sacrifices and tactical shots in every position. Defend accurately and his attacks can overreach.',
    stockfish: {
      skillLevel: 11,
      elo: 1800,
      depth: 12,
      movetime: 600,
      multiPv: 1,
      noiseCp: 0,
      blunderChance: 0,
    },
  },
  {
    id: 'expert-elena',
    name: 'Expert Elena',
    rating: 2100,
    skillLevel: 'Advanced',
    tagline: 'Well-rounded expert with deep preparation.',
    description:
      'Strong in every phase: precise openings, patient manoeuvring, and clean technique once she is ahead.',
    stockfish: {
      skillLevel: 15,
      elo: 2100,
      depth: 14,
      movetime: 800,
      multiPv: 1,
      noiseCp: 0,
      blunderChance: 0,
    },
  },
  {
    id: 'master-max',
    name: 'Master Max',
    rating: 2450,
    skillLevel: 'Advanced',
    tagline: 'Master-strength calculator. Bring your best.',
    description:
      'Converts small edges relentlessly and punishes every inaccuracy. A true test of your preparation.',
    stockfish: {
      skillLevel: 20,
      elo: 2450,
      depth: 18,
      movetime: 1200,
      multiPv: 1,
      noiseCp: 0,
      blunderChance: 0,
    },
  },
];

/** Bot pre-selected in the Bots workspace, including for positions handed off from other workspaces. */
export const DEFAULT_BOT_ID = 'club-clara';

export function getBotProfile(id: string): BotProfile | undefined {
  return BOT_PROFILES.find((bot) => bot.id === id);
}
