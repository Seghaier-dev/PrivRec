// Shared building blocks for the app's pages.
import { buttonClass } from './styles'
import { IconAlert, IconCheck } from './icons'

export function Button({ variant, size, className, type = 'button', ...props }) {
  return <button type={type} className={buttonClass({ variant, size, className })} {...props} />
}

export function Card({ className = '', ...props }) {
  return (
    <div
      className={`rounded-2xl border border-gray-200 bg-white shadow-card ${className}`}
      {...props}
    />
  )
}

export function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-950">{title}</h1>
        {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
      </div>
      {children}
    </div>
  )
}

export function IconTile({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-gray-100 text-gray-600',
    accent: 'bg-accent-50 text-accent-600 ring-1 ring-inset ring-accent-100',
    dark: 'bg-gray-900 text-white',
    success: 'bg-accent-50 text-accent-600 ring-1 ring-inset ring-accent-100',
  }
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  )
}

const ALERT_TONES = {
  error: 'border-red-200 bg-red-50 text-red-800',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
}

export function Alert({ tone = 'error', className = '', children }) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'note'}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-left text-sm leading-relaxed ${ALERT_TONES[tone]} ${className}`}
    >
      <IconAlert size={16} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  )
}

export function Skeleton({ className = '' }) {
  return <div className={`rounded-lg bg-gray-200/70 motion-safe:animate-pulse ${className}`} />
}

export function Badge({ tone = 'neutral', dot = false, children }) {
  const tones = {
    neutral: 'border-gray-200 bg-white text-gray-600',
    success: 'border-accent-100 bg-accent-50 text-accent-700',
    warning: 'border-amber-200 bg-amber-50 text-amber-800',
    danger: 'border-red-200 bg-red-50 text-red-700',
    accent: 'border-accent-100 bg-accent-50 text-accent-700',
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${tones[tone]}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

// Storage quota bar; turns amber then red as the quota fills up.
export function UsageBar({ percent }) {
  // The track is a lighter step of the fill's color, so the state reads across
  // the whole bar.
  const [track, fill] =
    percent >= 90
      ? ['bg-red-100', 'bg-red-600']
      : percent >= 70
        ? ['bg-amber-100', 'bg-amber-500']
        : ['bg-accent-100', 'bg-accent-600']
  return (
    <div
      role="progressbar"
      aria-label="Storage used"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`h-2.5 w-full overflow-hidden rounded-full ${track}`}
    >
      <div className={`h-full rounded-full transition-all ${fill}`} style={{ width: percent + '%' }} />
    </div>
  )
}

// Radio group styled as chips. Native radios keep arrow-key navigation.
export function ExpiryPicker({ name, legend, options, value, onChange, disabled = false }) {
  return (
    <fieldset disabled={disabled} className="disabled:opacity-50">
      <legend className="mb-2.5 text-sm font-medium text-gray-900">{legend}</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {options.map(opt => {
          const selected = value.label === opt.label
          return (
            <label
              key={opt.label}
              className={`flex h-10 cursor-pointer items-center justify-center gap-1 rounded-lg border text-xs font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-500 ${
                selected
                  ? 'border-accent-600 bg-accent-50 text-accent-700 ring-1 ring-accent-600'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <input
                type="radio"
                name={name}
                checked={selected}
                onChange={() => onChange(opt)}
                className="sr-only"
              />
              {selected && <IconCheck size={12} />}
              {opt.label}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
