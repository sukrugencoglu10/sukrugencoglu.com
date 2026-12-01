// Stüdyo oturumu: giriş başarılı olunca httpOnly, imzalı bir çerez verilir.
// Yazma yapan ve ücretli servis kullanan API'ler bu çerezi kontrol eder.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'

export const STUDYO_COOKIE = 'studyo_session'
export const STUDYO_MAX_AGE = 60 * 60 * 12 // 12 saat

// İmza anahtarı: STUDYO_SECRET varsa o, yoksa kullanıcı adı + şifre.
// Şifre değişirse eski oturumlar kendiliğinden geçersiz olur.
function getSecret() {
  if (process.env.STUDYO_SECRET) return process.env.STUDYO_SECRET
  if (process.env.STUDYO_USER && process.env.STUDYO_PASS) {
    return `studyo:${process.env.STUDYO_USER}:${process.env.STUDYO_PASS}`
  }
  return ''
}

function sign(value, secret) {
  return createHmac('sha256', secret).update(value).digest('base64url')
}

export function safeEqual(a, b) {
  const x = Buffer.from(String(a ?? ''))
  const y = Buffer.from(String(b ?? ''))
  return x.length === y.length && timingSafeEqual(x, y)
}

export function createSessionToken() {
  const secret = getSecret()
  if (!secret) return null
  const exp = String(Date.now() + STUDYO_MAX_AGE * 1000)
  return `${exp}.${sign(exp, secret)}`
}

function readCookie(request, name) {
  const fromNext = request?.cookies?.get?.(name)?.value
  if (fromNext) return fromNext
  const header = request?.headers?.get?.('cookie') || ''
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}

export function isStudyoRequest(request) {
  const secret = getSecret()
  const token = readCookie(request, STUDYO_COOKIE)
  if (!secret || !token) return false
  const [exp, sig] = token.split('.')
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false
  return safeEqual(sig, sign(exp, secret))
}

export function studyoUnauthorized() {
  return NextResponse.json(
    { ok: false, error: 'Yetkisiz istek. Lütfen stüdyoya yeniden giriş yapın.' },
    { status: 401 }
  )
}

export const studyoCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  path: '/',
  maxAge: STUDYO_MAX_AGE,
}
