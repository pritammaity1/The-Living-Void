import { AppErrorBoundary } from "./AppErrorBoundary";
import { AppProviders } from "./AppProviders";
import { ExperiencePage } from "./ExperiencePage";

function App() {
  return (
    <AppErrorBoundary>
      <AppProviders>
        <ExperiencePage />
      </AppProviders>
    </AppErrorBoundary>
  );
}

export default App;
