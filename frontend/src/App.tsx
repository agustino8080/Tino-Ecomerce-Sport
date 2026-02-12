import { Link, Route, Routes, useNavigate } from 'react-router-dom'
import Catalog from './pages/Catalog'
import ProductPage from './pages/Product'
import CartPage from './pages/Cart'
import WishlistPage from './pages/Wishlist'
import AdminPage from './pages/Admin'

export default function App() {
  const navigate = useNavigate()
  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Arial', background: '#0b0f18', color: '#e6eefc', minHeight: '100vh' }}>
      <header style={{ display: 'grid', gap: 8, justifyItems: 'center', padding: '16px 20px', borderBottom: '1px solid #1e2a44' }}>
        <Link to="/" style={{ textDecoration: 'none', color: '#8fb6ff', fontWeight: 700, fontSize: 20 }}>Tino Ecomerce Sport</Link>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <nav style={{ display: 'flex', gap: 12 }}>
            <Link to="/wishlist" style={{ color: '#8fb6ff' }}>Wishlist</Link>
            <Link to="/admin" style={{ color: '#8fb6ff' }}>Admin</Link>
          </nav>
          <button onClick={() => navigate('/cart')} style={{ background: '#153055', color: '#cfe2ff', border: 'none', padding: '8px 12px', borderRadius: 8 }}>Carrito</button>
        </div>
      </header>
      <main style={{ padding: 20 }}>
        <Routes>
          <Route path="/" element={<Catalog />} />
          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>
    </div>
  )
}
