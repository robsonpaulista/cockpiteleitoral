import type { Metadata } from 'next'
import { PainelCidadePanel } from '@/components/painel-cidade-panel'

export const metadata: Metadata = {
  title: 'Painel por cidade',
}

export default function CidadePage() {
  return <PainelCidadePanel />
}
