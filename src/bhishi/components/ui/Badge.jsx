/* src/components/ui/Badge.jsx */
const VARIANTS = {
  green:  { bg: 'var(--success-lt)', color: 'var(--success-dark)' },
  blue:   { bg: 'var(--accent-lt)',  color: 'var(--accent)' },
  yellow: { bg: 'var(--warn-lt)',    color: 'var(--warn-dark)' },
  red:    { bg: 'var(--danger-lt)',  color: 'var(--danger)' },
  gray:   { bg: 'var(--bg)',         color: 'var(--muted)', border: '1px solid var(--border)' },
  purple: { bg: 'var(--accent-lt)',  color: 'var(--accent-dark)' },
}

export function Badge({ children, variant = 'gray', dot = false, style }) {
  const v = VARIANTS[variant] || VARIANTS.gray
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '4px 11px',
        borderRadius: 'var(--r-full)',
        fontSize: '.73rem',
        fontWeight: 600,
        letterSpacing: '.2px',
        background: v.bg,
        color: v.color,
        border: v.border || 'none',
        ...style,
      }}
    >
      {dot && (
        <span
          style={{
            width: 6, height: 6,
            borderRadius: '50%',
            background: 'currentColor',
            flexShrink: 0,
          }}
        />
      )}
      {children}
    </span>
  )
}

