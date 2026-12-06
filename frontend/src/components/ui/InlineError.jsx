import { AlertCircle, RotateCw } from 'lucide-react';

export function InlineError({ message, onRetry = null }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded border border-status-brick/30 bg-status-brick-bg px-4 py-3 text-left sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-status-brick"
          strokeWidth={1.5}
        />
        <p className="text-sm text-status-brick">{message}</p>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 self-start rounded border border-status-brick/40 bg-surface px-3 py-1.5 text-xs font-medium text-status-brick transition-colors hover:bg-bg sm:self-auto"
        >
          <RotateCw className="h-3.5 w-3.5" strokeWidth={1.5} />
          Retry
        </button>
      ) : null}
    </div>
  );
}
