import { Link } from 'react-router-dom'
import type { Product } from '../types'

const normalize = (u?: string) => {
  if (!u) return ''
  let s = u.replace(/\\/g, '/')
  if (s.startsWith('public/')) s = s.slice(6)
  if (!/^https?:\/\//.test(s) && !s.startsWith('/')) s = '/' + s
  return s
}

export default function ProductCard({ p }: { p: Product }) {
  const img = normalize(p.images?.[0])
  const wish = (() => {
    const cur = JSON.parse(localStorage.getItem('wishlist') || '[]')
    return Array.isArray(cur) && cur.includes(p.id)
  })()
  const toggleWish = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const cur = JSON.parse(localStorage.getItem('wishlist') || '[]')
    let next: string[] = Array.isArray(cur) ? cur : []
    if (next.includes(p.id)) next = next.filter(id => id !== p.id)
    else next = [p.id, ...next]
    localStorage.setItem('wishlist', JSON.stringify(next))
    // naive UI hint
    const el = (e.currentTarget as HTMLElement)
    el.style.transform = 'scale(1.1)'
    setTimeout(() => { el.style.transform = 'scale(1.0)' }, 120)
  }
  return (
    <Link to={`/product/${p.id}`} style={{ display: 'grid', gap: 8, textDecoration: 'none', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: 12, background: '#0f1524' }}>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '1/1', overflow: 'hidden', borderRadius: 8, background: '#0a0f1a', border: '1px solid #1e2a44' }}>
        <img
          src={img || `https://picsum.photos/seed/${encodeURIComponent(p.id)}-thumb/512/512`}
          alt={p.name}
          style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
          onError={(e) => {
            const target = e.currentTarget as HTMLImageElement
            const cur = target.src
            if (cur.includes('/images/') && !cur.includes('/images/images/')) {
              target.src = cur.replace('/images/', '/images/images/')
            } else {
              target.src = `https://picsum.photos/seed/${encodeURIComponent(p.id)}-thumb/512/512`
            }
          }}
        />
        <button
          onClick={toggleWish}
          aria-label="Favorito"
          style={{
            position: 'absolute', top: 8, right: 8,
            background: wish ? '#b8325a' : '#0f1524',
            color: wish ? '#fff' : '#cfe2ff',
            border: '1px solid #1e2a44',
            borderRadius: '50%',
            width: 32, height: 32,
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
          }}
        >
          ♥
        </button>
      </div>
      <div style={{ fontWeight: 600 }}>{p.name}</div>
      <div style={{ color: '#9ad0ff', fontSize: 12 }}>{p.category}{p.subcategory ? ` / ${p.subcategory}` : ''}</div>
      <div style={{ fontWeight: 700 }}>${p.price.toFixed(2)}</div>
    </Link>
  )
}
