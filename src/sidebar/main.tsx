import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/fonts.css'
import '../styles/tokens.css'
import '../styles/animations.css'
import './sidebar.css'
import { Sidebar } from './Sidebar'

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Sidebar />
    </StrictMode>,
  )
}
