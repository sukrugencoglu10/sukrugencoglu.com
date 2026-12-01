// app/api/studyo-auth/route.js
import { NextResponse } from 'next/server'
import {
  STUDYO_COOKIE,
  createSessionToken,
  isStudyoRequest,
  safeEqual,
  studyoCookieOptions,
} from '@/lib/studyo-session'

// POST — giriş: bilgiler doğruysa imzalı oturum çerezi verir
export async function POST(request) {
  let username = ''
  let password = ''
  try {
    ;({ username, password } = await request.json())
  } catch {
    return NextResponse.json({ ok: false, error: 'Geçersiz istek' }, { status: 400 })
  }

  const validUser = process.env.STUDYO_USER
  const validPass = process.env.STUDYO_PASS

  if (!validUser || !validPass) {
    return NextResponse.json({ ok: false, error: 'Sunucu yapılandırması eksik' }, { status: 500 })
  }

  if (safeEqual(username, validUser) && safeEqual(password, validPass)) {
    const token = createSessionToken()
    const res = NextResponse.json({ ok: true })
    res.cookies.set(STUDYO_COOKIE, token, studyoCookieOptions)
    return res
  }

  return NextResponse.json({ ok: false, error: 'Kullanıcı adı veya şifre hatalı' }, { status: 401 })
}

// GET — oturum hâlâ geçerli mi?
export async function GET(request) {
  return NextResponse.json({ ok: isStudyoRequest(request) })
}

// DELETE — çıkış: çerezi siler
export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(STUDYO_COOKIE, '', { ...studyoCookieOptions, maxAge: 0 })
  return res
}
