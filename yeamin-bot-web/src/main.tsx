import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './app/App'
import '@lichess-org/chessground/assets/chessground.base.css'
import './index.css'
import './styles/board-theme.css'

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
