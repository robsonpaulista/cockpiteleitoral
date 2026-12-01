'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { CockpitMark } from '@/components/cockpit-mark'

type Props = {
  variant?: 'dark' | 'light'
}

const LINKS = [
  { href: '#experiencia', label: 'Experiência' },
  { href: '#funcionalidades', label: 'Funcionalidades' },
  { href: '#planos', label: 'Planos' },
] as const

export function SiteHeader({ variant = 'light' }: Props) {
  const [open, setOpen] = useState(false)
  const dark = variant === 'dark'

  function hrefFor(anchor: string): string {
    return dark ? anchor : `/${anchor}`
  }

  return (
    <header
      className={`relative z-40 ${
        dark ? 'bg-transparent' : 'sticky top-0 border-b border-white/5 bg-graphite'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-shell items-center justify-between gap-4 px-5 sm:h-[80px] sm:px-8 lg:h-[88px]">
        <Link href="/" className="min-w-0 shrink">
          <CockpitMark tone="dark" />
        </Link>

        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-8 md:flex">
          {LINKS.map((item) => (
            <a
              key={item.href}
              href={hrefFor(item.href)}
              className="text-[13px] font-medium text-white/70 transition hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 sm:flex">
          <Link
            href="/login"
            className="inline-flex h-[38px] items-center rounded-full border border-white/25 px-4 text-[13px] font-semibold text-white transition hover:bg-white/[0.06]"
          >
            Entrar
          </Link>
          <Link
            href="/planos"
            className="inline-flex h-[38px] items-center rounded-full border border-yellow/80 bg-transparent px-4 text-[13px] font-bold text-yellow transition hover:bg-yellow hover:text-graphite"
          >
            Conhecer planos
          </Link>
        </div>

        <button
          type="button"
          aria-label={open ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white md:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div className="border-t border-white/10 bg-graphite px-5 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {LINKS.map((item) => (
              <a
                key={item.href}
                href={hrefFor(item.href)}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-white"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-[14px] font-medium text-white"
            >
              Entrar
            </Link>
            <Link
              href="/planos"
              onClick={() => setOpen(false)}
              className="mt-1 inline-flex h-11 items-center justify-center rounded-full border border-yellow/80 text-sm font-bold text-yellow"
            >
              Conhecer planos
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  )
}
