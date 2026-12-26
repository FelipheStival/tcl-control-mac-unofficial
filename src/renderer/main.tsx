import { createRoot } from 'react-dom/client';
import { App } from './App';
import { applyTheme } from './applyTheme';
import './styles/global.css';

applyTheme();
createRoot(document.getElementById('root')!).render(<App />);
