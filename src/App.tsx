import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { AppShell } from './components/layout/AppShell';
import { parseWorkspaceFromHash, useAppStore } from './store/useAppStore';

// Each workspace is its own chunk, so opening the app downloads only the one being shown.
const TrainingHubWorkspace = lazy(() =>
  import('./workspaces/TrainingHubWorkspace').then((m) => ({ default: m.TrainingHubWorkspace })),
);
const AnalysisWorkspace = lazy(() =>
  import('./workspaces/AnalysisWorkspace').then((m) => ({ default: m.AnalysisWorkspace })),
);
const OpeningsWorkspace = lazy(() =>
  import('./workspaces/OpeningsWorkspace').then((m) => ({ default: m.OpeningsWorkspace })),
);
const CheckmatesWorkspace = lazy(() =>
  import('./workspaces/CheckmatesWorkspace').then((m) => ({ default: m.CheckmatesWorkspace })),
);
const PuzzlesWorkspace = lazy(() =>
  import('./workspaces/PuzzlesWorkspace').then((m) => ({ default: m.PuzzlesWorkspace })),
);
const BotsWorkspace = lazy(() =>
  import('./workspaces/BotsWorkspace').then((m) => ({ default: m.BotsWorkspace })),
);

const loadingFallback = (
  <div className="workspace-loading" role="status">
    Loading workspace…
  </div>
);

/** A workspace chunk can fail to download (offline, or replaced by a new release). */
class WorkspaceErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="workspace-loading" role="alert">
        <p>This workspace could not be loaded. Check your connection, then reload.</p>
        <button type="button" className="primary-btn" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    );
  }
}

export function App() {
  const activeWorkspace = useAppStore((s) => s.activeWorkspace);
  const hydratePreferences = useAppStore((s) => s.hydratePreferences);
  const setWorkspace = useAppStore((s) => s.setWorkspace);

  useEffect(() => {
    void hydratePreferences();
  }, [hydratePreferences]);

  useEffect(() => {
    const handleHashChange = () => {
      setWorkspace(parseWorkspaceFromHash(window.location.hash));
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [setWorkspace]);

  return (
    <AppShell>
      {/* Keyed so that leaving a workspace that failed to load clears the error. */}
      <WorkspaceErrorBoundary key={activeWorkspace}>
        <Suspense fallback={loadingFallback}>
          {activeWorkspace === 'training-hub' && <TrainingHubWorkspace />}
          {activeWorkspace === 'analysis' && <AnalysisWorkspace />}
          {activeWorkspace === 'openings' && <OpeningsWorkspace />}
          {activeWorkspace === 'checkmates' && <CheckmatesWorkspace />}
          {activeWorkspace === 'puzzles' && <PuzzlesWorkspace />}
          {activeWorkspace === 'bots' && <BotsWorkspace />}
        </Suspense>
      </WorkspaceErrorBoundary>
    </AppShell>
  );
}

export default App;
