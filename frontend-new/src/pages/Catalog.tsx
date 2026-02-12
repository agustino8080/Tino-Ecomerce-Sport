import { useEffect, useState } from 'react'
import { getProducts, listImages, getSubcategories, listVideos } from '../api'
import type { Product } from '../types'
import ProductCard from '../components/ProductCard'

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [images, setImages] = useState<Array<{category:string,subcategory:string,path:string}>>([])
  const [videos, setVideos] = useState<Array<{category:string,path:string}>>([])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string>('all')
  const [sub, setSub] = useState<string>('all')
  const [onlyFav, setOnlyFav] = useState<boolean>(false)
  const [subsMap, setSubsMap] = useState<Record<string, string[]>>({
    hombre: ['ropa','zapatos','accesorios','video'],
    mujer: ['ropa','zapatos','accesorios','video'],
    accesorios: ['accesorios','video'],
  })
  const unionSubs = Array.from(new Set(Object.values(subsMap).flat()))
  const favIds = (() => {
    try {
      const cur = JSON.parse(localStorage.getItem('wishlist') || '[]')
      return Array.isArray(cur) ? (cur as string[]) : []
    } catch {
      return []
    }
  })()

  useEffect(() => {
    getProducts().then(setProducts).catch(() => setProducts([]))
    listImages().then(setImages).catch(() => setImages([]))
    listVideos().then(setVideos).catch(() => setVideos([]))
    getSubcategories().then(setSubsMap).catch(() => {})
  }, [])

  const filtered = products.filter(p => {
    const byQ = q ? p.name.toLowerCase().includes(q.toLowerCase()) : true
    const byCat = cat === 'all' ? true : p.category === cat
    const bySub = sub === 'all' ? true : (p.subcategory === sub)
    const byFav = onlyFav ? favIds.includes(p.id) : true
    return byQ && byCat && bySub && byFav
  })
  const favProducts = products.filter(p => favIds.includes(p.id)).slice(0, 8)

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar" style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px', flex: 1 }} />
        <select value={cat} onChange={e => { setCat(e.target.value); setSub('all') }} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
          <option value="all">Todos</option>
          <option value="hombre">Hombre</option>
          <option value="mujer">Mujer</option>
          <option value="accesorios">Accesorios</option>
        </select>
        <select value={sub} onChange={e => setSub(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
          <option value="all">Todos</option>
          {(cat === 'all' ? unionSubs : (subsMap[cat] || [])).map(s => (
            <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
        
      </div>
      {favProducts.length > 0 && !onlyFav && (
        <div style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontWeight: 700 }}>Tus favoritos</div>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
            {favProducts.map(p => <ProductCard key={'fav-' + p.id} p={p} />)}
          </div>
        </div>
      )}
      {sub === 'video' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ fontWeight: 700 }}>Videos</div>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
            {videos
              .filter(v => (cat === 'all' ? true : v.category === cat))
              .filter(v => (q ? v.path.toLowerCase().includes(q.toLowerCase()) : true))
              .map((v, idx) => (
                <div key={v.path + idx} style={{ border: '1px solid #1e2a44', borderRadius: 8, padding: 12, background: '#0f1524' }}>
                  <video src={v.path} controls muted autoPlay playsInline style={{ width: '100%', borderRadius: 8 }} />
                  <div style={{ fontSize: 12, color: '#9ad0ff' }}>{v.category} / video</div>
                </div>
              ))
            }
          </div>
        </div>
      )}
      <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
        {filtered.map(p => <ProductCard key={p.id} p={p} />)}
        {filtered.length === 0 && images.length > 0 && (
          images
            .filter(i => (cat === 'all' ? true : i.category === cat))
            .filter(i => (sub === 'all' ? true : i.subcategory === sub))
            .filter(i => (q ? i.path.toLowerCase().includes(q.toLowerCase()) : true))
            .slice(0, 20)
            .map((i, idx) => (
              <div key={i.path + idx} style={{ border: '1px solid #1e2a44', borderRadius: 8, padding: 12, background: '#0f1524' }}>
                <div style={{ width: '100%', aspectRatio: '1/1', overflow: 'hidden', borderRadius: 8, background: '#0a0f1a', border: '1px solid #1e2a44' }}>
                  <img src={i.path} alt={i.path} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </div>
                <div style={{ fontSize: 12, color: '#9ad0ff' }}>{i.category} / {i.subcategory}</div>
              </div>
            ))
        )}
        {filtered.length === 0 && images.length === 0 && <div>No hay productos</div>}
      </div>
    </div>
  )
}
