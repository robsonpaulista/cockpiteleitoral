import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import {
  carregarMalhaMunicipiosPi,
  versaoMalhaMunicipiosPi,
} from '@/lib/services/malha-municipios-pi-store'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Não autenticado' }, { status: 401 })
    }

    const etag = await versaoMalhaMunicipiosPi()
    const headers = {
      'Cache-Control': 'private, max-age=3600, stale-while-revalidate=86400',
      ETag: etag,
    }
    if (request.headers.get('if-none-match') === etag) {
      return new NextResponse(null, { status: 304, headers })
    }

    const payload = await carregarMalhaMunicipiosPi()
    return NextResponse.json(payload, { headers })
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Erro ao carregar malha municipal'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
