'use client'

// app/[lang]/studyo/insaat-ai/page.jsx
// Chrome Masaüstü Uygulaması (PWA) için bağımsız giriş + İnşaat YZ Stüdyosu sayfası.
// Erişim: sukrugencoglu.com/tr/studyo/insaat-ai

import { useEffect, useState } from 'react'
import InsaatAiStudyosu from '@/components/studyo/InsaatAiStudyosu'

function InlineLogin({ onSuccess }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/studyo-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ username, password }),
      })
      const data = await res.json()
      if (data.ok) {
        sessionStorage.setItem('studyo_auth', '1')
        onSuccess()
      } else {
        setError(data.error || 'Giriş başarısız')
      }
    } catch {
      setError('Bağlantı hatası')
    }
    setLoading(false)
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#fafafa',
        padding: '1rem',
        fontFamily: 'inherit',
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          background: '#fff',
          border: '1px solid #e6e6e6',
          borderRadius: 16,
          padding: '2rem',
          width: '100%',
          maxWidth: 360,
        }}
      >
        <div style={{ fontSize: 24, marginBottom: 6 }}>🏗️</div>
        <h1 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 4px', color: '#111' }}>
          İnşaat YZ Stüdyosu
        </h1>
        <p style={{ fontSize: 13, color: '#777', marginTop: 0, marginBottom: '1.25rem' }}>
          Devam etmek için Stüdyo hesabınla giriş yap
        </p>

        <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 4 }}>
          Kullanıcı adı
        </label>
        <input
          type="text"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{
            width: '100%',
            fontSize: 14,
            padding: '9px 12px',
            borderRadius: 8,
            border: '1px solid #ddd',
            fontFamily: 'inherit',
            outline: 'none',
            boxSizing: 'border-box',
            marginBottom: 12,
          }}
        />

        <label style={{ fontSize: 12, color: '#666', display: 'block', marginBottom: 4 }}>
          Şifre
        </label>
        <input
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{
            width: '100%',
            fontSize: 14,
            padding: '9px 12px',
            borderRadius: 8,
            border: '1px solid #ddd',
            fontFamily: 'inherit',
            outline: 'none',
            boxSizing: 'border-box',
            marginBottom: 14,
          }}
        />

        {error && <p style={{ fontSize: 13, color: '#c0392b', margin: '0 0 12px' }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: '10px',
            background: '#d95f02',
            color: '#fff',
            border: 'none',
            borderRadius: 9,
            fontSize: 14,
            fontWeight: 600,
            fontFamily: 'inherit',
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Kontrol ediliyor...' : 'Giriş yap'}
        </button>
      </form>
    </div>
  )
}

export default function InsaatAiStandalonePage() {
  const [authed, setAuthed] = useState(false)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    fetch('/api/studyo-auth', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setAuthed(Boolean(d.ok)))
      .catch(() => setAuthed(false))
      .finally(() => setChecked(true))
  }, [])

  if (!checked) return null
  if (!authed) return <InlineLogin onSuccess={() => setAuthed(true)} />
  return <InsaatAiStudyosu standalone />
}
