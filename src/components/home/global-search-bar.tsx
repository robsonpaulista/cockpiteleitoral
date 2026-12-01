'use client'

import { useRouter } from 'next/navigation'
import { Search } from 'lucide-react'

interface GlobalSearchBarProps {
  userId?: string | null
  placeholder?: string
  autoFocus?: boolean
  className?: string
}

/**
 * Campo de busca da Home integrado à busca universal da aba Explorar.
 * Ao tocar, direciona para /app/explorar?focus=1 sem duplicar o mecanismo de pesquisa.
 */
export function GlobalSearchBar({
  placeholder = 'Buscar candidato, cidade ou partido',
  className = '',
}: GlobalSearchBarProps) {
  const router = useRouter()

  return (
    <button
      type="button"
      onClick={() => router.push('/app/explorar?focus=1')}
      aria-label={placeholder}
      className={[
        'group flex min-h-[50px] w-full items-center gap-3 rounded-full border border-mist bg-pure px-4 text-left',
        'shadow-[0_2px_10px_rgba(24,25,27,0.04)] transition-[border-color,box-shadow] duration-cx-micro',
        'hover:border-cx-slate/40 focus-visible:border-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/30',
        className,
      ].join(' ')}
    >
      <Search
        className="h-[19px] w-[19px] shrink-0 text-cx-slate transition-colors group-hover:text-carbon"
        aria-hidden="true"
      />
      <span className="truncate font-ui text-[15px] text-cx-slate">
        {placeholder}
      </span>
    </button>
  )
}
