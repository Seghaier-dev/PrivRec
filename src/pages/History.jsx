import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getSdk,
  reconnect,
  loadIndexerUrl,
  createShareForRecording,
  saveShareInMetadata,
  revokeShareForRecording,
} from '../lib/sia'
import { listRecordings, formatBytes } from '../lib/recordings'
import { buildPlayUrl } from '../lib/shareLink'
import AppHeader from '../components/AppHeader'
import {
  Alert,
  Badge,
  Button,
  Card,
  ExpiryPicker,
  IconTile,
  PageHeader,
  Skeleton,
  UsageBar,
} from '../components/ui'
import {
  IconVideo,
  IconCopy,
  IconCheck,
  IconExternal,
  IconTrash,
  IconLink,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconChevronDown,
  IconAlert,
} from '../components/icons'

const EXPIRY_OPTIONS = [
  { label: '1 hour',   ms: 60 * 60 * 1000 },
  { label: '24 hours', ms: 24 * 60 * 60 * 1000 },
  { label: '7 days',   ms: 7 * 24 * 60 * 60 * 1000 },
  { label: '30 days',  ms: 30 * 24 * 60 * 60 * 1000 },
  { label: 'Never',    ms: null },
]

const SORTS = {
  newest: { label: 'Newest first', compare: (a, b) => b.date - a.date },
  oldest: { label: 'Oldest first', compare: (a, b) => a.date - b.date },
  largest: { label: 'Largest first', compare: (a, b) => b.size - a.size },
  name: { label: 'Name A to Z', compare: (a, b) => a.name.localeCompare(b.name) },
}

// Column layout shared by the list's header and its rows (tablet and up).
const COLUMNS = 'md:grid md:grid-cols-[minmax(0,1fr)_11rem_5rem_8.5rem] md:items-center md:gap-4'

function formatDate(date) {
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function isExpired(share) {
  return share.expiresAt !== null && share.expiresAt <= new Date()
}

// One recording row: name/date/size plus the share and delete flows.
//
// Each recording has its own sharing key (v2). Its seed is kept in the
// recording's encrypted metadata, so an existing link is rebuilt from it rather
// than re-created. A new key is made only for recordings uploaded before v2, or
// when the old key has expired.
function RecordingRow({ rec, onDelete }) {
  const [expanded, setExpanded] = useState(false)
  const [expiry, setExpiry] = useState(EXPIRY_OPTIONS[2])
  const [meta, setMeta] = useState(rec.meta)
  const [share, setShare] = useState(rec.share)
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const copyTimeoutRef = useRef(null)

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current)
    }
  }, [])

  const activeShare = share.seed && !isExpired(share) ? share : null
  const linkUrl = activeShare
    ? buildPlayUrl({ indexerUrl: loadIndexerUrl(), objectId: rec.id, seed: activeShare.seed })
    : ''

  async function createLink() {
    setError('')
    setCreating(true)
    try {
      const expires = expiry.ms === null ? null : new Date(Date.now() + expiry.ms)
      const created = await createShareForRecording(rec.object, expires)
      const next = await saveShareInMetadata(rec.object, meta, { seed: created.seed, expiresAt: expires })
      setMeta(next)
      setShare({ seed: created.seed, expiresAt: expires })
      setCopied(false)
    } catch (e) {
      setError(e.message)
    } finally {
      setCreating(false)
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(linkUrl)
      setCopied(true)
      copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy to clipboard. Please copy the link manually.')
    }
  }

  async function handleDelete() {
    setError('')
    setDeleting(true)
    try {
      // Revoke the sharing key first, so the key doesn't outlive the recording.
      // An expired key has already been removed by the indexer, so "not found"
      // is fine; any other failure stops the delete so it can be retried.
      if (share.seed) {
        try {
          await revokeShareForRecording(share.seed)
        } catch (e) {
          if (!/sharing key not found/i.test(String(e?.message ?? e))) throw e
        }
      }
      await getSdk().deleteObject(rec.id)
      onDelete(rec.id)
    } catch (e) {
      setError(e.message)
      setDeleting(false)
      setConfirmingDelete(false)
    }
  }

  return (
    <li className={`px-4 py-4 transition-colors sm:px-6 ${expanded ? 'bg-gray-50' : 'hover:bg-gray-50'}`}>
      <div className={`flex flex-wrap items-center justify-between gap-3 ${COLUMNS}`}>
        <div className="flex w-full min-w-0 items-center gap-4">
          <span className="flex h-11 w-16 shrink-0 items-center justify-center rounded-lg bg-gray-950 text-accent-300">
            <IconVideo size={18} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-950" title={rec.name}>
              {rec.name}
            </p>
            <p className="mt-0.5 text-xs text-gray-500 md:hidden">
              {formatDate(rec.date)} · {formatBytes(rec.size)}
            </p>
          </div>
        </div>
        <p className="hidden text-sm tabular-nums text-gray-600 md:block">{formatDate(rec.date)}</p>
        <p className="hidden text-right text-sm tabular-nums text-gray-600 md:block">
          {formatBytes(rec.size)}
        </p>
        <div className="ml-auto flex items-center justify-end gap-2">
          <Button
            variant={expanded ? 'ghost' : 'secondary'}
            size="sm"
            aria-expanded={expanded}
            onClick={() => { setExpanded(e => !e); setConfirmingDelete(false) }}
          >
            {!expanded && <IconLink size={13} />}
            {expanded ? 'Close' : 'Share'}
          </Button>
          <button
            type="button"
            onClick={() => { setConfirmingDelete(true); setExpanded(false) }}
            aria-label={`Delete ${rec.name}`}
            title="Delete recording"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <IconTrash size={15} />
          </button>
        </div>
      </div>

      {confirmingDelete && (
        <div className="mt-3 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-800">
            <span className="font-semibold">Delete this recording?</span> This cannot be undone.
          </p>
          <div className="flex shrink-0 justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setConfirmingDelete(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="danger" size="sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      )}

      {expanded && (
        <div className="mt-4 space-y-4 rounded-xl border border-gray-200 bg-white p-4">
          {!activeShare && (
            <>
              {share.seed && (
                <p className="text-sm text-gray-600">This recording's link has expired. Create a new one.</p>
              )}
              <ExpiryPicker
                name={`expiry-${rec.id}`}
                legend="Link expires after"
                options={EXPIRY_OPTIONS}
                value={expiry}
                onChange={setExpiry}
                disabled={creating}
              />
              <Button variant="brand" className="w-full" onClick={createLink} disabled={creating}>
                <IconLink size={14} />
                {creating ? 'Creating link...' : 'Create share link'}
              </Button>
            </>
          )}
          {activeShare && (
            <div className="space-y-3 rounded-xl border border-accent-100 bg-accent-50 p-3">
              <p role="status" className="text-xs font-semibold text-accent-700">
                {activeShare.expiresAt ? `Expires ${formatDate(activeShare.expiresAt)}` : 'Never expires'}
              </p>
              <p className="max-h-24 overflow-y-auto break-all rounded-lg bg-white p-2.5 font-mono text-xs leading-relaxed text-gray-700">
                {linkUrl}
              </p>
              <div className="flex gap-2">
                <Button variant="brand" size="sm" className="flex-1" onClick={copyLink}>
                  {copied ? <IconCheck size={13} /> : <IconCopy size={13} />}
                  {copied ? 'Copied' : 'Copy link'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => window.open(linkUrl, '_blank', 'noopener,noreferrer')}
                >
                  <IconExternal size={13} />
                  Watch
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && <Alert className="mt-3">{error}</Alert>}
    </li>
  )
}

function StatTile({ label, value, hint }) {
  return (
    <Card className="flex flex-col justify-center p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-gray-950">{value}</p>
      {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </Card>
  )
}

// The headline figure: how much of the storage quota is in use.
function StorageCard({ account }) {
  const hasQuota = account.maxPinnedData > 0
  const percent = hasQuota
    ? Math.min(100, Math.round((account.pinnedData / account.maxPinnedData) * 100))
    : 0

  return (
    <Card className="flex flex-col justify-between gap-6 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm text-gray-500">Storage used</h2>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
            <span className="text-5xl font-semibold tracking-tight text-gray-950">
              {formatBytes(account.pinnedData)}
            </span>
            {hasQuota && (
              <span className="text-base text-gray-500">of {formatBytes(account.maxPinnedData)}</span>
            )}
          </p>
        </div>
        {percent >= 70 && (
          <Badge tone={percent >= 90 ? 'danger' : 'warning'}>
            <IconAlert size={12} />
            {percent >= 90 ? 'Almost full' : 'Filling up'}
          </Badge>
        )}
      </div>
      {hasQuota && (
        <div>
          <UsageBar percent={percent} />
          <div className="mt-2.5 flex justify-between gap-4 text-sm text-gray-600">
            <span>{percent}% used</span>
            <span>{formatBytes(account.remainingStorage)} remaining</span>
          </div>
        </div>
      )}
    </Card>
  )
}

function Overview({ account, recordings }) {
  const totalSize = recordings.reduce((sum, r) => sum + r.size, 0)
  // listRecordings() returns newest first.
  const latest = recordings[0]?.date

  return (
    <section aria-label="Overview" className="space-y-3">
      <div className={`grid gap-4 ${account ? 'lg:grid-cols-[2fr_1fr]' : ''}`}>
        {account && <StorageCard account={account} />}
        <div className={`grid grid-cols-2 gap-4 ${account ? 'lg:grid-cols-1' : ''}`}>
          <StatTile
            label="Recordings"
            value={recordings.length}
            hint={`${formatBytes(totalSize)} of video`}
          />
          <StatTile
            label="Latest recording"
            value={latest ? latest.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : 'None'}
            hint={latest ? latest.toLocaleDateString(undefined, { year: 'numeric' }) : 'Nothing uploaded yet'}
          />
        </div>
      </div>
      {!account && (
        <p className="text-sm text-gray-500">Storage figures are unavailable right now.</p>
      )}
    </section>
  )
}

function RecordingList({ recordings, onDelete }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')

  const needle = query.trim().toLowerCase()
  const visible = recordings
    .filter(r => r.name.toLowerCase().includes(needle))
    .sort(SORTS[sort].compare)

  return (
    <section aria-labelledby="recordings-title">
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-baseline gap-2.5">
            <h2 id="recordings-title" className="text-base font-semibold text-gray-950">
              All recordings
            </h2>
            <span role="status" className="text-sm text-gray-500">
              {needle ? `${visible.length} of ${recordings.length}` : recordings.length}
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="flex h-10 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 transition focus-within:border-accent-500 focus-within:ring-4 focus-within:ring-accent-100 sm:w-64">
              <IconSearch size={15} className="shrink-0 text-gray-400" />
              <span className="sr-only">Search recordings by name</span>
              <input
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search by name"
                className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none"
              />
            </label>
            <label className="relative flex h-10 items-center rounded-lg border border-gray-200 bg-white transition focus-within:border-accent-500 focus-within:ring-4 focus-within:ring-accent-100">
              <span className="sr-only">Sort recordings</span>
              <select
                value={sort}
                onChange={e => setSort(e.target.value)}
                className="h-full w-full appearance-none bg-transparent pl-3 pr-9 text-sm font-medium text-gray-700 focus:outline-none"
              >
                {Object.entries(SORTS).map(([id, { label }]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </select>
              <IconChevronDown size={14} className="pointer-events-none absolute right-3 text-gray-500" />
            </label>
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
            <p className="break-all text-sm text-gray-600">No recordings match “{query.trim()}”.</p>
            <Button variant="secondary" size="sm" onClick={() => setQuery('')}>
              Clear search
            </Button>
          </div>
        ) : (
          <>
            <div
              aria-hidden="true"
              className={`hidden border-b border-gray-200 bg-gray-50 px-6 py-2.5 text-xs font-medium text-gray-500 ${COLUMNS}`}
            >
              <span>Name</span>
              <span>Recorded</span>
              <span className="text-right">Size</span>
              <span className="text-right">Actions</span>
            </div>
            <ul className="divide-y divide-gray-100">
              {visible.map(rec => (
                <RecordingRow key={rec.id} rec={rec} onDelete={onDelete} />
              ))}
            </ul>
          </>
        )}
      </Card>
    </section>
  )
}

export default function History() {
  const navigate = useNavigate()
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [error, setError] = useState('')
  const [recordings, setRecordings] = useState([])
  const [account, setAccount] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        await reconnect()
        const sdk = getSdk()
        // Stats and history are independent — fetch them together.
        const [acct, recs] = await Promise.all([
          sdk.account().catch(() => null), // stats are nice-to-have, not fatal
          listRecordings(sdk),
        ])
        if (cancelled) return
        setAccount(acct)
        setRecordings(recs)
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

  function handleDeleted(id) {
    setRecordings(prev => prev.filter(r => r.id !== id))
    // Deleting frees pinned storage; refresh the stats quietly.
    getSdk().account().then(setAccount).catch(() => {})
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-950">
      <AppHeader />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <PageHeader title="Library" description="Your storage and encrypted recordings at a glance.">
          <Button variant="brand" className="self-start sm:self-auto" onClick={() => navigate('/record')}>
            <IconPlus size={15} />
            New recording
          </Button>
        </PageHeader>

        {status === 'loading' && (
          <div role="status" className="space-y-6">
            <span className="sr-only">Loading your recordings...</span>
            <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
              <Skeleton className="h-48 rounded-2xl" />
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-1">
                <Skeleton className="h-[5.5rem] rounded-2xl lg:h-auto" />
                <Skeleton className="h-[5.5rem] rounded-2xl lg:h-auto" />
              </div>
            </div>
            <Skeleton className="h-72 w-full rounded-2xl" />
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

        {status === 'ready' && (
          <>
            <Overview account={account} recordings={recordings} />

            {recordings.length === 0 ? (
              <div className="flex flex-col items-center gap-5 rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
                <IconTile tone="accent" className="h-14 w-14">
                  <IconVideo size={24} />
                </IconTile>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-gray-950">No recordings yet</h2>
                  <p className="text-sm text-gray-600">Your uploads will show up here.</p>
                </div>
                <Button variant="brand" onClick={() => navigate('/record')}>
                  Make your first recording
                </Button>
              </div>
            ) : (
              <RecordingList recordings={recordings} onDelete={handleDeleted} />
            )}
          </>
        )}
      </main>
    </div>
  )
}
