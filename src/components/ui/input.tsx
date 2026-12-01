import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'
import type { SurfaceTone } from './button'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string
  hint?: string
  error?: string | null
  tone?: SurfaceTone
  leftSlot?: ReactNode
  rightSlot?: ReactNode
  wrapperClassName?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    hint,
    error,
    tone = 'light',
    leftSlot,
    rightSlot,
    disabled,
    className = '',
    wrapperClassName = '',
    'aria-describedby': ariaDescribedBy,
    ...rest
  },
  ref,
) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = `${inputId}-hint`
  const errorId = `${inputId}-error`

  const describedByParts: string[] = []
  if (ariaDescribedBy) describedByParts.push(ariaDescribedBy)
  if (error) describedByParts.push(errorId)
  else if (hint) describedByParts.push(hintId)

  const isDark = tone === 'dark'

  const fieldClasses = [
    'w-full min-h-[48px] rounded-cx-input border font-ui text-[16px] sm:text-[15px]',
    'transition-[border-color,background-color,box-shadow] duration-cx-micro ease-cx-out',
    'focus:outline-none',
    'disabled:cursor-not-allowed disabled:opacity-50',
    leftSlot ? 'pl-11' : 'px-4',
    rightSlot ? 'pr-12' : leftSlot ? 'pr-4' : '',
    isDark
      ? [
          'cx-input-dark bg-cx-dark-surface text-pure placeholder:text-cx-dark-muted/75',
          error
            ? 'border-semantic-error focus:border-semantic-error focus:ring-2 focus:ring-semantic-error/25'
            : 'border-cx-dark-border hover:border-white/20 focus:border-gold focus:bg-cx-dark-elevated focus:ring-2 focus:ring-gold/20',
        ].join(' ')
      : [
          'bg-pure text-carbon placeholder:text-cx-slate/70',
          error
            ? 'border-semantic-error focus:border-semantic-error focus:ring-2 focus:ring-semantic-error/20'
            : 'border-mist hover:border-cx-slate/45 focus:border-gold focus:ring-2 focus:ring-gold/25',
        ].join(' '),
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={['w-full', wrapperClassName].filter(Boolean).join(' ')}>
      {label ? (
        <label
          htmlFor={inputId}
          className={[
            'mb-1.5 block font-ui text-[13px] font-medium tracking-[-0.005em]',
            isDark ? 'text-white/80' : 'text-carbon',
          ].join(' ')}
        >
          {label}
        </label>
      ) : null}

      <div className="relative flex items-center">
        {leftSlot ? (
          <span
            className={[
              'pointer-events-none absolute left-3.5 flex items-center',
              isDark ? 'text-cx-dark-muted' : 'text-cx-slate',
            ].join(' ')}
          >
            {leftSlot}
          </span>
        ) : null}

        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedByParts.length > 0 ? describedByParts.join(' ') : undefined}
          className={fieldClasses}
          {...rest}
        />

        {rightSlot ? (
          <span className="absolute right-1.5 flex items-center">{rightSlot}</span>
        ) : null}
      </div>

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 font-ui text-cx-caption text-semantic-error"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={hintId}
          className={[
            'mt-1.5 font-ui text-cx-caption',
            isDark ? 'text-cx-dark-muted' : 'text-cx-slate',
          ].join(' ')}
        >
          {hint}
        </p>
      ) : null}
    </div>
  )
})
