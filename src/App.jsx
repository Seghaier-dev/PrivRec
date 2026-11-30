import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { initSdk, hasStoredKey } from './lib/sia'
import { Logo } from './components/AppHeader'
import { Alert, Button, Spinner } from './components/ui'
import Landing from './pages/Landing'
import Onboarding from './pages/Onboarding'
import Recorder from './pages/Recorder'
import Upload from './pages/Upload'
import Play from './pages/Play'
import History from './pages/History'
import Account from './pages/Account'
import Settings from './pages/Settings'

function RequireAuth({ children }) {
  return hasStoredKey() ? children : <Navigate to="/signin" replace />
}

function App() {
  const [ready, setReady] = useState(false)
  const [initError, setInitError] = useState('')

  useEffect(() => {
    initSdk()
      .then(() => setReady(true))
      .catch(err => {
        console.error('Sia WASM failed:', err)
        setInitError('Failed to load. Please refresh the page.')
      })
  }, [])

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gray-50 px-4 text-gray-950">
        <Logo />
        {initError ? (
          <div className="flex max-w-sm flex-col items-center gap-4">
            <Alert>{initError}</Alert>
            <Button variant="secondary" onClick={() => window.location.reload()}>
              Refresh page
            </Button>
          </div>
        ) : (
          <div role="status" className="text-gray-400">
            <Spinner />
            <span className="sr-only">Loading</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/signin" element={hasStoredKey() ? <Navigate to="/record" /> : <Onboarding />} />
        <Route path="/record" element={<RequireAuth><Recorder /></RequireAuth>} />
        <Route path="/upload" element={<RequireAuth><Upload /></RequireAuth>} />
        <Route path="/history" element={<RequireAuth><History /></RequireAuth>} />
        <Route path="/account" element={<RequireAuth><Account /></RequireAuth>} />
        <Route path="/settings" element={<RequireAuth><Settings /></RequireAuth>} />
        {/* /play is public: anyone with a share link can watch. The link's
            sharing key seed is the only credential, so no Sia account is needed. */}
        <Route path="/play" element={<Play />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
