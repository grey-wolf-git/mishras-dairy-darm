import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { isDemo } from './db'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (isDemo) {
  console.info(
    "[Mishra's Dairy Farm] Demo mode: no cloud config found, data stays in this browser only.",
  )
}
