import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary: 'border-primary bg-primary text-surface hover:bg-primary/90',
  secondary: 'border-border bg-surface text-ink hover:border-ink/40 hover:bg-bg/60',
  danger:
    'border-status-brick/40 bg-surface text-status-brick hover:bg-status-brick-bg',
  ghost: 'border-transparent bg-transparent text-muted hover:bg-bg hover:text-ink',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-sm',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} />
      ) : null}
      {children}
    </button>
  );
}
