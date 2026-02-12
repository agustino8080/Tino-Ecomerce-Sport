import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getProduct } from '../api'
import type { Product } from '../types'

export default function ProductPage() {
  const { id } = useParams()
  const [product, setProduct] = useState<Product | null>(null)
  const [qty, setQty] = useState(1)
  const [size, setSize] = useState<string>('')
  const [imgLoaded, setImgLoaded] = useState(false)
  const normalize = (u?: string) => {
    if (!u) return ''
    let s = u.replace(/\\/g, '/')
    if (s.startsWith('public/')) s = s.slice(6)
    if (!/^https?:\/\//.test(s) && !s.startsWith('/')) s = '/' + s
    return s
  }

  useEffect(() => {
    if (id) getProduct(id).then(setProduct)
  }, [id])

  const img = useMemo(() => normalize(product?.images?.[0]) || '', [product])
  const fallback = useMemo(() => `https://picsum.photos/seed/${encodeURIComponent(id || '')}-detail/1200/800`, [id])
  const availableSizes = useMemo(() => {
    const vs = product?.variants || []
    const uniq = Array.from(new Set(vs.map(v => v.size).filter(Boolean)))
    return uniq
  }, [product])

  const wish = useMemo(() => {
    const cur = JSON.parse(localStorage.getItem('wishlist') || '[]')
    return Array.isArray(cur) && product ? cur.includes(product.id) : false
  }, [product])
  const toggleWish = () => {
    if (!product) return
    const cur = JSON.parse(localStorage.getItem('wishlist') || '[]')
    let next: string[] = Array.isArray(cur) ? cur : []
    if (next.includes(product.id)) next = next.filter(id => id !== product.id)
    else next = [product.id, ...next]
    localStorage.setItem('wishlist', JSON.stringify(next))
    alert(next.includes(product.id) ? 'Agregado a favoritos' : 'Eliminado de favoritos')
  }

  const addToCart = () => {
    if (!product) return
    const cur = JSON.parse(localStorage.getItem('cart') || '[]')
    cur.push({
      product_id: product.id,
      product_name: product.name,
      image: img,
      quantity: qty,
      price: product.price,
      variant: size ? { size } : undefined
    })
    localStorage.setItem('cart', JSON.stringify(cur))
    alert('Agregado al carrito')
  }

  if (!product) return <div>Cargando...</div>

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ width: '100%', maxHeight: 520, borderRadius: 8, overflow: 'hidden', background: '#0a0f1a', border: '1px solid #1e2a44' }}>
        <img
          src={img || fallback}
          alt={product.name}
          style={{ width: '100%', height: 'auto', maxHeight: 520, objectFit: 'contain', display: 'block' }}
          onLoad={() => setImgLoaded(true)}
          onError={(e) => {
            const t = e.currentTarget as HTMLImageElement
            const cur = t.src
            if (cur.includes('/images/') && !cur.includes('/images/images/')) {
              t.src = cur.replace('/images/', '/images/images/')
            } else {
              t.src = fallback
            }
          }}
        />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 18 }}>{product.name}</div>
        <button
          onClick={toggleWish}
          aria-label="Favorito"
          style={{ background: wish ? '#b8325a' : '#0f1524', color: wish ? '#fff' : '#cfe2ff', border: '1px solid #1e2a44', borderRadius: '50%', width: 32, height: 32 }}
        >
          ♥
        </button>
      </div>
      <div style={{ color: '#9ad0ff' }}>{product.category}{product.subcategory ? ` / ${product.subcategory}` : ''}</div>
      <div style={{ fontWeight: 700 }}>${product.price.toFixed(2)}</div>
      {availableSizes.length > 0 && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ fontWeight: 600 }}>Talla:</div>
          <select value={size} onChange={e => setSize(e.target.value as any)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
            <option value="">Selecciona</option>
            {availableSizes.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      )}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="number" min={1} value={qty} onChange={e => setQty(Math.max(1, Number(e.target.value)))} style={{ width: 90, background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
        <button onClick={addToCart} style={{ background: '#153055', color: '#cfe2ff', padding: '8px 12px', borderRadius: 8, border: 'none' }}>Añadir al carrito</button>
      </div>
    </div>
  )
}
