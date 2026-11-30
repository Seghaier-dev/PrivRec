import { Link } from 'react-router-dom'
import { hasStoredKey } from '../lib/sia'
import { Logo } from '../components/AppHeader'
import { buttonClass } from '../components/styles'
import {
  IconLock,
  IconMonitor,
  IconCamera,
  IconPip,
  IconMic,
  IconLink,
  IconKey,
  IconCode,
  IconVideo,
  IconCheck,
  IconCopy,
  IconPlus,
} from '../components/icons'

const NAV = [
  { href: '#how-it-works', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#privacy', label: 'Privacy' },
  { href: '#faq', label: 'FAQ' },
]

const HERO_POINTS = ['No email', 'Nothing to install', 'Free to use']

const STEPS = [
  {
    title: 'Record',
    text: 'Pick screen, camera, or both. A live timer shows you are recording, and you can watch it back before anything is uploaded.',
  },
  {
    title: 'Encrypt and upload',
    text: 'Your browser encrypts the recording and uploads it straight to the Sia storage network.',
  },
  {
    title: 'Share the link',
    text: 'Choose when the link expires, copy it, and send it to the people who should watch.',
  },
]

const MODES = [
  { Icon: IconMonitor, label: 'Screen' },
  { Icon: IconCamera, label: 'Camera' },
  { Icon: IconPip, label: 'Both' },
]

const EXPIRY = ['1 hour', '24 hours', '7 days', '30 days', 'Never']

const EXTRAS = [
  {
    Icon: IconKey,
    title: 'No email, no signup form',
    text: 'Your account is a 12-word recovery phrase generated on your device. There is no password database to leak.',
  },
  {
    Icon: IconVideo,
    title: 'Stored on the Sia network',
    text: 'Recordings are split across independent storage hosts instead of sitting on one company’s servers.',
  },
  {
    Icon: IconCode,
    title: 'Open source, self-hostable',
    text: 'PrivRec is a static web app. Host it on any static file server and point it at your own Sia indexer.',
  },
]

const FLOW = [
  {
    Icon: IconMonitor,
    place: 'Your browser',
    title: 'Records and encrypts',
    text: 'The video is encrypted on your device before it is uploaded.',
  },
  {
    Icon: IconLock,
    place: 'Sia network',
    title: 'Stores encrypted pieces',
    text: 'The data is erasure-coded and spread across independent hosts.',
  },
  {
    Icon: IconLink,
    place: 'Your viewer',
    title: 'Decrypts with the link',
    text: 'The link carries the decryption key. Viewers also need a Sia account.',
  },
]

const PRIVACY_POINTS = [
  'The decryption key travels in the URL fragment, which browsers never send to a web server.',
  'PrivRec has no backend. Your browser talks to your chosen Sia indexer and storage hosts.',
  'Your account key is encrypted before it is saved in your browser. The key that encrypts it cannot be exported, although code running inside the app could still use it to decrypt.',
]

const FAQ = [
  {
    q: 'Do I need an account?',
    a: 'There is no email or signup form. You create a 12-word recovery phrase, then approve PrivRec once on the Sia Storage page.',
  },
  {
    q: 'What does someone need to watch my recording?',
    a: 'The share link and a Sia account. The video streams and decrypts in their browser.',
  },
  {
    q: 'What if I lose my recovery phrase?',
    a: 'It cannot be recovered, by us or anyone else. It is the only way into your account from a new device, so write it down and keep it somewhere safe.',
  },
  {
    q: 'How long do share links last?',
    a: 'You choose: 1 hour, 24 hours, 7 days, 30 days, or never. You can create a new link for an older recording at any time.',
  },
  {
    q: 'Can I run PrivRec myself?',
    a: 'Yes. Build it and serve the files from any static host. You can also use your own Sia indexer instead of the default.',
  },
]

const FOOTER_LINKS = [
  { href: 'https://github.com/Seghaier-dev/PrivRec', label: 'GitHub' },
  {
    href: 'https://github.com/Seghaier-dev/PrivRec/blob/main/docs/self-hosting.md',
    label: 'Self-hosting guide',
  },
  { href: 'https://sia.tech', label: 'Built on Sia' },
]

const CONTAINER = 'mx-auto max-w-6xl px-5 sm:px-8'

function SectionTitle({ title, children, className = '' }) {
  return (
    <div className={`max-w-2xl ${className}`}>
      <h2 className="text-3xl font-bold tracking-[-0.025em] sm:text-4xl">{title}</h2>
      {children && <p className="mt-4 text-lg leading-relaxed text-gray-600">{children}</p>}
    </div>
  )
}

// Decorative picture of the recorder and the share step. Hidden from assistive
// tech, since the text beside it says the same thing.
function HeroPreview() {
  return (
    <div aria-hidden="true" className="select-none space-y-4 rounded-3xl bg-accent-600 p-4 sm:p-7">
      <div className="overflow-hidden rounded-2xl bg-gray-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
          <span className="flex items-center gap-2 text-xs font-medium text-white">
            <span className="h-2 w-2 rounded-full bg-red-500 motion-safe:animate-pulse" />
            Recording
            <span className="tabular-nums text-gray-400">02:47</span>
          </span>
          <span className="flex items-center gap-1.5 text-xs text-gray-400 max-[359px]:hidden">
            <IconLock size={12} /> Encrypted on upload
          </span>
        </div>

        <div className="relative aspect-[16/11] p-4">
          {/* A stand-in for whatever is on the shared screen. */}
          <div className="flex h-full flex-col gap-3 rounded-xl bg-white/[0.04] p-4">
            <span className="h-3 w-2/5 rounded-full bg-white/25" />
            <span className="h-2 w-3/5 rounded-full bg-white/10" />
            <div className="mt-2 grid flex-1 grid-cols-3 gap-3">
              <span className="rounded-lg bg-white/[0.06]" />
              <span className="rounded-lg bg-accent-500/50" />
              <span className="rounded-lg bg-white/[0.06]" />
            </div>
            <span className="h-2 w-4/5 rounded-full bg-white/10" />
            <span className="h-2 w-1/2 rounded-full bg-white/10" />
          </div>
          <div className="absolute bottom-7 right-7 flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-white bg-gray-700 text-gray-300 shadow-lg sm:h-24 sm:w-24">
            <IconCamera size={24} />
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 border-t border-white/10 py-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white">
            <IconMic size={15} />
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-red-600">
            <span className="h-3 w-3 rounded-[3px] bg-white" />
          </span>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white">
            <IconCamera size={15} />
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-2xl bg-white p-3.5 text-gray-950">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-50 text-accent-600">
          <IconCheck size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">Your link is ready</p>
          <p className="truncate text-xs text-gray-500">Expires in 7 days</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-lg bg-gray-950 px-3 py-2 text-xs font-semibold text-white">
          <IconCopy size={12} /> Copy
        </span>
      </div>
    </div>
  )
}

function FeatureCard({ title, text, children }) {
  return (
    <div className="flex flex-col justify-between gap-8 rounded-3xl bg-gray-100 p-7 sm:p-8">
      <div>
        <h3 className="text-xl font-bold tracking-tight">{title}</h3>
        <p className="mt-2 max-w-md text-base leading-relaxed text-gray-600">{text}</p>
      </div>
      <div aria-hidden="true">{children}</div>
    </div>
  )
}

export default function Landing() {
  const connected = hasStoredKey()
  const appHref = connected ? '/record' : '/signin'
  const ctaLabel = connected ? 'Open the recorder' : 'Start recording free'

  return (
    <div className="min-h-screen bg-white text-gray-950">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-gray-200 bg-white/90 backdrop-blur-md">
        <div className={`${CONTAINER} flex h-[4.5rem] items-center justify-between gap-3`}>
          <div className="flex items-center gap-12">
            <Link to="/" aria-label="PrivRec home" className="rounded">
              <Logo />
            </Link>
            <nav aria-label="Sections" className="hidden items-center gap-8 text-sm font-medium text-gray-600 md:flex">
              {NAV.map(({ href, label }) => (
                <a key={href} href={href} className="whitespace-nowrap rounded transition-colors hover:text-accent-600">
                  {label}
                </a>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-1.5">
            {!connected && (
              <Link to="/signin" className={buttonClass({ variant: 'ghost', className: 'max-[359px]:hidden' })}>
                Sign in
              </Link>
            )}
            <Link to={appHref} className={buttonClass({ variant: 'brand', className: '!rounded-full sm:!px-5' })}>
              {connected ? 'Open app' : 'Get started'}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className={`${CONTAINER} grid grid-cols-1 items-center gap-14 pb-24 pt-14 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16`}>
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-accent-50 px-3.5 py-1.5 text-sm font-semibold text-accent-700">
              <IconLock size={14} />
              End-to-end encrypted
            </p>
            <h1 className="mt-6 text-[2.5rem] font-bold leading-[1.05] tracking-[-0.04em] sm:text-6xl lg:text-[3.25rem] xl:text-6xl">
              <span className="block">Record your screen.</span>
              <span className="block text-accent-600">Keep it private.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-gray-600 sm:text-xl">
              Capture your screen or camera, encrypt it in your browser, and share
              it with one link that expires when you choose.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to={appHref} className={buttonClass({ variant: 'brand', size: 'lg', className: '!h-14 !rounded-full !px-8 !text-base' })}>
                <span className="h-2.5 w-2.5 rounded-full bg-white ring-4 ring-white/25" />
                {ctaLabel}
              </Link>
              <a
                href="#how-it-works"
                className={buttonClass({ variant: 'secondary', size: 'lg', className: '!h-14 !rounded-full !px-8 !text-base' })}
              >
                See how it works
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-7 gap-y-2 text-sm font-medium text-gray-700">
              {HERO_POINTS.map(point => (
                <li key={point} className="flex items-center gap-2">
                  <IconCheck size={16} className="text-accent-600" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
          <div className="mx-auto w-full max-w-lg lg:max-w-none">
            <HeroPreview />
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-[4.5rem] border-y border-gray-200 bg-gray-50 py-20 sm:py-24">
          <div className={CONTAINER}>
            <SectionTitle title="From record to shared link in three steps" />
            <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map(({ title, text }, i) => (
                <li key={title} className="border-t-2 border-gray-950 pt-6">
                  <span className="text-sm font-bold tabular-nums text-accent-600">0{i + 1}</span>
                  <h3 className="mt-3 text-xl font-bold tracking-tight">{title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-gray-600">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-[4.5rem] py-20 sm:py-28">
          <div className={CONTAINER}>
            <SectionTitle title="Everything you need to record. Nothing that spies.">
              Record and share video without handing it to a company first.
            </SectionTitle>

            <div className="mt-12 grid gap-5 lg:grid-cols-2">
              <FeatureCard
                title="Screen, camera, or both"
                text="Record your screen, your camera, or your camera over your screen. Pick the camera and microphone before you start."
              >
                <div className="grid grid-cols-3 gap-3">
                  {MODES.map(({ Icon, label }, i) => (
                    <div
                      key={label}
                      className={`flex flex-col items-center gap-3 rounded-2xl py-6 text-sm font-semibold ${
                        i === 2 ? 'bg-accent-600 text-white' : 'bg-white text-gray-700'
                      }`}
                    >
                      <Icon size={26} />
                      {label}
                    </div>
                  ))}
                </div>
              </FeatureCard>

              <FeatureCard
                title="Links that expire"
                text="Decide how long each share link stays alive. Create a fresh one for any recording whenever you need it."
              >
                <div className="grid grid-cols-3 gap-2.5">
                  {EXPIRY.map(label => (
                    <span
                      key={label}
                      className={`whitespace-nowrap rounded-full px-2 py-3 text-center text-sm font-semibold ${
                        label === '7 days' ? 'bg-accent-600 text-white' : 'bg-white text-gray-700'
                      }`}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </FeatureCard>
            </div>

            <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
              {EXTRAS.map(({ Icon, title, text }) => (
                <div key={title}>
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-50 text-accent-600">
                    <Icon size={22} />
                  </span>
                  <h3 className="mt-5 text-lg font-bold tracking-tight">{title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-gray-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy */}
        <section id="privacy" className="scroll-mt-[4.5rem] bg-gray-950 py-20 text-white sm:py-28">
          <div className={CONTAINER}>
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-[-0.025em] sm:text-4xl">Where your video goes</h2>
              <p className="mt-4 text-lg leading-relaxed text-gray-300">
                Most recorders ask you to trust a privacy policy. PrivRec encrypts
                your recording in your browser, before it goes anywhere.
              </p>
            </div>

            <ol className="mt-12 grid gap-4 md:grid-cols-3">
              {FLOW.map(({ Icon, place, title, text }) => (
                <li key={place} className="rounded-3xl border border-white/10 bg-white/[0.04] p-7">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-600 text-white">
                    <Icon size={22} />
                  </span>
                  <p className="mt-6 text-sm font-semibold text-accent-300">{place}</p>
                  <h3 className="mt-1 text-xl font-bold tracking-tight">{title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-gray-400">{text}</p>
                </li>
              ))}
            </ol>

            <ul className="mt-12 grid gap-6 border-t border-white/10 pt-10 md:grid-cols-3 md:gap-8">
              {PRIVACY_POINTS.map(point => (
                <li key={point} className="flex items-start gap-3">
                  <IconCheck size={18} className="mt-0.5 shrink-0 text-accent-300" />
                  <span className="text-sm leading-relaxed text-gray-300">{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-[4.5rem] py-20 sm:py-28">
          <div className={`${CONTAINER} grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-16`}>
            <SectionTitle title="Questions, answered">
              What to know before your first recording.
            </SectionTitle>
            <div className="divide-y divide-gray-200 border-y border-gray-200">
              {FAQ.map(({ q, a }) => (
                <details key={q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {q}
                    <IconPlus size={20} className="shrink-0 text-accent-600 transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="max-w-xl pb-6 text-base leading-relaxed text-gray-600">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing call to action */}
        <section className={`${CONTAINER} pb-20 sm:pb-28`}>
          <div className="flex flex-col items-start gap-8 rounded-3xl bg-accent-600 px-7 py-12 text-white sm:px-12 sm:py-16 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <h2 className="text-3xl font-bold tracking-[-0.025em] sm:text-4xl">
                Record your first private video
              </h2>
              <p className="mt-3 text-lg text-white/80">
                No email and nothing to install. Start with a recovery phrase.
              </p>
            </div>
            <Link
              to={appHref}
              className={buttonClass({ variant: 'inverse', size: 'lg', className: '!h-14 !rounded-full !px-8 !text-base' })}
            >
              {ctaLabel}
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200 py-10">
        <div className={`${CONTAINER} flex flex-col items-center justify-between gap-6 sm:flex-row`}>
          <Link to="/" aria-label="PrivRec home" className="rounded">
            <Logo />
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-sm font-medium text-gray-600">
            {FOOTER_LINKS.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="rounded transition-colors hover:text-accent-600"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}
