import { createRoot } from 'react-dom/client'
import './index.css'
import { API_BASE } from './api'
import App from './App.tsx'

// Wake the backend while the user is still pasting code: it scales to zero when idle.
fetch(`${API_BASE}/health`).catch(() => {})

createRoot(document.getElementById('root')!).render(
    <App />
)