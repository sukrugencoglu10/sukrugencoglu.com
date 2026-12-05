'use client'

// components/studyo/MusteriTarama.jsx
// Müşteri Tarama — alan adı listesi girilir; her sitenin takip/ölçüm eksikleri
// taranır, satış fırsatı skoruna göre sıralanır, kişiye özel mesaj taslağı ve
// CSV çıktısı üretilir. Tarama /api/musteri-tarama üzerinden yapılır.

import { useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'musteri-tarama-v1'
const CHUNK = 5
const MAX_SITES = 100

const PRIORITY = {
  sicak: { label: 'Sıcak', bg: '#ffe9dc', fg: '#b84200', border: '#ffb98a' },
  ilik: { label: 'Ilık', bg: '#fff6d6', fg: '#8a6500', border: '#f4d36b' },
  soguk: { label: 'Soğuk', bg: '#eef2f6', fg: '#4b5563', border: '#d6dde5' },
}

const FILTERS = [
  { id: 'hepsi', label: 'Tümü' },
  { id: 'sicak', label: 'Sıcak' },
  { id: 'ilik', label: 'Ilık' },
  { id: 'soguk', label: 'Soğuk' },
  { id: 'hata', label: 'Taranamayan' },
]

const hostKey = (s) =>
  String(s).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/?#].*$/, '')

function parseList(text) {
  const seen = new Set()
  const out = []
  for (const raw of text.split(/[\s,;]+/)) {
    const k = hostKey(raw)
    if (!k || !k.includes('.') || seen.has(k)) continue
    seen.add(k)
    out.push(raw.trim())
  }
  return out
}

function csvCell(v) {
  const s = v == null ? '' : String(v)
  return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function exportCsv(rows) {
  const head = ['Site', 'URL', 'Öncelik', 'Skor', 'Reklam sinyali', 'Platform', 'GTM', 'GA4', 'Google Ads', 'Meta piksel', 'Consent Mode v2', 'Çerez aracı', 'Sunucu taraflı', 'Yanıt (ms)', 'E-postalar', 'Telefonlar', 'Eksikler', 'Hata']
  const lines = rows.map((r) =>
    r.ok
      ? [r.siteName, r.url, PRIORITY[r.priority].label, r.score, r.adSignal ? 'Evet' : 'Hayır', r.platform || '', r.tracking.gtmIds.join(' '), r.tracking.ga4Ids.join(' '), (r.tracking.adsIds.join(' ') || (r.tracking.adsTag ? 'var' : '')), r.tracking.metaPixel ? 'Var' : 'Yok', r.tracking.consentV2 ? 'Var' : 'Yok', r.tracking.cmp || '', r.tracking.serverSide ? 'Var' : 'Yok', r.ms, r.contact.emails.join(' '), r.contact.phones.join(' '), r.gaps.map((g) => g.text).join(' | '), '']
      : [r.input, r.url || '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', r.error]
  )
  const csv = '﻿' + [head, ...lines].map((l) => l.map(csvCell).join(';')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `musteri-tarama-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

const chip = (on, label, title) => (
  <span
    key={label}
    title={title}
    style={{
      display: 'inline-block', padding: '2px 7px', borderRadius: 6, fontSize: 11, fontWeight: 600,
      background: on ? '#e6f6ec' : '#fdecec', color: on ? '#0e7a35' : '#b42318', marginRight: 4, marginBottom: 3,
    }}
  >
    {on ? '✓' : '✕'} {label}
  </span>
)

export default function MusteriTarama() {
  const [text, setText] = useState('')
  const [results, setResults] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [progress, setProgress] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('hepsi')
  const [open, setOpen] = useState(null)
  const [copied, setCopied] = useState(null)

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
      if (Array.isArray(saved)) setResults(saved)
    } catch {}
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (!loaded) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(results))
    } catch {}
  }, [results, loaded])

  const list = useMemo(() => parseList(text), [text])

  const sorted = useMemo(() => {
    const ok = results.filter((r) => r.ok).sort((a, b) => b.score - a.score)
    const bad = results.filter((r) => !r.ok)
    const rows = [...ok, ...bad]
    if (filter === 'hepsi') return rows
    if (filter === 'hata') return bad
    return ok.filter((r) => r.priority === filter)
  }, [results, filter])

  const counts = useMemo(() => {
    const c = { hepsi: results.length, sicak: 0, ilik: 0, soguk: 0, hata: 0 }
    for (const r of results) {
      if (r.ok) c[r.priority]++
      else c.hata++
    }
    return c
  }, [results])

  async function scan() {
    setError('')
    const urls = list.slice(0, MAX_SITES)
    if (!urls.length) return setError('En az bir alan adı girin.')
    setProgress({ done: 0, total: urls.length })
    try {
      for (let i = 0; i < urls.length; i += CHUNK) {
        const part = urls.slice(i, i + CHUNK)
        const res = await fetch('/api/musteri-tarama', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ urls: part }),
        })
        const data = await res.json()
        if (!res.ok || !data.ok) throw new Error(data.error || 'Tarama başarısız.')
        setResults((prev) => {
          const map = new Map(prev.map((r) => [hostKey(r.input), r]))
          for (const r of data.results) map.set(hostKey(r.input), r)
          return [...map.values()]
        })
        setProgress({ done: Math.min(i + CHUNK, urls.length), total: urls.length })
      }
      setText('')
    } catch (e) {
      setError(e.message)
    } finally {
      setProgress(null)
    }
  }

  async function copy(r) {
    try {
      await navigator.clipboard.writeText(r.draft)
      setCopied(r.url)
      setTimeout(() => setCopied(null), 1800)
    } catch {}
  }

  const scanning = progress !== null
  const btn = (primary, disabled) => ({
    padding: '9px 16px', fontSize: 13.5, fontWeight: 600, fontFamily: 'inherit', borderRadius: 9,
    border: primary ? 'none' : '1px solid #ddd', cursor: disabled ? 'not-allowed' : 'pointer',
    background: primary ? (disabled ? '#9db9cf' : '#1e6296') : '#fff', color: primary ? '#fff' : disabled ? '#bbb' : '#111',
  })

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto', padding: '1.5rem 1rem', fontFamily: 'inherit' }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111', margin: 0 }}>🔍 Müşteri Tarama</h1>
      <p style={{ fontSize: 13.5, color: '#777', margin: '6px 0 16px', lineHeight: 1.55 }}>
        Alan adlarını yapıştır; her sitenin ölçüm ve takip eksiklerini tarayıp satış fırsatına göre sıralar.
        En iyi adaylar <b>reklam verip ölçümü eksik</b> olanlardır. Aday bulmak için:{' '}
        <a href="https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=TR" target="_blank" rel="noopener noreferrer" style={{ color: '#1e6296' }}>Meta Reklam Kütüphanesi</a>
        {' · '}
        <a href="https://adstransparency.google.com/?region=TR" target="_blank" rel="noopener noreferrer" style={{ color: '#1e6296' }}>Google Ads Şeffaflık Merkezi</a>
      </p>

      {/* Giriş */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: 16, marginBottom: 18 }}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'Her satıra bir alan adı (virgülle de ayırabilirsin)\nornekinsaat.com.tr\nhttps://www.ornekklinik.com'}
          rows={5}
          disabled={scanning}
          style={{ width: '100%', boxSizing: 'border-box', resize: 'vertical', padding: 12, fontSize: 13.5, fontFamily: 'inherit', borderRadius: 10, border: '1px solid #ddd', outline: 'none' }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
          <button onClick={scan} disabled={scanning || !list.length} style={btn(true, scanning || !list.length)}>
            {scanning ? `Taranıyor… ${progress.done}/${progress.total}` : `Tara${list.length ? ` (${Math.min(list.length, MAX_SITES)})` : ''}`}
          </button>
          <button onClick={() => exportCsv(sorted)} disabled={!results.length || scanning} style={btn(false, !results.length || scanning)}>
            CSV indir
          </button>
          <button
            onClick={() => { if (confirm('Tüm tarama sonuçları silinsin mi?')) setResults([]) }}
            disabled={!results.length || scanning}
            style={btn(false, !results.length || scanning)}
          >
            Sonuçları temizle
          </button>
          {list.length > MAX_SITES && (
            <span style={{ fontSize: 12.5, color: '#b84200' }}>Tek seferde ilk {MAX_SITES} adres taranır.</span>
          )}
        </div>
        {scanning && (
          <div style={{ height: 6, background: '#eef2f6', borderRadius: 99, marginTop: 12, overflow: 'hidden' }}>
            <div style={{ width: `${(progress.done / progress.total) * 100}%`, height: '100%', background: '#1e6296', transition: 'width .3s' }} />
          </div>
        )}
        {error && <p style={{ color: '#b42318', fontSize: 13, margin: '10px 0 0' }}>{error}</p>}
      </div>

      {/* Filtre */}
      {results.length > 0 && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              style={{
                padding: '6px 12px', fontSize: 12.5, fontWeight: 600, fontFamily: 'inherit', borderRadius: 99, cursor: 'pointer',
                border: '1px solid ' + (filter === f.id ? '#1e6296' : '#ddd'),
                background: filter === f.id ? '#1e6296' : '#fff', color: filter === f.id ? '#fff' : '#333',
              }}
            >
              {f.label} ({counts[f.id]})
            </button>
          ))}
        </div>
      )}

      {/* Sonuçlar */}
      {sorted.length > 0 && (
        <div style={{ border: '1px solid #e5e7eb', borderRadius: 14, overflow: 'hidden', background: '#fff' }}>
          {sorted.map((r) => {
            const key = r.url || r.input
            const isOpen = open === key
            if (!r.ok) {
              return (
                <div key={key} style={{ padding: '12px 16px', borderTop: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
                  <span style={{ fontWeight: 600, color: '#555' }}>{r.input}</span>
                  <span style={{ color: '#b42318' }}>{r.error}</span>
                </div>
              )
            }
            const p = PRIORITY[r.priority]
            const t = r.tracking
            return (
              <div key={key} style={{ borderTop: '1px solid #f0f0f0' }}>
                <button
                  onClick={() => setOpen(isOpen ? null : key)}
                  aria-expanded={isOpen}
                  style={{ width: '100%', textAlign: 'left', background: isOpen ? '#f8fafc' : '#fff', border: 'none', cursor: 'pointer', padding: '12px 16px', fontFamily: 'inherit', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto auto 16px', columnGap: 12, rowGap: 8, alignItems: 'center' }}
                >
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: '#111', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={r.siteName}>{r.siteName}</span>
                    <span style={{ display: 'block', fontSize: 12, color: '#888', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {r.url.replace(/^https?:\/\//, '')}{r.platform ? ` · ${r.platform}` : ''}
                    </span>
                  </span>
                  <span style={{ fontSize: 20, fontWeight: 800, color: '#111', textAlign: 'center', minWidth: 34 }}>{r.score}</span>
                  <span style={{ fontSize: 11.5, fontWeight: 700, textAlign: 'center', padding: '4px 10px', borderRadius: 99, background: p.bg, color: p.fg, border: `1px solid ${p.border}` }}>{p.label}</span>
                  <span style={{ color: '#999', fontSize: 12 }}>{isOpen ? '▲' : '▼'}</span>
                  <span style={{ gridColumn: '1 / -1', lineHeight: 1.2 }}>
                    {r.adSignal && (
                      <span style={{ display: 'inline-block', padding: '2px 7px', borderRadius: 6, fontSize: 11, fontWeight: 700, background: '#1e6296', color: '#fff', marginRight: 4, marginBottom: 3 }}>
                        Reklam veriyor
                      </span>
                    )}
                    {chip(t.gtmIds.length > 0, 'GTM')}
                    {chip(t.ga4Ids.length > 0, 'GA4')}
                    {chip(t.consentV2, 'Consent v2')}
                    {r.adSignal && chip(t.serverSide, 'Sunucu taraflı')}
                  </span>
                </button>

                {isOpen && (
                  <div style={{ padding: '4px 16px 18px', background: '#f8fafc', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
                    <div>
                      <h3 style={{ fontSize: 13, fontWeight: 700, margin: '8px 0 8px', color: '#111' }}>Eksikler ({r.gaps.length})</h3>
                      {r.gaps.length === 0 && <p style={{ fontSize: 13, color: '#666', margin: 0 }}>Belirgin bir eksik bulunamadı.</p>}
                      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {r.gaps.map((g) => (
                          <li key={g.key} style={{ fontSize: 13, lineHeight: 1.45, color: '#333', background: '#fff', border: '1px solid #eee', borderRadius: 10, padding: '8px 10px' }}>
                            <span style={{ float: 'right', fontSize: 11, fontWeight: 700, color: '#1e6296', marginLeft: 8 }}>+{g.points} · {g.service}</span>
                            {g.text}
                          </li>
                        ))}
                      </ul>

                      <h3 style={{ fontSize: 13, fontWeight: 700, margin: '16px 0 6px', color: '#111' }}>Bulunan etiketler</h3>
                      <div style={{ fontSize: 12.5, color: '#444', lineHeight: 1.7 }}>
                        <div>GTM: {t.gtmIds.join(', ') || '—'}{t.gtmIds.length > 0 && !r.gtmRead ? ' (konteyner okunamadı)' : ''}</div>
                        <div>GA4: {t.ga4Ids.join(', ') || '—'}</div>
                        <div>Google Ads: {t.adsIds.join(', ') || (t.adsTag ? 'var (GTM içinde)' : '—')}</div>
                        <div>Meta piksel: {t.metaPixel ? t.metaPixelIds.join(', ') || 'var' : '—'}</div>
                        <div>
                          Diğer: {[t.tiktok && 'TikTok', t.linkedin && 'LinkedIn', t.clarity && 'Clarity', t.hotjar && 'Hotjar', t.yandex && 'Yandex', t.uaIds.length && 'Eski UA'].filter(Boolean).join(', ') || '—'}
                        </div>
                        <div>Çerez aracı: {t.cmp || (t.cookieBannerText ? 'metin var, araç tanınmadı' : '—')}</div>
                        <div>Yanıt süresi: {(r.ms / 1000).toFixed(1)} sn · {r.kb} KB</div>
                      </div>

                      <h3 style={{ fontSize: 13, fontWeight: 700, margin: '16px 0 6px', color: '#111' }}>İletişim</h3>
                      <div style={{ fontSize: 12.5, color: '#444', lineHeight: 1.7 }}>
                        <div>E-posta: {r.contact.emails.join(', ') || '—'}</div>
                        <div>Telefon: {r.contact.phones.join(', ') || '—'}</div>
                        <div>WhatsApp: {r.contact.whatsapp ? 'var' : '—'} · Form: {r.contact.form ? 'var' : '—'}</div>
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '8px 0 8px' }}>
                        <h3 style={{ fontSize: 13, fontWeight: 700, margin: 0, color: '#111' }}>Mesaj taslağı</h3>
                        <button onClick={() => copy(r)} style={{ ...btn(false, false), padding: '5px 10px', fontSize: 12 }}>
                          {copied === r.url ? 'Kopyalandı ✓' : 'Kopyala'}
                        </button>
                      </div>
                      <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 13, lineHeight: 1.55, color: '#222', background: '#fff', border: '1px solid #eee', borderRadius: 10, padding: 12, margin: 0 }}>
                        {r.draft}
                      </pre>
                      <p style={{ fontSize: 11.5, color: '#888', margin: '8px 0 0', lineHeight: 1.5 }}>
                        Göndermeden önce siteye kendin de bak ve mesajı kişiselleştir. Ticari ileti kurallarına (6563, İYS) uy; alıcıya “istemiyorum” deme imkânı ver.
                      </p>
                      <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginTop: 10, fontSize: 12.5, color: '#1e6296', fontWeight: 600 }}>
                        Siteyi aç ↗
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <p style={{ fontSize: 11.5, color: '#999', marginTop: 14, lineHeight: 1.55 }}>
        Tarama yalnızca ana sayfa HTML’ini ve herkese açık GTM konteynerini okur. Meta dönüşüm API’si gibi sunucu taraflı
        gönderimler dışarıdan tam görülemez; sonuçlar bir ön değerlendirmedir. Sonuçlar bu tarayıcıda saklanır.
      </p>
    </div>
  )
}
