import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { isStudyoRequest, studyoUnauthorized } from '@/lib/studyo-session'

function getClient() {
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )
}

export async function GET() {
  try {
    const supabase = getClient()
    const { data, error } = await supabase
      .from('danismanlik_hizmetleri')
      .select('items')
      .eq('id', 1)
      .maybeSingle()

    if (error) {
      console.error('Danismanlik GET Hatası:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data || !data.items) {
      return NextResponse.json([])
    }

    return NextResponse.json(data.items)
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}

export async function POST(req) {
  if (!isStudyoRequest(req)) return studyoUnauthorized()
  try {
    const items = await req.json()
    const supabase = getClient()

    const { error } = await supabase
      .from('danismanlik_hizmetleri')
      .upsert(
        { id: 1, items, updated_at: new Date().toISOString() },
        { onConflict: 'id' }
      )

    if (error) {
      console.error('Danismanlik POST Hatası:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Danismanlik Sunucu Hatası:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
