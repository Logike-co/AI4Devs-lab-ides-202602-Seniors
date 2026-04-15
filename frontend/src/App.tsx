import React, { useState } from 'react';
import { AddCandidateForm } from './components/AddCandidateForm';
import { CandidateDirectory } from './components/CandidateDirectory';
import './App.css';

type View = 'directory' | 'form';

function App() {
  const [view, setView] = useState<View>('directory');

  return (
    <div className="app-root">
      {view === 'directory' ? (
        <CandidateDirectory onAddCandidate={() => setView('form')} />
      ) : (
        <AddCandidateForm onCancel={() => setView('directory')} />
      )}
    </div>
  );
}

export default App;
