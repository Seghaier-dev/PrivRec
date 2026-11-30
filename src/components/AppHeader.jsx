import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { hardReset } from '../lib/sia'
import { IconUser, IconVideo, IconLibrary, IconSettings, IconLogOut } from './icons'
import logo from '../assets/logo.png'
import logoInverse from '../assets/logo-inverse.png'

// The PrivRec wordmark. `inverse` swaps in white and light-violet letters so it
// reads on dark backgrounds.
export function Logo({ inverse = false }) {
  return (
    <img
      src={inverse ? logoInverse : logo}
      alt="PrivRec"
      width={800}
      height={123}
      draggable="false"
      className="block h-4 w-auto shrink-0 select-none sm:h-5"
    />
  )
}

function NavLink({ to, Icon, children }) {
  const { pathname } = useLocation()
  const active = pathname === to
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
        active ? 'bg-gray-100 text-gray-950' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-950'
      }`}
    >
      <Icon size={15} className={active ? 'text-accent-600' : 'text-gray-400'} />
      {children}
    </Link>
  )
}

// Shared chrome for every signed-in page: logo, primary nav, account menu.
// `children` slots extra page-specific content (e.g. the recording indicator)
// before the account menu.
export default function AppHeader({ children }) {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    function handleEscape(e) {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  function handleLogout() {
    hardReset()
    window.location.href = '/'
  }

  return (
    <header className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link to="/record" aria-label="PrivRec home" className="rounded-lg">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
            <NavLink to="/record" Icon={IconVideo}>Record</NavLink>
            <NavLink to="/history" Icon={IconLibrary}>Library</NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {children}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(o => !o)}
              aria-label="Account menu"
              aria-expanded={menuOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 shadow-card transition-colors hover:border-gray-300 hover:text-gray-950"
            >
              <IconUser size={16} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-gray-200 bg-white p-1.5 shadow-float">
                <div className="sm:hidden">
                  <MenuItem Icon={IconVideo} onClick={() => navigate('/record')}>Record</MenuItem>
                  <MenuItem Icon={IconLibrary} onClick={() => navigate('/history')}>Library</MenuItem>
                  <div className="my-1.5 border-t border-gray-100" />
                </div>
                <MenuItem Icon={IconUser} onClick={() => navigate('/account')}>Account</MenuItem>
                <MenuItem Icon={IconSettings} onClick={() => navigate('/settings')}>Settings</MenuItem>
                <div className="my-1.5 border-t border-gray-100" />
                <MenuItem Icon={IconLogOut} danger onClick={handleLogout}>Disconnect</MenuItem>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

function MenuItem({ Icon, children, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-medium transition-colors ${
        danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-100'
      }`}
    >
      <Icon size={15} className={danger ? '' : 'text-gray-400'} />
      {children}
    </button>
  )
}
