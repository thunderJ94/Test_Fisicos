import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

export const inputClass =
  'block h-10 w-full rounded-lg border border-brand-200 bg-white px-3 text-sm text-brand-900 placeholder:text-brand-400 transition focus:border-accent-500 focus:outline-none focus:ring-3 focus:ring-accent-500/20 disabled:cursor-not-allowed disabled:bg-brand-50 disabled:text-brand-500 aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-rose-400/20';

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, error, hint, children, className = '' }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-brand-800">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-brand-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputClass} ${className}`} {...rest} />;
}

export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${inputClass} pr-8 ${className}`} {...rest}>
      {children}
    </select>
  );
}
