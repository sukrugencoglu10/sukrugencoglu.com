// lib/musteri-tarama.js
// Müşteri Tarama aracının sunucu tarafı: bir sitenin ana sayfasını çeker,
// içindeki ve GTM konteynerindeki takip etiketlerini tespit eder, eksikleri
// puanlayıp satış fırsatı skoruna çevirir.
//
// Sınırlar: Yalnızca ana sayfa HTML'i ve herkese açık gtm.js dosyası okunur.
// Sunucu taraflı gönderimler (Meta CAPI vb.) dışarıdan tam görülemez.

import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 StudyoScanner/1.0 (+https://www.sukrugencoglu.com)'
const PAGE_TIMEOUT = 12000
const GTM_TIMEOUT = 8000
const MAX_REDIRECTS = 5
const MAX_HTML = 2_000_000
const SLOW_MS = 2500

// ── Güvenlik: yalnızca herkese açık adreslere istek at (SSRF koruması) ───────
function isPrivateIp(ip) {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split('.').map(Number)
    return (
      a === 0 || a === 10 || a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    )
  }
  const v6 = ip.toLowerCase()
  if (v6 === '::1' || v6 === '::') return true
  if (v6.startsWith('fc') || v6.startsWith('fd') || v6.startsWith('fe80')) return true
  const mapped = v6.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  return mapped ? isPrivateIp(mapped[1]) : false
}

async function assertPublicUrl(url) {
  const u = new URL(url)
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('Yalnızca http/https adresleri taranır.')
  if (u.port && !['80', '443'].includes(u.port)) throw new Error('Standart dışı port taranmaz.')
  const host = u.hostname.replace(/^\[|\]$/g, '')
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true })
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) {
    throw new Error('Bu adres herkese açık bir siteye çözümlenmiyor.')
  }
}

export function normalizeInput(raw) {
  let s = String(raw || '').trim()
  if (!s) return null
  s = s.replace(/^[<"'(]+|[>"'),;]+$/g, '')
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s
  try {
    const u = new URL(s)
    if (!u.hostname.includes('.')) return null
    return `${u.protocol}//${u.hostname}${u.pathname === '/' ? '' : u.pathname}`
  } catch {
    return null
  }
}

async function safeFetch(url, timeoutMs) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  const started = Date.now()
  try {
    let current = url
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      await assertPublicUrl(current)
      const res = await fetch(current, {
        headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.7' },
        redirect: 'manual',
        signal: ctrl.signal,
      })
      if (res.status >= 300 && res.status < 400 && res.headers.get('location')) {
        current = new URL(res.headers.get('location'), current).toString()
        continue
      }
      const text = (await res.text()).slice(0, MAX_HTML)
      return { status: res.status, ok: res.ok, text, finalUrl: current, ms: Date.now() - started }
    }
    throw new Error('Çok fazla yönlendirme.')
  } finally {
    clearTimeout(timer)
  }
}

// gtm.js iki parçadan oluşur: baştaki "resource" bölümü konteynerin gerçek
// ayarlarıdır (etiketler, kimlikler, consent eşlemeleri); "runtime" kısmı ise
// her konteynerde aynı olan kütüphane kodudur ve transport_url, ad_user_data
// gibi kelimeleri her zaman içerir. Yanlış pozitif olmaması için yalnızca
// "resource" bölümü incelenir.
function gtmConfigSection(js) {
  const start = js.indexOf('"resource"')
  if (start < 0) return ''
  const end = js.indexOf('"runtime"', start)
  return end > start ? js.slice(start, end) : ''
}

async function fetchGtmContainer(id) {
  try {
    const res = await safeFetch(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`, GTM_TIMEOUT)
    return res.ok ? gtmConfigSection(res.text) : ''
  } catch {
    return ''
  }
}

// ── Tespit kuralları ─────────────────────────────────────────────────────────
const uniq = (arr) => [...new Set(arr)]
const all = (text, re) => uniq([...text.matchAll(re)].map((m) => m[1] ?? m[0]))

const CMPS = [
  ['Cookiebot', /consent\.cookiebot\.com|cookiebot/i],
  ['OneTrust', /cdn\.cookielaw\.org|onetrust/i],
  ['CookieYes', /cdn-cookieyes\.com|cookieyes/i],
  ['Usercentrics', /usercentrics/i],
  ['Complianz', /complianz/i],
  ['iubenda', /iubenda/i],
  ['CookieFirst', /cookiefirst/i],
  ['Termly', /termly\.io/i],
  ['Osano', /osano\.com/i],
  ['Klaro', /klaro/i],
  ['CookieConsent', /cookieconsent/i],
  ['Borlabs', /borlabs/i],
]

const PLATFORMS = [
  ['Shopify', /cdn\.shopify\.com|Shopify\.theme/],
  ['WooCommerce', /wp-content\/plugins\/woocommerce/i],
  ['WordPress', /wp-content|wp-includes/i],
  ['Wix', /static\.wixstatic\.com|wix\.com/i],
  ['Ticimax', /ticimax/i],
  ['IdeaSoft', /ideasoft|myideasoft/i],
  ['T-Soft', /tsoft|t-soft/i],
  ['Webflow', /webflow/i],
  ['Squarespace', /squarespace/i],
  ['Joomla', /\/media\/jui\/|joomla/i],
  ['OpenCart', /catalog\/view\/theme|opencart/i],
  ['Next.js', /\/_next\/static/],
  ['Nuxt', /\/_nuxt\//],
]

function firstMatch(text, list) {
  for (const [name, re] of list) if (re.test(text)) return name
  return null
}

function metaContent(html, name) {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`, 'i')
  const tag = html.match(re)?.[0]
  return tag?.match(/content=["']([^"']*)["']/i)?.[1]?.trim() || null
}

function decodeEntities(s) {
  return s
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
}

function detect(html, gtmText, finalUrl) {
  const both = html + '\n' + gtmText
  const host = new URL(finalUrl).hostname

  const gtmIds = all(html, /\b(GTM-[A-Z0-9]{4,9})\b/g)
  const ga4Ids = all(both, /\b(G-[A-Z0-9]{8,12})\b/g)
  const adsIds = all(both, /\b(AW-\d{8,12})\b/g)
  // Google Ads dönüşüm (__awct), yeniden pazarlama (__sp) ve dönüşüm bağlayıcı (__gclidw) etiketleri
  const adsTag = adsIds.length > 0 || /"__awct"|"__sp"|"__gclidw"/.test(gtmText)
  const uaIds = all(both, /\b(UA-\d{4,10}-\d{1,4})\b/g)
  // GTM içindeki özel HTML etiketlerinde adresler kaçışlı yazılır (connect.facebook.net\/…)
  const metaPixel = /fbevents\.js|connect\.facebook\.net|fbq\(\s*\\?['"]init/.test(both)
  const metaPixelIds = all(both, /fbq\(\s*\\?['"]init\\?['"]\s*,\s*\\?['"](\d{10,20})/g)

  // Sunucu taraflı GTM: gtm.js Google dışında bir alan adından yükleniyorsa
  // ya da konteyner içinde server_container_url / transport_url tanımlıysa
  const gtmSrcs = all(html, /src=["']([^"']*\/gtm\.js\?id=GTM-[^"']*)["']/gi)
  const customLoader = gtmSrcs.some((s) => {
    try {
      return !/googletagmanager\.com$/i.test(new URL(s, finalUrl).hostname)
    } catch {
      return false
    }
  })
  const serverSide = customLoader || /server_container_url|transport_url/.test(both)

  const consentV2 = /ad_user_data|ad_personalization/.test(both)
  const consentAny = consentV2 || /gtag\(\s*['"]consent['"]|["']ad_storage["']/.test(both)
  const cmp = firstMatch(both, CMPS)
  const cookieBannerText = /çerez|cookie/i.test(html) && /kabul|accept|onay|consent/i.test(html)

  const title = decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, ' ').trim() || '')
  const siteName = decodeEntities(metaContent(html, 'og:site_name') || '') || title.split(/\s[|–—\-·:]\s|\|/)[0].trim() || host

  const emails = uniq(all(html, /mailto:([^"'?\s>]+)/gi).map((e) => decodeURIComponent(e).toLowerCase())).slice(0, 3)
  const phones = uniq(all(html, /href=["']tel:([^"']+)["']/gi).map((p) => decodeURIComponent(p).replace(/\s+/g, ''))).slice(0, 3)

  return {
    siteName: siteName.slice(0, 80),
    title: title.slice(0, 160),
    platform: firstMatch(html, PLATFORMS),
    tracking: {
      gtmIds,
      ga4Ids,
      adsIds,
      adsTag,
      uaIds,
      metaPixel,
      metaPixelIds,
      tiktok: /analytics\.tiktok\.com|ttq\.load/.test(both),
      linkedin: /snap\.licdn\.com|_linkedin_partner_id/.test(both),
      clarity: /clarity\.ms/.test(both),
      hotjar: /static\.hotjar\.com|_hjSettings/.test(both),
      yandex: /mc\.yandex\.ru/.test(both),
      serverSide,
      consentV2,
      consentAny,
      cmp,
      cookieBannerText,
    },
    seo: {
      https: finalUrl.startsWith('https://'),
      viewport: /<meta[^>]+name=["']viewport["']/i.test(html),
      description: Boolean(metaContent(html, 'description')),
      jsonLd: /application\/ld\+json/i.test(html),
      canonical: /<link[^>]+rel=["']canonical["']/i.test(html),
    },
    contact: {
      whatsapp: /wa\.me\/|api\.whatsapp\.com|web\.whatsapp\.com/i.test(html),
      tel: phones.length > 0,
      form: /<form\b/i.test(html),
      emails,
      phones,
    },
  }
}

// ── Puanlama: yüksek skor = daha fazla çözülebilir eksik = daha iyi aday ─────
function score(d, ms) {
  const t = d.tracking
  const adSignal = t.adsTag || t.metaPixel || t.tiktok || t.linkedin
  const anyTracking = t.gtmIds.length || t.ga4Ids.length || adSignal
  const gaps = []
  const add = (points, key, text, service) => gaps.push({ points, key, text, service })

  if (!t.ga4Ids.length) add(20, 'ga4', 'GA4 kurulu değil: ziyaretçi ve dönüşüm verisi toplanmıyor.', 'Ölçüm altyapısı')
  if (t.uaIds.length && !t.ga4Ids.length) add(5, 'ua', 'Eski Universal Analytics kodu duruyor; bu sistem 2023’te kapandı.', 'Ölçüm altyapısı')
  if (!t.gtmIds.length) add(10, 'gtm', 'Google Etiket Yöneticisi yok: her takip değişikliği için yazılımcı gerekiyor.', 'Ölçüm altyapısı')
  if (anyTracking && !t.consentV2) {
    add(15, 'consent', t.cmp
      ? `Çerez aracı (${t.cmp}) var ama Consent Mode v2 sinyali görünmüyor: Google Ads dönüşüm ve kitle verisi kaybı.`
      : 'Consent Mode v2 yok: Google Ads dönüşüm ve kitle verisi kaybediliyor, KVKK açısından da risk var.', 'Consent Mode v2')
  }
  if (!t.cmp && !t.cookieBannerText && !t.consentAny) add(5, 'cmp', 'Çerez onay bildirimi bulunamadı (KVKK).', 'Consent Mode v2')
  if (adSignal && !t.serverSide) add(12, 'sgtm', 'Reklam etiketleri var ama sunucu taraflı takip yok: iOS ve reklam engelleyiciler yüzünden dönüşümlerin bir kısmı kayboluyor.', 'Sunucu taraflı takip')
  if (t.adsTag && !t.ga4Ids.length) add(5, 'ads-noga4', 'Google Ads etiketi var ama GA4 yok: reklamın site içi etkisi ölçülemiyor.', 'Ölçüm altyapısı')
  if (!d.seo.https) add(10, 'https', 'Site HTTPS kullanmıyor: tarayıcı “güvenli değil” uyarısı gösteriyor.', 'Web')
  if (!d.seo.viewport) add(10, 'mobile', 'Mobil uyumluluk etiketi (viewport) yok.', 'Web')
  if (ms > SLOW_MS) add(10, 'speed', `Ana sayfa yavaş yanıt veriyor (${(ms / 1000).toFixed(1)} sn).`, 'Web')
  if (!d.seo.description) add(3, 'desc', 'Meta açıklaması yok (Google sonuçlarında kötü görünüm).', 'SEO')
  if (!d.seo.jsonLd) add(4, 'jsonld', 'Yapılandırılmış veri (schema) yok: zengin sonuç ve yapay zekâ aramalarında görünürlük düşük.', 'SEO')
  if (!d.contact.whatsapp && !d.contact.tel && !d.contact.form) add(5, 'contact', 'Ana sayfada hızlı iletişim yolu (WhatsApp, telefon, form) yok.', 'Dönüşüm')

  gaps.sort((a, b) => b.points - a.points)
  const raw = gaps.reduce((s, g) => s + g.points, 0)
  const total = Math.min(100, Math.round(raw * (adSignal ? 1.3 : 1)))
  const priority = adSignal && total >= 30 ? 'sicak' : total >= 30 ? 'ilik' : 'soguk'
  return { score: total, priority, adSignal, gaps }
}

export function outreachDraft(r) {
  const t = r.tracking
  const channels = [t.adsTag && 'Google Ads', t.metaPixel && 'Meta', t.tiktok && 'TikTok', t.linkedin && 'LinkedIn'].filter(Boolean)
  const top = r.gaps.slice(0, 3).map((g) => `• ${g.text}`).join('\n')
  const adsLine = channels.length
    ? `Sitenizde ${channels.length > 1 ? `${channels.slice(0, -1).join(', ')} ve ${channels.at(-1)}` : channels[0]} reklam etiketleri gördüm, yani reklama yatırım yapıyorsunuz. `
    : ''
  return `Merhaba,

${r.siteName} sitenizi inceledim. ${adsLine}Gözüme çarpan birkaç önemli nokta var:

${top}

Bunlar reklam bütçenizin bir kısmının ölçülmeden harcanmasına ve kaçan müşterilere yol açıyor. İsterseniz 15 dakikalık ücretsiz bir görüşmede nasıl düzeltileceğini göstereyim.

Şükrü Gençoğlu
https://www.sukrugencoglu.com`
}

export async function scanSite(input) {
  const url = normalizeInput(input)
  if (!url) return { input, ok: false, error: 'Geçersiz adres.' }
  try {
    const page = await safeFetch(url, PAGE_TIMEOUT)
    if (!page.ok) return { input, url, ok: false, error: `Site ${page.status} döndürdü.` }

    const gtmIds = all(page.text, /\b(GTM-[A-Z0-9]{4,9})\b/g).slice(0, 3)
    const gtmText = (await Promise.all(gtmIds.map(fetchGtmContainer))).join('\n')

    const d = detect(page.text, gtmText, page.finalUrl)
    const s = score(d, page.ms)
    const result = {
      input,
      url: page.finalUrl,
      ok: true,
      ms: page.ms,
      kb: Math.round(page.text.length / 1024),
      gtmRead: gtmText.length > 0,
      ...d,
      ...s,
      scannedAt: new Date().toISOString(),
    }
    return { ...result, draft: outreachDraft(result) }
  } catch (e) {
    const msg = e?.name === 'AbortError' ? 'Zaman aşımı: site yanıt vermedi.'
      : e?.cause?.code === 'ENOTFOUND' || e?.code === 'ENOTFOUND' ? 'Alan adı bulunamadı.'
      : e?.message || 'Site taranamadı.'
    return { input, url, ok: false, error: msg }
  }
}
