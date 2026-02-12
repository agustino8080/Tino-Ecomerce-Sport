import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getProduct } from '../api'
import type { Product, Variant } from '../types'

export default function ProductPage() {
  const { id } = useParams()
  const [product, setProduct] = useState<Product | null>(null)
  const [error, setError] = useState<string>('')
  const [imgLoaded, setImgLoaded] = useState<boolean>(false)
  const [size, setSize] = useState<string>('')
  const [color, setColor] = useState<string>('')
  const [qty, setQty] = useState<number>(1)
  const [src, setSrc] = useState<string>('')
  const normalize = (u?: string) => {
    if (!u) return ''
    let s = u.replace(/\\/g, '/')
    if (s.startsWith('public/')) s = s.slice(6)
    if (!/^https?:\/\//.test(s) && !s.startsWith('/')) s = '/' + s
    return s
  }

  useEffect(() => {
    setError('')
    setProduct(null)
    if (id) {
      getProduct(id)
        .then(setProduct)
        .catch(() => setError('No se pudo cargar el producto'))
    }
  }, [id])

  const sizes = useMemo(() => Array.from(new Set(product?.variants.map(v => v.size) || [])), [product])
  const colors = useMemo(() => Array.from(new Set(product?.variants.map(v => v.color) || [])), [product])

  const selectedVariant: Variant | undefined = useMemo(() => {
    if (!product) return undefined
    return product.variants.find(v => v.size === size && v.color === color)
  }, [product, size, color])

  const addToCart = () => {
    if (!product) return
    const key = 'cart'
    const cur = JSON.parse(localStorage.getItem(key) || '[]') as any[]
    const firstImage = (product.images && product.images.length > 0) ? product.images[0] : ''
    const img = normalize(firstImage)
    cur.push({
      product_id: product.id,
      product_name: product.name,
      image: img,
      variant: selectedVariant,
      quantity: qty,
      price: product.price
    })
    localStorage.setItem(key, JSON.stringify(cur))
    alert('Añadido al carrito')
  }

  useEffect(() => {
    setImgLoaded(false)
    const firstImage = (product?.images && product.images.length > 0) ? product.images[0] : ''
    const orig = normalize(firstImage)
    const external = /^https?:\/\//.test(orig)
    const i = orig.lastIndexOf('.')
    const detail = (i > 0 && !external) ? orig.slice(0, i) + '-detail.webp' : orig
    const fallback = product ? `https://picsum.photos/seed/${encodeURIComponent(product.id)}-detail/1200/800` : 'https://picsum.photos/seed/fallback-detail/1200/800'
    setSrc(detail || orig || fallback)
  }, [product])

  if (error) return <div style={{ padding: 20 }}>Error: {error}</div>
  if (!product) return <div style={{ padding: 20 }}>Cargando...</div>
  const firstImage = (product?.images && product.images.length > 0) ? product.images[0] : ''
  const orig = normalize(firstImage)
  const external = /^https?:\/\//.test(orig)
  const i = orig.lastIndexOf('.')
  const detail = (i > 0 && !external) ? orig.slice(0, i) + '-detail.webp' : orig
  const fallback = `https://picsum.photos/seed/${encodeURIComponent(product.id)}-detail/1200/800`
  const base = (() => {
    const i2 = orig.lastIndexOf('.')
    return (i2 > 0 && !external) ? orig.slice(0, i2) : orig
  })()
  const srcSet = external || !base ? undefined : `${base}-detail.webp 800w, ${base}-thumb.webp 400w`

  return (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: '1.2fr 1fr' }}>
      <div style={{ position: 'relative', border: '1px solid #1e2a44', borderRadius: 12, overflow: 'hidden', background: '#0f1524', minHeight: 420 }}>
        {!imgLoaded && (
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg,#0f1524,#0a0f1a)', animation: 'none' }} />
        )}
        {src && (
          external ? (
            <img
              src={src}
              alt={product.name}
              onError={(e) => {
                const target = e.currentTarget as HTMLImageElement
                target.src = fallback
              }}
              onLoad={() => setImgLoaded(true)}
              style={{ width: '100%', height: 'auto', maxHeight: 520, objectFit: 'contain', display: 'block' }}
            />
          ) : (
            <picture>
              <source type="image/webp" srcSet={srcSet} />
              <img
                src={src}
                alt={product.name}
                onError={(e) => {
                  const target = e.currentTarget as HTMLImageElement
                  target.src = fallback
                }}
                onLoad={() => {
                  try {
                    setImgLoaded(true)
                    if (src !== orig && orig) {
                      const img2 = new Image()
                      img2.onload = () => setSrc(orig)
                      img2.src = orig
                    }
                  } catch {
                    // ignore preload errors
                  }
                }}
                style={{ width: '100%', height: 'auto', maxHeight: 520, objectFit: 'contain', display: 'block' }}
              />
            </picture>
          )
        )}
      </div>
      <div style={{ display: 'grid', gap: 12 }}>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{product.name}</div>
        <div style={{ color: '#9ad0ff', fontSize: 20 }}>${product.price.toFixed(2)}</div>
        <div>{product.description}</div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select value={size} onChange={e => setSize(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
            <option value="">Talla</option>
            {sizes.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={color} onChange={e => setColor(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
            <option value="">Color</option>
            {colors.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="number" min={1} value={qty} onChange={e => setQty(parseInt(e.target.value || '1'))} style={{ width: 80, background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
        </div>
        <button onClick={addToCart} style={{ background: '#153055', color: '#cfe2ff', padding: '10px 14px', borderRadius: 8, border: 'none' }}>Añadir al carrito</button>
      </div>
    </div>
  )
}
