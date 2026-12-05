'use client'

// Analiz — X ve Instagram'da kaydedilen gönderileri toplayıp Claude ile
// analiz eder, notları Supabase'te (analiz_notlari) saklar.

import { useEffect, useMemo, useRef, useState } from 'react'
import { BOOKMARKLET_HREF, BOOKMARKLET_KOD } from './bookmarklet'

const ACCENT = '#1D9E75'
const DARK = '#0F6E56'
const BEKLEYEN_KEY = 'studyo-analiz-bekleyen'

const KAYNAK = {
  x: { ad: 'X', renk: '#111', bg: '#f1f1f1' },
  instagram: { ad: 'Instagram', renk: '#b4236b', bg: '#fdeaf3' },
  diger: { ad: 'Diğer', renk: '#555', bg: '#f3f3f0' },
}

// ── ortak stiller ──────────────────────────────────────────────
const card = { background: '#fff', border: '0.5px solid #e8e8e8', borderRadius: 14, padding: '1.25rem 1.5rem', marginBottom: '1.25rem' }
const inputStyle = { width: '100%', fontSize: 14, padding: '9px 12px', borderRadius: 8, border: '0.5px solid #ddd', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }
const labelStyle = { fontSize: 12, color: '#888', display: 'block', marginBottom: 6 }
const baslikStyle = { fontSize: 11, color: '#888', letterSpacing: '0.06em', marginBottom: '0.9rem', textTransform: 'uppercase' }
const primaryBtn = (disabled) => ({ padding: '9px 18px', background: disabled ? '#ddd' : '#111', color: '#fff', border: 'none', borderRadius: 9, fontSize: 13, fontFamily: 'inherit', cursor: disabled ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap' })
const ghostBtn = { padding: '7px 14px', background: 'transparent', color: '#666', border: '0.5px solid #ddd', borderRadius: 8, fontSize: 12, fontFamily: 'inherit', cursor: 'pointer' }

// ── yardımcılar ────────────────────────────────────────────────
function kaynakBul(url) {
  if (/(^|\/\/|\.)(x|twitter)\.com\//i.test(url)) return 'x'
  if (/instagram\.com\//i.test(url)) return 'instagram'
  return 'diger'
}

function anahtar(it) {
  return it.url || `${it.kaynak}:${(it.metin || '').slice(0, 200)}`
}

function jsonListe(veri) {
  const liste = Array.isArray(veri) ? veri : Array.isArray(veri?.items) ? veri.items : []
  return liste
    .filter(x => x && typeof x === 'object')
    .map(x => ({
      kaynak: ['x', 'instagram'].includes(x.kaynak) ? x.kaynak : kaynakBul(x.url || ''),
      url: String(x.url || ''),
      yazar: String(x.yazar || ''),
      metin: String(x.metin || ''),
      ek: String(x.ek || ''),
      tarih: String(x.tarih || ''),
    }))
}

// Yapıştırılan metni gönderi listesine çevirir: buton JSON'u (bir ya da alt alta
// birkaç tane), JSON dizi ya da düz metin
function cozumle(metin) {
  const t = metin.trim()
  if (!t) return []
  if (t.startsWith('{') || t.startsWith('[')) {
    try {
      return jsonListe(JSON.parse(t))
    } catch {
      // Butonun çıktısı tek satırdır: alt alta yapıştırılmış birden çok çıktıyı satır satır dene
      try {
        return t.split('\n').map(s => s.trim()).filter(Boolean).flatMap(s => jsonListe(JSON.parse(s)))
      } catch {
        // düz metin olarak devam et
      }
    }
  }
  // Düz metin: boş satırlarla ayrılmış her blok bir gönderi; tek satırlık bağlantı listeleri de olur
  const bloklar = t.split(/\n\s*\n/)
  const sonuc = []
  for (const blok of bloklar) {
    const satirlar = blok.split('\n').map(s => s.trim()).filter(Boolean)
    const hepsiLink = satirlar.every(s => /^https?:\/\/\S+$/.test(s))
    if (hepsiLink) {
      for (const url of satirlar) sonuc.push({ kaynak: kaynakBul(url), url, yazar: '', metin: '', ek: '', tarih: '' })
    } else {
      const url = (blok.match(/https?:\/\/\S+/) || [''])[0]
      sonuc.push({ kaynak: kaynakBul(url), url, yazar: '', metin: blok.replace(url, '').trim(), ek: '', tarih: '' })
    }
  }
  return sonuc
}

function tarihYaz(iso) {
  try {
    return new Date(iso).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return iso
  }
}

function markdownYap(analiz) {
  const { sonuc: s, items } = analiz
  const ref = (ids) => (ids || []).map(i => items[i]?.url).filter(Boolean).map(u => `  - ${u}`).join('\n')
  const parca = [
    `# ${analiz.baslik}`,
    `_${analiz.item_count} gönderi · ${tarihYaz(analiz.created_at)}_`,
    `## Özet\n${s.ozet}`,
    `## İlgi profili\n${s.ilgi_profili}`,
    `## Temalar\n${s.temalar.map(t => `### ${t.baslik}\n${t.aciklama}`).join('\n\n')}`,
    `## Notlar\n${s.notlar.map(n => `### ${n.baslik}\n${n.icerik}${n.etiketler?.length ? `\n\nEtiketler: ${n.etiketler.join(', ')}` : ''}${ref(n.gonderiler) ? `\n\nKaynaklar:\n${ref(n.gonderiler)}` : ''}`).join('\n\n')}`,
    `## Aksiyonlar\n${s.aksiyonlar.map(a => `- [ ] ${a}`).join('\n')}`,
    `## İçerik fikirleri\n${s.icerik_fikirleri.map(a => `- ${a}`).join('\n')}`,
  ]
  return parca.join('\n\n')
}

// ── küçük bileşenler ───────────────────────────────────────────
function KaynakRozet({ kaynak }) {
  const k = KAYNAK[kaynak] || KAYNAK.diger
  return (
    <span style={{ fontSize: 10, padding: '2px 7px', borderRadius: 10, background: k.bg, color: k.renk, fontWeight: 600, whiteSpace: 'nowrap' }}>
      {k.ad}
    </span>
  )
}

function GonderiRefleri({ ids, items }) {
  if (!ids?.length) return null
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
      {ids.map(i => {
        const it = items[i]
        if (!it) return null
        const etiket = `${(KAYNAK[it.kaynak] || KAYNAK.diger).ad} #${i + 1}`
        const stil = { fontSize: 11, padding: '2px 8px', borderRadius: 10, border: '0.5px solid #ddd', color: '#666', textDecoration: 'none' }
        return it.url ? (
          <a key={i} href={it.url} target="_blank" rel="noopener noreferrer" title={it.metin?.slice(0, 200)} style={stil}>{etiket} ↗</a>
        ) : (
          <span key={i} title={it.metin?.slice(0, 200)} style={stil}>{etiket}</span>
        )
      })}
    </div>
  )
}

function Sonuc({ analiz }) {
  const [kopyalandi, setKopyalandi] = useState(false)
  const { sonuc: s, items } = analiz
  const kopyala = () => {
    navigator.clipboard.writeText(markdownYap(analiz))
    setKopyalandi(true)
    setTimeout(() => setKopyalandi(false), 1800)
  }
  const bolum = { fontSize: 13, fontWeight: 600, color: '#111', margin: '1.4rem 0 0.6rem' }

  return (
    <div style={card}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={baslikStyle}>Analiz sonucu</div>
          <h2 style={{ fontSize: 19, fontWeight: 600, margin: 0 }}>{analiz.baslik}</h2>
          <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>
            {analiz.item_count} gönderi · {tarihYaz(analiz.created_at)}
            {analiz.kayitHatasi && <span style={{ color: '#c0392b' }}> · kaydedilemedi: {analiz.kayitHatasi}</span>}
          </div>
        </div>
        <button onClick={kopyala} style={{ ...ghostBtn, borderColor: kopyalandi ? ACCENT : '#ddd', color: kopyalandi ? DARK : '#666' }}>
          {kopyalandi ? 'Kopyalandı ✓' : 'Markdown olarak kopyala'}
        </button>
      </div>

      <div style={{ marginTop: '1.1rem', fontSize: 14, lineHeight: 1.7, color: '#222', whiteSpace: 'pre-wrap' }}>{s.ozet}</div>

      <div style={{ marginTop: '1rem', padding: '10px 14px', background: '#E1F5EE', border: `0.5px solid ${ACCENT}`, borderRadius: 10, fontSize: 13, color: DARK, lineHeight: 1.6 }}>
        <strong style={{ fontWeight: 600 }}>İlgi profili: </strong>{s.ilgi_profili}
      </div>

      {s.temalar?.length > 0 && (
        <>
          <div style={bolum}>Temalar</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
            {s.temalar.map((t, i) => (
              <div key={i} style={{ border: '0.5px solid #e8e8e8', borderRadius: 10, padding: '10px 12px', background: '#fafaf8' }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{t.baslik} <span style={{ color: '#aaa', fontWeight: 400 }}>· {t.gonderiler?.length || 0}</span></div>
                <div style={{ fontSize: 12.5, color: '#555', marginTop: 4, lineHeight: 1.55 }}>{t.aciklama}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {s.notlar?.length > 0 && (
        <>
          <div style={bolum}>Notlar</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {s.notlar.map((n, i) => (
              <div key={i} style={{ border: '0.5px solid #e8e8e8', borderRadius: 10, padding: '12px 14px' }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{n.baslik}</div>
                <div style={{ fontSize: 13.5, color: '#333', marginTop: 5, lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>{n.icerik}</div>
                {n.etiketler?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
                    {n.etiketler.map(e => (
                      <span key={e} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 10, background: '#f3f3f0', color: '#666' }}>#{e}</span>
                    ))}
                  </div>
                )}
                <GonderiRefleri ids={n.gonderiler} items={items} />
              </div>
            ))}
          </div>
        </>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
        {s.aksiyonlar?.length > 0 && (
          <div>
            <div style={bolum}>Aksiyonlar</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.7, color: '#333' }}>
              {s.aksiyonlar.map((a, i) => <li key={i}>{a}</li>)}
            </ul>
          </div>
        )}
        {s.icerik_fikirleri?.length > 0 && (
          <div>
            <div style={bolum}>İçerik fikirleri</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, lineHeight: 1.7, color: '#333' }}>
              {s.icerik_fikirleri.map((a, i) => <li key={i}>{a}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

// ── ana bileşen ────────────────────────────────────────────────
export default function Analiz() {
  const bookmarkletRef = useRef(null)
  const [kodKopyalandi, setKodKopyalandi] = useState(false)

  const [yapistir, setYapistir] = useState('')
  const [bekleyen, setBekleyen] = useState([])
  const [ekleMesaj, setEkleMesaj] = useState('')
  const [baslik, setBaslik] = useState('')
  const [odak, setOdak] = useState('')

  const [analizEdiliyor, setAnalizEdiliyor] = useState(false)
  const [hata, setHata] = useState('')
  const [aktif, setAktif] = useState(null)

  const [gecmis, setGecmis] = useState([])
  const [gecmisYukleniyor, setGecmisYukleniyor] = useState(true)

  // React javascript: bağlantılarını engellediği için href'i DOM üzerinden veriyoruz
  useEffect(() => {
    bookmarkletRef.current?.setAttribute('href', BOOKMARKLET_HREF)
  }, [])

  // Bekleyen gönderiler sayfa yenilense de kalsın
  useEffect(() => {
    try {
      const kayit = JSON.parse(localStorage.getItem(BEKLEYEN_KEY) || '[]')
      if (Array.isArray(kayit)) setBekleyen(kayit)
    } catch {}
  }, [])
  const bekleyenKaydet = (liste) => {
    setBekleyen(liste)
    try { localStorage.setItem(BEKLEYEN_KEY, JSON.stringify(liste)) } catch {}
  }

  const gecmisiYukle = async () => {
    setGecmisYukleniyor(true)
    try {
      const res = await fetch('/api/studyo-analiz', { cache: 'no-store' })
      const data = await res.json()
      if (res.ok) setGecmis(data)
    } catch {}
    setGecmisYukleniyor(false)
  }
  useEffect(() => { gecmisiYukle() }, [])

  const sayilar = useMemo(() => {
    const s = { x: 0, instagram: 0, diger: 0 }
    for (const it of bekleyen) s[it.kaynak] = (s[it.kaynak] || 0) + 1
    return s
  }, [bekleyen])

  const ekle = () => {
    const yeni = cozumle(yapistir).filter(it => it.url || it.metin)
    if (yeni.length === 0) {
      setEkleMesaj('Yapıştırılan metinde gönderi bulunamadı.')
      return
    }
    const mevcut = new Set(bekleyen.map(anahtar))
    const eklenecek = yeni.filter(it => {
      const k = anahtar(it)
      if (mevcut.has(k)) return false
      mevcut.add(k)
      return true
    })
    bekleyenKaydet([...bekleyen, ...eklenecek])
    setYapistir('')
    const tekrar = yeni.length - eklenecek.length
    setEkleMesaj(`${eklenecek.length} gönderi eklendi${tekrar ? ` · ${tekrar} tanesi zaten listedeydi` : ''}.`)
  }

  const analizEt = async () => {
    if (bekleyen.length === 0 || analizEdiliyor) return
    setAnalizEdiliyor(true)
    setHata('')
    try {
      const res = await fetch('/api/studyo-analiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: bekleyen, baslik, odak }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Analiz başarısız')
      setAktif(data)
      if (!data.kayitHatasi) {
        bekleyenKaydet([])
        setBaslik('')
        setOdak('')
        setEkleMesaj('')
      }
      gecmisiYukle()
    } catch (e) {
      setHata(e.message)
    }
    setAnalizEdiliyor(false)
  }

  const ac = async (id) => {
    setHata('')
    try {
      const res = await fetch(`/api/studyo-analiz?id=${id}`, { cache: 'no-store' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Açılamadı')
      setAktif(data)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      setHata(e.message)
    }
  }

  const sil = async (id) => {
    if (!confirm('Bu analiz kalıcı olarak silinsin mi?')) return
    const res = await fetch(`/api/studyo-analiz?id=${id}`, { method: 'DELETE' })
    if (res.ok) {
      setGecmis(g => g.filter(a => a.id !== id))
      if (aktif?.id === id) setAktif(null)
    }
  }

  const kodKopyala = () => {
    navigator.clipboard.writeText('javascript:' + encodeURIComponent(BOOKMARKLET_KOD))
    setKodKopyalandi(true)
    setTimeout(() => setKodKopyalandi(false), 1800)
  }

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '2rem 1rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: 22, fontWeight: 500, margin: 0 }}>Analiz</h1>
        <p style={{ fontSize: 13, color: '#888', marginTop: 4 }}>
          X ve Instagram&apos;da kaydettiklerini topla · Claude ile analiz et · notları sakla
        </p>
      </div>

      {aktif && (
        <div style={{ position: 'relative' }}>
          <button onClick={() => setAktif(null)} style={{ ...ghostBtn, position: 'absolute', right: 0, top: -38 }}>Kapat ✕</button>
          <Sonuc analiz={aktif} />
        </div>
      )}

      {/* 1 — Toplama butonu */}
      <div style={card}>
        <div style={baslikStyle}>1 · Kaydedilenleri topla</div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <a
            ref={bookmarkletRef}
            onClick={e => { e.preventDefault(); alert('Bu butonu tıklamayın: tarayıcınızın yer imleri çubuğuna sürükleyip bırakın.') }}
            style={{ display: 'inline-block', padding: '9px 16px', borderRadius: 9, background: ACCENT, color: '#fff', fontSize: 13, fontWeight: 600, textDecoration: 'none', cursor: 'grab' }}
          >
            📥 Kaydedilenleri Topla
          </a>
          <span style={{ fontSize: 12, color: '#888' }}>← bunu yer imleri çubuğuna sürükleyin</span>
          <button onClick={kodKopyala} style={{ ...ghostBtn, marginLeft: 'auto' }}>
            {kodKopyalandi ? 'Kopyalandı ✓' : 'Kodu kopyala (elle yer imi için)'}
          </button>
        </div>
        <ol style={{ fontSize: 13, color: '#555', lineHeight: 1.75, margin: '1rem 0 0', paddingLeft: 18 }}>
          <li><strong>X:</strong> <a href="https://x.com/i/bookmarks" target="_blank" rel="noopener noreferrer" style={{ color: DARK }}>x.com/i/bookmarks</a> sayfasını açın. <strong>Instagram:</strong> profilinizde <em>Kaydedilenler</em>&apos;e girin (instagram.com/kullanıcı-adınız/saved/).</li>
          <li>Yer imleri çubuğundaki <em>Kaydedilenleri Topla</em>&apos;ya tıklayın. Sayfa kendiliğinden kayar ve gönderileri toplar; sağ altta sayaç görünür.</li>
          <li>Bitince (ya da <em>Durdur</em> deyip) <em>Kopyala</em>&apos;ya basın ve aşağıdaki kutuya yapıştırın. Her iki platformdan ayrı ayrı toplayıp aynı listeye ekleyebilirsiniz.</li>
        </ol>
        <p style={{ fontSize: 12, color: '#999', margin: '0.8rem 0 0', lineHeight: 1.6 }}>
          Buton yalnızca sizin tarayıcınızda çalışır, hiçbir yere veri göndermez. Instagram ızgarasında gönderi açıklaması görünmediği için görsellerin alt metni alınır; X&apos;te gönderi metinleri tam gelir.
        </p>
      </div>

      {/* 2 — Yapıştır */}
      <div style={card}>
        <div style={baslikStyle}>2 · Gönderileri ekle</div>
        <textarea
          value={yapistir}
          onChange={e => setYapistir(e.target.value)}
          placeholder={'Butonun kopyaladığını buraya yapıştırın.\nElle de ekleyebilirsiniz: her satıra bir bağlantı ya da boş satırla ayrılmış gönderi metinleri.'}
          style={{ ...inputStyle, minHeight: 110, resize: 'vertical', fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }}
        />
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10, flexWrap: 'wrap' }}>
          <button onClick={ekle} disabled={!yapistir.trim()} style={primaryBtn(!yapistir.trim())}>Listeye ekle</button>
          {ekleMesaj && <span style={{ fontSize: 12, color: '#666' }}>{ekleMesaj}</span>}
        </div>

        {bekleyen.length > 0 && (
          <div style={{ marginTop: '1.2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <strong style={{ fontSize: 13 }}>{bekleyen.length} gönderi bekliyor</strong>
              {Object.entries(sayilar).filter(([, n]) => n > 0).map(([k, n]) => (
                <span key={k} style={{ display: 'inline-flex', gap: 4, alignItems: 'center', fontSize: 12, color: '#666' }}>
                  <KaynakRozet kaynak={k} /> {n}
                </span>
              ))}
              <button onClick={() => { if (confirm('Bekleyen liste temizlensin mi?')) bekleyenKaydet([]) }} style={{ ...ghostBtn, marginLeft: 'auto', padding: '4px 10px' }}>Listeyi temizle</button>
            </div>
            <div style={{ maxHeight: 260, overflowY: 'auto', border: '0.5px solid #eee', borderRadius: 10 }}>
              {bekleyen.map((it, i) => (
                <div key={anahtar(it)} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', padding: '8px 10px', borderBottom: i < bekleyen.length - 1 ? '0.5px solid #f0f0f0' : 'none', fontSize: 12.5 }}>
                  <span style={{ color: '#bbb', minWidth: 26, textAlign: 'right' }}>{i + 1}</span>
                  <KaynakRozet kaynak={it.kaynak} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {it.yazar && <div style={{ color: '#888', fontSize: 11.5 }}>{it.yazar}</div>}
                    <div style={{ color: '#333', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {it.metin || it.ek || <em style={{ color: '#aaa' }}>metin yok</em>}
                    </div>
                  </div>
                  {it.url && <a href={it.url} target="_blank" rel="noopener noreferrer" style={{ color: '#999', textDecoration: 'none' }}>↗</a>}
                  <button onClick={() => bekleyenKaydet(bekleyen.filter((_, j) => j !== i))} title="Çıkar" style={{ background: 'none', border: 'none', color: '#bbb', cursor: 'pointer', fontSize: 13 }}>✕</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 3 — Analiz */}
      <div style={card}>
        <div style={baslikStyle}>3 · Analiz et</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <label style={labelStyle}>Başlık (isteğe bağlı)</label>
            <input value={baslik} onChange={e => setBaslik(e.target.value)} placeholder="Boş bırakırsanız Claude koyar" style={inputStyle} />
          </div>
          <div style={{ flex: 2, minWidth: 240 }}>
            <label style={labelStyle}>Odak (isteğe bağlı)</label>
            <input value={odak} onChange={e => setOdak(e.target.value)} placeholder="ör. reklam stratejileri, yapay zekâ araçları, içerik fikirleri…" style={inputStyle} />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button onClick={analizEt} disabled={bekleyen.length === 0 || analizEdiliyor} style={primaryBtn(bekleyen.length === 0 || analizEdiliyor)}>
            {analizEdiliyor ? 'Analiz ediliyor…' : `${bekleyen.length || ''} gönderiyi analiz et`.trim()}
          </button>
          {analizEdiliyor && <span style={{ fontSize: 12, color: '#888' }}>Gönderi sayısına göre 1-2 dakika sürebilir.</span>}
        </div>
        {hata && (
          <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, background: '#fdecea', color: '#a93226', fontSize: 13 }}>{hata}</div>
        )}
      </div>

      {/* Geçmiş */}
      <div style={card}>
        <div style={baslikStyle}>Geçmiş analizler</div>
        {gecmisYukleniyor ? (
          <div style={{ fontSize: 13, color: '#aaa' }}>Yükleniyor…</div>
        ) : gecmis.length === 0 ? (
          <div style={{ fontSize: 13, color: '#aaa' }}>Henüz analiz yok.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {gecmis.map((a, i) => (
              <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderTop: i ? '0.5px solid #f0f0f0' : 'none' }}>
                <button onClick={() => ac(a.id)} style={{ flex: 1, textAlign: 'left', background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: 'inherit' }}>
                  <div style={{ fontSize: 14, color: aktif?.id === a.id ? DARK : '#111', fontWeight: 500 }}>{a.baslik}</div>
                  <div style={{ fontSize: 12, color: '#999', marginTop: 2, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    {(a.kaynaklar || []).map(k => <KaynakRozet key={k} kaynak={k} />)}
                    {a.item_count} gönderi · {tarihYaz(a.created_at)}
                  </div>
                </button>
                <button onClick={() => sil(a.id)} style={{ ...ghostBtn, padding: '4px 10px', color: '#a93226' }}>Sil</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
