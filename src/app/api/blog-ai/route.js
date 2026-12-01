// app/api/blog-ai/route.js
// Blog sihirbazı için Claude destekli öneri uçları.
// action = 'suggest_titles' | 'suggest_category_tags' | 'suggest_summary'
//        | 'generate_draft_from_keyword' | 'translate_to_en'

import { NextResponse } from 'next/server'
import { isStudyoRequest, studyoUnauthorized } from '@/lib/studyo-session'

const CATEGORIES = ['genel', 'gtm', 'analytics', 'cro', 'otomasyon', 'reklam', 'seo', 'eticaret', 'fullstack']

const PERSONA = `Sen sukrugencoglu.com için içerik üreten bir SEO uzmanı ve dijital pazarlama yazarısın.
Hedef kitle: Türkiye'deki KOBİ sahipleri, e-ticaret operatörleri, dijital pazarlama yöneticileri.
Türkçe yazıyorsun, samimi ama profesyonel.
Yapay zeka tarafından yazıldığı belli olmayan, deneyime dayalı içerik üretiyorsun.
Asla "bu yazıda", "bu makalede", "günümüzde" gibi yapay AI klişeleri kullanmıyorsun.`

async function callClaude(prompt, maxTokens = 800, systemPrompt = null) {
  const messages = [{ role: 'user', content: prompt }]
  const body = {
    model: 'claude-sonnet-5',
    max_tokens: maxTokens,
    messages,
  }
  if (systemPrompt) body.system = systemPrompt

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.error?.message || `Claude API hatası (${response.status})`)
  }
  const data = await response.json()
  return data.content?.[0]?.text || ''
}

function extractJson(text) {
  if (!text) return null
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  const raw = fenceMatch ? fenceMatch[1] : text
  const firstBrace = raw.search(/[\[{]/)
  if (firstBrace === -1) return null
  const candidate = raw.slice(firstBrace).trim()
  try {
    return JSON.parse(candidate)
  } catch {
    const lastBrace = Math.max(candidate.lastIndexOf(']'), candidate.lastIndexOf('}'))
    if (lastBrace === -1) return null
    try {
      return JSON.parse(candidate.slice(0, lastBrace + 1))
    } catch {
      return null
    }
  }
}

export async function POST(request) {
  if (!isStudyoRequest(request)) return studyoUnauthorized()
  try {
    const body = await request.json()
    const { action } = body
    if (!action) return NextResponse.json({ error: 'action gerekli' }, { status: 400 })

    // ── Yeni: Anahtar kelimeden taslak ─────────────────────────────
    if (action === 'generate_draft_from_keyword') {
      const { keyword, pillar = 'genel', targetLength = 800 } = body
      if (!keyword || keyword.trim().length < 3) {
        return NextResponse.json({ error: 'keyword gerekli (en az 3 karakter)' }, { status: 400 })
      }
      const prompt = `Aşağıdaki anahtar kelime için bir blog yazısı taslağı yaz:

Anahtar kelime: ${keyword}
Pillar (ana konu): ${pillar}
Hedef uzunluk: ${targetLength} kelime
Dil: Türkçe

Kurallar:
- Markdown formatında yaz, ## H2 ve ### H3 yapı kullan
- Anahtar kelimeyi başlıkta ve ilk paragrafta doğal şekilde geçir
- Yoğunluk: %1-2 — anahtar kelime varyantları kullan, kelime stuffing yapma
- 3-5 ana bölüm (H2), her bölümde 2-3 alt nokta
- Pratik örnekler ver, kod bloğu ya da liste kullanmaktan çekinme
- Sonda kısa bir CTA paragrafı ekle (maks 2 cümle)
- İç bağlantı önerisi olarak metnin içine [[link: SLUG]] etiketleri bırak (3-5 adet)

Sadece şu JSON formatında dön, başka açıklama ekleme:
{
  "titleTR": "...",
  "summaryTR": "150 karakterlik meta description özeti",
  "contentTR": "## Başlık\\n\\nMarkdown gövde...",
  "suggestedTags": ["etiket1", "etiket2", "etiket3"],
  "suggestedCategory": "${CATEGORIES.join(' | ')}"
}`
      const text = await callClaude(prompt, 4000, PERSONA)
      const parsed = extractJson(text)
      if (!parsed || !parsed.contentTR) {
        return NextResponse.json({ error: 'Taslak üretilemedi', raw: text }, { status: 502 })
      }
      return NextResponse.json({
        titleTR: parsed.titleTR || '',
        summaryTR: parsed.summaryTR || '',
        contentTR: parsed.contentTR || '',
        suggestedTags: Array.isArray(parsed.suggestedTags)
          ? parsed.suggestedTags.map(t => String(t).trim().toLowerCase()).slice(0, 8)
          : [],
        suggestedCategory: CATEGORIES.includes(parsed.suggestedCategory) ? parsed.suggestedCategory : 'genel',
      })
    }

    // ── Yeni: TR → EN çeviri ────────────────────────────────────────
    if (action === 'translate_to_en') {
      const { titleTR, summaryTR, contentTR } = body
      if (!contentTR || contentTR.trim().length < 20) {
        return NextResponse.json({ error: 'contentTR gerekli (en az 20 karakter)' }, { status: 400 })
      }
      const prompt = `Sen profesyonel bir teknik çevirmensin. Aşağıdaki Türkçe blog yazısını,
İngilizce konuşan kullanıcılar için doğal İngilizceye çevir.

Kurallar:
- Markdown yapısını koru (başlıklar, listeler, kod blokları)
- Kelime kelime çevirme — yerel kullanıma uygun şekilde uyarla
- SEO anahtar kelimelerini hedef pazara uyarla (örn: "google ads yönetimi" → "google ads management")
- Linkleri ve [[link: ...]] etiketlerini değiştirme

Türkçe metin:
Title: ${titleTR || ''}
Summary: ${summaryTR || ''}
Content:
"""
${contentTR.slice(0, 10000)}
"""

Sadece şu JSON formatında dön:
{
  "titleEN": "...",
  "summaryEN": "...",
  "contentEN": "..."
}`
      const text = await callClaude(prompt, 4000)
      const parsed = extractJson(text)
      if (!parsed || !parsed.contentEN) {
        return NextResponse.json({ error: 'Çeviri üretilemedi', raw: text }, { status: 502 })
      }
      return NextResponse.json({
        titleEN: parsed.titleEN || '',
        summaryEN: parsed.summaryEN || '',
        contentEN: parsed.contentEN || '',
      })
    }

    // ── Yeni: Kapak görseli için prompt önerisi ────────────────────
    if (action === 'suggest_image_prompt') {
      const { title = '', content = '' } = body
      const titleClean = String(title).trim()
      const contentClean = String(content).trim().slice(0, 1500)
      if (!titleClean && contentClean.length < 20) {
        return NextResponse.json({ error: 'Başlık veya içerik gerekli' }, { status: 400 })
      }
      const sys = `You craft concise visual prompts for blog cover images.
Output an editorial illustration prompt: flat modern style, clean composition, no text in the image, brand-friendly color palette (warm neutrals, soft blues/oranges).
Keep it under 60 words. English only. No quotes, no preface.`
      const prompt = `Blog post (Turkish):
Title: ${titleClean || '(untitled)'}
Excerpt:
"""
${contentClean}
"""

Return ONLY a JSON object: {"prompt":"..."}`
      const text = await callClaude(prompt, 300, sys)
      const parsed = extractJson(text)
      const imgPrompt = parsed && typeof parsed.prompt === 'string' ? parsed.prompt.trim() : ''
      if (!imgPrompt) {
        return NextResponse.json({ error: 'Prompt üretilemedi', raw: text }, { status: 502 })
      }
      return NextResponse.json({ prompt: imgPrompt })
    }

    // ── Mevcut: Başlık önerisi ─────────────────────────────────────
    const { contentTR } = body
    if (!contentTR || contentTR.trim().length < 20) {
      return NextResponse.json({ error: 'İçerik çok kısa (en az 20 karakter)' }, { status: 400 })
    }
    const snippet = contentTR.slice(0, 6000)

    if (action === 'suggest_titles') {
      const prompt = `Aşağıdaki Türkçe blog yazısı için tam 2 farklı başlık öner. Her biri kısa (60 karakter altı), net, SEO dostu ve tıklanabilir olsun. Ek açıklama yazma. Sadece JSON dizi döndür: ["Başlık 1","Başlık 2"]

METİN:
"""
${snippet}
"""`
      const text = await callClaude(prompt, 300)
      const parsed = extractJson(text)
      const titles = Array.isArray(parsed) ? parsed.filter(t => typeof t === 'string' && t.trim()).slice(0, 2) : []
      if (titles.length < 2) {
        return NextResponse.json({ error: 'Başlık üretilemedi', raw: text }, { status: 502 })
      }
      return NextResponse.json({ titles })
    }

    if (action === 'suggest_category_tags') {
      const prompt = `Aşağıdaki Türkçe blog yazısını analiz et. Şu iki şeyi üret:
1) Aşağıdaki kategori listesinden en uygun OLANI seç: ${CATEGORIES.join(', ')}
2) 5-8 adet kısa (1-2 kelime) Türkçe etiket üret. Küçük harf, # kullanma.

Sadece JSON döndür, ek yazı yazma:
{"category":"genel","tags":["etiket1","etiket2"]}

METİN:
"""
${snippet}
"""`
      const text = await callClaude(prompt, 400)
      const parsed = extractJson(text)
      if (!parsed || typeof parsed !== 'object') {
        return NextResponse.json({ error: 'Öneri üretilemedi', raw: text }, { status: 502 })
      }
      const category = CATEGORIES.includes(parsed.category) ? parsed.category : 'genel'
      const tags = Array.isArray(parsed.tags)
        ? parsed.tags.filter(t => typeof t === 'string' && t.trim()).map(t => t.trim().toLowerCase()).slice(0, 8)
        : []
      return NextResponse.json({ category, tags })
    }

    if (action === 'suggest_summary') {
      const prompt = `Aşağıdaki Türkçe blog yazısı için 1-2 cümlelik kısa bir özet yaz (max 220 karakter). Kart görünümünde gösterilecek. Sadece düz metin döndür, tırnak ya da başlık ekleme.

METİN:
"""
${snippet}
"""`
      const text = await callClaude(prompt, 250)
      const summary = text.trim().replace(/^["']|["']$/g, '').slice(0, 280)
      if (!summary) return NextResponse.json({ error: 'Özet üretilemedi' }, { status: 502 })
      return NextResponse.json({ summary })
    }

    if (action === 'suggest_social_posts') {
      const { titleTR = '', summaryTR = '', tags = [], url = '' } = body
      const postUrl = url || 'https://www.sukrugencoglu.com/tr/blog'
      const tagStr = Array.isArray(tags) && tags.length
        ? tags.slice(0, 4).map(t => '#' + String(t).replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ]/g, '')).join(' ')
        : '#DijitalPazarlama #GoogleAds #GrowthEngineering'

      const prompt = `Aşağıdaki yeni blog yazısı için LinkedIn ve X (Twitter) paylaşım metinleri hazırla.

Başlık: ${titleTR}
Özet: ${summaryTR}
Yazı Linki (Sadece X için): ${postUrl}
Etiketler: ${tagStr}

Kurallar:
1) LinkedIn metni (linkedinText):
   - İlk satır güçlü, merak uyandıran bir kanca (hook) olsun.
   - Yazıdan 3-4 maddelik net çıkarım (• veya → ile) içersin.
   - Samimi, deneyime dayalı bir Growth Engineer (Şükrü Gençoğlu) ağzıyla yazılsın.
   - KESİNLİKLE metnin içine URL / link EKLEME (çünkü LinkedIn paylaşımın altında site kartı kutucuğunu otomatik gösteriyor). Link yerine sonda "Detaylar aşağıdaki makale kartında 👇" benzeri kısa bir yönlendirme ve 3-4 hashtag yer alsın.
   - Toplam 600-1100 karakter arası olsun.
2) X / Twitter metni (xText):
   - Maksimum 240 karakter olsun (link dahil toplam 275 karakteri kesinlikle geçmesin!).
   - Vurucu tek bir içgörü + yazı linki (${postUrl}) + en fazla 2 hashtag içersin.

Sadece şu JSON formatında dön, başka hiçbir açıklama yazma:
{
  "linkedinText": "...",
  "xText": "..."
}`
      const text = await callClaude(prompt, 1000, PERSONA)
      const parsed = extractJson(text)
      if (!parsed || (!parsed.linkedinText && !parsed.xText)) {
        return NextResponse.json({ error: 'Sosyal medya metni üretilemedi', raw: text }, { status: 502 })
      }
      const cleanLinkedinText = (parsed.linkedinText || '')
        .replace(/https?:\/\/\S+/gi, '')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
      return NextResponse.json({
        linkedinText: cleanLinkedinText,
        xText: parsed.xText || '',
      })
    }

    return NextResponse.json({ error: 'Bilinmeyen action' }, { status: 400 })
  } catch (err) {
    console.error('blog-ai hatası:', err)
    return NextResponse.json({ error: err.message || 'Sunucu hatası' }, { status: 500 })
  }
}
