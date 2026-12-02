import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  BookOpen,
  Bot,
  Compass,
  Crown,
  Info,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Puzzle,
  RefreshCw,
  SearchCheck,
  Sun,
  TriangleAlert,
  X,
} from 'lucide-react';
import type { WorkspaceId } from '../../domain';
import {
  useOfflineReadiness,
  useServiceWorkerUpdate,
  type OfflineReadiness,
} from '../../lib/offlineStatus';
import { useAppStore } from '../../store/useAppStore';
import { AboutDialog } from './AboutDialog';
import { AppearancePopover } from './AppearancePopover';
import { BrandMark } from './BrandMark';

interface NavItem {
  id: WorkspaceId;
  label: string;
  /** Label in the mobile bottom bar. */
  shortLabel: string;
  icon: typeof Compass;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'training-hub', label: 'Training Hub', shortLabel: 'Hub', icon: Compass },
  { id: 'analysis', label: 'Analysis', shortLabel: 'Analysis', icon: SearchCheck },
  { id: 'openings', label: 'Openings', shortLabel: 'Openings', icon: BookOpen },
  { id: 'checkmates', label: 'Checkmate Patterns', shortLabel: 'Mates', icon: Crown },
  { id: 'puzzles', label: 'Puzzles', shortLabel: 'Puzzles', icon: Puzzle },
  { id: 'bots', label: 'Bots', shortLabel: 'Bots', icon: Bot },
];

const OFFLINE_LABELS: Record<OfflineReadiness, string> = {
  ready: 'Offline ready',
  caching: 'Caching offline…',
  'online-only': 'Online only',
};

/** `compact` and `wide` are desktop layouts; they differ only in the automatic rail state. */
type ShellLayout = 'mobile' | 'compact' | 'wide';

const DESKTOP_MIN_WIDTH = 880;
const WIDE_MIN_WIDTH = 1200;
const BREAKPOINTS = [DESKTOP_MIN_WIDTH, WIDE_MIN_WIDTH];

const minWidthQuery = (width: number) => `(min-width: ${width}px)`;

function isViewportAtLeast(width: number): boolean {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia(minWidthQuery(width)).matches
    : window.innerWidth >= width;
}

function readShellLayout(): ShellLayout {
  if (!isViewportAtLeast(DESKTOP_MIN_WIDTH)) {
    return 'mobile';
  }
  return isViewportAtLeast(WIDE_MIN_WIDTH) ? 'wide' : 'compact';
}

function subscribeToViewport(onChange: () => void): () => void {
  const queries =
    typeof window.matchMedia === 'function'
      ? BREAKPOINTS.map((width) => window.matchMedia(minWidthQuery(width)))
      : [];
  window.addEventListener('resize', onChange);
  queries.forEach((query) => query.addEventListener('change', onChange));
  return () => {
    window.removeEventListener('resize', onChange);
    queries.forEach((query) => query.removeEventListener('change', onChange));
  };
}

/** Non-blocking: every workspace stays usable while it shows. */
function StorageWarning() {
  const degraded = useAppStore((s) => s.storageDegraded);
  const watchStorageMode = useAppStore((s) => s.watchStorageMode);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => watchStorageMode(), [watchStorageMode]);

  if (!degraded || dismissed) return null;
  return (
    <div className="storage-warning" role="alert">
      <TriangleAlert size={15} aria-hidden="true" />
      <p>
        <strong>Temporary storage.</strong> Progress is kept in session memory only and won’t
        survive a reload.
      </p>
      <button
        type="button"
        className="icon-btn"
        aria-label="Dismiss storage warning"
        title="Dismiss"
        onClick={() => setDismissed(true)}
      >
        <X size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const activeWorkspace = useAppStore((s) => s.activeWorkspace);
  const theme = useAppStore((s) => s.preferences.theme);
  const sidebarPreference = useAppStore((s) => s.preferences.sidebarCollapsed);
  const setWorkspace = useAppStore((s) => s.setWorkspace);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const setSidebarCollapsed = useAppStore((s) => s.setSidebarCollapsed);

  const offlineReadiness = useOfflineReadiness();
  const offlineLabel = OFFLINE_LABELS[offlineReadiness];
  const { updateReady, applyUpdate } = useServiceWorkerUpdate();

  const layout = useSyncExternalStore(subscribeToViewport, readShellLayout);
  const isMobile = layout === 'mobile';
  const collapsed = !isMobile && (sidebarPreference ?? layout === 'compact');
  const activeLabel = NAV_ITEMS.find((item) => item.id === activeWorkspace)?.label;

  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const appearanceId = useId();
  const appearanceTriggerRef = useRef<HTMLButtonElement>(null);
  const closeAppearance = useCallback((options?: { restoreFocus?: boolean }) => {
    setAppearanceOpen(false);
    if (options?.restoreFocus) {
      appearanceTriggerRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const [aboutOpen, setAboutOpen] = useState(false);
  const aboutId = useId();
  const aboutTriggerRef = useRef<HTMLButtonElement>(null);
  const closeAbout = useCallback((options?: { restoreFocus?: boolean }) => {
    setAboutOpen(false);
    if (options?.restoreFocus) {
      aboutTriggerRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const isLight = theme === 'light';
  const ModeIcon = isLight ? Moon : Sun;
  const modeLabel = isLight ? 'Switch to dark mode' : 'Switch to light mode';

  const brand = (
    <button
      type="button"
      className="magnum-brand"
      aria-label="Magnum-Chess"
      title={collapsed ? 'Magnum-Chess' : undefined}
      onClick={() => setWorkspace('training-hub')}
    >
      <BrandMark />
      {!isMobile && !collapsed && <span>Magnum-Chess</span>}
    </button>
  );

  // The popover portals to <body> and anchors itself to this trigger.
  const appearanceControl = (
    <>
      <button
        ref={appearanceTriggerRef}
        type="button"
        className={isMobile ? 'icon-btn' : 'ghost-btn magnum-rail-btn'}
        aria-label="Appearance"
        aria-haspopup="dialog"
        aria-expanded={appearanceOpen}
        aria-controls={appearanceOpen ? appearanceId : undefined}
        title={isMobile || collapsed ? 'Appearance' : undefined}
        onClick={() => setAppearanceOpen((open) => !open)}
      >
        <Palette size={17} aria-hidden="true" />
        {!isMobile && <span className="magnum-rail-label">Appearance</span>}
      </button>
      {appearanceOpen && (
        <AppearancePopover
          id={appearanceId}
          placement={isMobile ? 'below' : 'beside'}
          triggerRef={appearanceTriggerRef}
          onClose={closeAppearance}
        />
      )}
    </>
  );

  const colorModeToggle = (
    <button
      type="button"
      className={isMobile ? 'icon-btn' : 'ghost-btn magnum-rail-btn'}
      aria-label={modeLabel}
      title={isMobile || collapsed ? modeLabel : undefined}
      onClick={() => void toggleTheme()}
    >
      <ModeIcon size={17} aria-hidden="true" />
      {!isMobile && <span className="magnum-rail-label">{isLight ? 'Dark' : 'Light'} mode</span>}
    </button>
  );

  const aboutControl = (
    <>
      <button
        ref={aboutTriggerRef}
        type="button"
        className={isMobile ? 'icon-btn' : 'ghost-btn magnum-rail-btn'}
        aria-label="About & Licenses"
        aria-haspopup="dialog"
        aria-expanded={aboutOpen}
        aria-controls={aboutOpen ? aboutId : undefined}
        title={isMobile || collapsed ? 'About & Licenses' : undefined}
        onClick={() => setAboutOpen(true)}
      >
        <Info size={17} aria-hidden="true" />
        {!isMobile && <span className="magnum-rail-label">About &amp; Licenses</span>}
      </button>
      {aboutOpen && <AboutDialog id={aboutId} triggerRef={aboutTriggerRef} onClose={closeAbout} />}
    </>
  );

  const toggleLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <div
      className="magnum-shell"
      data-layout={isMobile ? 'mobile' : 'desktop'}
      data-sidebar={isMobile ? undefined : collapsed ? 'collapsed' : 'expanded'}
    >
      {/* `<main>` keeps its position in both layouts, so crossing 880px never remounts a board. */}
      {isMobile ? (
        <header className="magnum-topbar">
          {brand}
          <span className="magnum-topbar-title">{activeLabel}</span>
          {appearanceControl}
          {colorModeToggle}
          {aboutControl}
        </header>
      ) : (
        <aside className="magnum-rail">
          <div className="magnum-rail-head">
            {brand}
            <button
              type="button"
              className="icon-btn"
              aria-label={toggleLabel}
              title={toggleLabel}
              onClick={() => void setSidebarCollapsed(!collapsed)}
            >
              <ToggleIcon size={17} aria-hidden="true" />
            </button>
          </div>

          <nav className="magnum-nav" aria-label="Workspaces">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="magnum-nav-btn"
                  data-workspace-id={item.id}
                  data-workspace-label={item.label}
                  aria-current={activeWorkspace === item.id ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                  onClick={() => setWorkspace(item.id)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span className="magnum-rail-label">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="magnum-rail-footer">
            {appearanceControl}
            {colorModeToggle}
            {aboutControl}
            <span
              className="status-pill magnum-offline"
              data-state={offlineReadiness}
              title={collapsed ? offlineLabel : undefined}
            >
              <span className="status-dot" aria-hidden="true" />
              <span className="magnum-rail-label">{offlineLabel}</span>
            </span>
          </div>
        </aside>
      )}

      <main className="magnum-main">
        {updateReady && (
          <div className="update-banner" role="status">
            <RefreshCw size={15} aria-hidden="true" />
            <span>A new version of Magnum-Chess is ready.</span>
            <button type="button" className="update-banner-btn" onClick={applyUpdate}>
              Reload
            </button>
          </div>
        )}
        <StorageWarning />
        {children}
      </main>

      {isMobile && (
        <nav className="magnum-tabbar" aria-label="Mobile workspaces">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className="magnum-tab"
                data-workspace-id={item.id}
                data-workspace-label={item.label}
                aria-current={activeWorkspace === item.id ? 'page' : undefined}
                onClick={() => setWorkspace(item.id)}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
