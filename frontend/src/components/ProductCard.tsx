import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Product } from '../types'

type Props = {
  product: Product
  onWishlist: (id: string) => void
}

export default function ProductCard({ product, onWishlist }: Props) {
  const normalize = (u?: string) => {
    if (!u) return ''
    let s = u.replace(/\\/g, '/')
    if (s.startsWith('public/')) s = s.slice(6)
    if (!/^https?:\/\//.test(s) && !s.startsWith('/')) s = '/' + s
    return s
  }
  const candidates = product.images.map(normalize)
  const isExternal = (u: string) => /^https?:\/\//.test(u)
  const withThumbs = candidates.flatMap((u) => {
    const i = u.lastIndexOf('.')
    if (i > 0 && !isExternal(u)) {
      const t = u.slice(0, i) + '-thumb.webp'
      const d = u.slice(0, i) + '-detail.webp'
      return [t, d, u]
    }
    return [u]
  })
  const preferred = (u: string) => u.endsWith('-thumb.webp') || u.endsWith('.webp') || u.endsWith('.jpg') || u.endsWith('.jpeg') || u.endsWith('.png')
  const firstIdx = Math.max(0, withThumbs.findIndex(preferred))
  const [idx, setIdx] = useState(firstIdx === -1 ? 0 : firstIdx)
  const img = withThumbs[idx]
  const base = (() => {
    const u = normalize(product.images[0])
    const i = u.lastIndexOf('.')
    return (i > 0 && !isExternal(u)) ? u.slice(0, i) : u
  })()
  const srcSet = isExternal(base) ? undefined : `${base}-thumb.webp 400w, ${base}-detail.webp 800w`
  const fallback = `https://picsum.photos/seed/${encodeURIComponent(product.id)}/600/400`
  return (
    <div style={{ border: '1px solid #1e2a44', borderRadius: 12, overflow: 'hidden', background: '#0f1524' }}>
      <div style={{ aspectRatio: '1.3', background: '#0a0f1a' }}>
        <img
          src={img || fallback}
          srcSet={srcSet}
          sizes="(max-width: 640px) 100vw, 33vw"
          alt={product.name}
          onError={(e) => {
            const target = e.currentTarget as HTMLImageElement
            if (idx < withThumbs.length - 1) {
              const next = withThumbs[idx + 1]
              setIdx(idx + 1)
              target.src = next || fallback
            } else {
              target.src = fallback
            }
          }}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>
      <div style={{ padding: 12, display: 'grid', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontWeight: 600 }}>{product.name}</div>
          <div style={{ color: '#9ad0ff' }}>${product.price.toFixed(2)}</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to={`/product/${product.id}`} style={{ background: '#153055', color: '#cfe2ff', padding: '8px 12px', borderRadius: 8, textDecoration: 'none' }}>Ver</Link>
          <button onClick={() => onWishlist(product.id)} style={{ background: '#103a62', color: '#cfe2ff', padding: '8px 12px', borderRadius: 8, border: 'none' }}>Wishlist</button>
        </div>
      </div>
    </div>
  )
}
