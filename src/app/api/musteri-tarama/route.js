// app/api/musteri-tarama/route.js
// Müşteri Tarama — gönderilen alan adlarını tarar, takip/ölçüm eksiklerini
// puanlar. Yalnızca stüdyo oturumuyla çalışır. İstemci listeyi küçük
// parçalar halinde gönderir; böylece ilerleme gösterilebilir.

import { NextResponse } from 'next/server'
import { isStudyoRequest, studyoUnauthorized } from '@/lib/studyo-session'
import { scanSite } from '@/lib/musteri-tarama'

export const maxDuration = 60

const MAX_PER_REQUEST = 10
const CONCURRENCY = 5

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length)
  let i = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++
      out[idx] = await fn(items[idx])
    }
  })
  await Promise.all(workers)
  return out
}

export async function POST(request) {
  if (!isStudyoRequest(request)) return studyoUnauthorized()

  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'Geçersiz istek.' }, { status: 400 })
  }

  const urls = Array.isArray(body?.urls) ? body.urls.map(String).filter(Boolean) : []
  if (!urls.length) return NextResponse.json({ ok: false, error: 'Taranacak adres yok.' }, { status: 400 })
  if (urls.length > MAX_PER_REQUEST) {
    return NextResponse.json({ ok: false, error: `Tek istekte en fazla ${MAX_PER_REQUEST} adres taranır.` }, { status: 400 })
  }

  const results = await mapLimit(urls, CONCURRENCY, scanSite)
  return NextResponse.json({ ok: true, results })
}
