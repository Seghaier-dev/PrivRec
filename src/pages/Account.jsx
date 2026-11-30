import { useState, useEffect } from 'react'
import { getSdk, reconnect, loadIndexerUrl } from '../lib/sia'
import { formatBytes } from '../lib/recordings'
import AppHeader from '../components/AppHeader'
import { Alert, Badge, Button, Card, PageHeader, Skeleton, UsageBar } from '../components/ui'
import { IconCopy, IconCheck, IconRefresh } from '../components/icons'

function StatCard({ label, value, hint }) {
  return (
    <Card className="p-4 sm:p-5">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight text-gray-950">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </Card>
  )
}

function DetailRow({ label, children }) {
  return (
    <div className="flex flex-col gap-1 border-b border-gray-100 py-3.5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <dt className="shrink-0 text-sm text-gray-500">{label}</dt>
      <dd className="min-w-0 break-all text-sm font-medium text-gray-900 sm:text-right">{children}</dd>
    </div>
  )
}

export default function Account() {
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const [account, setAccount] = useState(null)
  const [copiedKey, setCopiedKey] = useState(false)

  function copyKey() {
    navigator.clipboard.writeText(account.accountKey).then(() => {
      setCopiedKey(true)
      setTimeout(() => setCopiedKey(false), 2000)
    })
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        await reconnect()
        const acct = await getSdk().account()
        if (cancelled) return
        setAccount(acct)
        setStatus('ready')
      } catch (e) {
        if (cancelled) return
        setError(e.message)
        setStatus('error')
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  // Percentage of the pinned-data quota in use, for the usage bar.
  const usedPct =
    account && account.maxPinnedData > 0
      ? Math.min(100, Math.round((account.pinnedData / account.maxPinnedData) * 100))
      : 0

  return (
    <div className="min-h-screen bg-gray-50 text-gray-950">
      <AppHeader />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <PageHeader title="Account" description="Your Sia storage account on this device.">
          {status === 'ready' && account && (
            <span className="self-start sm:self-auto">
              <Badge tone={account.ready ? 'success' : 'warning'} dot>
                {account.ready ? 'Ready' : 'Not ready'}
              </Badge>
            </span>
          )}
        </PageHeader>

        {status === 'loading' && (
          <div role="status" className="space-y-6">
            <span className="sr-only">Loading account info...</span>
            <Skeleton className="h-36 w-full rounded-2xl" />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-28 rounded-2xl" />)}
            </div>
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-3">
            <Alert>{error}</Alert>
            <Button variant="secondary" onClick={() => window.location.reload()}>
              <IconRefresh size={14} />
              Try again
            </Button>
          </div>
        )}

        {status === 'ready' && account && (
          <>
            {/* Storage usage */}
            <Card className="p-5 sm:p-6">
              <h2 className="text-sm font-medium text-gray-500">Storage used</h2>
              <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                <p className="tabular-nums">
                  <span className="text-3xl font-semibold tracking-tight">
                    {formatBytes(account.pinnedData)}
                  </span>
                  <span className="ml-2 text-sm text-gray-500">
                    of {formatBytes(account.maxPinnedData)}
                  </span>
                </p>
                <p className="text-sm font-medium tabular-nums text-gray-700">{usedPct}%</p>
              </div>
              <div className="mt-4">
                <UsageBar percent={usedPct} />
              </div>
            </Card>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <StatCard
                label="Stored"
                value={formatBytes(account.pinnedData)}
                hint="Pinned to your account"
              />
              <StatCard
                label="Remaining"
                value={formatBytes(account.remainingStorage)}
                hint="Left before the quota"
              />
              <StatCard
                label="Quota"
                value={formatBytes(account.maxPinnedData)}
                hint="Maximum pinned data"
              />
              <StatCard
                label="On-network"
                value={formatBytes(account.pinnedSize)}
                hint="With coding overhead"
              />
            </div>

            {/* Account details */}
            <Card>
              <h2 className="border-b border-gray-100 px-5 py-4 text-sm font-semibold sm:px-6">Details</h2>
              <dl className="px-5 sm:px-6">
                <DetailRow label="Account key">
                  <span className="inline-flex items-center gap-2">
                    <span className="font-mono text-xs">{account.accountKey}</span>
                    <button
                      type="button"
                      onClick={copyKey}
                      aria-label="Copy account key"
                      title="Copy account key"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-950"
                    >
                      {copiedKey ? <IconCheck size={13} /> : <IconCopy size={13} />}
                    </button>
                  </span>
                </DetailRow>
                <DetailRow label="Last used">
                  {account.lastUsed ? new Date(account.lastUsed).toLocaleString() : 'Never'}
                </DetailRow>
                <DetailRow label="Indexer">
                  <span className="font-mono text-xs">{loadIndexerUrl()}</span>
                </DetailRow>
                {account.app && (
                  <DetailRow label="Approved app">
                    {account.app.name}
                  </DetailRow>
                )}
              </dl>
            </Card>
          </>
        )}
      </main>
    </div>
  )
}
