import React from 'react'
import ReactDOM from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import App from './App'
import './styles.css'

const render = () => ReactDOM.createRoot(document.getElementById('root')).render(
  <>
    <App />
    <Analytics />
  </>,
)

// Wait (briefly) for the display font so the 3D signboard texture is drawn with it.
Promise.race([
  document.fonts?.load('900 120px "Baloo 2"') ?? Promise.resolve(),
  new Promise((r) => setTimeout(r, 1500)),
]).finally(render)
