// Class recipes shared by <button>s and <Link>s so they look identical.

const BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-all active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45'

const VARIANTS = {
  primary:
    'bg-gray-900 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_1px_2px_rgb(3_12_21/0.25)] hover:bg-gray-800',
  brand:
    'bg-accent-600 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(3_12_21/0.2)] hover:bg-accent-700',
  secondary:
    'border border-gray-200 bg-white text-gray-700 shadow-card hover:border-gray-300 hover:bg-gray-50 hover:text-gray-950',
  ghost: 'text-gray-600 hover:bg-gray-100 hover:text-gray-950',
  danger: 'bg-red-600 text-white shadow-card hover:bg-red-700',
  inverse: 'bg-white text-gray-950 shadow-card hover:bg-gray-200',
}

const SIZES = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-sm',
}

export function buttonClass({ variant = 'primary', size = 'md', className = '' } = {}) {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`
}

export const inputClass =
  'w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 font-mono text-sm text-gray-900 shadow-card transition placeholder:text-gray-400 focus:border-accent-500 focus:outline-none focus:ring-4 focus:ring-accent-100'
