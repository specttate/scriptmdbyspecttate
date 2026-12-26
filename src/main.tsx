import { StrictMode, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import Applications from './Applications.tsx';
import BiApp from './BiApp.tsx';
import './index.css';

const TABS = [['Discord', App], ['БИ', BiApp], ['Заявки', Applications]] as const;

function Root() {
  const [tab, setTab] = useState(0);
  const View = TABS[tab][1];
  const page = useRef<HTMLDivElement>(null);
  // без fill: иначе слой вкладки перекрыл бы окна
  useLayoutEffect(() => { page.current?.animate([{ opacity: 0 }, { opacity: 1 }], 260); }, [tab]);
  return (
    <>
      <div ref={page} className={tab ? 'h-full' : undefined}><View /></div>
      <nav className="fixed bottom-[calc(0.75rem+var(--vis-bottom,0px))] left-1/2 z-20 flex -translate-x-1/2 border border-line bg-app">
        {TABS.map(([label], i) => (
          <button key={label} type="button" onClick={() => setTab(i)} aria-current={i === tab}
            className={`px-4 py-2 text-sm font-semibold ${i === tab ? 'bg-accent text-accent-ink' : 'text-muted'}`}>
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
