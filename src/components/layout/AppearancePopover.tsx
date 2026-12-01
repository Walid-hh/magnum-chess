import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Check, Moon, Sun, X } from 'lucide-react';
import atelierBlackKnight from '../../assets/pieces/atelier/bN.svg';
import atelierWhiteKnight from '../../assets/pieces/atelier/wN.svg';
import modernBlackKnight from '../../assets/pieces/modern/bN.svg';
import modernWhiteKnight from '../../assets/pieces/modern/wN.svg';
import {
  APP_THEMES,
  BOARD_THEMES,
  PIECE_SETS,
  getBoardThemeMeta,
  getDefaultBoardThemeForAppTheme,
  resolveBoardTheme,
  type PieceSetId,
  type ThemeMode,
} from '../../domain';
import { useAppStore } from '../../store/useAppStore';

const COLOR_MODES: { id: ThemeMode; label: string; icon: typeof Moon }[] = [
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'light', label: 'Light', icon: Sun },
];

const BUNDLED_KNIGHTS = {
  atelier: { white: atelierWhiteKnight, black: atelierBlackKnight },
  modern: { white: modernWhiteKnight, black: modernBlackKnight },
};

/** Gap kept between the popover and the viewport edges. */
const VIEWPORT_MARGIN = 8;

/** `below` hangs under the mobile top bar; `beside` sits to the right of the desktop rail. */
export type AppearancePlacement = 'below' | 'beside';

/** Sets the offsets shell.css reads, keeping the popover inside the viewport. */
function anchorPopover(popover: HTMLElement, trigger: Element, placement: AppearancePlacement) {
  const anchor = trigger.getBoundingClientRect();
  const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
  const viewportHeight = document.documentElement.clientHeight || window.innerHeight;
  const width = popover.offsetWidth;
  const setOffset = (name: string, pixels: number) =>
    popover.style.setProperty(name, `${Math.round(Math.max(VIEWPORT_MARGIN, pixels))}px`);

  // `below` aligns right edges; `beside` clears the rail's inline padding and border.
  const left = placement === 'below' ? anchor.right - width : anchor.right + 21;
  setOffset('--appearance-left', Math.min(left, viewportWidth - width - VIEWPORT_MARGIN));
  if (placement === 'below') {
    setOffset('--appearance-top', anchor.bottom + 12);
  } else {
    // Capped, so a trigger high up in the viewport still leaves the popover room.
    setOffset('--appearance-bottom', Math.min(viewportHeight - anchor.bottom, viewportHeight / 4));
  }
}

export interface AppearancePopoverProps {
  id: string;
  placement: AppearancePlacement;
  /** The button that opened the popover; clicks on it are left to its own toggle. */
  triggerRef: RefObject<HTMLButtonElement | null>;
  /** `restoreFocus` hands focus back to the trigger; otherwise it stays where the user put it. */
  onClose: (options?: { restoreFocus?: boolean }) => void;
}

/**
 * Non-modal, anchored picker. Every choice applies and saves immediately. It renders in
 * `document.body`, outside the stacking contexts of the shell's sticky bars.
 */
export function AppearancePopover({ id, placement, triggerRef, onClose }: AppearancePopoverProps) {
  const theme = useAppStore((s) => s.preferences.theme);
  const appTheme = useAppStore((s) => s.preferences.appTheme);
  const boardOverride = useAppStore((s) => s.preferences.boardTheme);
  const pieceSet = useAppStore((s) => s.preferences.pieceSet);
  const setColorMode = useAppStore((s) => s.setColorMode);
  const setAppTheme = useAppStore((s) => s.setAppTheme);
  const setBoardTheme = useAppStore((s) => s.setBoardTheme);
  const setPieceSet = useAppStore((s) => s.setPieceSet);

  const dialogRef = useRef<HTMLDivElement>(null);
  const activeBoard = resolveBoardTheme(appTheme, boardOverride);
  const pairedBoard = getBoardThemeMeta(getDefaultBoardThemeForAppTheme(appTheme));

  useLayoutEffect(() => {
    const popover = dialogRef.current;
    const trigger = triggerRef.current;
    if (!popover || !trigger) return;
    const update = () => anchorPopover(popover, trigger, placement);
    update();
    // The trigger changes width while the desktop rail collapses or expands.
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
    observer?.observe(trigger);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [placement, triggerRef]);

  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const isOutside = (target: EventTarget | null) =>
      target instanceof Node &&
      !dialogRef.current?.contains(target) &&
      !triggerRef.current?.contains(target);

    // Close on release, so a press that starts inside and ends outside keeps the popover open.
    // (Pressing a focusable control outside closes earlier, through focusin below.)
    let pressedOutside = false;
    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event.target);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event.target)) {
        onClose({ restoreFocus: false });
      }
      pressedOutside = false;
    };
    const handlePointerCancel = () => {
      pressedOutside = false;
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose({ restoreFocus: true });
      } else if (event.key === 'Tab') {
        keepTabOrder(event);
      }
    };
    // The portal sits at the end of <body>, so Tab is steered as if the popover still followed
    // its trigger.
    const keepTabOrder = (event: KeyboardEvent) => {
      const popover = dialogRef.current;
      const trigger = triggerRef.current;
      const buttons = popover?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      const first = buttons?.[0];
      const last = buttons?.[buttons.length - 1];
      if (!trigger || !first || !last) return;
      const focused = document.activeElement;
      if (event.shiftKey) {
        if (focused === popover || focused === first) {
          event.preventDefault();
          trigger.focus();
        }
      } else if (focused === trigger) {
        event.preventDefault();
        first.focus();
      } else if (focused === last) {
        // Not prevented: the browser's own Tab then moves on from the trigger.
        trigger.focus();
      }
    };
    // Keyboard users who Tab out of the non-modal popover should not leave it covering the page.
    const handleFocusIn = (event: FocusEvent) => {
      if (isOutside(event.target)) {
        onClose({ restoreFocus: false });
      }
    };

    // Capture phase: the target is still attached, and the board cannot swallow the event.
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('pointerup', handlePointerUp, true);
    document.addEventListener('pointercancel', handlePointerCancel, true);
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('focusin', handleFocusIn, true);
    return () => {
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('pointerup', handlePointerUp, true);
      document.removeEventListener('pointercancel', handlePointerCancel, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [onClose, triggerRef]);

  return createPortal(
    <div
      ref={dialogRef}
      id={id}
      className="appearance-popover"
      data-placement={placement}
      role="dialog"
      aria-label="Appearance"
      tabIndex={-1}
    >
      <header className="appearance-header">
        <h2>Appearance</h2>
        <button
          type="button"
          className="icon-btn"
          aria-label="Close Appearance"
          onClick={() => onClose({ restoreFocus: true })}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </header>

      <Section title="Color Mode">
        <div className="segmented appearance-modes" role="group" aria-label="Color Mode">
          {COLOR_MODES.map(({ id: mode, label, icon: Icon }) => (
            <button
              key={mode}
              type="button"
              className="segmented-btn"
              aria-pressed={theme === mode}
              onClick={() => void setColorMode(mode)}
            >
              <Icon size={14} aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="App Theme">
        <div
          className="appearance-options appearance-app-themes"
          role="group"
          aria-label="App Theme"
        >
          {APP_THEMES.map((option) => {
            const { canvas, accent } = option.swatch[theme];
            const selected = appTheme === option.id;
            return (
              <button
                key={option.id}
                type="button"
                className="appearance-option"
                aria-pressed={selected}
                onClick={() => void setAppTheme(option.id)}
              >
                <span
                  className="appearance-swatch"
                  style={{
                    background: `linear-gradient(135deg, ${canvas} 50%, ${accent} 50%)`,
                  }}
                  aria-hidden="true"
                />
                <span>{option.name}</span>
                {selected && <Check size={13} className="appearance-check" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </Section>

      <Section
        title="Board Theme"
        action={
          // An override that matches the paired board looks identical, so resetting it does nothing visible.
          boardOverride !== null &&
          boardOverride !== pairedBoard.id && (
            <button
              type="button"
              className="appearance-reset"
              onClick={() => {
                // This button disappears, so keep focus inside the popover.
                dialogRef.current?.focus({ preventScroll: true });
                void setBoardTheme(null);
              }}
            >
              Reset to {pairedBoard.name}
            </button>
          )
        }
      >
        <div className="appearance-options appearance-boards" role="group" aria-label="Board Theme">
          {BOARD_THEMES.map((board) => (
            <button
              key={board.id}
              type="button"
              className="appearance-option"
              aria-pressed={activeBoard === board.id}
              // The paired board is not an override, so it keeps following the App Theme.
              onClick={() => void setBoardTheme(board.id === pairedBoard.id ? null : board.id)}
            >
              <span
                className="appearance-checker"
                style={{
                  background: `conic-gradient(${board.swatch.dark} 25%, ${board.swatch.light} 0 50%, ${board.swatch.dark} 0 75%, ${board.swatch.light} 0)`,
                }}
                aria-hidden="true"
              />
              <span>{board.name}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Piece Set">
        <div className="appearance-options appearance-pieces" role="group" aria-label="Piece Set">
          {PIECE_SETS.map((set) => (
            <button
              key={set.id}
              type="button"
              className="appearance-option"
              aria-pressed={pieceSet === set.id}
              onClick={() => void setPieceSet(set.id)}
            >
              <span className="appearance-preview" aria-hidden="true">
                <PreviewKnight set={set.id} color="white" />
                <PreviewKnight set={set.id} color="black" />
              </span>
              <span>{set.name}</span>
            </button>
          ))}
        </div>
      </Section>

      <p className="appearance-note">Saved locally · Instant preview</p>
    </div>,
    document.body,
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="appearance-section">
      <div className="appearance-section-head">
        <h3>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/**
 * A Knight per Piece Set from its own artwork, so each preview keeps its design whichever set is
 * active on the board. Classic (cburnett) only ships as CSS, so its Knight is inline here.
 */
function PreviewKnight({ set, color }: { set: PieceSetId; color: 'white' | 'black' }) {
  if (set !== 'classic') {
    return <img src={BUNDLED_KNIGHTS[set][color]} alt="" draggable={false} />;
  }

  const fill = color === 'white' ? '#fff' : '#000';
  const mark = color === 'white' ? '#000' : '#ececec';
  return (
    <svg viewBox="0 0 45 45" focusable="false">
      <g fill={fill} stroke="#000" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
        <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
      </g>
      <path
        fill={mark}
        stroke={mark}
        strokeWidth="1.5"
        strokeLinejoin="round"
        d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0zm5.433-9.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z"
      />
    </svg>
  );
}
