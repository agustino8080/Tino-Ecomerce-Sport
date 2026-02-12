import { useEffect, useState } from 'react'
import { getProducts } from '../api'
import type { Product } from '../types'
import { Link } from 'react-router-dom'

export default function WishlistPage() {
  const ids = JSON.parse(localStorage.getItem('wishlist') || '[]') as string[]
  const [products, setProducts] = useState<Product[]>([])

  useEffect(() => {
    getProducts().then(all => setProducts(all.filter(p => ids.includes(p.id))))
  }, [])

  const clear = () => {
    localStorage.removeItem('wishlist')
    setProducts([])
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontWeight: 700 }}>Wishlist</div>
        <button onClick={clear} style={{ background: '#103a62', color: '#cfe2ff', padding: '8px 12px', borderRadius: 8, border: 'none' }}>Limpiar</button>
      </div>
      <div style={{ display: 'grid', gap: 12 }}>
        {products.length === 0 && <div>Sin favoritos</div>}
        {products.map(p => (
          <Link key={p.id} to={`/product/${p.id}`} style={{ display: 'flex', alignItems: 'center', gap: 12, border: '1px solid #1e2a44', borderRadius: 8, padding: 12, textDecoration: 'none', color: '#e6eefc', background: '#0f1524' }}>
            <img src={p.images[0]} alt={p.name} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
            <div style={{ fontWeight: 600 }}>{p.name}</div>
          </Link>
        ))}
      </div>
    </div>
  )
}
