'use client'

import { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input, type InputProps } from './input'

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'rightSlot'> {
  toggleShowLabel?: string
  toggleHideLabel?: string
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    {
      toggleShowLabel = 'Mostrar senha',
      toggleHideLabel = 'Ocultar senha',
      tone = 'light',
      disabled,
      ...rest
    },
    ref,
  ) {
    const [visible, setVisible] = useState<boolean>(false)

    const isDark = tone === 'dark'

    return (
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        tone={tone}
        disabled={disabled}
        rightSlot={
          <button
            type="button"
            disabled={disabled}
            onClick={() => setVisible((prev) => !prev)}
            aria-label={visible ? toggleHideLabel : toggleShowLabel}
            aria-pressed={visible}
            className={[
              'inline-flex h-10 w-10 items-center justify-center rounded-[10px]',
              'transition-[color,background-color] duration-cx-press ease-cx-out',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
              'disabled:cursor-not-allowed disabled:opacity-40',
              isDark
                ? 'text-cx-dark-muted hover:bg-white/[0.06] hover:text-pure'
                : 'text-cx-slate hover:bg-cloud hover:text-carbon',
            ].join(' ')}
          >
            {visible ? (
              <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        }
        {...rest}
      />
    )
  },
)
