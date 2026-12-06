const SIZE_CLASSES = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
};

function getInitials(name = '') {
  const cleaned = name
    .replace(/^dr\.?\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (cleaned.length === 0) return 'MC';
  if (cleaned.length === 1) return cleaned[0].slice(0, 2).toUpperCase();
  return `${cleaned[0][0]}${cleaned[cleaned.length - 1][0]}`.toUpperCase();
}

export function Avatar({ name = '', size = 'md', className = '' }) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  return (
    <div
      aria-label={name || 'User avatar'}
      className={`inline-flex shrink-0 items-center justify-center rounded border border-border bg-bg font-mono font-medium text-primary ${sizeClass} ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
