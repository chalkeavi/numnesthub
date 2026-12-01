/* src/components/ui/Button.jsx */
import styles from './Button.module.css'

export function Button({
  children,
  variant = 'primary',
  size    = 'md',
  fullWidth = false,
  disabled  = false,
  loading   = false,
  onClick,
  type = 'button',
  style,
  className = '',
}) {
  const cls = [
    styles.btn,
    styles[variant],
    styles[size],
    fullWidth ? styles.full : '',
    className,
  ].join(' ')

  return (
    <button
      type={type}
      className={cls}
      disabled={disabled || loading}
      onClick={onClick}
      style={style}
    >
      {loading && <span className={styles.spinner} />}
      {children}
    </button>
  )
}

