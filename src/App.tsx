import { useEffect } from 'react';
import { AppShell } from './components/layout/AppShell';
import { parseWorkspaceFromHash, useAppStore } from './store/useAppStore';
import { AnalysisWorkspace } from './workspaces/AnalysisWorkspace';
import { BotsWorkspace } from './workspaces/BotsWorkspace';
import { CheckmatesWorkspace } from './workspaces/CheckmatesWorkspace';
import { OpeningsWorkspace } from './workspaces/OpeningsWorkspace';
import { PuzzlesWorkspace } from './workspaces/PuzzlesWorkspace';
import { TrainingHubWorkspace } from './workspaces/TrainingHubWorkspace';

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
      {activeWorkspace === 'training-hub' && <TrainingHubWorkspace />}
      {activeWorkspace === 'analysis' && <AnalysisWorkspace />}
      {activeWorkspace === 'openings' && <OpeningsWorkspace />}
      {activeWorkspace === 'checkmates' && <CheckmatesWorkspace />}
      {activeWorkspace === 'puzzles' && <PuzzlesWorkspace />}
      {activeWorkspace === 'bots' && <BotsWorkspace />}
    </AppShell>
  );
}

export default App;
