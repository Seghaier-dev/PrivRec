import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Per-page title, description, canonical link and robots rule. index.html
// carries the landing page's tags for crawlers that don't run JavaScript; this
// keeps them right as the single-page app moves between pages.

export const SITE_URL = 'https://privrec.com'

const HOME = {
  title: 'PrivRec: Private, Encrypted Screen Recorder in Your Browser',
  description:
    'Record your screen or camera in the browser, encrypt it before upload, and share it with one link that expires when you choose. Viewers need no account.',
  index: true,
}

// Only the landing page belongs in search results. App pages are personal,
// and /play links carry a private key in the URL fragment.
const PAGES = {
  '/': HOME,
  '/signin': { title: 'Sign in | PrivRec', index: false },
  '/record': { title: 'New recording | PrivRec', index: false },
  '/upload': { title: 'Upload & share | PrivRec', index: false },
  '/history': { title: 'Library | PrivRec', index: false },
  '/account': { title: 'Account | PrivRec', index: false },
  '/settings': { title: 'Settings | PrivRec', index: false },
  '/play': { title: 'Watch a private recording | PrivRec', index: false, follow: false },
}

function setMeta(selector, attr, value) {
  const el = document.head.querySelector(selector)
  if (el) el.setAttribute(attr, value)
}

export default function RouteMeta() {
  const { pathname } = useLocation()

  useEffect(() => {
    const page = PAGES[pathname] ?? { title: 'PrivRec', index: false }
    document.title = page.title
    setMeta('meta[name="description"]', 'content', page.description ?? HOME.description)
    setMeta('link[rel="canonical"]', 'href', SITE_URL + (page.index ? pathname : '/'))
    setMeta(
      'meta[name="robots"]',
      'content',
      page.index ? 'index, follow, max-image-preview:large' : `noindex, ${page.follow === false ? 'nofollow' : 'follow'}`
    )
  }, [pathname])

  return null
}
