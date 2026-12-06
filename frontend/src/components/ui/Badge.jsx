const TONE_CLASSES = {
  moss: 'border-status-moss/30 bg-status-moss-bg text-status-moss',
  ochre: 'border-status-ochre/30 bg-status-ochre-bg text-status-ochre',
  slate: 'border-status-slate/30 bg-status-slate-bg text-status-slate',
  brick: 'border-status-brick/30 bg-status-brick-bg text-status-brick',
  accent: 'border-accent/35 bg-status-brick-bg text-accent',
  neutral: 'border-border bg-bg text-muted',
};

const STATUS_TONE_MAP = {
  CONFIRMED: 'slate',
  COMPLETED: 'moss',
  CANCELLED: 'brick',
  NO_SHOW: 'ochre',
  PENDING: 'ochre',
  DELIVERED: 'moss',
  BOOKED: 'slate',
  SAMPLE_COLLECTED: 'ochre',
  REPORT_READY: 'moss',
  ACTIVE: 'moss',
  INACTIVE: 'neutral',
  LOW_STOCK: 'accent',
  EXPIRED: 'brick',
};

const STATUS_LABEL_MAP = {
  CONFIRMED: 'Confirmed',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
  NO_SHOW: 'No show',
  PENDING: 'Pending',
  DELIVERED: 'Delivered',
  BOOKED: 'Booked',
  SAMPLE_COLLECTED: 'Sample collected',
  REPORT_READY: 'Report ready',
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  LOW_STOCK: 'Low stock',
  EXPIRED: 'Expired',
};

export function Badge({ status, tone, children, className = '' }) {
  const resolvedTone = tone || STATUS_TONE_MAP[status] || 'neutral';
  const toneClass = TONE_CLASSES[resolvedTone] || TONE_CLASSES.neutral;
  const label = children || STATUS_LABEL_MAP[status] || status;

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded border px-2 py-0.5 text-xs font-medium ${toneClass} ${className}`}
    >
      {label}
    </span>
  );
}
