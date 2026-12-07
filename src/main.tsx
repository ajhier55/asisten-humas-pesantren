import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

try {
  const { registerSW } = require('virtual:pwa-register');
  registerSW({ immediate: true });
} catch {
  // PWA registration optional — app tetap berjalan tanpa service worker
}

createRoot(document.getElementById('root')!).render(<App />);
