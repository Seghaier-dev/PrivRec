import { useState, useEffect } from 'react'
import { SharedSdk } from '@siafoundation/sia-storage'
import { initSdk } from '../lib/sia'
import { parseShareUrl } from '../lib/shareLink'
import { friendlyPlayError, LEGACY_LINK_MESSAGE } from '../lib/playError'
import { parseRecordingMetadata } from '../lib/recordings'
import { Logo } from '../components/AppHeader'
import { Button, Spinner } from '../components/ui'
import { IconLock, IconAlert, IconRefresh } from '../components/icons'

// Public watch page. The link carries everything needed: the indexer and the
// recording id in the query, and the sharing key's seed in the fragment, which
// the browser never sends to a server. SharedSdk reads the recording with that
// seed alone, so viewers need no Sia account. Downloads are paid by the sender.

const STREAM_TYPES = [
  'video/webm;codecs="vp9,opus"',
  'video/webm;codecs="vp8,opus"',
  'video/webm',
]

function pickStreamMime() {
  if (!('MediaSource' in window)) return ''
  return STREAM_TYPES.find(t => MediaSource.isTypeSupported(t)) || ''
}

export default function Play() {
  const [status, setStatus] = useState('loading') // loading | downloading | ready | error
  // canRetry is false for links that can never work, such as a pre-v2 link.
  const [failure, setFailure] = useState({ message: '', canRetry: true })
  const [videoUrl, setVideoUrl] = useState('')
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    let cancelled = false
    let objectUrl = ''
    let reader = null

    function fail(message, canRetry = true) {
      if (cancelled) return
      setFailure({ message, canRetry })
      setStatus('error')
    }

    async function playViaMSE(sharedSdk, obj, mime) {
      const mediaSource = new MediaSource()
      objectUrl = URL.createObjectURL(mediaSource)

      if (!cancelled) { setVideoUrl(objectUrl); setStatus('ready') }

      await new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('MediaSource open timeout')), 10000)
        mediaSource.addEventListener('sourceopen', () => { clearTimeout(t); resolve() }, { once: true })
      })
      if (cancelled) return

      const sourceBuffer = mediaSource.addSourceBuffer(mime)

      // Append one chunk and wait for the buffer to finish before the next one.
      function appendChunk(chunk) {
        return new Promise((resolve, reject) => {
          sourceBuffer.addEventListener('updateend', resolve, { once: true })
          sourceBuffer.addEventListener('error', () => reject(new Error('appendBuffer failed')), { once: true })
          sourceBuffer.appendBuffer(chunk)
        })
      }

      reader = new Response(sharedSdk.download(obj)).body.getReader()

      while (true) {
        const { done, value } = await reader.read()
        if (cancelled) return
        if (done) break
        await appendChunk(value)
        if (cancelled) return
      }

      if (mediaSource.readyState === 'open') mediaSource.endOfStream()
    }

    async function playViaBlob(sharedSdk, obj, type) {
      // Fallback for browsers without MediaSource, or recordings it can't
      // stream: buffers the whole video first, so keep the spinner up.
      if (!cancelled) setStatus('downloading')
      const blob = await new Response(sharedSdk.download(obj)).blob()
      if (!cancelled) {
        objectUrl = URL.createObjectURL(type ? new Blob([blob], { type }) : blob)
        setVideoUrl(objectUrl)
        setStatus('ready')
      }
    }

    async function loadVideo() {
      const link = parseShareUrl(window.location.search, window.location.hash)
      if (link.kind === 'legacy') return fail(LEGACY_LINK_MESSAGE, false)
      if (link.kind !== 'share') return fail(link.reason, false)

      try {
        await initSdk()
        if (!cancelled) setStatus('downloading')

        const sharedSdk = await SharedSdk.connect(link.indexerUrl, link.seed)
        if (cancelled) return
        const obj = await sharedSdk.object(link.objectId)
        if (cancelled) return

        const recordedType = parseRecordingMetadata(obj.metadata()).mime
        const mime = pickStreamMime()
        if (mime) {
          try {
            await playViaMSE(sharedSdk, obj, mime)
            return
          } catch {
            // Streaming didn't work. Clean up and fall back to a plain blob.
            if (cancelled) return
            try { if (reader) await reader.cancel() } catch { /* already closed */ }
            reader = null
            if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = '' }
          }
        }

        await playViaBlob(sharedSdk, obj, typeof recordedType === 'string' ? recordedType : '')
      } catch (e) {
        fail(friendlyPlayError(e))
      }
    }

    loadVideo()

    return () => {
      cancelled = true
      try { if (reader) reader.cancel() } catch { /* already closed */ }
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [retryCount])

  // The watch page is a dark "theater" so the video is the focus.
  return (
    <div className="flex min-h-screen flex-col bg-gray-950 text-white">
      <header className="border-b border-white/10">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="/" aria-label="PrivRec home" className="rounded-lg"><Logo inverse /></a>
          <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-gray-300">
            <IconLock size={12} className="text-accent-300" />
            End-to-end encrypted
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-5 px-4 py-8 sm:px-6">
        <div className="flex aspect-video min-h-72 w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
          {status === 'ready' && videoUrl ? (
            <video
              src={videoUrl}
              controls
              autoPlay
              className="h-full w-full object-contain"
            />
          ) : status === 'error' ? (
            <div role="alert" className="max-w-sm space-y-4 px-6 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-500/10 text-red-400">
                <IconAlert size={20} />
              </span>
              <p className="text-sm leading-relaxed text-gray-200">{failure.message}</p>
              <div className="flex flex-col items-center gap-3">
                {failure.canRetry && (
                  <Button
                    variant="inverse"
                    onClick={() => {
                      setStatus('loading')
                      setVideoUrl('')
                      setRetryCount(c => c + 1)
                    }}
                  >
                    <IconRefresh size={14} />
                    Try again
                  </Button>
                )}
                <a href="/" className="rounded text-xs text-gray-400 underline underline-offset-2 hover:text-white">
                  Go to home page
                </a>
              </div>
            </div>
          ) : (
            <div role="status" className="space-y-3 text-center">
              <Spinner className="h-8 w-8 text-white" />
              <p className="text-sm font-medium text-gray-200">
                {status === 'downloading' ? 'Decrypting and loading video...' : 'Initializing...'}
              </p>
              {status === 'downloading' && (
                <p className="text-xs text-gray-400">This may take a moment for large files</p>
              )}
            </div>
          )}
        </div>

        {status === 'ready' && (
          <p className="text-center text-sm text-gray-400">
            This video is end-to-end encrypted. Only people with this link can watch it.
          </p>
        )}
      </main>
    </div>
  )
}
