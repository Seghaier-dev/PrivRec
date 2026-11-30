import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { initSdk, hasStoredKey } from './lib/sia'
import { Logo } from './components/AppHeader'
import { Alert, Button, Spinner } from './components/ui'
import RouteMeta from './components/RouteMeta'
import Landing from './pages/Landing'
import Onboarding from './pages/Onboarding'
import Recorder from './pages/Recorder'
import Upload from './pages/Upload'
import Play from './pages/Play'
import History from './pages/History'
import Account from './pages/Account'
import Settings from './pages/Settings'

// The Sia WASM module (about 2 MB) is only needed by the app pages. Start
// loading it at once, but don't make the landing page wait for it: the landing
// page should paint immediately, for visitors and for search engines.
let sdkPromise = null
function loadSdk() {
  if (!sdkPromise) {
    sdkPromise = initSdk().catch(err => {
      console.error('Sia WASM failed:', err)
      sdkPromise = null
      throw err
    })
  }
  return sdkPromise
}

// Shows a loading screen until the SDK is ready, then the page.
function RequireSdk({ children }) {
  const [state, setState] = useState('loading') // loading | ready | error

  useEffect(() => {
    let cancelled = false
    loadSdk()
      .then(() => { if (!cancelled) setState('ready') })
      .catch(() => { if (!cancelled) setState('error') })
    return () => { cancelled = true }
  }, [])

  if (state === 'ready') return children

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gray-50 px-4 text-gray-950">
      <Logo />
      {state === 'error' ? (
        <div className="flex max-w-sm flex-col items-center gap-4">
          <Alert>Failed to load. Please refresh the page.</Alert>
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

function RequireAuth({ children }) {
  return hasStoredKey() ? children : <Navigate to="/signin" replace />
}

// App pages need the SDK; the signed-in ones also need a stored key.
function AppPage({ auth = false, children }) {
  return <RequireSdk>{auth ? <RequireAuth>{children}</RequireAuth> : children}</RequireSdk>
}

function App() {
  useEffect(() => {
    loadSdk().catch(() => { /* reported by RequireSdk when a page needs it */ })
  }, [])

  return (
    <BrowserRouter>
      <RouteMeta />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route
          path="/signin"
          element={hasStoredKey() ? <Navigate to="/record" /> : <AppPage><Onboarding /></AppPage>}
        />
        <Route path="/record" element={<AppPage auth><Recorder /></AppPage>} />
        <Route path="/upload" element={<AppPage auth><Upload /></AppPage>} />
        <Route path="/history" element={<AppPage auth><History /></AppPage>} />
        <Route path="/account" element={<AppPage auth><Account /></AppPage>} />
        <Route path="/settings" element={<AppPage auth><Settings /></AppPage>} />
        {/* /play is public: anyone with a share link can watch. The link's
            sharing key seed is the only credential, so no Sia account is needed. */}
        <Route path="/play" element={<AppPage><Play /></AppPage>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
