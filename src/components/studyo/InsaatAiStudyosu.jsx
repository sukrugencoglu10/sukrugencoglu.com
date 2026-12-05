'use client'

// components/studyo/InsaatAiStudyosu.jsx
// İnşaat malzemeleri sektörü için Gemini destekli 4 canlı demo aracı + soğuk mesaj stüdyosu.

import { useEffect, useState, useSyncExternalStore } from 'react'

const TABS = [
  { id: 'teklif', label: '1. WhatsApp Teklif', icon: '💬' },
  { id: 'fiyat_listesi', label: '2. Fiyat Listesi / PDF', icon: '📄' },
  { id: 'metraj', label: '3. Teknik & Metraj', icon: '📐' },
  { id: 'takip', label: '4. Teklif Takip', icon: '🔔' },
  { id: 'soguk_mesaj', label: '5. Soğuk Mesajlar', icon: '✉️' },
]

// ─── Örnek başlangıç verileri (canlı demo için anında hazır) ──────────────────
const SAMPLE_FIYAT_LISTESI = `Seramik Yapıştırıcı C2TE (25 kg) | torba | 245 TL
Esnek Derz Dolgusu Gri (20 kg) | torba | 310 TL
60x120 Mat Rektifiye Granit Seramik | m2 | 680 TL
Dış Cephe Mantolama Yapıştırıcı (25 kg) | torba | 220 TL
Dış Cephe Sıva Harcı (25 kg) | torba | 235 TL
Sıva Filesi 160 gr (50 m2 rulo) | rulo | 1450 TL
Mantolama Dübeli 10 cm (250 adet kutu) | kutu | 490 TL
Silikonlu Dış Cephe Boyası (15 L) | kova | 2650 TL
Dış Cephe Astarı (15 L) | kova | 1350 TL
XPS Isı Yalıtım Levhası 5 cm (paket 6 m2) | paket | 780 TL`

const SAMPLE_MUSTERI_MESAJI = `Selam usta, şantiyeye acil 85 m2 60x120 mat granit seramik, 30 torba C2TE yapıştırıcı, 5 torba gri derz dolgusu bir de 2 kova dış cephe silikonlu boya lazım. Yarın sabaha teslim fiyat ne olur?`

const SAMPLE_ESKI_LISTE = `YAP-01 | Seramik Yapıştırıcı C2TE 25kg | torba | 220
DRZ-02 | Esnek Derz Dolgusu 20kg | torba | 280
SRM-60 | 60x120 Mat Granit Seramik | m2 | 620
MNT-01 | Mantolama Yapıştırıcı 25kg | torba | 195
BYA-15 | Silikonlu Dış Cephe Boyası 15L | kova | 2300`

const SAMPLE_YENI_LISTE = `YAP-01 | Seramik Yapıştırıcı C2TE 25kg | torba | 245 TL
DRZ-02 | Esnek Derz Dolgusu 20kg | torba | 310 TL
SRM-60 | 60x120 Mat Granit Seramik | m2 | 680 TL
MNT-01 | Mantolama Yapıştırıcı 25kg | torba | 230 TL
BYA-15 | Silikonlu Dış Cephe Boyası 15L | kova | 2650 TL
AST-15 | Dış Cephe Astarı 15L | kova | 1350 TL`

const SAMPLE_KATALOG = `DIŞ CEPHE MANTOLAMA SARFİYAT FÖYÜ:
- XPS / EPS Levha: 1 m2 alan için 1 m2 (1 paket = 6 m2)
- Mantolama Yapıştırıcı (25 kg): 4,5 kg/m2
- Mantolama Sıvası (25 kg): 4,5 kg/m2
- Sıva Filesi (50 m2 rulo): 1,1 m2/m2 (bindirme payı dahil)
- Mantolama Dübeli: 6 adet/m2 (1 kutu = 250 adet)
- Dış Cephe Astarı (15 L): 0,20 kg/m2 (1 kova ≈ 75 m2)
- Silikonlu Dış Cephe Boyası (15 L): 0,30 L/m2 iki kat (1 kova ≈ 50 m2)

SERAMİK UYGULAMA SARFİYAT FÖYÜ:
- 60x120 Granit Seramik Yapıştırıcı C2TE (25 kg): 5 kg/m2 (çift taraflı yapıştırma)
- Esnek Derz Dolgusu (20 kg): 0,5 kg/m2`

const SAMPLE_METRAJ_SORU = `140 m2 dış cephe mantolama ve boya yapacağız. Yapıştırıcı, sıva, file, dübel, astar ve boyadan kaç paket/kova gerekir?`

// ─── Yardımcılar ──────────────────────────────────────────────────────────────
function formatTRY(n) {
  const num = Number(n)
  if (!Number.isFinite(num)) return '-'
  return num.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺'
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result || '')
      const base64 = result.includes(',') ? result.split(',')[1] : result
      resolve({
        name: file.name,
        mimeType: file.type || 'application/octet-stream',
        size: file.size,
        base64,
      })
    }
    reader.onerror = () => reject(new Error('Dosya okunamadı'))
    reader.readAsDataURL(file)
  })
}

function downloadCsv(filename, headers, rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v)
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map(esc).join(';')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

async function callInsaatAi(payload) {
  const res = await fetch('/api/insaat-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    body: JSON.stringify(payload),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `API hatası (${res.status})`)
  }
  return data.data
}

// ─── Ortak stiller ────────────────────────────────────────────────────────────
const S = {
  wrap: { maxWidth: 1080, margin: '0 auto', padding: '1.25rem 1.5rem 3rem', fontFamily: 'inherit' },
  card: {
    background: '#fff',
    border: '1px solid #e6e6e6',
    borderRadius: 12,
    padding: '1.25rem',
    marginBottom: '1rem',
  },
  label: { display: 'block', fontSize: 12, fontWeight: 600, color: '#555', marginBottom: 5 },
  input: {
    width: '100%',
    fontSize: 13.5,
    padding: '9px 11px',
    borderRadius: 8,
    border: '1px solid #d8d8d8',
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box',
    background: '#fff',
  },
  textarea: {
    width: '100%',
    fontSize: 13,
    padding: '9px 11px',
    borderRadius: 8,
    border: '1px solid #d8d8d8',
    fontFamily: 'inherit',
    outline: 'none',
    boxSizing: 'border-box',
    resize: 'vertical',
    lineHeight: 1.55,
  },
  btnPrimary: {
    padding: '10px 18px',
    background: '#111',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontSize: 13.5,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  btnSecondary: {
    padding: '7px 12px',
    background: '#f5f5f5',
    color: '#222',
    border: '1px solid #ddd',
    borderRadius: 8,
    fontSize: 12.5,
    fontWeight: 500,
    cursor: 'pointer',
    fontFamily: 'inherit',
  },
  errorBox: {
    padding: '10px 14px',
    borderRadius: 8,
    background: '#fdecec',
    border: '1px solid #f5c2c0',
    color: '#a61c1c',
    fontSize: 13,
    marginTop: 10,
  },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 10 },
  th: {
    textAlign: 'left',
    padding: '8px 10px',
    borderBottom: '1px solid #e5e5e5',
    fontSize: 11.5,
    color: '#666',
    fontWeight: 700,
    background: '#fafafa',
  },
  td: { padding: '8px 10px', borderBottom: '1px solid #f0f0f0', color: '#222', verticalAlign: 'top' },
}

function CopyButton({ text, label = 'Kopyala' }) {
  const [ok, setOk] = useState(false)
  const copy = () => {
    if (!text) return
    navigator.clipboard.writeText(text)
    setOk(true)
    setTimeout(() => setOk(false), 1600)
  }
  return (
    <button
      type="button"
      onClick={copy}
      style={{
        ...S.btnSecondary,
        borderColor: ok ? '#12b347' : '#ddd',
        color: ok ? '#0e7a35' : '#222',
        background: ok ? '#e6f6ec' : '#f5f5f5',
      }}
    >
      {ok ? '✓ Kopyalandı' : label}
    </button>
  )
}

const subscribeStandalone = (cb) => {
  const mq = window.matchMedia('(display-mode: standalone)')
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}
const getStandaloneSnapshot = () => window.matchMedia('(display-mode: standalone)').matches
const getStandaloneServerSnapshot = () => false

// ─── Ana Bileşen ──────────────────────────────────────────────────────────────
export default function InsaatAiStudyosu({ standalone = false }) {
  const [activeTab, setActiveTab] = useState('teklif')
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installedNow, setInstalledNow] = useState(false)
  const [showInstallHelp, setShowInstallHelp] = useState(false)
  const isStandaloneDisplay = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    getStandaloneServerSnapshot
  )
  const isInstalled = isStandaloneDisplay || installedNow

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onBeforeInstall = (e) => {
      e.preventDefault()
      setInstallPrompt(e)
    }
    const onAppInstalled = () => {
      setInstalledNow(true)
      setInstallPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [])

  const handleInstallClick = async () => {
    if (installPrompt) {
      installPrompt.prompt()
      await installPrompt.userChoice.catch(() => {})
      setInstallPrompt(null)
    } else {
      setShowInstallHelp((prev) => !prev)
    }
  }

  // Tab 1: WhatsApp Teklif
  const [firmaAdi, setFirmaAdi] = useState('Örnek Yapı Market')
  const [kdvOrani, setKdvOrani] = useState(20)
  const [fiyatListesi, setFiyatListesi] = useState(SAMPLE_FIYAT_LISTESI)
  const [musteriMesaji, setMusteriMesaji] = useState(SAMPLE_MUSTERI_MESAJI)
  const [teklifFile, setTeklifFile] = useState(null)
  const [teklifRes, setTeklifRes] = useState(null)
  const [teklifLoading, setTeklifLoading] = useState(false)
  const [teklifErr, setTeklifErr] = useState('')

  // Tab 2: Fiyat Listesi / PDF
  const [eskiListe, setEskiListe] = useState(SAMPLE_ESKI_LISTE)
  const [yeniListeMetin, setYeniListeMetin] = useState(SAMPLE_YENI_LISTE)
  const [listeFile, setListeFile] = useState(null)
  const [listeRes, setListeRes] = useState(null)
  const [listeLoading, setListeLoading] = useState(false)
  const [listeErr, setListeErr] = useState('')

  // Tab 3: Teknik & Metraj
  const [katalog, setKatalog] = useState(SAMPLE_KATALOG)
  const [fireOrani, setFireOrani] = useState(10)
  const [metrajSoru, setMetrajSoru] = useState(SAMPLE_METRAJ_SORU)
  const [metrajRes, setMetrajRes] = useState(null)
  const [metrajLoading, setMetrajLoading] = useState(false)
  const [metrajErr, setMetrajErr] = useState('')

  // Tab 4: Teklif Takip
  const [takipMusteri, setTakipMusteri] = useState('Ahmet Usta')
  const [takipFirma, setTakipFirma] = useState('Yılmaz İnşaat')
  const [takipUrunler, setTakipUrunler] = useState('85 m² 60x120 Mat Granit Seramik + 30 torba C2TE Yapıştırıcı')
  const [takipTutar, setTakipTutar] = useState('78.180 TL (KDV Dahil)')
  const [takipGun, setTakipGun] = useState(3)
  const [takipCevap, setTakipCevap] = useState('')
  const [takipRes, setTakipRes] = useState(null)
  const [takipLoading, setTakipLoading] = useState(false)
  const [takipErr, setTakipErr] = useState('')

  // Tab 5: Soğuk Mesajlar
  const [hedefFirma, setHedefFirma] = useState('Anadolu Yapı Market')
  const [yetkiliAdi, setYetkiliAdi] = useState('Mehmet')
  const [altSektor, setAltSektor] = useState('Yapı Market / Seramik & Boya Bayii')
  const [kanal, setKanal] = useState('WhatsApp')
  const [odakCozum, setOdakCozum] = useState('WhatsApp Teklif Asistanı')
  const [gonderenAdi, setGonderenAdi] = useState('Şükrü Gençoğlu')
  const [ekNot, setEkNot] = useState('')
  const [mesajRes, setMesajRes] = useState(null)
  const [mesajLoading, setMesajLoading] = useState(false)
  const [mesajErr, setMesajErr] = useState('')

  // ── Dosya seçiciler ──
  const onPickFile = async (e, setter, errSetter) => {
    const f = e.target.files?.[0]
    if (!f) {
      setter(null)
      return
    }
    if (f.size > 12 * 1024 * 1024) {
      errSetter('Dosya 12 MB sınırını aşıyor.')
      return
    }
    try {
      errSetter('')
      const encoded = await readFileAsBase64(f)
      setter(encoded)
    } catch (err) {
      errSetter(err.message)
    }
  }

  // ── API tetikleyiciler ──
  const runTeklif = async () => {
    setTeklifLoading(true)
    setTeklifErr('')
    try {
      const data = await callInsaatAi({
        action: 'teklif',
        firmaAdi,
        kdvOrani,
        fiyatListesi,
        musteriMesaji,
        file: teklifFile,
      })
      setTeklifRes(data)
    } catch (e) {
      setTeklifErr(e.message)
    }
    setTeklifLoading(false)
  }

  const runFiyatListesi = async () => {
    setListeLoading(true)
    setListeErr('')
    try {
      const data = await callInsaatAi({
        action: 'fiyat_listesi',
        eskiListe,
        yeniListeMetin,
        file: listeFile,
      })
      setListeRes(data)
    } catch (e) {
      setListeErr(e.message)
    }
    setListeLoading(false)
  }

  const runMetraj = async () => {
    setMetrajLoading(true)
    setMetrajErr('')
    try {
      const data = await callInsaatAi({
        action: 'metraj',
        katalog,
        fireOrani,
        soru: metrajSoru,
      })
      setMetrajRes(data)
    } catch (e) {
      setMetrajErr(e.message)
    }
    setMetrajLoading(false)
  }

  const runTakip = async () => {
    setTakipLoading(true)
    setTakipErr('')
    try {
      const data = await callInsaatAi({
        action: 'takip',
        musteriAdi: takipMusteri,
        firmaAdi: takipFirma,
        urunler: takipUrunler,
        teklifTutari: takipTutar,
        gecenGun: takipGun,
        musteriCevabi: takipCevap,
      })
      setTakipRes(data)
    } catch (e) {
      setTakipErr(e.message)
    }
    setTakipLoading(false)
  }

  const runSogukMesaj = async () => {
    setMesajLoading(true)
    setMesajErr('')
    try {
      const data = await callInsaatAi({
        action: 'soguk_mesaj',
        hedefFirma,
        yetkiliAdi,
        altSektor,
        kanal,
        odakCozum,
        gonderenAdi,
        ekNot,
      })
      setMesajRes(data)
    } catch (e) {
      setMesajErr(e.message)
    }
    setMesajLoading(false)
  }

  // ── Hazır (API gerektirmeyen) şablonlar ──
  const yAd = yetkiliAdi.trim() || '[İsim]'
  const fAd = hedefFirma.trim() || '[Firma Adı]'
  const gAd = gonderenAdi.trim() || 'Şükrü Gençoğlu'

  const hazirSablonlar = [
    {
      title: 'WhatsApp Soğuk Mesajı (Patron / Satış Müdürü)',
      badge: 'En Yüksek Dönüşüm',
      text: `Merhaba ${yAd} Bey/Hanım, ${fAd}'nın ürünlerini inceledim.\n\nİnşaat malzemesi satan firmalarda ustaların ve müteahhitlerin WhatsApp'tan attığı ses kayıtlarını, fotoğraf listelerini tek tek fiyatlandırmanın satış ekibinin ciddi vaktini aldığını görüyorum.\n\nWhatsApp'a gelen ses kaydı veya liste fotoğrafını 10 saniyede firmanızın güncel fiyat listesiyle eşleştirip hazır teklif taslağına çeviren bir sistem kuruyoruz.\n\nİsterseniz ${fAd}'nın ürünleriyle çalışan 2 dakikalık bir demo hazırlayıp buradan göndereyim, kendi telefonunuzda deneyin. Uygun olur mu?`,
    },
    {
      title: 'E-posta / LinkedIn Mesajı (Büyük Yapı Market & Toptan Bayi)',
      badge: 'Kurumsal',
      text: `Konu: ${fAd} — WhatsApp tekliflerini 10 saniyede hazırlamak\n\nMerhaba ${yAd} Bey/Hanım,\n\nYapı malzemeleri tedarikçileri ve bayileriyle çalışarak iki büyük zaman kaybını ortadan kaldıran sistemler kuruyoruz:\n1. WhatsApp'tan gelen sesli mesaj ve malzeme listesi fotoğraflarını otomatik okuyup güncel fiyat listenizle taslak teklife çevirme.\n2. Tedarikçilerden gelen PDF fiyat listelerini dakikalar içinde Excel/sisteminize aktarıp zam farklarını raporlama.\n\nSatış ekibinizin günde ortalama 2-3 saatini kurtaran ve yoğunlukta kaçan teklifleri geri kazandıran bu yapıyı, ${fAd} için özel bir mini demo ile göstermek isterim.\n\nBu hafta 10 dakikalık kısa bir görüşme veya WhatsApp üzerinden demo paylaşımı için müsait misiniz?\n\nİyi çalışmalar,\n${gAd}`,
    },
    {
      title: 'Telefon / Dükkan Ziyareti (30 Saniyelik Açılış)',
      badge: 'Yüz Yüze / Telefon',
      text: `"Merhaba, ben ${gAd}. Sadece 1 dakikanızı alacağım. İnşaat malzemesi bayileri için WhatsApp'tan gelen dağınık malzeme listelerini ve ses kayıtlarını 10 saniyede fiyatlı teklife çeviren bir sistem kuruyorum. Şu an yoğun günlerde WhatsApp'tan gelen fiyat taleplerine dönmek ne kadar vaktinizi alıyor? İsterseniz şu an telefonunuzdan 1 dakikada canlı göstereyim."`,
    },
    {
      title: '3. Gün Takip Mesajı (Cevap Gelmezse)',
      badge: 'Takip',
      text: `Merhaba ${yAd} Bey/Hanım, yoğunluk arasında mesajım gözden kaçmış olabilir diye hatırlatmak istedim.\n\n${fAd}'nın kendi ürünlerinden 10-15 tanesiyle örnek bir teklif asistanı videosu (1 dk) çekip atayım mı? Beğenmezseniz hiç vaktinizi almayayım.`,
    },
  ]

  const niyetRenk = (durum = '') => {
    const d = durum.toLowerCase()
    if (d.includes('sıcak')) return { bg: '#e6f6ec', fg: '#0e7a35', border: '#a7e3bc' }
    if (d.includes('fiyat')) return { bg: '#fff6d6', fg: '#8a6500', border: '#f4d36b' }
    if (d.includes('kaybed')) return { bg: '#fdecec', fg: '#b42318', border: '#f5c2c0' }
    return { bg: '#eef2f6', fg: '#334155', border: '#cbd5e1' }
  }

  return (
    <div style={S.wrap}>
      {/* Başlık */}
      <div style={{ marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#111' }}>
              🏗️ İnşaat Malzemeleri YZ Stüdyosu
            </h1>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: 20,
                background: '#e8f0fe',
                color: '#1967d2',
              }}
            >
              Gemini API
            </span>
          </div>

          {!standalone ? (
            <a
              href="/tr/studyo/insaat-ai"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                ...S.btnSecondary,
                textDecoration: 'none',
                background: '#fff3e8',
                borderColor: '#f3b784',
                color: '#b84a00',
                fontWeight: 600,
              }}
            >
              🖥️ Masaüstü Uygulaması Olarak Aç / Kur ↗
            </a>
          ) : !isInstalled ? (
            <button
              type="button"
              onClick={handleInstallClick}
              style={{
                ...S.btnSecondary,
                background: '#d95f02',
                borderColor: '#d95f02',
                color: '#fff',
                fontWeight: 600,
              }}
            >
              ⬇️ Chrome Masaüstü Uygulaması Kur
            </button>
          ) : null}
        </div>

        {showInstallHelp && (
          <div
            style={{
              marginTop: 10,
              padding: '10px 14px',
              borderRadius: 8,
              background: '#fff8ee',
              border: '1px solid #f3c892',
              fontSize: 13,
              color: '#7a3e00',
            }}
          >
            <strong>Chrome&apos;da kurmak için:</strong> Adres çubuğunun sağındaki <strong>Yükle (💻↓)</strong> ikonuna tıklayın veya Chrome sağ üst <strong>⋮ → Yayınla, kaydet ve paylaş → Sayfayı uygulama olarak yükle</strong> seçeneğini kullanın.
          </div>
        )}

        <p style={{ fontSize: 13.5, color: '#666', margin: '6px 0 0' }}>
          Yapı market, seramik/boya bayisi ve toptan inşaat tedarikçilerine satabileceğin 4 canlı demo araç ve soğuk satış mesajları.
        </p>
      </div>

      {/* Sekme çubuğu */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: '1.25rem' }}>
        {TABS.map((t) => {
          const active = activeTab === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                padding: '8px 14px',
                borderRadius: 9,
                border: active ? '1.5px solid #111' : '1px solid #ddd',
                background: active ? '#111' : '#fff',
                color: active ? '#fff' : '#333',
                fontSize: 13,
                fontWeight: active ? 600 : 500,
                cursor: 'pointer',
                fontFamily: 'inherit',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      {/* ═══ TAB 1: WHATSAPP TEKLİF ASİSTANI ═══ */}
      {activeTab === 'teklif' && (
        <div>
          <div style={S.card}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={S.label}>Demo Firma Adı</label>
                <input style={S.input} value={firmaAdi} onChange={(e) => setFirmaAdi(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>KDV Oranı (%)</label>
                <input
                  type="number"
                  style={S.input}
                  value={kdvOrani}
                  onChange={(e) => setKdvOrani(Number(e.target.value) || 0)}
                />
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Firmanın Güncel Fiyat Listesi (Ürün | Birim | Fiyat)</label>
              <textarea
                rows={6}
                style={S.textarea}
                value={fiyatListesi}
                onChange={(e) => setFiyatListesi(e.target.value)}
              />
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Müşteri / Usta Talebi (WhatsApp Metni)</label>
              <textarea
                rows={3}
                style={S.textarea}
                value={musteriMesaji}
                onChange={(e) => setMusteriMesaji(e.target.value)}
                placeholder="Örn: 80 m2 seramik, 25 torba yapıştırıcı ne tutar?"
              />
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={S.label}>
                İsteğe Bağlı: El Yazısı Liste Fotoğrafı veya Ses Kaydı Yükle (JPG, PNG, MP3, OGG, WAV, M4A)
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <input
                  type="file"
                  accept="image/*,audio/*"
                  onChange={(e) => onPickFile(e, setTeklifFile, setTeklifErr)}
                />
                {teklifFile && (
                  <span style={{ fontSize: 12, color: '#0e7a35', fontWeight: 600 }}>
                    ✓ {teklifFile.name} ({Math.round(teklifFile.size / 1024)} KB)
                    <button
                      type="button"
                      onClick={() => setTeklifFile(null)}
                      style={{ marginLeft: 8, background: 'none', border: 'none', color: '#b42318', cursor: 'pointer' }}
                    >
                      Kaldır
                    </button>
                  </span>
                )}
              </div>
            </div>

            <button type="button" style={S.btnPrimary} onClick={runTeklif} disabled={teklifLoading}>
              {teklifLoading ? 'Gemini teklif hazırlıyor...' : '⚡ Teklif Taslağı Oluştur'}
            </button>

            {teklifErr && <div style={S.errorBox}>{teklifErr}</div>}
          </div>

          {teklifRes && (
            <div style={S.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h3 style={{ margin: 0, fontSize: 16 }}>Hazır Teklif Özeti</h3>
                <CopyButton text={teklifRes.whatsapp_mesaji} label="WhatsApp Mesajını Kopyala" />
              </div>

              {teklifRes.transkript_veya_ozet && (
                <p style={{ fontSize: 13, color: '#555', background: '#f8f8f6', padding: '8px 12px', borderRadius: 8, marginTop: 10 }}>
                  <strong>Algılanan Talep:</strong> {teklifRes.transkript_veya_ozet}
                </p>
              )}

              <div style={{ overflowX: 'auto' }}>
                <table style={S.table}>
                  <thead>
                    <tr>
                      <th style={S.th}>Ürün</th>
                      <th style={S.th}>Miktar</th>
                      <th style={S.th}>Birim Fiyat</th>
                      <th style={S.th}>Tutar</th>
                      <th style={S.th}>Durum</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(teklifRes.kalemler || []).map((k, i) => (
                      <tr key={i}>
                        <td style={S.td}>
                          <strong>{k.urun}</strong>
                          {k.not && <div style={{ fontSize: 11.5, color: '#777' }}>{k.not}</div>}
                        </td>
                        <td style={S.td}>{k.miktar} {k.birim}</td>
                        <td style={S.td}>{formatTRY(k.birim_fiyat)}</td>
                        <td style={S.td}><strong>{formatTRY(k.tutar)}</strong></td>
                        <td style={S.td}>
                          {k.teyit_gerekli ? (
                            <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 6, background: '#fff6d6', color: '#8a6500', fontWeight: 600 }}>
                              Teyit Gerekli
                            </span>
                          ) : (
                            <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 6, background: '#e6f6ec', color: '#0e7a35', fontWeight: 600 }}>
                              Eşleşti
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
                <div style={{ minWidth: 260, fontSize: 13.5, lineHeight: 1.8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#666' }}>Ara Toplam:</span>
                    <strong>{formatTRY(teklifRes.ara_toplam)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: '#666' }}>KDV (%{teklifRes.kdv_orani}):</span>
                    <strong>{formatTRY(teklifRes.kdv_tutari)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #ddd', paddingTop: 4, fontSize: 15 }}>
                    <span>Genel Toplam:</span>
                    <strong>{formatTRY(teklifRes.genel_toplam)}</strong>
                  </div>
                </div>
              </div>

              {Array.isArray(teklifRes.eksik_veya_belirsiz) && teklifRes.eksik_veya_belirsiz.length > 0 && (
                <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 8, background: '#fff8e1', fontSize: 12.5, color: '#7a5200' }}>
                  <strong>Satışçı Kontrol Notları:</strong>
                  <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>
                    {teklifRes.eksik_veya_belirsiz.map((x, i) => <li key={i}>{x}</li>)}
                  </ul>
                </div>
              )}

              {teklifRes.whatsapp_mesaji && (
                <div style={{ marginTop: 14 }}>
                  <label style={S.label}>Müşteriye Gönderilecek Hazır WhatsApp Mesajı</label>
                  <div style={{ background: '#e7f8ee', border: '1px solid #bfe8cf', borderRadius: 10, padding: '12px 14px', fontSize: 13.5, whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                    {teklifRes.whatsapp_mesaji}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB 2: TEDARİKÇİ FİYAT LİSTESİ & PDF OKUYUCU ═══ */}
      {activeTab === 'fiyat_listesi' && (
        <div>
          <div style={S.card}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={S.label}>Eski Fiyat Listesi (Zam Karşılaştırması İçin)</label>
                <textarea rows={6} style={S.textarea} value={eskiListe} onChange={(e) => setEskiListe(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>Yeni Tedarikçi Listesi (Metin / Kopyala-Yapıştır)</label>
                <textarea rows={6} style={S.textarea} value={yeniListeMetin} onChange={(e) => setYeniListeMetin(e.target.value)} />
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={S.label}>Veya Doğrudan PDF / Görsel Fiyat Listesi Yükle (Gemini PDF&apos;i doğrudan okur)</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={(e) => onPickFile(e, setListeFile, setListeErr)}
                />
                {listeFile && (
                  <span style={{ fontSize: 12, color: '#0e7a35', fontWeight: 600 }}>
                    ✓ {listeFile.name} ({Math.round(listeFile.size / 1024)} KB)
                    <button
                      type="button"
                      onClick={() => setListeFile(null)}
                      style={{ marginLeft: 8, background: 'none', border: 'none', color: '#b42318', cursor: 'pointer' }}
                    >
                      Kaldır
                    </button>
                  </span>
                )}
              </div>
            </div>

            <button type="button" style={S.btnPrimary} onClick={runFiyatListesi} disabled={listeLoading}>
              {listeLoading ? 'Gemini listeyi ayrıştırıyor...' : '📄 Listeyi Oku ve Zamları Karşılaştır'}
            </button>

            {listeErr && <div style={S.errorBox}>{listeErr}</div>}
          </div>

          {listeRes && (
            <div style={S.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16 }}>
                    Ayrıştırılan Fiyat Listesi {listeRes.tedarikci_veya_donem ? `— ${listeRes.tedarikci_veya_donem}` : ''}
                  </h3>
                  {listeRes.ozet?.patron_ozeti && (
                    <p style={{ margin: '6px 0 0', fontSize: 13, color: '#444' }}>{listeRes.ozet.patron_ozeti}</p>
                  )}
                </div>
                <button
                  type="button"
                  style={S.btnSecondary}
                  onClick={() =>
                    downloadCsv(
                      `tedarikci-fiyat-analizi-${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Kod', 'Ürün Adı', 'Birim', 'Eski Fiyat', 'Yeni Fiyat', 'Değişim (%)', 'Para Birimi'],
                      (listeRes.urunler || []).map((u) => [
                        u.urun_kodu || '',
                        u.urun_adi || '',
                        u.birim || '',
                        u.eski_fiyat ?? '',
                        u.yeni_fiyat ?? '',
                        u.degisim_yuzde ?? '',
                        u.para_birimi || 'TRY',
                      ])
                    )
                  }
                >
                  ⬇ CSV İndir (Excel)
                </button>
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table style={S.table}>
                  <thead>
                    <tr>
                      <th style={S.th}>Kod</th>
                      <th style={S.th}>Ürün Adı</th>
                      <th style={S.th}>Birim</th>
                      <th style={S.th}>Eski Fiyat</th>
                      <th style={S.th}>Yeni Fiyat</th>
                      <th style={S.th}>Değişim</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(listeRes.urunler || []).map((u, i) => {
                      const pct = Number(u.degisim_yuzde)
                      const hasPct = u.degisim_yuzde !== null && u.degisim_yuzde !== undefined && Number.isFinite(pct)
                      return (
                        <tr key={i}>
                          <td style={S.td}>{u.urun_kodu || '-'}</td>
                          <td style={S.td}><strong>{u.urun_adi}</strong></td>
                          <td style={S.td}>{u.birim}</td>
                          <td style={S.td}>{u.eski_fiyat != null ? formatTRY(u.eski_fiyat) : '-'}</td>
                          <td style={S.td}><strong>{formatTRY(u.yeni_fiyat)}</strong></td>
                          <td style={S.td}>
                            {hasPct ? (
                              <span
                                style={{
                                  fontSize: 11.5,
                                  fontWeight: 700,
                                  padding: '2px 7px',
                                  borderRadius: 6,
                                  background: pct >= 10 ? '#fdecec' : pct > 0 ? '#fff6d6' : '#e6f6ec',
                                  color: pct >= 10 ? '#b42318' : pct > 0 ? '#8a6500' : '#0e7a35',
                                }}
                              >
                                {pct > 0 ? `+${pct.toFixed(1)}%` : `${pct.toFixed(1)}%`}
                              </span>
                            ) : (
                              <span style={{ fontSize: 11.5, color: '#1967d2', fontWeight: 600 }}>Yeni Ürün</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB 3: TEKNİK ÜRÜN & METRAJ DANIŞMANI ═══ */}
      {activeTab === 'metraj' && (
        <div>
          <div style={S.card}>
            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Firma Katalog ve Sarfiyat Föyü</label>
              <textarea rows={7} style={S.textarea} value={katalog} onChange={(e) => setKatalog(e.target.value)} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: 12, marginBottom: 14 }}>
              <div>
                <label style={S.label}>Müşteri / Usta Sorusu</label>
                <input style={S.input} value={metrajSoru} onChange={(e) => setMetrajSoru(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>Fire Payı (%)</label>
                <input
                  type="number"
                  style={S.input}
                  value={fireOrani}
                  onChange={(e) => setFireOrani(Number(e.target.value) || 0)}
                />
              </div>
            </div>

            <button type="button" style={S.btnPrimary} onClick={runMetraj} disabled={metrajLoading}>
              {metrajLoading ? 'Gemini hesaplıyor...' : '📐 Metraj ve Malzeme Hesapla'}
            </button>

            {metrajErr && <div style={S.errorBox}>{metrajErr}</div>}
          </div>

          {metrajRes && (
            <div style={S.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: 16 }}>Teknik Danışman Yanıtı</h3>
                <CopyButton text={metrajRes.kisa_yanit} label="Yanıtı Kopyala" />
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.65, color: '#222', background: '#f8f8f6', padding: '10px 12px', borderRadius: 8, marginTop: 10 }}>
                {metrajRes.kisa_yanit}
              </p>

              {(metrajRes.hesaplama_kalemleri || []).length > 0 && (
                <table style={S.table}>
                  <thead>
                    <tr>
                      <th style={S.th}>Malzeme</th>
                      <th style={S.th}>Sarfiyat</th>
                      <th style={S.th}>Fire Dahil İhtiyaç</th>
                      <th style={S.th}>Not</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrajRes.hesaplama_kalemleri.map((h, i) => (
                      <tr key={i}>
                        <td style={S.td}><strong>{h.malzeme}</strong></td>
                        <td style={S.td}>{h.sarfiyat}</td>
                        <td style={S.td}><strong>{h.fire_dahil_miktar}</strong></td>
                        <td style={S.td}>{h.not || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 14 }}>
                <div style={{ background: '#e6f6ec', borderRadius: 8, padding: '10px 12px', fontSize: 13 }}>
                  <strong style={{ color: '#0e7a35' }}>Sepet Artıran Tamamlayıcı Ürünler</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                    {(metrajRes.tamamlayici_urunler || []).map((x, i) => <li key={i}>{x}</li>)}
                  </ul>
                </div>
                <div style={{ background: '#f5f5f5', borderRadius: 8, padding: '10px 12px', fontSize: 13 }}>
                  <strong>Uygulama İpuçları</strong>
                  <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                    {(metrajRes.uygulama_ipuclari || []).map((x, i) => <li key={i}>{x}</li>)}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB 4: TEKLİF TAKİP & GERİ KAZANIM ═══ */}
      {activeTab === 'takip' && (
        <div>
          <div style={S.card}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={S.label}>Müşteri / Usta Adı</label>
                <input style={S.input} value={takipMusteri} onChange={(e) => setTakipMusteri(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>Firma / Şantiye</label>
                <input style={S.input} value={takipFirma} onChange={(e) => setTakipFirma(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>Tekliften Geçen Gün</label>
                <input type="number" style={S.input} value={takipGun} onChange={(e) => setTakipGun(Number(e.target.value) || 1)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={S.label}>Teklif Edilen Ürünler</label>
                <input style={S.input} value={takipUrunler} onChange={(e) => setTakipUrunler(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>Teklif Tutarı</label>
                <input style={S.input} value={takipTutar} onChange={(e) => setTakipTutar(e.target.value)} />
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={S.label}>Müşteriden Gelen Cevap (Opsiyonel — Niyet Analizi İçin)</label>
              <textarea
                rows={2}
                style={S.textarea}
                value={takipCevap}
                onChange={(e) => setTakipCevap(e.target.value)}
                placeholder="Örn: Fiyat biraz yüksek geldi, nakliye dahil olursa hafta başı başlayalım."
              />
            </div>

            <button type="button" style={S.btnPrimary} onClick={runTakip} disabled={takipLoading}>
              {takipLoading ? 'Gemini analiz ediyor...' : '🔔 Takip Mesajı & Niyet Analizi Üret'}
            </button>

            {takipErr && <div style={S.errorBox}>{takipErr}</div>}
          </div>

          {takipRes && (
            <div style={S.card}>
              {takipRes.niyet_analizi && (
                <div style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 20,
                      background: niyetRenk(takipRes.niyet_analizi.durum).bg,
                      color: niyetRenk(takipRes.niyet_analizi.durum).fg,
                      border: `1px solid ${niyetRenk(takipRes.niyet_analizi.durum).border}`,
                    }}
                  >
                    Durum: {takipRes.niyet_analizi.durum}
                  </span>
                  <span style={{ fontSize: 13, color: '#444' }}>{takipRes.niyet_analizi.aciklama}</span>
                </div>
              )}

              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <label style={{ ...S.label, marginBottom: 0 }}>Önerilen WhatsApp Takip Mesajı</label>
                  <CopyButton text={takipRes.takip_mesaji_whatsapp} />
                </div>
                <div style={{ background: '#e7f8ee', border: '1px solid #bfe8cf', borderRadius: 10, padding: '12px 14px', fontSize: 13.5, whiteSpace: 'pre-wrap' }}>
                  {takipRes.takip_mesaji_whatsapp}
                </div>
              </div>

              {takipRes.alternatif_mesaj && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label style={{ ...S.label, marginBottom: 0 }}>Alternatif Mesaj</label>
                    <CopyButton text={takipRes.alternatif_mesaj} />
                  </div>
                  <div style={{ background: '#f7f7f5', border: '1px solid #e5e5e5', borderRadius: 10, padding: '12px 14px', fontSize: 13.5, whiteSpace: 'pre-wrap' }}>
                    {takipRes.alternatif_mesaj}
                  </div>
                </div>
              )}

              {takipRes.niyet_analizi?.onerilen_aksiyon && (
                <div style={{ fontSize: 13, background: '#eef2f6', padding: '10px 12px', borderRadius: 8 }}>
                  <strong>Satışçı Aksiyonu:</strong> {takipRes.niyet_analizi.onerilen_aksiyon}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ═══ TAB 5: SOĞUK MESAJLAR (HAZIR + GEMİNİ KİŞİSELLEŞTİRME) ═══ */}
      {activeTab === 'soguk_mesaj' && (
        <div>
          <div style={S.card}>
            <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>Hedef Firma Bilgileri (Şablonlar anında güncellenir)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={S.label}>Hedef Firma Adı</label>
                <input style={S.input} value={hedefFirma} onChange={(e) => setHedefFirma(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>Yetkili Adı</label>
                <input style={S.input} value={yetkiliAdi} onChange={(e) => setYetkiliAdi(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>Gönderen Adı</label>
                <input style={S.input} value={gonderenAdi} onChange={(e) => setGonderenAdi(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <label style={S.label}>Alt Sektör</label>
                <input style={S.input} value={altSektor} onChange={(e) => setAltSektor(e.target.value)} />
              </div>
              <div>
                <label style={S.label}>Kanal (Gemini İçin)</label>
                <select style={S.input} value={kanal} onChange={(e) => setKanal(e.target.value)}>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="E-posta">E-posta</option>
                  <option value="LinkedIn">LinkedIn</option>
                  <option value="Telefon / Ziyaret">Telefon / Dükkan Ziyareti</option>
                </select>
              </div>
              <div>
                <label style={S.label}>Odak Çözüm</label>
                <select style={S.input} value={odakCozum} onChange={(e) => setOdakCozum(e.target.value)}>
                  <option value="WhatsApp Teklif Asistanı">WhatsApp Teklif Asistanı</option>
                  <option value="Tedarikçi PDF Fiyat Listesi Okuma">Tedarikçi PDF Fiyat Listesi Okuma</option>
                  <option value="7/24 Teknik Ürün & Metraj Danışmanı">7/24 Teknik Ürün & Metraj Danışmanı</option>
                  <option value="Teklif Takip & Geri Kazanım">Teklif Takip & Geri Kazanım</option>
                </select>
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={S.label}>Firmayla İlgili Özel Gözlem (Opsiyonel — Gemini Kişiselleştirmesi İçin)</label>
              <input
                style={S.input}
                value={ekNot}
                onChange={(e) => setEkNot(e.target.value)}
                placeholder="Örn: 3 şubeleri var, Instagram'da seramik kampanyası dönüyorlar ama WhatsApp'ta geç dönüyorlar"
              />
            </div>

            <button type="button" style={S.btnPrimary} onClick={runSogukMesaj} disabled={mesajLoading}>
              {mesajLoading ? 'Gemini kişiselleştiriyor...' : '✨ Gemini ile Firmaya Özel Mesaj Üret'}
            </button>

            {mesajErr && <div style={S.errorBox}>{mesajErr}</div>}
          </div>

          {mesajRes && (
            <div style={{ ...S.card, borderColor: '#1967d2' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 15, color: '#1967d2' }}>✨ Gemini Özel Çıktısı ({kanal})</strong>
                <CopyButton text={(mesajRes.konu ? `Konu: ${mesajRes.konu}\n\n` : '') + mesajRes.mesaj} label="İlk Mesajı Kopyala" />
              </div>
              {mesajRes.konu && (
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Konu: {mesajRes.konu}</div>
              )}
              <div style={{ background: '#f5f9ff', border: '1px solid #d2e3fc', borderRadius: 10, padding: '12px 14px', fontSize: 13.5, whiteSpace: 'pre-wrap', lineHeight: 1.6, marginBottom: 12 }}>
                {mesajRes.mesaj}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label style={{ ...S.label, marginBottom: 0 }}>3 Gün Sonra Takip</label>
                    <CopyButton text={mesajRes.takip_3_gun} />
                  </div>
                  <div style={{ background: '#f7f7f5', borderRadius: 8, padding: '10px 12px', fontSize: 13, whiteSpace: 'pre-wrap' }}>
                    {mesajRes.takip_3_gun}
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <label style={{ ...S.label, marginBottom: 0 }}>Telefon / Ziyaret Açılışı</label>
                    <CopyButton text={mesajRes.telefon_acilisi} />
                  </div>
                  <div style={{ background: '#f7f7f5', borderRadius: 8, padding: '10px 12px', fontSize: 13, whiteSpace: 'pre-wrap' }}>
                    {mesajRes.telefon_acilisi}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Hazır şablonlar */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {hazirSablonlar.map((item, idx) => (
              <div key={idx} style={{ ...S.card, marginBottom: 0, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: '#111' }}>{item.title}</div>
                    <span style={{ fontSize: 11, color: '#0e7a35', fontWeight: 600 }}>{item.badge}</span>
                  </div>
                  <CopyButton text={item.text} />
                </div>
                <div
                  style={{
                    flex: 1,
                    background: '#fafafa',
                    border: '1px solid #ececec',
                    borderRadius: 8,
                    padding: '10px 12px',
                    fontSize: 13,
                    lineHeight: 1.6,
                    whiteSpace: 'pre-wrap',
                    color: '#222',
                  }}
                >
                  {item.text}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
