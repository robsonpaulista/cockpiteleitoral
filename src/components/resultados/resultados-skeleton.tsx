import { Card, Skeleton } from '@/components/ui'

export function ResultadosSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Carregando resultados eleitorais">
      {/* Header + título */}
      <div className="space-y-2">
        <Skeleton className="h-7 w-52" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      {/* Barra de filtros */}
      <Card padding="md" className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </Card>

      {/* Candidate Overview skeleton */}
      <div className="rounded-[20px] bg-carbon p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <Skeleton tone="dark" rounded="lg" className="h-16 w-16 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton tone="dark" className="h-6 w-44" />
            <Skeleton tone="dark" className="h-4 w-32" />
          </div>
        </div>
        <div className="mt-5 flex items-end justify-between border-t border-white/10 pt-4">
          <Skeleton tone="dark" className="h-9 w-36" />
          <div className="hidden gap-4 sm:flex">
            <Skeleton tone="dark" className="h-8 w-24" />
            <Skeleton tone="dark" className="h-8 w-24" />
          </div>
        </div>
      </div>

      {/* Distribuição skeleton */}
      <Card padding="md" className="space-y-3">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-4 w-full max-w-md" />
        <Skeleton rounded="full" className="h-3 w-full" />
        <div className="space-y-2 pt-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      </Card>
    </div>
  )
}
