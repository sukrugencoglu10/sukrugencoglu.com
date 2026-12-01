import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isStudyoRequest, studyoUnauthorized } from '@/lib/studyo-session'

function getClient() {
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )
}

// GET — herkese açık; vaka çalışmaları verisini okur (ana sayfa için)
export async function GET() {
  try {
    const supabase = getClient()
    const { data, error } = await supabase
      .from('vaka_calismalari')
      .select('items')
      .eq('id', 1)
      .single()

    if (error || !data) return NextResponse.json([])
    return NextResponse.json(data.items ?? [], {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    })
  } catch {
    return NextResponse.json([])
  }
}

// POST — sadece studyo admin panelinden çağrılır
export async function POST(req) {
  if (!isStudyoRequest(req)) return studyoUnauthorized()
  try {
    const items = await req.json()
    if (!Array.isArray(items)) {
      return NextResponse.json({ error: 'Geçersiz veri formatı' }, { status: 400 })
    }

    const supabase = getClient()
    const { error } = await supabase
      .from('vaka_calismalari')
      .upsert({ id: 1, items, updated_at: new Date().toISOString() })

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
