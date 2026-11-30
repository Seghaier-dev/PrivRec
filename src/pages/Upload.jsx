import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { getSdk, reconnect, createShareForRecording, saveShareInMetadata } from '../lib/sia'
import { PinnedObject, encodedSize } from '@siafoundation/sia-storage'
import { buildPlayUrl } from '../lib/shareLink'
import { formatBytes } from '../lib/recordings'
import AppHeader from '../components/AppHeader'
import { Alert, Button, Card, ExpiryPicker, IconTile, Spinner } from '../components/ui'
import {
  IconCopy,
  IconCheck,
  IconExternal,
  IconLink,
  IconLock,
  IconVideo,
  IconUpload,
  IconArrowLeft,
} from '../components/icons'

const STEP_LABELS = ['Record', 'Upload', 'Share']

// Where the user is in the record → upload → share flow.
function Steps({ current }) {
  return (
    <ol aria-label="Progress" className="flex items-center justify-center gap-2 sm:gap-3">
      {STEP_LABELS.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={label} aria-current={active ? 'step' : undefined} className="flex items-center gap-2 sm:gap-3">
            {i > 0 && <span className={`h-px w-6 sm:w-12 ${i <= current ? 'bg-accent-600' : 'bg-gray-300'}`} />}
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                done
                  ? 'bg-accent-600 text-white'
                  : active
                    ? 'border-2 border-accent-600 bg-white text-accent-700'
                    : 'border border-gray-300 bg-white text-gray-500'
              }`}
            >
              {done ? <IconCheck size={12} /> : i + 1}
            </span>
            <span className={`text-sm font-medium ${done || active ? 'text-gray-900' : 'text-gray-500'}`}>
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

// How each recording is split for storage. Sia stores fixed 4 MiB pieces, and
// one "slab" holds dataShards pieces of data plus parityShards spare pieces.
//
// The default (any 10 of 30 pieces rebuild the data) is the most durable, but a
// slab is 40 MiB of data, so even a tiny recording sends 120 MiB as 30 pieces
// uploaded side by side. The SDK gives each piece 90 seconds, so on a slow
// upload (about 1.5 Mbit/s measured) every piece times out and nothing finishes.
//
// Short recordings therefore use 1 data piece + 2 spares: the same 3x overhead,
// but rounded up to 4 MiB instead of 40, and only 3 pieces in flight. The cost
// is durability: the recording lives on 3 hosts and survives 2 going offline,
// rather than 20 of 30.
const SMALL_RECORDING_BYTES = 40 * 1024 * 1024
const DURABLE_SHARDS = { dataShards: 10, parityShards: 20 }
const SMALL_SHARDS = { dataShards: 1, parityShards: 2 }

function shardsFor(size) {
  return size <= SMALL_RECORDING_BYTES ? SMALL_SHARDS : DURABLE_SHARDS
}

// How long a stage may go quiet before we explain what might be wrong.
const SLOW_CONNECT_SECONDS = 20
const SLOW_FIRST_PIECE_SECONDS = 90

function formatDuration(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

// Live view of a running upload. Mounted only while uploading, so its clock
// starts when the upload does.
function UploadStatus({ stage, label, percent, sentBytes, totalBytes }) {
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const start = Date.now()
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000)
    return () => clearInterval(id)
  }, [])

  let hint = ''
  if (stage === 'connecting' && seconds >= SLOW_CONNECT_SECONDS) {
    hint = 'The indexer is slow to respond. Check your internet connection and the indexer URL in Settings.'
  } else if (stage === 'sending' && sentBytes === 0 && seconds >= SLOW_FIRST_PIECE_SECONDS) {
    hint = 'No piece has finished yet. This usually means the upload speed is too slow; a VPN or firewall blocking UDP traffic can also cause it.'
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2.5 text-sm font-medium text-gray-800">
        <Spinner className="h-4 w-4 text-accent-600" />
        <span aria-live="polite" className="min-w-0 flex-1">{label}</span>
        <span className="tabular-nums text-gray-500">{formatDuration(seconds)}</span>
      </div>
      <div
        role="progressbar"
        aria-label="Upload progress"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-gray-100"
      >
        <div
          className="h-full rounded-full bg-accent-600 transition-all duration-300"
          style={{ width: percent + '%' }}
        />
      </div>
      {stage === 'sending' && (
        <p className="text-xs tabular-nums text-gray-600">
          {formatBytes(sentBytes)} of {formatBytes(totalBytes)} sent to storage hosts
        </p>
      )}
      {hint && <Alert tone="warning">{hint}</Alert>}
      <p className="text-xs text-gray-500">Keep this tab open until the upload finishes.</p>
    </div>
  )
}

function Detail({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <dt className="text-gray-500">{label}</dt>
      <dd className="text-right font-medium text-gray-900">{children}</dd>
    </div>
  )
}

const EXPIRY_OPTIONS = [
  { label: '1 hour',   ms: 60 * 60 * 1000 },
  { label: '24 hours', ms: 24 * 60 * 60 * 1000 },
  { label: '7 days',   ms: 7 * 24 * 60 * 60 * 1000 },
  { label: '30 days',  ms: 30 * 24 * 60 * 60 * 1000 },
  // A sharing key can have no expiry at all.
  { label: 'Never',    ms: null },
]

export default function Upload() {
  const navigate = useNavigate()
  const location = useLocation()
  const blob = location.state?.blob

  const [expiry, setExpiry] = useState(EXPIRY_OPTIONS[2]) // default 7 days
  const [uploading, setUploading] = useState(false)
  const [stage, setStage] = useState('connecting') // connecting | sending | saving
  const [progress, setProgress] = useState('')
  const [uploadPct, setUploadPct] = useState(0)
  const [sentBytes, setSentBytes] = useState(0)
  const [shareUrl, setShareUrl] = useState('')
  const [expiresAt, setExpiresAt] = useState(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const copyTimeoutRef = useRef(null)

  useEffect(() => {
    if (!blob) navigate('/record')
  }, [blob, navigate])

  // Start connecting while the user picks an expiry, so the upload doesn't have
  // to wait for it. reconnect() shares one in-flight attempt; a failure here is
  // reported when the upload calls it again.
  useEffect(() => {
    reconnect().catch(() => {})
  }, [])

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current)
    }
  }, [])

  useEffect(() => {
    if (!uploading) return
    function handleBeforeUnload(e) {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [uploading])

  async function handleUpload() {
    if (!blob) return
    setError('')
    setUploading(true)

    try {
      setStage('connecting')
      setProgress('Connecting to Sia...')
      await reconnect()

      const sdk = getSdk()

      const shards = shardsFor(blob.size)
      const total = encodedSize(blob.size, shards.dataShards, shards.parityShards)
      let uploaded = 0
      setUploadPct(0)
      setSentBytes(0)
      // Progress is only reported once a whole piece has reached a host, which
      // can take a while. Say what is happening until then.
      setStage('sending')
      setProgress('Encrypting and uploading the first pieces...')

      const obj = await sdk.upload(new PinnedObject(), blob.stream(), {
        dataShards: shards.dataShards,
        parityShards: shards.parityShards,
        onShardUploaded: (p) => {
          uploaded += p.shardSize
          const pct = Math.min(99, Math.round((uploaded / total) * 100))
          setProgress(`Uploading... ${pct}%`)
          setUploadPct(pct)
          setSentBytes(Math.min(uploaded, total))
        },
      })

      setStage('saving')
      setProgress('Pinning to Sia network...')
      const meta = {
        name: `Recording ${new Date().toLocaleString()}`,
        date: new Date().toISOString(),
        mime: blob.type || 'video/webm',
        size: blob.size,
        expiryLabel: expiry.label,
        expiryMs: expiry.ms,
      }
      obj.updateMetadata(new TextEncoder().encode(JSON.stringify(meta)))
      await sdk.pinObject(obj)

      // updateMetadata() above only mutates the local object. Push it to the
      // indexer so the history dashboard can read the name/expiry back later.
      await sdk.updateObjectMetadata(obj)

      // One sharing key per recording. The recipient needs only its seed, no
      // Sia account. The seed is then kept in the encrypted metadata so the
      // library can rebuild this link later.
      setProgress('Creating share link...')
      const expires = expiry.ms === null ? null : new Date(Date.now() + expiry.ms)
      const share = await createShareForRecording(obj, expires)
      await saveShareInMetadata(obj, meta, { seed: share.seed, expiresAt: expires })

      setShareUrl(buildPlayUrl({ indexerUrl: share.indexerUrl, objectId: obj.id(), seed: share.seed }))
      setExpiresAt(expires)
    } catch (e) {
      setError(e.message)
    } finally {
      setUploading(false)
      setProgress('')
      setUploadPct(0)
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy to clipboard. Please copy the link manually.')
    }
  }

  if (!blob) return null

  const size = `${(blob.size / (1024 * 1024)).toFixed(1)} MB`
  const plannedShards = shardsFor(blob.size)
  const totalBytes = encodedSize(blob.size, plannedShards.dataShards, plannedShards.parityShards)

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-950">
      <AppHeader />

      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Steps current={shareUrl ? 2 : 1} />

        {!shareUrl ? (
          <div className="mt-8 space-y-5">
            <div className="text-center">
              <h1 className="text-2xl font-semibold tracking-tight">Upload & share</h1>
              <p className="mt-1.5 text-sm text-gray-600">
                Your recording will be encrypted in your browser and uploaded to
                the Sia network.
              </p>
            </div>

            <Card className="divide-y divide-gray-100">
              <div className="flex items-center gap-4 p-5">
                <IconTile tone="dark">
                  <IconVideo size={18} />
                </IconTile>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Your recording</p>
                  <p className="text-sm tabular-nums text-gray-500">{size}</p>
                </div>
              </div>

              <div className="p-5">
                <ExpiryPicker
                  name="expiry"
                  legend="Link expires after"
                  options={EXPIRY_OPTIONS}
                  value={expiry}
                  onChange={setExpiry}
                  disabled={uploading}
                />
              </div>

              <div className="p-5">
                {uploading ? (
                  <UploadStatus
                    stage={stage}
                    label={progress || 'Uploading...'}
                    percent={uploadPct}
                    sentBytes={sentBytes}
                    totalBytes={totalBytes}
                  />
                ) : (
                  <div className="space-y-3">
                    <Button size="lg" className="w-full" onClick={handleUpload}>
                      <IconUpload size={16} />
                      Encrypt & upload
                    </Button>
                    <p className="text-center text-xs leading-relaxed text-gray-500">
                      About {formatBytes(totalBytes)} will be sent. Sia spreads redundant
                      pieces across many hosts, so this takes longer than the file size
                      suggests.
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {error && <Alert>{error}</Alert>}

            <Button variant="ghost" className="w-full" onClick={() => navigate('/record')} disabled={uploading}>
              <IconArrowLeft size={14} />
              Back to recorder
            </Button>
          </div>
        ) : (
          <div className="mt-8 space-y-5">
            <div className="text-center">
              <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent-100 text-accent-600 ring-8 ring-accent-50">
                <IconCheck size={24} />
              </span>
              <h1 className="text-2xl font-semibold tracking-tight">Your link is ready</h1>
              <p className="mt-1.5 text-sm text-gray-600">Send it to anyone you want to watch this recording.</p>
            </div>

            <Card className="space-y-3 p-5">
              <div className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3">
                <IconLink size={14} className="mt-0.5 shrink-0 text-gray-400" />
                <p className="max-h-24 overflow-y-auto break-all font-mono text-xs leading-relaxed text-gray-700">
                  {shareUrl}
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="lg" className="flex-1" onClick={copyLink}>
                  {copied ? <IconCheck size={15} /> : <IconCopy size={15} />}
                  {copied ? 'Copied' : 'Copy link'}
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  className="flex-1"
                  onClick={() => window.open(shareUrl, '_blank', 'noopener,noreferrer')}
                >
                  <IconExternal size={15} />
                  Watch
                </Button>
              </div>
            </Card>

            {error && <Alert>{error}</Alert>}

            {/* Link details: exact expiry date + recording size */}
            <Card>
              <dl className="divide-y divide-gray-100 px-5">
                <Detail label="Link expires">
                  {expiry.label === 'Never'
                    ? 'Never'
                    : expiresAt?.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                </Detail>
                {expiry.label !== 'Never' && <Detail label="Valid for">{expiry.label}</Detail>}
                <Detail label="Size">{size}</Detail>
              </dl>
            </Card>

            <p className="flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-gray-500">
              <IconLock size={13} className="mt-0.5 shrink-0" />
              <span>
                End-to-end encrypted. The key travels in the link itself, never
                through a server. Viewers don't need an account.
              </span>
            </p>

            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => navigate('/record')}>
                Record another
              </Button>
              <Button variant="secondary" className="flex-1" onClick={() => navigate('/history')}>
                My recordings
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
