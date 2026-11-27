import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/700.css'
import './index.css'
import App from './App.tsx'
import { installClickSounds } from './audio/clickSound'
import { loadState, subscribeToPersistence } from './store/persistence'
import { setupStore } from './store/store'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('Root element #root not found in index.html')
}

// Soft click sounds for buttons, links and choices.
installClickSounds()

// Start from saved data (or the sample data), then keep saving changes.
const store = setupStore(loadState())
subscribeToPersistence(store)

createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
