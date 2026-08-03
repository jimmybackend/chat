import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Layout } from '@components/layout/Layout';
import { ChatPage } from '@components/chat/ChatPage';
import { SettingsPage } from '@components/settings/SettingsPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<ChatPage />} />
          <Route path="chat/:sessionId" element={<ChatPage />} />
          <Route path="project/:projectId" element={<ChatPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
