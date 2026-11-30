import { useState } from 'react'
import { loadIndexerUrl, saveIndexerUrl, hardReset } from '../lib/sia'
import { validateIndexerUrl } from '../lib/indexer'
import AppHeader from '../components/AppHeader'
import { Alert, Badge, Button, Card, PageHeader } from '../components/ui'
import { buttonClass, inputClass } from '../components/styles'
import { IconExternal } from '../components/icons'

const DEFAULT_INDEXER = 'https://sia.storage'

export default function Settings() {
  const currentIndexer = loadIndexerUrl()
  const [indexerUrl, setIndexerUrl] = useState(currentIndexer)
  const [error, setError] = useState('')
  // Changing the indexer disconnects the account, so we ask twice:
  // idle -> confirm (button turns into an "are you sure?") -> done.
  const [confirming, setConfirming] = useState(false)

  const changed = indexerUrl.trim() !== currentIndexer

  function handleSave() {
    setError('')
    const trimmed = indexerUrl.trim()
    const validationError = validateIndexerUrl(trimmed)
    if (validationError) {
      setError(validationError)
      setConfirming(false)
      return
    }
    if (!confirming) {
      setConfirming(true)
      return
    }
    // The App Key is registered with one specific indexer, so switching means
    // starting over: wipe the key, then store the new URL (hardReset clears
    // the stored indexer too, so the order matters).
    hardReset()
    saveIndexerUrl(trimmed)
    window.location.href = '/'
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-950">
      <AppHeader />

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <PageHeader title="Settings" description="Configure how PrivRec connects to the Sia network." />

        {/* Indexer configuration */}
        <section className="grid gap-4 border-t border-gray-200 pt-8 lg:grid-cols-[2fr_3fr] lg:gap-10">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-base font-semibold">Indexer</h2>
              <Badge tone={currentIndexer === DEFAULT_INDEXER ? 'neutral' : 'accent'}>
                {currentIndexer === DEFAULT_INDEXER ? 'Default' : 'Custom'}
              </Badge>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              The indexer is the Sia service that coordinates your uploads and
              share links. The default is the public{' '}
              <span className="font-mono text-xs">{DEFAULT_INDEXER}</span>, but
              you can point PrivRec at your own{' '}
              <a
                href="https://github.com/SiaFoundation/indexd"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-gray-800 underline decoration-gray-300 underline-offset-2 hover:text-gray-950"
              >
                indexd
              </a>{' '}
              instance instead.
            </p>
          </div>

          <Card className="self-start overflow-hidden">
            <div className="space-y-4 p-5 sm:p-6">
              <div className="space-y-2">
                <label htmlFor="indexer-url" className="block text-sm font-medium text-gray-900">
                  Indexer URL
                </label>
                <input
                  id="indexer-url"
                  type="url"
                  value={indexerUrl}
                  onChange={e => {
                    setIndexerUrl(e.target.value)
                    setConfirming(false)
                    setError('')
                  }}
                  placeholder={DEFAULT_INDEXER}
                  aria-describedby="indexer-hint"
                  className={inputClass}
                />
                <p id="indexer-hint" className="text-xs text-gray-500">
                  HTTPS required (plain HTTP is allowed for localhost only).
                </p>
              </div>

              {changed && (
                <Alert tone="warning">
                  Changing the indexer disconnects this device. Your App Key is
                  tied to the indexer that issued it, so you'll need your 12-word
                  recovery phrase to reconnect, and recordings stored through a
                  different indexer won't appear here.
                </Alert>
              )}

              {error && <Alert>{error}</Alert>}
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-gray-100 bg-gray-50 px-5 py-3.5 sm:px-6">
              {changed && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setIndexerUrl(currentIndexer)
                    setConfirming(false)
                    setError('')
                  }}
                >
                  Cancel
                </Button>
              )}
              <Button variant={confirming ? 'danger' : 'primary'} onClick={handleSave} disabled={!changed}>
                {confirming ? 'Confirm: disconnect & switch indexer' : 'Change indexer'}
              </Button>
            </div>
          </Card>
        </section>

        {/* Self-hosting pointer */}
        <section className="grid gap-4 border-t border-gray-200 pt-8 lg:grid-cols-[2fr_3fr] lg:gap-10">
          <div>
            <h2 className="text-base font-semibold">Self-hosting</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              Run PrivRec on your own infrastructure.
            </p>
          </div>
          <Card className="flex flex-col items-start gap-4 p-5 sm:p-6">
            <p className="text-sm leading-relaxed text-gray-600">
              PrivRec is a static web app with no backend, so you can host it
              yourself on any static file host and pair it with your own
              indexer for a fully independent setup.
            </p>
            <a
              href="https://github.com/Seghaier-dev/PrivRec/blob/main/docs/self-hosting.md"
              target="_blank"
              rel="noreferrer"
              className={buttonClass({ variant: 'secondary' })}
            >
              Read the self-hosting guide
              <IconExternal size={13} />
            </a>
          </Card>
        </section>
      </main>
    </div>
  )
}
