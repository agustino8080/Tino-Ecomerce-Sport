import { useEffect, useState } from 'react'
import { getProducts } from '../api'
import type { Product } from '../types'
import ProductCard from '../components/ProductCard'

export default function Catalog() {
  const [products, setProducts] = useState<Product[]>([])
  const [q, setQ] = useState('')
  const [category, setCategory] = useState<string>('')
  const [subcategory, setSubcategory] = useState<string>('')

  useEffect(() => {
    getProducts({ q: q || undefined, category: category || undefined, subcategory: subcategory || undefined }).then(setProducts)
  }, [q, category, subcategory])

  const addWishlist = (id: string) => {
    const key = 'wishlist'
    const cur = JSON.parse(localStorage.getItem(key) || '[]') as string[]
    if (!cur.includes(id)) cur.push(id)
    localStorage.setItem(key, JSON.stringify(cur))
    alert('Añadido a Wishlist')
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar" style={{ flex: 1, background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
        <select value={category} onChange={e => setCategory(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
          <option value="">Todas</option>
          <option value="hombre">Hombre</option>
          <option value="mujer">Mujer</option>
          <option value="accesorios">Accesorios</option>
        </select>
        {(category === 'hombre' || category === 'mujer') && (
          <select value={subcategory} onChange={e => setSubcategory(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
            <option value="">Subcategoría</option>
            <option value="ropa">Ropa</option>
            <option value="zapatos">Zapatos</option>
            <option value="accesorios">Accesorios</option>
          </select>
        )}
      </div>
      <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
        {products.map(p => (
          <ProductCard key={p.id} product={p} onWishlist={addWishlist} />
        ))}
      </div>
    </div>
  )
}
