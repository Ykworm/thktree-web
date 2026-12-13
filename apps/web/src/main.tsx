import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { applyTheme, initialTheme } from './components/SettingsScreen';
import '@thktree/ui/tokens.css?v=dark2';
import '@thktree/ui/layers.css?v=dark2';
import './styles/app.css';

// 外观先于渲染应用，避免深色模式闪白
applyTheme(initialTheme());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
