import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { Workspace } from './features/workspace/Workspace';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/workspace" element={<Workspace />} />
        <Route path="*" element={<Navigate to="/workspace" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
