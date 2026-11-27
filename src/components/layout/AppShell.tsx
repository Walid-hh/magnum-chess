import type { ReactNode } from 'react';
import { BookOpen, Bot, Compass, Crown, Moon, Puzzle, SearchCheck, Sun } from 'lucide-react';
import type { WorkspaceId } from '../../domain';
import { useAppStore } from '../../store/useAppStore';

interface NavItem {
  id: WorkspaceId;
  label: string;
  icon: typeof Compass;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'training-hub', label: 'Training Hub', icon: Compass },
  { id: 'analysis', label: 'Analysis', icon: SearchCheck },
  { id: 'openings', label: 'Openings', icon: BookOpen },
  { id: 'puzzles', label: 'Puzzles', icon: Puzzle },
  { id: 'bots', label: 'Bots', icon: Bot },
  { id: 'checkmates', label: 'Checkmate Patterns', icon: Crown },
];

export interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const activeWorkspace = useAppStore((s) => s.activeWorkspace);
  const theme = useAppStore((s) => s.preferences.theme);
  const setWorkspace = useAppStore((s) => s.setWorkspace);
  const toggleTheme = useAppStore((s) => s.toggleTheme);

  const isLight = theme === 'light';

  return (
    <div className="magnum-shell" data-theme={theme}>
      <header className="magnum-header">
        <button type="button" className="magnum-brand" onClick={() => setWorkspace('training-hub')}>
          <span className="magnum-mark" aria-hidden="true">
            ♞
          </span>
          <span>Magnum-Chess</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="status-pill">
            <span className="status-dot" aria-hidden="true" />
            Offline ready
          </span>
          <button
            type="button"
            className="quiet-btn"
            aria-label={isLight ? 'Switch to dark theme' : 'Switch to light theme'}
            onClick={() => void toggleTheme()}
          >
            {isLight ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
            <span className="hidden sm:inline">{isLight ? 'Dark' : 'Light'}</span>
          </button>
        </div>
      </header>

      <div className="magnum-body">
        <aside className="magnum-sidebar">
          <nav className="magnum-nav" aria-label="Workspaces">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isCurrent = activeWorkspace === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className="magnum-nav-btn"
                  data-workspace-id={item.id}
                  data-workspace-label={item.label}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => setWorkspace(item.id)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="magnum-sidebar-footer border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
            <strong className="block text-[var(--ink)]">Local-first storage</strong>
            <span>No login · Saved in browser</span>
          </div>
        </aside>

        <main className="magnum-main">{children}</main>
      </div>
    </div>
  );
}
