import { useEffect, useState } from 'react'
import { getProducts, uploadImage } from '../api'
import type { Product } from '../types'

export default function AdminPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [ok, setOk] = useState<boolean>(false)
  const [pwd, setPwd] = useState<string>('')
  const PASSWORD = 'agustin80'
  const [file, setFile] = useState<File | null>(null)
  const [category, setCategory] = useState<string>('hombre')
  const [subcategory, setSubcategory] = useState<string>('ropa')
  const [name, setName] = useState<string>('')
  const [uploaded, setUploaded] = useState<string>('')

  useEffect(() => {
    const flag = localStorage.getItem('admin_ok') === 'true'
    setOk(flag)
    if (flag) getProducts().then(setProducts)
  }, [])

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ fontWeight: 700 }}>Panel Admin</div>
      {!ok ? (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <input value={pwd} onChange={e => setPwd(e.target.value)} placeholder="Contraseña" type="password" style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
          <button onClick={() => {
            if (pwd === PASSWORD) {
              localStorage.setItem('admin_ok', 'true')
              setOk(true)
              getProducts().then(setProducts)
            } else {
              alert('Acceso restringido')
            }
          }} style={{ background: '#153055', color: '#cfe2ff', border: 'none', padding: '8px 12px', borderRadius: 8 }}>Entrar</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {products.map(p => (
            <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '80px 1fr auto', alignItems: 'center', gap: 12, border: '1px solid #1e2a44', borderRadius: 8, padding: 12, background: '#0f1524' }}>
              <img src={p.images[0]} alt={p.name} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
              <div>
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div style={{ fontSize: 12, color: '#9ad0ff' }}>{p.category}{p.subcategory ? ` / ${p.subcategory}` : ''}</div>
              </div>
              <div style={{ color: '#9ad0ff' }}>${p.price.toFixed(2)}</div>
            </div>
          ))}
          <div style={{ border: '1px solid #1e2a44', borderRadius: 12, padding: 12, background: '#0f1524', display: 'grid', gap: 8 }}>
            <div style={{ fontWeight: 700 }}>Subir imagen</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <select value={category} onChange={e => setCategory(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
                <option value="hombre">Hombre</option>
                <option value="mujer">Mujer</option>
                <option value="accesorios">Accesorios</option>
              </select>
              <select value={subcategory} onChange={e => setSubcategory(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
                <option value="ropa">Ropa</option>
                <option value="zapatos">Zapatos</option>
                <option value="accesorios">Accesorios</option>
              </select>
            </div>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="Nombre de archivo (opcional)" style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
            <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
            <button
              onClick={async () => {
                if (!file) { alert('Selecciona un archivo'); return }
                const res = await uploadImage({ file, category, subcategory, name: name || undefined })
                setUploaded(res.path)
                alert('Subida correcta')
              }}
              style={{ background: '#153055', color: '#cfe2ff', border: 'none', padding: '8px 12px', borderRadius: 8 }}
            >
              Subir
            </button>
            {uploaded && <div style={{ fontSize: 12, color: '#9ad0ff' }}>Ruta: {uploaded}</div>}
          </div>
          <button onClick={() => { localStorage.removeItem('admin_ok'); setOk(false); }} style={{ background: '#103a62', color: '#cfe2ff', border: 'none', padding: '8px 12px', borderRadius: 8 }}>Salir</button>
        </div>
      )}
    </div>
  )
}
