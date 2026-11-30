import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { connectWithPhrase, completeRegistration, pollApproval, generateSeedPhrase, saveIndexerUrl, loadIndexerUrl } from '../lib/sia'
import { consumeReturnTo } from '../lib/redirect'
import { validateIndexerUrl } from '../lib/indexer'
import { describeRegistrationError } from '../lib/connectError'
import { Logo } from '../components/AppHeader'
import { Alert, Button, Card, IconTile, Spinner } from '../components/ui'
import { inputClass } from '../components/styles'
import {
  IconLock,
  IconArrowLeft,
  IconKey,
  IconShield,
  IconLink,
  IconRefresh,
  IconSettings,
  IconExternal,
} from '../components/icons'

const HIGHLIGHTS = [
  {
    Icon: IconKey,
    title: 'One phrase, no email',
    text: 'Your account is a 12-word recovery phrase generated on your device.',
  },
  {
    Icon: IconShield,
    title: 'Encrypted in your browser',
    text: 'Recordings are encrypted before they are uploaded to the Sia network.',
  },
  {
    Icon: IconLink,
    title: 'Links on your terms',
    text: 'Choose how long each share link stays alive.',
  },
]

export default function Onboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [tab, setTab] = useState('new')
  const [phrase, setPhrase] = useState('')
  const [savedChecked, setSavedChecked] = useState(false)
  const [approvalUrl, setApprovalUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showIndexer, setShowIndexer] = useState(false)
  const [indexerUrl, setIndexerUrl] = useState(loadIndexerUrl)
  // Lets the "Cancel" button stop an in-flight approval wait.
  const cancelApprovalRef = useRef(null)

  function handleGenerate() {
    // The page only renders once the SDK has loaded (see RequireSdk in App).
    const p = generateSeedPhrase()
    setPhrase(p)
    setSavedChecked(false)
    setError('')
  }

  async function handleConnect() {
    setError('')

    const indexerError = validateIndexerUrl(indexerUrl)
    if (indexerError) {
      setError(indexerError)
      return
    }

    setLoading(true)
    const previousIndexerUrl = loadIndexerUrl()

    try {
      saveIndexerUrl(indexerUrl)
      const result = await connectWithPhrase(phrase.trim())
      if (!result.needsApproval) {
        const to = consumeReturnTo()
        if (to) { window.location.href = to } else { navigate('/record') }
        return
      }
      setApprovalUrl(result.approvalUrl)
      setStep(2)
    } catch (e) {
      saveIndexerUrl(previousIndexerUrl)
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleApproved() {
    setError('')
    setLoading(true)
    try {
      await completeRegistration({ existingPhrase: tab === 'existing' })
      setPhrase('')
      const to = consumeReturnTo()
      if (to) { window.location.href = to } else { navigate('/record') }
    } catch (e) {
      // completeRegistration() drops the pending approval even when it fails, so
      // the approval step can't be retried. Go back to the start.
      const { message, needsEarlierPhrase } = describeRegistrationError(e)
      setStep(1)
      if (needsEarlierPhrase) {
        setTab('existing')
        setPhrase('')
        setSavedChecked(false)
      }
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  // Open the approval popup and wait for the indexer to report approval.
  //
  // Deliberately does NOT watch popup.closed: the Sia Storage page can close
  // the popup right after approval (losing the race against our next poll),
  // and cross-origin-opener-policy can make .closed report true while the
  // window is still open. Both used to surface a bogus "window was closed"
  // error after a successful approval. Instead we rely on the poll itself,
  // a 5-minute deadline, and an explicit Cancel button.
  function startApproval() {
    setError('')
    setLoading(true)

    const w = 900, h = 700
    const left = Math.round((screen.width - w) / 2)
    const top = Math.round((screen.height - h) / 2)
    const popup = window.open(
      approvalUrl,
      'sia_approval',
      `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
    )
    // Popup blocked — fall back to navigating this tab.
    if (!popup) { window.location.href = approvalUrl; return }

    let done = false

    function closePopup() {
      try { if (!popup.closed) popup.close() } catch { /* COOP may block access */ }
    }

    function abort(msg) {
      if (done) return
      done = true
      clearTimeout(deadline)
      cancelApprovalRef.current = null
      closePopup()
      setLoading(false)
      if (msg) setError(msg)
    }

    // Guards against the indexer never responding.
    const deadline = setTimeout(() => {
      abort('Approval timed out. Please try again.')
    }, 5 * 60 * 1000)

    cancelApprovalRef.current = () => abort('')

    pollApproval()
      .then(() => {
        if (done) return
        done = true
        clearTimeout(deadline)
        cancelApprovalRef.current = null
        closePopup()
        handleApproved()
      })
      .catch(e => {
        abort(e?.message || 'Something went wrong waiting for approval. Please try again.')
      })
  }

  const words = phrase.trim().split(/\s+/).filter(Boolean)
  const phraseValid = words.length === 12
  const canConnect = phraseValid && (tab === 'existing' || savedChecked)

  const tabs = [
    { id: 'new', label: 'New account', select: () => { setTab('new'); setPhrase(''); setSavedChecked(false); setError('') } },
    { id: 'existing', label: 'I have a phrase', select: () => { setTab('existing'); setPhrase(''); setError('') } },
  ]

  return (
    <div className="grid min-h-screen bg-gray-50 text-gray-950 lg:grid-cols-[5fr_7fr]">
      {/* Brand panel (large screens) */}
      <aside className="hidden flex-col justify-between bg-gray-950 bg-[radial-gradient(ellipse_at_bottom_left,rgb(66_1_211/0.45),transparent_60%)] p-12 text-white lg:flex">
        <a href="/" aria-label="PrivRec home" className="self-start rounded-lg">
          <Logo inverse />
        </a>
        <div className="max-w-md">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            Your recordings, under your key.
          </h2>
          <ul className="mt-10 space-y-6">
            {HIGHLIGHTS.map(({ Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-accent-300 ring-1 ring-inset ring-white/10">
                  <Icon size={18} />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-gray-400">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="flex items-center gap-2 text-xs text-gray-400">
          <IconLock size={12} />
          No servers of ours. Your videos are end-to-end encrypted.
        </p>
      </aside>

      <main className="flex flex-col items-center justify-center px-4 py-10">
        <div className="w-full max-w-md space-y-6">

          <div className="flex flex-col items-center gap-5 text-center">
            <a href="/" aria-label="PrivRec home" className="rounded-lg lg:hidden">
              <Logo />
            </a>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent-600">
                Step {step} of 2
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">
                {step === 1 ? 'Sign in to PrivRec' : 'One more step'}
              </h1>
              <p className="mt-1.5 text-sm text-gray-600">
                Record your screen or camera. Encrypted, stored on Sia.
              </p>
            </div>
          </div>

          {step === 1 && (
            <Card className="space-y-5 p-6">

              {/* Tabs */}
              <div className="flex rounded-xl bg-gray-100 p-1">
                {tabs.map(({ id, label, select }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={tab === id}
                    className={`flex-1 rounded-lg py-2 text-sm font-medium transition-all ${
                      tab === id ? 'bg-white text-gray-950 shadow-card' : 'text-gray-600 hover:text-gray-950'
                    }`}
                    onClick={select}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {tab === 'new' && (
                <div className="space-y-4">
                  <p className="text-sm leading-relaxed text-gray-600">
                    Generate a recovery phrase and write it down somewhere safe.
                    It's the only way to access your recordings from a new device.
                  </p>
                  <p className="text-sm leading-relaxed text-gray-600">
                    Used PrivRec before? Choose “I have a phrase” instead. Each new
                    phrase takes up one of your Sia Storage app connections.
                  </p>
                  {!phraseValid && (
                    <Button size="lg" className="w-full" onClick={handleGenerate}>
                      <IconKey size={16} />
                      Generate recovery phrase
                    </Button>
                  )}
                  {phraseValid && (
                    <>
                      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {words.map((word, i) => (
                          <li key={i} className="flex items-baseline gap-2 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-2">
                            <span className="w-4 text-right text-[11px] tabular-nums text-gray-500">{i + 1}</span>
                            <span className="truncate font-mono text-[13px] font-medium text-gray-900">{word}</span>
                          </li>
                        ))}
                      </ol>
                      <Button variant="ghost" size="sm" onClick={handleGenerate}>
                        <IconRefresh size={13} />
                        Generate a different phrase
                      </Button>
                      <Alert tone="warning">
                        We can't recover this phrase. Write it down and keep it somewhere safe.
                      </Alert>
                      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 transition-colors hover:bg-gray-50 has-[:checked]:border-accent-600 has-[:checked]:bg-accent-50">
                        <input
                          type="checkbox"
                          checked={savedChecked}
                          onChange={e => setSavedChecked(e.target.checked)}
                          className="h-4 w-4 rounded accent-accent-600"
                        />
                        <span className="text-sm font-medium text-gray-800">
                          I have written down my phrase
                        </span>
                      </label>
                    </>
                  )}
                </div>
              )}

              {tab === 'existing' && (
                <div className="space-y-3">
                  <label htmlFor="phrase" className="block text-sm leading-relaxed text-gray-600">
                    Enter your 12-word recovery phrase to connect your account.
                  </label>
                  <textarea
                    id="phrase"
                    value={phrase}
                    onChange={e => { setPhrase(e.target.value); setError('') }}
                    placeholder="word1 word2 word3 ... word12"
                    rows={3}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className={`${inputClass} resize-none leading-relaxed`}
                  />
                  <p
                    aria-live="polite"
                    className={`text-right text-xs tabular-nums ${phraseValid ? 'text-accent-700' : 'text-gray-500'}`}
                  >
                    {words.length} / 12 words
                  </p>
                </div>
              )}

              <Button
                variant={canConnect ? 'primary' : 'secondary'}
                size="lg"
                className="w-full"
                onClick={handleConnect}
                disabled={!canConnect || loading}
              >
                {loading && <Spinner className="h-4 w-4" />}
                {loading ? 'Connecting...' : 'Connect'}
              </Button>

              <div className="space-y-3 border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowIndexer(!showIndexer)}
                  aria-expanded={showIndexer}
                  className="flex items-center gap-1.5 rounded text-xs font-medium text-gray-500 transition-colors hover:text-gray-950"
                >
                  <IconSettings size={13} />
                  {showIndexer ? 'Use default indexer' : 'Use a custom indexer'}
                </button>
                {showIndexer && (
                  <div className="space-y-2">
                    <input
                      type="url"
                      aria-label="Indexer URL"
                      value={indexerUrl}
                      onChange={e => setIndexerUrl(e.target.value)}
                      placeholder="https://your-indexer.example.com"
                      className={inputClass}
                    />
                    <p className="text-xs text-gray-500">
                      Run your own indexer with the open-source{' '}
                      <a
                        href="https://github.com/SiaFoundation/indexd"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-gray-700 underline decoration-gray-300 underline-offset-2 hover:text-gray-950"
                      >
                        indexd
                      </a>
                    </p>
                  </div>
                )}
              </div>

            </Card>
          )}

          {step === 2 && (
            <Card className="space-y-5 p-6 text-center">
              <IconTile tone="accent" className="mx-auto">
                <IconShield size={18} />
              </IconTile>
              <div className="space-y-2">
                <h2 className="text-base font-semibold text-gray-950">Approve PrivRec on Sia Storage</h2>
                <p className="text-sm leading-relaxed text-gray-600">
                  Open the Sia Storage page and log in to PrivRec.
                  You'll be signed in here automatically once you're done.
                </p>
              </div>
              <Button size="lg" className="w-full" onClick={startApproval} disabled={loading}>
                Log in with Sia Storage
                <IconExternal size={14} />
              </Button>
              {loading && (
                <div role="status" className="flex items-center justify-center gap-3 rounded-xl bg-gray-50 py-2.5 text-gray-600">
                  <Spinner className="h-4 w-4" />
                  <p className="text-sm">Waiting for approval...</p>
                  <button
                    type="button"
                    onClick={() => cancelApprovalRef.current?.()}
                    className="rounded text-sm font-medium text-gray-700 underline underline-offset-2 hover:text-gray-950"
                  >
                    Cancel
                  </button>
                </div>
              )}
              <Button
                variant="ghost"
                className="w-full"
                onClick={() => { cancelApprovalRef.current?.(); setStep(1); setError('') }}
              >
                <IconArrowLeft size={14} />
                Go back
              </Button>
            </Card>
          )}

          {error && <Alert>{error}</Alert>}

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-gray-500 lg:hidden">
            <IconLock size={12} />
            No servers of ours. Your videos are end-to-end encrypted.
          </p>

        </div>
      </main>
    </div>
  )
}
