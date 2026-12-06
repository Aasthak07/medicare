import { Inbox } from 'lucide-react';

export function EmptyState({
  icon: Icon = Inbox,
  title = 'Nothing recorded yet',
  description = 'Items will appear here once they are created.',
  action = null,
}) {
  return (
    <div className="flex flex-col items-start justify-center rounded border border-border bg-surface p-6 text-left">
      <div className="flex h-9 w-9 items-center justify-center rounded border border-border bg-bg text-muted">
        <Icon className="h-4 w-4" strokeWidth={1.5} />
      </div>
      <h3 className="mt-3 text-base font-medium text-ink">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
