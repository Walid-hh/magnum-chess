import { BOT_PROFILES, type BotProfile } from '../../bots';

const tagClass =
  'rounded-full border border-[var(--line)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]';

export function BotSkillTags({ bot }: { bot: BotProfile }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className={tagClass}>{bot.skillLevel}</span>
      <span className={tagClass}>~{bot.rating} Elo</span>
    </div>
  );
}

export interface BotSelectorProps {
  selectedId: string;
  onSelect: (id: string) => void;
}

/** Grid of the named Bots; the selected one is `aria-pressed`. */
export function BotSelector({ selectedId, onSelect }: BotSelectorProps) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Bots">
      {BOT_PROFILES.map((bot) => {
        const selected = bot.id === selectedId;
        return (
          <li key={bot.id}>
            <button
              type="button"
              aria-pressed={selected}
              aria-label={`${bot.name}, ${bot.skillLevel}, about ${bot.rating} Elo`}
              className={`surface-card grid h-full w-full gap-2 text-left transition-colors ${
                selected ? 'border-[var(--gold)]' : 'hover:border-[var(--muted)]'
              }`}
              onClick={() => onSelect(bot.id)}
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg">{bot.name}</h2>
                <span className="text-sm font-semibold text-[var(--gold)]">{bot.rating}</span>
              </div>
              <BotSkillTags bot={bot} />
              <p className="text-sm font-semibold">{bot.tagline}</p>
              <p className="text-sm text-[var(--muted)]">{bot.description}</p>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
