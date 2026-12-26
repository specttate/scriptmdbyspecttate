import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import BiApp from './BiApp.tsx';
import './index.css';

function Root() {
  const [bi, setBi] = useState(false);
  return (
    <>
      {bi ? <BiApp /> : <App />}
      <button type="button" onClick={() => setBi(!bi)}
        className="fixed bottom-3 left-1/2 z-40 -translate-x-1/2 rounded-full border border-accent bg-app text-accent px-4 py-2 text-sm font-semibold shadow-lg">
        {bi ? '← Модерация Discord' : 'Модерация БИ →'}
      </button>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
