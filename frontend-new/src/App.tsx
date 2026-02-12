import { Link, Route, Routes } from 'react-router-dom'
import CatalogPage from './pages/Catalog'
import ProductPage from './pages/Product'
import WishlistPage from './pages/Wishlist'
import CartPage from './pages/Cart'
import AdminPage from './pages/Admin'
import GalleryPage from './pages/Gallery'

export default function App() {
  const adminOk = typeof window !== 'undefined' && localStorage.getItem('admin_ok') === 'true'
  const year = new Date().getFullYear()
  const waText = encodeURIComponent('Necesito mas informacion')
  const waHref = `https://wa.me/593967597240?text=${waText}`
  return (
    <div style={{ display: 'grid', gap: 16, padding: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <img src="/logo.svg" alt="Logo" style={{ width: 48, height: 48 }} />
        <div style={{ textAlign: 'center', fontWeight: 800, fontSize: 36 }}>Tino Ecomerce Sport</div>
      </div>
      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        <Link to="/" style={{ color: '#cfe2ff' }}>Catálogo</Link>
        <Link to="/wishlist" style={{ color: '#cfe2ff' }}>Wishlist</Link>
        <Link to="/cart" style={{ color: '#cfe2ff' }}>Carrito</Link>
        <Link to="/admin" style={{ color: '#cfe2ff' }}>Admin</Link>
      </div>
      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/imagenes" element={adminOk ? <GalleryPage /> : <div style={{ textAlign: 'center' }}>Acceso restringido</div>} />
        <Route path="/product/:id" element={<ProductPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTop: '1px solid #1e2a44', paddingTop: 12 }}>
        <div style={{ color: '#9aa8bf', fontSize: 13 }}>
          © AGUSTIN PIZARRO {year}
        </div>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          style={{ background: '#25D366', color: '#0b2c1a', fontWeight: 700, padding: '8px 16px', borderRadius: 8, border: 'none', display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" clipRule="evenodd" d="M2.003 5.884a2.25 2.25 0 012.45-1.96l3.18.36a2.25 2.25 0 011.908 1.605l.67 2.237a2.25 2.25 0 01-.555 2.262l-1.257 1.257a11.038 11.038 0 004.954 4.954l1.257-1.257a2.25 2.25 0 012.262-.555l2.237.67a2.25 2.25 0 011.605 1.908l.36 3.18a2.25 2.25 0 01-1.96 2.45c-1.207.161-2.42.161-3.627 0-6.494-.867-11.622-5.995-12.489-12.489-.161-1.207-.161-2.42 0-3.627z" />
          </svg>
          WHATSAPP
        </a>
      </div>
    </div>
  )
}
