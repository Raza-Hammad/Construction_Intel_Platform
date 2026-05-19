import { ProjectProvider } from './context/ProjectContext';
import WorkflowWrapper from './components/WorkflowWrapper';
import './index.css';

function App() {
  return (
    <ProjectProvider>
      <WorkflowWrapper />
    </ProjectProvider>
  );
}

export default App;
