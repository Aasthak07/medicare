import { forwardRef, useId } from 'react';

export const Select = forwardRef(function Select(
  { label, error, hint, id, options = [], placeholder, className = '', children, ...props },
  ref
) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className="w-full text-left">
      {label ? (
        <label
          htmlFor={selectId}
          className="mb-1.5 block text-xs font-medium text-ink"
        >
          {label}
        </label>
      ) : null}
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? 'true' : 'false'}
        className={`w-full rounded border bg-surface px-3 py-2 text-sm text-ink focus:outline-none ${
          error
            ? 'border-status-brick focus:border-status-brick'
            : 'border-border focus:border-primary'
        } disabled:cursor-not-allowed disabled:bg-bg ${className}`}
        {...props}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-status-brick">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
});
