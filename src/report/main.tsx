import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../styles/fonts.css'
import '../styles/tokens.css'
import '../styles/animations.css'
import './report.css'
import { Report } from './Report'

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    <StrictMode>
      <Report />
    </StrictMode>,
  )
}
