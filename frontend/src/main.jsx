import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Cleanup legacy MVP data before mounting
try {
  if (localStorage.getItem('finstinct_game')) {
    console.log('Clearing legacy game data...');
    localStorage.removeItem('finstinct_game');
  }
} catch (e) {
  console.error('Failed to clear legacy data', e);
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
