// app/api/insaat-ai/route.js
// İnşaat malzemeleri sektörü için Gemini destekli 4 demo araç + soğuk mesaj üretici.
// action: 'teklif' | 'fiyat_listesi' | 'metraj' | 'takip' | 'soguk_mesaj'

import { NextResponse } from 'next/server'
import { isStudyoRequest, studyoUnauthorized } from '@/lib/studyo-session'

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
const MAX_INLINE_BYTES = 12 * 1024 * 1024 // 12 MB (inline_data için güvenli sınır)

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

async function callGemini({
  parts,
  systemInstruction,
  model = DEFAULT_MODEL,
  responseMimeType = null,
  temperature = 0.2,
}) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY tanımlı değil. .env.local ve Vercel ortam değişkenlerine GEMINI_API_KEY ekleyin.'
    )
  }

  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature,
      ...(responseMimeType ? { responseMimeType } : {}),
    },
  }

  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] }
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    const msg = err?.error?.message || `Gemini API hatası (${res.status})`
    throw new Error(msg)
  }

  const data = await res.json()
  const text =
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text || '')
      .join('')
      .trim() || ''

  if (!text) {
    const reason = data?.candidates?.[0]?.finishReason || 'boş yanıt'
    throw new Error(`Gemini yanıt üretemedi (${reason})`)
  }
  return text
}

function buildFilePart(file) {
  if (!file || !file.base64 || !file.mimeType) return null
  const approxBytes = Math.floor((file.base64.length * 3) / 4)
  if (approxBytes > MAX_INLINE_BYTES) {
    throw new Error('Dosya çok büyük (en fazla 12 MB desteklenir).')
  }
  return {
    inlineData: {
      mimeType: String(file.mimeType),
      data: String(file.base64),
    },
  }
}

export async function POST(request) {
  if (!isStudyoRequest(request)) return studyoUnauthorized()

  try {
    const body = await request.json()
    const { action } = body
    if (!action) {
      return NextResponse.json({ error: 'action parametresi gerekli' }, { status: 400 })
    }

    // ── 1) WhatsApp Teklif ve Sipariş Asistanı ─────────────────────────────
    if (action === 'teklif') {
      const {
        firmaAdi = 'Örnek Yapı Market',
        musteriMesaji = '',
        fiyatListesi = '',
        kdvOrani = 20,
        file = null,
      } = body

      if (!musteriMesaji.trim() && !file) {
        return NextResponse.json(
          { error: 'Müşteri mesajı yazın veya ses/fotoğraf dosyası yükleyin.' },
          { status: 400 }
        )
      }

      const system = `Sen ${firmaAdi} için çalışan uzman bir inşaat malzemeleri satış asistanısın.
Görevin: Müşteriden gelen metin, ses kaydı veya el yazısı malzeme listesi fotoğrafını analiz edip verilen güncel fiyat listesiyle eşleştirmek ve satış temsilcisinin onayına hazır teklif taslağı üretmek.
Kurallar:
- Yalnızca verilen fiyat listesindeki fiyatları kullan; fiyat uydurma.
- Listede bulunmayan veya miktarı belirsiz ürünleri "teyit_gerekli": true olarak işaretle ve birim fiyatı 0 bırak.
- Ara toplam, %${Number(kdvOrani) || 20} KDV ve genel toplamı doğru hesapla.
- Ayrıca müşteriye WhatsApp'tan doğrudan gönderilebilecek kısa, nazik ve net bir Türkçe teklif mesajı hazırla.
- Sadece geçerli JSON döndür.`

      const prompt = `GÜNCEL FİYAT LİSTESİ:
"""
${fiyatListesi || 'Fiyat listesi verilmedi.'}
"""

MÜŞTERİ TALEBİ (METİN):
"""
${musteriMesaji || '(Ekli ses/fotoğraf dosyasını incele)'}
"""

İstenen JSON şeması:
{
  "transkript_veya_ozet": "Ses kaydı veya fotoğraftan anlaşılan ham talep özeti",
  "kalemler": [
    {
      "urun": "Ürün adı",
      "miktar": 10,
      "birim": "torba",
      "birim_fiyat": 250,
      "tutar": 2500,
      "teyit_gerekli": false,
      "not": ""
    }
  ],
  "ara_toplam": 2500,
  "kdv_orani": ${Number(kdvOrani) || 20},
  "kdv_tutari": 500,
  "genel_toplam": 3000,
  "eksik_veya_belirsiz": ["Varsa teyit edilmesi gereken noktalar"],
  "whatsapp_mesaji": "Müşteriye gönderilecek hazır WhatsApp teklif mesajı"
}`

      const parts = [{ text: prompt }]
      const filePart = buildFilePart(file)
      if (filePart) parts.push(filePart)

      const raw = await callGemini({
        parts,
        systemInstruction: system,
        responseMimeType: 'application/json',
        temperature: 0.1,
      })
      const parsed = extractJson(raw)
      if (!parsed) {
        return NextResponse.json({ error: 'Teklif JSON formatında üretilemedi', raw }, { status: 502 })
      }
      return NextResponse.json({ ok: true, data: parsed })
    }

    // ── 2) Tedarikçi Fiyat Listesi & İrsaliye Okuma ────────────────────────
    if (action === 'fiyat_listesi') {
      const { eskiListe = '', yeniListeMetin = '', file = null } = body
      if (!yeniListeMetin.trim() && !file) {
        return NextResponse.json(
          { error: 'Yeni tedarikçi fiyat listesini yapıştırın veya PDF/görsel yükleyin.' },
          { status: 400 }
        )
      }

      const system = `Sen inşaat malzemeleri bayileri için tedarikçi fiyat listesi ve irsaliye okuma uzmanısın.
Görevin: Gelen yeni PDF/görsel/metin fiyat listesindeki ürünleri temiz bir tabloya çıkarmak; eğer eski fiyat listesi de verildiyse ürün bazında zam/indirim oranını hesaplayıp patron özeti çıkarmak.
Kurallar:
- Fiyatları saf sayı (number) olarak yaz (TL sembolü koyma).
- Eski listede eşleşen ürün varsa eski_fiyat ve degisim_yuzde alanlarını hesapla; yoksa null bırak.
- Sadece geçerli JSON döndür.`

      const prompt = `ESKİ FİYAT LİSTESİ (Karşılaştırma için, boş olabilir):
"""
${eskiListe || '(Eski liste verilmedi)'}
"""

YENİ TEDARİKÇİ LİSTESİ (METİN):
"""
${yeniListeMetin || '(Ekli PDF/görsel dosyasını oku)'}
"""

İstenen JSON şeması:
{
  "tedarikci_veya_donem": "Tespit edilen marka/tedarikçi veya tarih bilgisi",
  "urunler": [
    {
      "urun_kodu": "KOD-01",
      "urun_adi": "Ürün adı",
      "birim": "adet",
      "eski_fiyat": 100,
      "yeni_fiyat": 115,
      "degisim_yuzde": 15,
      "para_birimi": "TRY"
    }
  ],
  "ozet": {
    "toplam_urun": 10,
    "ortalama_zam_yuzde": 12.5,
    "yuksek_zam_sayisi": 3,
    "patron_ozeti": "Yöneticiye WhatsApp'tan atılabilecek 2-3 cümlelik özet"
  }
}`

      const parts = [{ text: prompt }]
      const filePart = buildFilePart(file)
      if (filePart) parts.push(filePart)

      const raw = await callGemini({
        parts,
        systemInstruction: system,
        responseMimeType: 'application/json',
        temperature: 0.1,
      })
      const parsed = extractJson(raw)
      if (!parsed) {
        return NextResponse.json({ error: 'Liste ayrıştırılamadı', raw }, { status: 502 })
      }
      return NextResponse.json({ ok: true, data: parsed })
    }

    // ── 3) 7/24 Teknik Ürün ve Metraj Danışmanı ────────────────────────────
    if (action === 'metraj') {
      const { soru = '', katalog = '', fireOrani = 10 } = body
      if (!soru.trim()) {
        return NextResponse.json({ error: 'Müşteri sorusunu veya alan bilgisini girin.' }, { status: 400 })
      }

      const system = `Sen bir yapı market ve inşaat malzemeleri teknik danışmanısın.
Kurallar:
- Öncelikle verilen firma kataloğu ve sarfiyat föylerine göre yanıt ver.
- Alan (m²) veya uygulama bilgisi verildiyse %${Number(fireOrani) || 10} fire payı ekleyerek net paket/torba/kova adedi hesapla (yukarı yuvarla).
- Sepet tutarını artıracak tamamlayıcı ürünleri (astar, derz, file, dübel, bant vb.) mutlaka öner.
- Katalogda olmayan bir teknik detay varsa uydurma, "Satış ekibimizle teyit edilmelidir" diye belirt.
- Sadece geçerli JSON döndür.`

      const prompt = `FİRMA KATALOĞU VE SARFİYAT BİLGİLERİ:
"""
${katalog || 'Standart inşaat sarfiyat bilgisi kullan, katalog dışı olduğunu belirt.'}
"""

MÜŞTERİ SORUSU:
"""
${soru}
"""

İstenen JSON şeması:
{
  "kisa_yanit": "Müşteriye doğrudan verilecek anlaşılır teknik yanıt",
  "hesaplama_kalemleri": [
    {
      "malzeme": "Malzeme adı",
      "sarfiyat": "Örn: 4.5 kg/m²",
      "fire_dahil_miktar": "Örn: 24 torba (25 kg)",
      "not": ""
    }
  ],
  "tamamlayici_urunler": ["Önerilen tamamlayıcı ürün 1", "Önerilen tamamlayıcı ürün 2"],
  "uygulama_ipuclari": ["Usta/müşteri için 1-2 pratik uyarı"]
}`

      const raw = await callGemini({
        parts: [{ text: prompt }],
        systemInstruction: system,
        responseMimeType: 'application/json',
        temperature: 0.2,
      })
      const parsed = extractJson(raw)
      if (!parsed) {
        return NextResponse.json({ error: 'Teknik analiz üretilemedi', raw }, { status: 502 })
      }
      return NextResponse.json({ ok: true, data: parsed })
    }

    // ── 4) Teklif Takip ve Müşteri Geri Kazanım ────────────────────────────
    if (action === 'takip') {
      const {
        musteriAdi = '',
        firmaAdi = '',
        urunler = '',
        teklifTutari = '',
        gecenGun = 3,
        musteriCevabi = '',
      } = body

      if (!urunler.trim() && !musteriCevabi.trim()) {
        return NextResponse.json(
          { error: 'Teklif edilen ürünleri veya müşteri cevabını girin.' },
          { status: 400 }
        )
      }

      const system = `Sen inşaat malzemeleri B2B/toptan satış takip uzmanısın.
Görevin:
1) Verilen teklif için baskıcı olmayan, samimi, kısa (en fazla 2-3 cümle) bir WhatsApp takip mesajı üretmek.
2) Eğer müşteriden gelen bir cevap metni varsa niyetini sınıflandırmak ("Sıcak", "Fiyat Yüksek", "Erteledi", "Kaybedildi", "Bilgi İstiyor") ve satış temsilcisine bir sonraki aksiyonu önermek.
Sadece geçerli JSON döndür.`

      const prompt = `Müşteri: ${musteriAdi || 'Müşteri'} ${firmaAdi ? `(${firmaAdi})` : ''}
Teklif Edilen Ürünler: ${urunler || '-'}
Teklif Tutarı: ${teklifTutari || 'Belirtilmedi'}
Tekliften Bu Yana Geçen Gün: ${gecenGun}
Müşterinin Cevabı (varsa): ${musteriCevabi || '(Henüz cevap yok)'}

İstenen JSON şeması:
{
  "takip_mesaji_whatsapp": "Müşteriye atılacak kısa ve doğal WhatsApp mesajı",
  "alternatif_mesaj": "Daha resmi veya farklı açılı kısa alternatif mesaj",
  "niyet_analizi": {
    "durum": "Cevap Yok | Sıcak | Fiyat Yüksek | Erteledi | Bilgi İstiyor | Kaybedildi",
    "aciklama": "Kısa değerlendirme",
    "onerilen_aksiyon": "Satış temsilcisinin atması gereken net adım"
  }
}`

      const raw = await callGemini({
        parts: [{ text: prompt }],
        systemInstruction: system,
        responseMimeType: 'application/json',
        temperature: 0.4,
      })
      const parsed = extractJson(raw)
      if (!parsed) {
        return NextResponse.json({ error: 'Takip mesajı üretilemedi', raw }, { status: 502 })
      }
      return NextResponse.json({ ok: true, data: parsed })
    }

    // ── 5) Kişiselleştirilmiş Soğuk Mesaj Üretici ──────────────────────────
    if (action === 'soguk_mesaj') {
      const {
        hedefFirma = '',
        yetkiliAdi = '',
        altSektor = 'Yapı Market / Toptan İnşaat Malzemeleri',
        kanal = 'WhatsApp',
        odakCozum = 'WhatsApp Teklif Asistanı',
        gonderenAdi = 'Şükrü Gençoğlu',
        ekNot = '',
      } = body

      if (!hedefFirma.trim()) {
        return NextResponse.json({ error: 'Hedef firma adını girin.' }, { status: 400 })
      }

      const system = `Sen Türkiye'deki inşaat malzemeleri bayilerine ve yapı marketlere yapay zeka otomasyon hizmeti satan bir B2B satış stratejistisin.
Kurallar:
- "Yapay zeka", "LLM", "Gemini", "otomasyon" gibi teknik jargonları öne çıkarma.
- Doğrudan teklif hızı, WhatsApp yoğunluğu, kaçan satışlar ve zaman tasarrufu üzerinden konuş.
- Doğal, kısa, samimi ve robotik olmayan bir Türkçe kullan.
- Mesajın sonunda risksiz bir mikro teklif (ör. "kendi ürünlerinizle 2 dakikalık demo göndereyim") olsun.
- Sadece geçerli JSON döndür.`

      const prompt = `Hedef Firma: ${hedefFirma}
Yetkili: ${yetkiliAdi || 'Yetkili'}
Alt Sektör: ${altSektor}
Kanal: ${kanal}
Odak Çözüm: ${odakCozum}
Gönderen: ${gonderenAdi}
Ek Not / Gözlem: ${ekNot || 'Yok'}

İstenen JSON şeması:
{
  "konu": "E-posta ise konu başlığı, değilse boş string",
  "mesaj": "Gönderime hazır ilk soğuk mesaj",
  "takip_3_gun": "3 gün sonra cevap gelmezse atılacak kısa takip mesajı",
  "telefon_acilisi": "Telefonla aranır veya dükkana gidilirse 30 saniyelik açılış cümlesi"
}`

      const raw = await callGemini({
        parts: [{ text: prompt }],
        systemInstruction: system,
        responseMimeType: 'application/json',
        temperature: 0.6,
      })
      const parsed = extractJson(raw)
      if (!parsed) {
        return NextResponse.json({ error: 'Soğuk mesaj üretilemedi', raw }, { status: 502 })
      }
      return NextResponse.json({ ok: true, data: parsed })
    }

    return NextResponse.json({ error: `Bilinmeyen action: ${action}` }, { status: 400 })
  } catch (err) {
    console.error('insaat-ai hatası:', err)
    return NextResponse.json(
      { error: err.message || 'Sunucu hatası' },
      { status: 500 }
    )
  }
}
