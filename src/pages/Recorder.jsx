import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRecorder } from '../hooks/useRecorder'
import AppHeader from '../components/AppHeader'
import { Alert, Badge, Button, Card, PageHeader } from '../components/ui'
import {
  IconCamera,
  IconMonitor,
  IconPip,
  IconMic,
  IconChevronDown,
  IconLock,
  IconVideo,
  IconLink,
  IconRefresh,
  IconUpload,
} from '../components/icons'

const MODES = [
  { id: 'camera', label: 'Camera', short: 'Camera', Icon: IconCamera },
  { id: 'screen', label: 'Screen', short: 'Screen', Icon: IconMonitor },
  { id: 'pip', label: 'Screen + Camera', short: 'Both', Icon: IconPip },
]

const TRUST_POINTS = [
  { Icon: IconLock, text: 'Encrypted locally before upload' },
  { Icon: IconVideo, text: 'Stored on the Sia network' },
  { Icon: IconLink, text: 'Share links that expire' },
]

function DeviceSelect({ label, Icon, value, onChange, options, fallback }) {
  return (
    <label className="flex h-11 min-w-0 shrink-0 items-center sm:shrink sm:flex-1 gap-2.5 rounded-lg border border-gray-200 bg-white px-3 transition focus-within:border-accent-500 focus-within:ring-4 focus-within:ring-accent-100 hover:border-gray-300 sm:max-w-60">
      <Icon size={16} className="shrink-0 text-gray-400" />
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={onChange}
        className="min-w-0 flex-1 appearance-none truncate bg-transparent text-sm text-gray-800 focus:outline-none"
      >
        {options.length === 0 && <option>{fallback}</option>}
        {options.map(d => (
          <option key={d.deviceId} value={d.deviceId}>
            {d.label || fallback}
          </option>
        ))}
      </select>
      <IconChevronDown size={14} className="shrink-0 text-gray-400" />
    </label>
  )
}

export default function Recorder() {
  const navigate = useNavigate()
  const videoRef = useRef(null)
  const previewVideoRef = useRef(null)
  const previewStreamRef = useRef(null)
  const [blobUrl, setBlobUrl] = useState(null)
  const [previewOn, setPreviewOn] = useState(false)
  const [mode, setMode] = useState('camera')

  const {
    recording,
    formattedTime,
    blob,
    error,
    startCamera,
    startScreen,
    startPip,
    stopRecording,
    reset,
    streamRef,
    devices,
    selectedCamera,
    selectedMic,
    setSelectedCamera,
    setSelectedMic,
    refreshDevices,
  } = useRecorder()

  // Make a preview URL for the finished recording, and clean it up after.
  // (createObjectURL is a real side effect, so doing this in an effect is fine.)
  useEffect(() => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBlobUrl(url)
    return () => {
      URL.revokeObjectURL(url)
      setBlobUrl(null)
    }
  }, [blob])

  // Show the live stream in the preview while recording.
  useEffect(() => {
    if (recording && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [recording, streamRef])

  // Live camera preview while idle in camera mode, so you can frame the shot
  // before hitting record. Screen/PiP modes can't preview: the browser only
  // reveals the chosen screen once getDisplayMedia runs at record time.
  useEffect(() => {
    if (mode !== 'camera' || recording || blob) return
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({
        video: selectedCamera ? { deviceId: { exact: selectedCamera } } : true,
      })
      .then(stream => {
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop())
          return
        }
        previewStreamRef.current = stream
        setPreviewOn(true)
        // Device labels only appear after a permission grant — refresh the
        // selector lists now that we have one.
        refreshDevices()
      })
      .catch(() => {
        // No preview (permission denied / no camera). "Start recording" will
        // surface a friendly error if the user goes ahead anyway.
      })
    return () => {
      cancelled = true
      if (previewStreamRef.current) {
        previewStreamRef.current.getTracks().forEach(t => t.stop())
        previewStreamRef.current = null
      }
      setPreviewOn(false)
    }
    // refreshDevices is recreated each render but only re-enumerates devices;
    // including it would restart the camera preview on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, recording, blob, selectedCamera])

  // Attach the preview stream once its <video> is mounted.
  useEffect(() => {
    if (previewOn && previewVideoRef.current && previewStreamRef.current) {
      previewVideoRef.current.srcObject = previewStreamRef.current
    }
  }, [previewOn])

  // Release the preview camera before recording grabs it — some cameras can't
  // be opened twice at once.
  function handleStart() {
    if (previewStreamRef.current) {
      previewStreamRef.current.getTracks().forEach(t => t.stop())
      previewStreamRef.current = null
      setPreviewOn(false)
    }
    if (mode === 'camera') startCamera()
    else if (mode === 'screen') startScreen()
    else startPip()
  }

  const activeMode = MODES.find(m => m.id === mode)
  const showDevices = mode === 'camera' || mode === 'pip'
  const idle = !recording && !blob

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-950">
      <AppHeader>
        {recording && (
          <Badge tone="danger" dot>
            <span className="tabular-nums">REC {formattedTime}</span>
          </Badge>
        )}
        {blob && !recording && (
          <Badge tone="success" dot>
            Ready · {(blob.size / (1024 * 1024)).toFixed(1)} MB
          </Badge>
        )}
      </AppHeader>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-5 px-4 py-6 sm:px-6">

        <PageHeader
          title={recording ? 'Recording in progress' : blob ? 'Review your recording' : 'New recording'}
          description={
            recording
              ? 'Stop when you’re done. You can review it before uploading.'
              : blob
                ? 'Watch it back, then upload or record again.'
                : 'Everything is encrypted in your browser before upload.'
          }
        >
          {/* Mode selector */}
          {idle && (
            <div role="group" aria-label="Recording mode" className="flex rounded-xl bg-gray-200/60 p-1">
              {MODES.map(({ id, label, short, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setMode(id)}
                  aria-pressed={mode === id}
                  aria-label={label}
                  className={`flex h-9 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-sm font-medium transition-all ${
                    mode === id
                      ? 'bg-white text-gray-950 shadow-card'
                      : 'text-gray-600 hover:text-gray-950'
                  }`}
                >
                  <Icon size={15} className={mode === id ? 'text-accent-600' : ''} />
                  <span className="sm:hidden">{short}</span>
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}
            </div>
          )}
        </PageHeader>

        {error && <Alert>{error}</Alert>}

        {/* Studio: stage on top, controls docked underneath */}
        <Card className={`overflow-hidden ${recording ? 'border-red-300 ring-4 ring-red-100' : ''}`}>
          <div className="relative aspect-video max-h-[calc(100dvh-19rem)] min-h-52 w-full bg-gray-950">
            {recording ? (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full object-contain"
                />
                <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-gray-950/75 px-3 py-1.5 backdrop-blur-sm">
                  <span className="h-2 w-2 rounded-full bg-red-500 motion-safe:animate-pulse" />
                  <span className="text-xs font-semibold tabular-nums text-white">{formattedTime}</span>
                </div>
              </>
            ) : blobUrl ? (
              <video src={blobUrl} controls className="h-full w-full object-contain" />
            ) : previewOn ? (
              <video
                ref={previewVideoRef}
                autoPlay
                muted
                playsInline
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-4 px-6 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-gray-300 ring-1 ring-inset ring-white/10">
                  {activeMode && <activeMode.Icon size={24} />}
                </span>
                <p className="text-sm text-gray-400">
                  {mode === 'camera'
                    ? 'Camera preview will appear here'
                    : 'You’ll pick what to share when recording starts'}
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-gray-200 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
            {/* Left side: device selectors, or the status of the current take */}
            <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
              {idle && showDevices && (
                <>
                  <DeviceSelect
                    label="Camera"
                    Icon={IconCamera}
                    value={selectedCamera}
                    onChange={e => setSelectedCamera(e.target.value)}
                    options={devices.cameras}
                    fallback="Default camera"
                  />
                  <DeviceSelect
                    label="Microphone"
                    Icon={IconMic}
                    value={selectedMic}
                    onChange={e => setSelectedMic(e.target.value)}
                    options={devices.mics}
                    fallback="Default microphone"
                  />
                </>
              )}
              {idle && !showDevices && (
                <p className="px-1 text-sm text-gray-600">Your browser will ask which screen to share.</p>
              )}
              {recording && (
                <p role="status" className="flex items-center gap-2 px-1 text-sm font-medium text-gray-700">
                  <span className="h-2 w-2 rounded-full bg-red-500 motion-safe:animate-pulse" />
                  Recording
                </p>
              )}
              {blob && !recording && (
                <p className="px-1 text-sm text-gray-600">Not uploaded yet.</p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {idle && (
                <Button size="lg" className="w-full sm:w-auto" onClick={handleStart}>
                  <span className="h-2.5 w-2.5 rounded-full bg-red-500 ring-4 ring-red-500/25" />
                  Start recording
                </Button>
              )}

              {recording && (
                <Button variant="danger" size="lg" className="w-full sm:w-auto" onClick={stopRecording}>
                  <span className="h-2.5 w-2.5 rounded-[2px] bg-white" />
                  Stop recording
                </Button>
              )}

              {blob && (
                <>
                  <Button variant="secondary" size="lg" className="flex-1" onClick={reset}>
                    <IconRefresh size={15} />
                    Record again
                  </Button>
                  <Button size="lg" className="flex-1" onClick={() => navigate('/upload', { state: { blob } })}>
                    <IconUpload size={15} />
                    Upload & share
                  </Button>
                </>
              )}
            </div>
          </div>
        </Card>

        {/* Trust strip */}
        {idle && (
          <ul className="flex flex-col items-center justify-center gap-x-8 gap-y-2 pt-1 text-sm text-gray-600 sm:flex-row">
            {TRUST_POINTS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon size={15} className="text-gray-400" />
                {text}
              </li>
            ))}
          </ul>
        )}

      </main>
    </div>
  )
}
