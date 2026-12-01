'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Bookmark, House, Search, UserRound } from 'lucide-react'

const BOTTOM_NAV_ITEMS = [
  {
    href: '/app',
    label: 'Início',
    icon: House,
    exact: true,
  },
  {
    href: '/app/explorar',
    label: 'Explorar',
    icon: Search,
    exact: false,
  },
  {
    href: '/app/salvos',
    label: 'Salvos',
    icon: Bookmark,
    exact: false,
  },
  {
    href: '/app/conta',
    label: 'Conta',
    icon: UserRound,
    exact: false,
  },
] as const

function isItemActive(pathname: string, href: string, exact: boolean): boolean {
  if (exact) return pathname === href
  if (href === '/app/conta' && pathname.startsWith('/app/assinatura')) return true
  if (
    href === '/app/explorar' &&
    (pathname.startsWith('/app/resultados') ||
      pathname.startsWith('/app/comparativos') ||
      pathname.startsWith('/app/evolucao') ||
      pathname.startsWith('/app/cidade'))
  ) {
    return true
  }
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function MobileBottomNav() {
  const pathname = usePathname()

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-mist bg-pure/95 backdrop-blur-md md:hidden"
      style={{
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
    >
      <div className="mx-auto grid max-w-[520px] grid-cols-4 gap-1 px-2 pt-1.5">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const active = isItemActive(pathname, item.href, item.exact)
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={[
                'flex min-h-[46px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-[14px] px-1 py-1.5',
                'transition-[background-color,color,transform] duration-cx-micro ease-cx-out active:scale-[0.97]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold',
                active
                  ? 'bg-gold-soft text-gold-text'
                  : 'text-cx-slate hover:bg-cloud hover:text-carbon',
              ].join(' ')}
            >
              <Icon
                className="h-[19px] w-[19px] shrink-0"
                strokeWidth={active ? 2.2 : 1.85}
                aria-hidden="true"
              />
              <span
                className={[
                  'max-w-full truncate font-ui text-[11px] leading-tight',
                  active ? 'font-semibold text-gold-text' : 'font-medium text-carbon/75',
                ].join(' ')}
              >
                {item.label}
              </span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
