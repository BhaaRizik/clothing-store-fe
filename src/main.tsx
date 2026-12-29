import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { setupI18n } from './app/i18n/setupI18n'
import '@/shared/theme/fonts.css'

// Before the first render: strings and <html lang dir> are correct on the first paint.
setupI18n()

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element #root not found')

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
