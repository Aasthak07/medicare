const TONE_CLASSES = {
  moss: 'border-status-moss/25 bg-status-moss-bg text-status-moss',
  ochre: 'border-status-ochre/25 bg-status-ochre-bg text-status-ochre',
  slate: 'border-status-slate/25 bg-status-slate-bg text-status-slate',
  brick: 'border-status-brick/25 bg-status-brick-bg text-status-brick',
};

export function StatusBadge({ tone = 'slate', children }) {
  const toneClass = TONE_CLASSES[tone] || TONE_CLASSES.slate;
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${toneClass}`}
    >
      {children}
    </span>
  );
}
