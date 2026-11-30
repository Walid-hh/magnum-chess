import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CloudDownload, Loader2 } from 'lucide-react';
import {
  IMPORT_PLATFORM_LABELS,
  ImportError,
  PASTE_PGN_FALLBACK,
  type GameImportAdapter,
  type ImportPlatform,
  type ImportedGame,
} from '../../import';

export interface GameImportPanelProps {
  adapter: GameImportAdapter;
  /** Called with the chosen game and the username it was fetched for. */
  onSelectGame: (game: ImportedGame, username: string) => void;
}

const PLATFORMS: ImportPlatform[] = ['chesscom', 'lichess'];

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleDateString();
}

function playerLabel(player: ImportedGame['white']): string {
  return player.rating ? `${player.username} (${player.rating})` : player.username;
}

/** Fetch recent public games from Chess.com or Lichess and pick one to load into Analysis. */
export function GameImportPanel({ adapter, onSelectGame }: GameImportPanelProps) {
  const [platform, setPlatform] = useState<ImportPlatform>('chesscom');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [games, setGames] = useState<ImportedGame[]>([]);
  const [fetchedFor, setFetchedFor] = useState('');
  const requestRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  // Abort an in-flight import when the panel unmounts.
  useEffect(
    () => () => {
      requestRef.current++;
      abortRef.current?.abort();
    },
    [],
  );

  const handleFetch = async (event: FormEvent) => {
    event.preventDefault();
    const request = ++requestRef.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setGames([]);
    try {
      const fetched = await adapter.fetchRecentGames(platform, username, undefined, {
        signal: controller.signal,
      });
      if (request !== requestRef.current) return;
      setGames(fetched);
      setFetchedFor(username.trim());
    } catch (caught) {
      if (request !== requestRef.current) return;
      setError(
        caught instanceof ImportError
          ? caught.message
          : `Importing games failed. ${PASTE_PGN_FALLBACK}`,
      );
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      if (request === requestRef.current) setLoading(false);
    }
  };

  return (
    <form className="grid gap-3" onSubmit={(event) => void handleFetch(event)}>
      <div className="segmented justify-self-start" role="group" aria-label="Import platform">
        {PLATFORMS.map((option) => (
          <button
            key={option}
            type="button"
            className="segmented-btn"
            aria-pressed={platform === option}
            onClick={() => setPlatform(option)}
          >
            {IMPORT_PLATFORM_LABELS[option]}
          </button>
        ))}
      </div>
      <label className="grid gap-1.5 text-sm">
        <span className="text-[var(--muted)]">{IMPORT_PLATFORM_LABELS[platform]} username</span>
        <input
          className="analysis-input"
          value={username}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setUsername(event.target.value)}
        />
      </label>
      <div>
        <button type="submit" className="primary-btn" disabled={loading || !username.trim()}>
          {loading ? (
            <Loader2 size={15} aria-hidden="true" className="animate-spin" />
          ) : (
            <CloudDownload size={15} aria-hidden="true" />
          )}
          <span>{loading ? 'Fetching…' : 'Fetch games'}</span>
        </button>
      </div>
      {error && (
        <p role="alert" className="feedback tone-text text-sm" data-tone="danger">
          {error}
        </p>
      )}
      {games.length > 0 && (
        <ul className="review-saved-list" aria-label="Imported games">
          {games.map((game) => (
            <li key={game.id}>
              <button
                type="button"
                className="review-saved-item"
                onClick={() => onSelectGame(game, fetchedFor)}
              >
                <span className="font-semibold">
                  {playerLabel(game.white)} vs {playerLabel(game.black)}
                </span>
                <span className="text-xs text-[var(--muted)]">
                  {game.result} · {game.timeControl} · {formatDate(game.playedAt)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
