import { useEffect, useState } from 'react'
import { getProducts, createProduct, uploadImage, updateProduct, deleteProduct } from '../api'
import type { Product } from '../types'

export default function AdminPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [ok, setOk] = useState<boolean>(false)
  const [pwd, setPwd] = useState<string>('')
  const PASSWORD = 'agustin80'
  const [category, setCategory] = useState<string>('hombre')
  const [subcategory, setSubcategory] = useState<string>('ropa')
  const [newName, setNewName] = useState<string>('')
  const [newPrice, setNewPrice] = useState<number>(48)
  const [newImageUrl, setNewImageUrl] = useState<string>('')
  const [file, setFile] = useState<File | null>(null)
  const [imageMode, setImageMode] = useState<'file' | 'url'>('file')
  const [editId, setEditId] = useState<string | null>(null)
  const shoeSizes = Array.from({length: 15}, (_, i) => (6 + i * 0.5).toFixed(1).replace('.0',''))
  const [shoeSelected, setShoeSelected] = useState<Record<string, boolean>>(
    Object.fromEntries(shoeSizes.map(s => [s, true]))
  )
  const clothingSizes = ['S','M','L','XL'] as const
  const [clothSelected, setClothSelected] = useState<Record<string, boolean>>(
    Object.fromEntries(clothingSizes.map(s => [s, true]))
  )
  const [newSizes, setNewSizes] = useState<{S:boolean,M:boolean,L:boolean,XL:boolean}>({S:true,M:true,L:true,XL:true}) // deprecated (se elimina en UI)
  const [newColor, setNewColor] = useState<string>('')
  const [newDesc, setNewDesc] = useState<string>('') // deprecated (se elimina en UI)
  const [loading, setLoading] = useState<boolean>(false)
  const [err, setErr] = useState<string>('')
  const [msg, setMsg] = useState<string>('')
  const [bulkText, setBulkText] = useState<string>('')
  const [bulkLoading, setBulkLoading] = useState<boolean>(false)
  const inferNameFromUrl = (u: string) => {
    try {
      const last = u.split('/').pop() || ''
      const noQuery = last.split('?')[0]
      const base = noQuery.replace(/\.[a-z0-9]+$/i, '')
      const name = base.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
      return name ? name.replace(/\b\w/g, c => c.toUpperCase()) : 'Producto'
    } catch {
      return 'Producto'
    }
  }
  const parsePrice = (s?: string) => {
    if (!s) return NaN
    const cleaned = s.replace(/\$/g, '').trim()
    const num = Number(cleaned)
    return isNaN(num) ? NaN : num
  }
  const parseLine = (line: string, fallbackCat: string, fallbackSub: string) => {
    const csv = line.split(',').map(p => p.trim()).filter(Boolean)
    const regex = /^\s*(https?:\/\/\S+)\s*(?:,)?\s*\$?\s*([0-9]+(?:\.[0-9]+)?)\s*(?:,\s*(hombre|mujer|accesorios))?\s*(?:,\s*(ropa|zapatos|accesorios|video))?\s*$/i
    const m = line.match(regex)
    if (m) {
      const url = m[1]
      const price = Number(m[2])
      const cat = (m[3] as any) || fallbackCat
      const sub = (m[4] as any) || fallbackSub
      const name = inferNameFromUrl(url)
      return { name, price, url, cat, sub }
    }
    if (csv.length >= 2 && /^https?:\/\//.test(csv[0])) {
      const url = csv[0]
      const price = parsePrice(csv[1])
      const cat = (csv[2] as any) || fallbackCat
      const sub = (csv[3] as any) || fallbackSub
      const name = inferNameFromUrl(url)
      if (!isNaN(price)) return { name, price, url, cat, sub }
    }
    if (csv.length >= 3) {
      let [nm, prStr, url, catOpt, subOpt] = csv
      const price = parsePrice(prStr)
      const cat = (catOpt as any) || fallbackCat
      const sub = (subOpt as any) || fallbackSub
      if (!nm || nm === '-') nm = inferNameFromUrl(url)
      if (!isNaN(price)) return { name: nm, price, url, cat, sub }
    }
    return null
  }

  useEffect(() => {
    const flag = localStorage.getItem('admin_ok') === 'true'
    setOk(flag)
    if (flag) getProducts({ include_hidden: true }).then(setProducts)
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
              <img src={p.images[0] || `https://picsum.photos/seed/${encodeURIComponent(p.id)}-thumb/128/128`} alt={p.name} style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8 }} />
              <div>
                <div style={{ fontWeight: 600 }}>{p.name}</div>
                <div style={{ fontSize: 12, color: '#9ad0ff' }}>{p.category}{p.subcategory ? ` / ${p.subcategory}` : ''}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div style={{ color: '#9ad0ff' }}>${p.price.toFixed(2)}</div>
                <button
                  onClick={() => {
                    setEditId(p.id)
                    setCategory(p.category)
                    setSubcategory(p.subcategory || 'accesorios')
                    setNewName(p.name)
                    setNewPrice(p.price)
                    const vs: any[] = (p as any).variants || []
                    const firstColor = vs[0]?.color || ''
                    setNewColor(firstColor)
                    if ((p.subcategory || '') === 'zapatos') {
                      const sel = Object.fromEntries(shoeSizes.map(s => [s, false]))
                      vs.forEach(v => { if (v.size) sel[v.size] = true })
                      setShoeSelected(sel)
                    } else {
                      const sel = Object.fromEntries(clothingSizes.map(s => [s, false]))
                      vs.forEach(v => { if (v.size) sel[v.size] = true })
                      setClothSelected(sel)
                    }
                    setImageMode('file')
                    setFile(null)
                    setNewImageUrl('')
                    setMsg('Editando producto')
                    setTimeout(() => setMsg(''), 1500)
                  }}
                  style={{ background: '#153055', color: '#cfe2ff', border: 'none', padding: '6px 10px', borderRadius: 8 }}
                >
                  Editar
                </button>
                <button
                  onClick={async () => {
                    try {
                      const updated = await updateProduct(p.id, { ...p, hidden: !p.hidden })
                      setProducts(prev => prev.map(x => x.id === p.id ? updated : x))
                      setMsg(updated.hidden ? 'Ocultado' : 'Mostrado')
                      setTimeout(() => setMsg(''), 1500)
                    } catch {
                      alert('No se pudo cambiar visibilidad')
                    }
                  }}
                  style={{ background: p.hidden ? '#103a62' : '#3b3b3b', color: '#cfe2ff', border: 'none', padding: '6px 10px', borderRadius: 8 }}
                >
                  {p.hidden ? 'Mostrar' : 'Ocultar'}
                </button>
                <button
                  onClick={async () => {
                    const ok = window.confirm('¿Eliminar este producto?')
                    if (!ok) return
                    try {
                      await deleteProduct(p.id)
                      setProducts(prev => prev.filter(x => x.id !== p.id))
                      if (editId === p.id) setEditId(null)
                      setMsg('Eliminado')
                      setTimeout(() => setMsg(''), 1500)
                    } catch (e) {
                      alert('No se pudo eliminar. Verifica el backend.')
                    }
                  }}
                  style={{ background: '#5a1f1f', color: '#ffd7d7', border: 'none', padding: '6px 10px', borderRadius: 8 }}
                >
                  Eliminar
                </button>
              </div>
            </div>
          ))}
          <div style={{ border: '1px solid #1e2a44', borderRadius: 12, padding: 12, background: '#0f1524', display: 'grid', gap: 8 }}>
            <div style={{ fontWeight: 700 }}>{editId ? 'Editar producto' : 'Crear producto'}</div>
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
                <option value="video">Video</option>
              </select>
            </div>
            <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Nombre del producto" style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
            <input type="number" value={newPrice} onChange={e => setNewPrice(Number(e.target.value))} placeholder="Precio" style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <input type="radio" checked={imageMode === 'file'} onChange={() => setImageMode('file')} />
                Archivo
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <input type="radio" checked={imageMode === 'url'} onChange={() => setImageMode('url')} />
                URL externa
              </label>
            </div>
            {imageMode === 'file' && (
              <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
            )}
            {imageMode === 'url' && (
              <input value={newImageUrl} onChange={e => setNewImageUrl(e.target.value)} placeholder="https://..." style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
            )}
            <input value={newColor} onChange={e => setNewColor(e.target.value)} placeholder="Color (opcional: gris/negro/blanco)" style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
            {subcategory === 'zapatos' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(56px, 1fr))', gap: 8 }}>
                {shoeSizes.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setShoeSelected(prev => ({...prev, [s]: !prev[s]}))}
                    style={{
                      padding: '8px',
                      borderRadius: 8,
                      border: '1px solid #1e2a44',
                      background: shoeSelected[s] ? '#153055' : '#0f1524',
                      color: '#cfe2ff',
                      cursor: 'pointer'
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {subcategory === 'ropa' && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {clothingSizes.map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setClothSelected(prev => ({...prev, [s]: !prev[s]}))}
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      border: '1px solid #1e2a44',
                      background: clothSelected[s] ? '#153055' : '#0f1524',
                      color: '#cfe2ff',
                      cursor: 'pointer'
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            {err && <div style={{ color: '#ff9aa2' }}>{err}</div>}
            {msg && <div style={{ color: '#9ad0ff' }}>{msg}</div>}
            <button
              onClick={async () => {
                if (!newName) { alert('Nombre requerido'); return }
                const sizes = subcategory === 'zapatos'
                  ? shoeSizes.filter(s => shoeSelected[s])
                  : clothingSizes.filter(s => clothSelected[s])
                const variants = sizes.map(s => ({ size: s as any, color: newColor || "", stock: 0 }))
                try {
                  setLoading(true); setErr('')
                  if (!editId) {
                    if (imageMode === 'file' && !file) { alert('Selecciona una imagen'); setLoading(false); return }
                    if (imageMode === 'url' && !newImageUrl) { alert('Ingresa una URL'); setLoading(false); return }
                    const payload: any = {
                      id: crypto.randomUUID(),
                      name: newName,
                      description: "",
                      category,
                      subcategory,
                      price: newPrice,
                      images: [],
                      variants
                    }
                    if (imageMode === 'file' && file) {
                      const res = await uploadImage({ file, category, subcategory, name: undefined })
                      payload.images = [res.path]
                    } else if (imageMode === 'url' && newImageUrl) {
                      payload.images = [newImageUrl]
                    }
                    const created = await createProduct(payload)
                    setProducts(prev => [created, ...prev])
                    setNewName('')
                    setNewPrice(48)
                    setFile(null)
                    setNewImageUrl('')
                    setNewColor('')
                    setShoeSelected(Object.fromEntries(shoeSizes.map(s => [s, true])))
                    setClothSelected(Object.fromEntries(clothingSizes.map(s => [s, true])))
                    setEditId(null)
                    setImageMode('file')
                    setMsg('Guardado')
                    setTimeout(() => setMsg(''), 2000)
                  } else {
                    const original = products.find(x => x.id === editId)
                    const payload: any = {
                      id: editId,
                      name: newName,
                      description: "",
                      category,
                      subcategory,
                      price: newPrice,
                      images: (original?.images || []).slice(),
                      variants
                    }
                    if (imageMode === 'file' && file) {
                      const res = await uploadImage({ file, category, subcategory, name: undefined })
                      payload.images = [res.path]
                    } else if (imageMode === 'url' && newImageUrl) {
                      payload.images = [newImageUrl]
                    }
                    const updated = await updateProduct(editId, payload)
                    setProducts(prev => prev.map(x => x.id === editId ? updated : x))
                    setEditId(null)
                    setFile(null)
                    setNewImageUrl('')
                    setImageMode('file')
                    setMsg('Actualizado')
                    setTimeout(() => setMsg(''), 2000)
                  }
                } catch (e: any) {
                  setErr('Acción no completada. Verifica la imagen/URL y el backend.')
                } finally {
                  setLoading(false)
                }
              }}
              disabled={loading}
              style={{ background: loading ? '#1e2a44' : '#153055', color: '#cfe2ff', border: 'none', padding: '8px 12px', borderRadius: 8 }}
            >
              {loading ? (editId ? 'Actualizando...' : 'Guardando...') : (editId ? 'Actualizar' : 'Guardar')}
            </button>
          </div>
          <div style={{ border: '1px solid #1e2a44', borderRadius: 12, padding: 12, background: '#0f1524', display: 'grid', gap: 8 }}>
            <div style={{ fontWeight: 700 }}>Carga masiva por URL</div>
            <div style={{ fontSize: 12, color: '#9ad0ff' }}>
              Formato recomendado: URL $Precio[, Categoría][, Subcategoría]. También acepta: Nombre, Precio, URL[, Categoría][, Subcategoría]. Si omites categoría/subcategoría se usa la selección actual.
            </div>
            <textarea
              value={bulkText}
              onChange={e => setBulkText(e.target.value)}
              placeholder={`https://assets.adidas.com/.../fleece-hoodie.jpg    $48\nhttps://ejemplo.com/azul.jpg, $48, hombre, zapatos\nCamiseta Roja, 29.99, https://ejemplo.com/roja.jpg`}
              style={{ minHeight: 120, background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}
            />
            <button
              onClick={async () => {
                const lines = bulkText.split('\n').map(l => l.trim()).filter(Boolean)
                if (lines.length === 0) { alert('Agrega líneas con contenido'); return }
                try {
                  setBulkLoading(true); setErr('')
                  const createdList: Product[] = []
                  let failed = 0
                  for (const line of lines) {
                    const parsed = parseLine(line, category, subcategory)
                    if (!parsed) { failed++; continue }
                    const { name: nm, price: pr, url, cat, sub } = parsed
                    let vars: any[] = []
                    if (sub === 'zapatos') {
                      const sizes = shoeSizes
                      vars = sizes.map(s => ({ size: s as any, color: "", stock: 0 }))
                    } else if (sub === 'ropa') {
                      const sizes = clothingSizes
                      vars = sizes.map(s => ({ size: s as any, color: "", stock: 0 }))
                    } else {
                      vars = [{ size: 'Única' as any, color: "", stock: 0 }]
                    }
                    const payload: any = {
                      id: crypto.randomUUID(),
                      name: nm,
                      description: "",
                      category: cat,
                      subcategory: sub,
                      price: isNaN(pr) ? newPrice : pr,
                      images: [url],
                      variants: vars
                    }
                    const created = await createProduct(payload)
                    createdList.push(created)
                  }
                  if (createdList.length > 0) {
                    setProducts(prev => [...createdList, ...prev])
                    setMsg(`Creados: ${createdList.length}${failed ? ` | Fallidos: ${failed}` : ''}`)
                    setBulkText('')
                    setTimeout(() => setMsg(''), 2500)
                  }
                } catch (e) {
                  setErr('No se pudo crear el lote. Revisa formato y backend.')
                } finally {
                  setBulkLoading(false)
                }
              }}
              disabled={bulkLoading}
              style={{ background: bulkLoading ? '#1e2a44' : '#103a62', color: '#cfe2ff', border: 'none', padding: '8px 12px', borderRadius: 8 }}
            >
              {bulkLoading ? 'Cargando...' : 'Cargar grupo y guardar'}
            </button>
          </div>
          <button onClick={() => { localStorage.removeItem('admin_ok'); setOk(false); }} style={{ background: '#103a62', color: '#cfe2ff', border: 'none', padding: '8px 12px', borderRadius: 8 }}>Salir de Admin</button>
        </div>
      )}
    </div>
  )
}
