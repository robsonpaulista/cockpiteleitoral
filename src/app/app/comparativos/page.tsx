import type { Metadata } from 'next'
import { ComparativosPanel } from '@/components/comparativos-panel'

export const metadata: Metadata = {
  title: 'Comparativos',
}

export default function ComparativosPage() {
  return <ComparativosPanel />
}
