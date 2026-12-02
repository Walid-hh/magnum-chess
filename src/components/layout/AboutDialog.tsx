import { useEffect, useId, useRef, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, X } from 'lucide-react';

const REPO_URL = 'https://github.com/Walid-hh/magnum-chess';
const STOCKFISH_JS_URL = 'https://github.com/nmrugg/stockfish.js';
const STOCKFISH_UPSTREAM_URL = 'https://github.com/official-stockfish/Stockfish';
const CHESSGROUND_URL = 'https://github.com/lichess-org/chessground';
const LICHESS_PUZZLES_URL = 'https://database.lichess.org/#puzzles';

export interface AboutDialogProps {
  id: string;
  triggerRef: RefObject<HTMLButtonElement | null>;
  onClose: (options?: { restoreFocus?: boolean }) => void;
}

/**
 * Compact legal, licensing, and local-only privacy dialog (ADR-0008).
 * Renders in `document.body` above the shell's sticky bars.
 */
export function AboutDialog({ id, triggerRef, onClose }: AboutDialogProps) {
  const titleId = useId();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const baseUrl = import.meta.env.BASE_URL;

  useEffect(() => {
    closeButtonRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose({ restoreFocus: true });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    onClose({ restoreFocus: triggerRef.current !== null });
  };

  return createPortal(
    <div className="about-backdrop" onClick={handleBackdropClick}>
      <div
        id={id}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="about-dialog"
      >
        <div className="about-header">
          <h2 id={titleId} className="about-title">
            About &amp; Licenses
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-btn"
            aria-label="Close About & Licenses"
            onClick={() => onClose({ restoreFocus: true })}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="about-body">
          <section className="about-section">
            <h3>Magnum-Chess</h3>
            <p>
              Copyright &copy; Walid. Free and open-source software licensed under{' '}
              <strong>GPL-3.0-or-later</strong>.
            </p>
            <p className="about-links">
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                Source code on GitHub <ExternalLink size={12} aria-hidden="true" />
              </a>
            </p>
          </section>

          <section className="about-section">
            <h3>Open-Source Engines, Libraries &amp; Assets</h3>
            <ul className="about-list">
              <li>
                <strong>Stockfish 18</strong> (<code>stockfish.js</code>, GPL-3.0) &mdash;{' '}
                <a
                  href={`${baseUrl}stockfish/Copying.txt`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Copying.txt
                </a>
                {' · '}
                <a href={STOCKFISH_JS_URL} target="_blank" rel="noopener noreferrer">
                  stockfish.js source
                </a>
                {' · '}
                <a href={STOCKFISH_UPSTREAM_URL} target="_blank" rel="noopener noreferrer">
                  Stockfish source
                </a>
              </li>
              <li>
                <strong>Chessground &amp; Classic (cburnett) pieces</strong> (GPL-3.0-or-later,
                Lichess / Colin M.L. Burnett) &mdash;{' '}
                <a href={CHESSGROUND_URL} target="_blank" rel="noopener noreferrer">
                  Source
                </a>
              </li>
              <li>
                <strong>Tactical Puzzles</strong> &mdash; derived from the{' '}
                <a href={LICHESS_PUZZLES_URL} target="_blank" rel="noopener noreferrer">
                  Lichess Puzzle Database
                </a>{' '}
                (CC0-1.0)
              </li>
              <li>
                <strong>Bundled libraries &amp; fonts</strong> (<code>chess.js</code> BSD-2-Clause,
                Inter / JetBrains Mono / Newsreader OFL-1.1, React &amp; Zustand MIT,{' '}
                <code>idb</code> &amp; Lucide ISC) &mdash;{' '}
                <a
                  href={`${baseUrl}THIRD_PARTY_LICENSES.txt`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Full third-party licenses
                </a>
              </li>
            </ul>
          </section>

          <section className="about-section">
            <h3>Privacy &amp; Local Data</h3>
            <p>
              All progress, preferences, and saved Game Reviews stay locally in your browser
              (IndexedDB and localStorage). Magnum-Chess has no accounts, cookies, or analytics.
              Importing games from Chess.com or Lichess sends the username you enter directly from
              your browser to their public API.
            </p>
            <p className="about-disclaimer">
              Magnum-Chess is an independent project and is not affiliated with Chess.com, Lichess,
              or Stockfish.
            </p>
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}
