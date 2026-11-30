import { useEffect, useState } from 'react';
import { Play, X } from 'lucide-react';
import {
  BOT_PROFILES,
  DEFAULT_BOT_ID,
  StockfishBotEngine,
  currentFen,
  exportPgn,
  getBotProfile,
  type BotEngine,
  type SideChoice,
} from '../bots';
import type { CrossModeHandoff } from '../domain';
import { createStockfishEngine } from '../engine';
import { useAppStore } from '../store/useAppStore';
import { BotGameView } from './bots/BotGameView';
import { BotSelector } from './bots/BotSelector';
import { useBotGame } from './bots/useBotGame';

export interface BotsWorkspaceProps {
  /** Creates the Bot engine for this workspace; it is disposed on unmount. Defaults to Stockfish WASM. */
  botEngineFactory?: () => BotEngine | null;
  /** Random source in [0, 1) for resolving a Random side. Defaults to `Math.random`. */
  random?: () => number;
}

function createDefaultBotEngine(): BotEngine | null {
  const engine = createStockfishEngine();
  return engine ? new StockfishBotEngine(engine) : null;
}

const SIDE_OPTIONS: { value: SideChoice; label: string }[] = [
  { value: 'white', label: 'White' },
  { value: 'black', label: 'Black' },
  { value: 'random', label: 'Random' },
];

function sideToMove(fen: string): SideChoice {
  return fen.trim().split(/\s+/)[1] === 'b' ? 'black' : 'white';
}

export function BotsWorkspace({
  botEngineFactory = createDefaultBotEngine,
  random,
}: BotsWorkspaceProps = {}) {
  const handoff = useAppStore((s) => s.handoff);
  const clearHandoff = useAppStore((s) => s.clearHandoff);
  const navigateWithHandoff = useAppStore((s) => s.navigateWithHandoff);

  const [engine, setEngine] = useState<BotEngine | null>(null);
  const [engineChecked, setEngineChecked] = useState(false);
  const [selectedBotId, setSelectedBotId] = useState(DEFAULT_BOT_ID);
  const [side, setSide] = useState<SideChoice>('white');
  const [sparring, setSparring] = useState<CrossModeHandoff | null>(null);
  const game = useBotGame(engine);

  useEffect(() => {
    const created = botEngineFactory();
    setEngine(created);
    setEngineChecked(true);
    return () => {
      created?.dispose();
    };
  }, [botEngineFactory]);

  useEffect(() => {
    // Handoffs this workspace sends (to Analysis) are not for it.
    if (!handoff || handoff.sourceWorkspace === 'bots') return;
    if (handoff.targetWorkspace && handoff.targetWorkspace !== 'bots') return;
    const botId = handoff.botId && getBotProfile(handoff.botId) ? handoff.botId : DEFAULT_BOT_ID;
    setSelectedBotId(botId);
    // A Training Hub quick launch only picks the Bot; anything else hands off a position to spar from.
    if (handoff.sourceWorkspace === 'training-hub') {
      setSparring(null);
    } else {
      setSparring(handoff);
      setSide(handoff.orientation ?? sideToMove(handoff.fen));
    }
    game.leave();
    clearHandoff();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handoff, clearHandoff]);

  const selectedBot = getBotProfile(selectedBotId) ?? BOT_PROFILES[0];

  const startMatch = () => {
    if (!selectedBot) return;
    game.start({
      bot: selectedBot,
      side,
      ...(random ? { random } : {}),
      ...(sparring
        ? { fen: sparring.fen, pgn: sparring.pgn, label: sparring.label ?? 'Handed-off position' }
        : {}),
    });
  };

  const analyzeGame = () => {
    const { session } = game;
    if (!session) return;
    navigateWithHandoff('analysis', {
      fen: currentFen(session),
      pgn: exportPgn(session),
      orientation: session.playerSide,
      sourceWorkspace: 'bots',
      label: `Bot game vs. ${session.bot.name}`,
    });
  };

  return (
    <div className={game.session ? 'grid gap-3.5' : 'grid gap-5'}>
      {game.session ? (
        <header className="workspace-head">
          <h1>Bots</h1>
          <p className="workspace-head-meta">Sparring vs. {game.session.bot.name}</p>
        </header>
      ) : (
        <div className="grid gap-1.5">
          <span className="eyebrow">Engine Sparring</span>
          <h1 className="text-3xl tracking-tight sm:text-4xl">Bots</h1>
          <p className="text-[var(--muted)]">
            Spar against Stockfish-powered Bots across Beginner, Intermediate, and Advanced Skill
            Levels.
          </p>
        </div>
      )}

      {engineChecked && !engine && (
        <p role="alert" className="feedback tone-text text-sm" data-tone="danger">
          Stockfish is unavailable in this browser (Web Workers or WebAssembly are missing), so Bots
          cannot play.
        </p>
      )}

      {game.session ? (
        <BotGameView
          game={game}
          session={game.session}
          hintsAvailable={Boolean(engine?.suggestMove)}
          onAnalyze={analyzeGame}
          onNewBot={game.leave}
        />
      ) : (
        <div className="grid gap-4">
          {sparring && (
            <section
              className="feedback flex flex-wrap items-center justify-between gap-3"
              aria-label="Sparring position"
            >
              <div className="grid gap-1">
                <span className="eyebrow">Spar vs. Bot</span>
                <p className="font-semibold">{sparring.label ?? 'Handed-off position'}</p>
                <p className="text-xs text-[var(--muted)]">
                  Pick a Bot and side; the game starts from this exact position.
                </p>
              </div>
              <button
                type="button"
                className="secondary-btn"
                aria-label="Clear sparring position"
                onClick={() => setSparring(null)}
              >
                <X size={15} aria-hidden="true" />
                <span>Start from scratch</span>
              </button>
            </section>
          )}

          <BotSelector selectedId={selectedBotId} onSelect={setSelectedBotId} />

          <section className="surface-card flex flex-wrap items-center justify-between gap-3">
            <div className="filter-field">
              <span className="text-sm text-[var(--muted)]">Play as</span>
              <div className="segmented" role="group" aria-label="Play as">
                {SIDE_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className="segmented-btn"
                    aria-pressed={side === option.value}
                    onClick={() => setSide(option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" className="primary-btn" disabled={!engine} onClick={startMatch}>
              <Play size={15} aria-hidden="true" />
              <span>Start Match vs. {selectedBot?.name}</span>
            </button>
          </section>
          {game.error && (
            <p role="alert" className="feedback tone-text text-sm" data-tone="danger">
              {game.error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
