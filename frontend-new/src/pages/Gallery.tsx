import { useEffect, useMemo, useState } from 'react'
import { listImages, dedupeImages, repairImages, listVideos } from '../api'

type ImgItem = { category: string, subcategory: string, path: string }

export default function GalleryPage() {
  const [items, setItems] = useState<ImgItem[]>([])
  const [cat, setCat] = useState<string>('all')
  const [sub, setSub] = useState<string>('all')
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [favImages, setFavImages] = useState<string[]>([])
  const [videos, setVideos] = useState<Array<{category:string,path:string}>>([])
  const [showVideos, setShowVideos] = useState(false)

  useEffect(() => {
    listImages().then(setItems)
    listVideos().then(setVideos).catch(() => setVideos([]))
    try {
      const cur = JSON.parse(localStorage.getItem('wishlist_images') || '[]')
      setFavImages(Array.isArray(cur) ? cur : [])
    } catch {
      setFavImages([])
    }
  }, [])

  const filtered = useMemo(() => {
    return items.filter(i => {
      const byCat = cat === 'all' ? true : i.category === cat
      const bySub = sub === 'all' ? true : i.subcategory === sub
      const byQ = q ? i.path.toLowerCase().includes(q.toLowerCase()) : true
      return byCat && bySub && byQ
    })
  }, [items, cat, sub, q])

  const groups = useMemo(() => {
    const g: Record<string, ImgItem[]> = {}
    for (const it of filtered) {
      const key = `${it.category}/${it.subcategory}`
      if (!g[key]) g[key] = []
      g[key].push(it)
    }
    return g
  }, [filtered])

  const toggleFav = (path: string) => {
    setFavImages(prev => {
      let next = prev.slice()
      if (next.includes(path)) next = next.filter(p => p !== path)
      else next = [path, ...next]
      localStorage.setItem('wishlist_images', JSON.stringify(next))
      return next
    })
  }

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar" style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px', flex: 1 }} />
        <select value={cat} onChange={e => setCat(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
          <option value="all">Todos</option>
          <option value="hombre">Hombre</option>
          <option value="mujer">Mujer</option>
          <option value="accesorios">Accesorios</option>
        </select>
        <select value={sub} onChange={e => setSub(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
          <option value="all">Todos</option>
          <option value="ropa">Ropa</option>
          <option value="zapatos">Zapatos</option>
          <option value="accesorios">Accesorios</option>
        </select>
        <button
          onClick={() => setShowVideos(v => !v)}
          style={{ background: showVideos ? '#b8325a' : '#0f1524', color: '#cfe2ff', border: '1px solid #1e2a44', padding: '8px 12px', borderRadius: 8 }}
        >
          {showVideos ? 'Ver imágenes' : 'Ver videos'}
        </button>
        <button
          onClick={async () => {
            try {
              setLoading(true); setMsg('')
              const res = await dedupeImages()
              setMsg(`Eliminados: ${res.deleted}. Quedan: ${res.kept}.`)
              const refreshed = await listImages()
              setItems(refreshed)
            } catch {
              setMsg('No se pudo deduplicar')
            } finally {
              setLoading(false)
              setTimeout(() => setMsg(''), 2500)
            }
          }}
          disabled={loading}
          style={{ background: loading ? '#1e2a44' : '#153055', color: '#cfe2ff', border: 'none', padding: '8px 12px', borderRadius: 8 }}
        >
          {loading ? 'Procesando...' : 'Eliminar duplicados'}
        </button>
        <button
          onClick={async () => {
            try {
              setLoading(true); setMsg('')
              const res = await repairImages()
              setMsg(`Reparado. Movidos: ${res.moved}. Omitidos: ${res.skipped}.`)
              const refreshed = await listImages()
              setItems(refreshed)
            } catch {
              setMsg('No se pudo reparar')
            } finally {
              setLoading(false)
              setTimeout(() => setMsg(''), 2500)
            }
          }}
          disabled={loading}
          style={{ background: loading ? '#1e2a44' : '#103a62', color: '#cfe2ff', border: 'none', padding: '8px 12px', borderRadius: 8 }}
        >
          {loading ? 'Procesando...' : 'Reparar estructura'}
        </button>
      </div>
      {msg && <div style={{ color: '#9ad0ff' }}>{msg}</div>}
      {!showVideos && Object.keys(groups).length === 0 && <div>No hay imágenes</div>}
      {!showVideos && Object.entries(groups).map(([key, arr]) => (
        <div key={key} style={{ display: 'grid', gap: 8 }}>
          <div style={{ fontWeight: 700 }}>{key}</div>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
            {arr.map((i, idx) => (
              <div key={i.path + idx} style={{ border: '1px solid #1e2a44', borderRadius: 8, padding: 8, background: '#0f1524', position: 'relative' }}>
                <img src={i.path} alt={i.path} style={{ width: '100%', aspectRatio: '1/1', objectFit: 'cover', borderRadius: 6 }} />
                <button
                  onClick={() => toggleFav(i.path)}
                  aria-label="Favorito imagen"
                  style={{
                    position: 'absolute', top: 8, right: 8,
                    background: favImages.includes(i.path) ? '#b8325a' : '#0f1524',
                    color: favImages.includes(i.path) ? '#fff' : '#cfe2ff',
                    border: '1px solid #1e2a44',
                    borderRadius: '50%',
                    width: 28, height: 28,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                  }}
                >
                  ♥
                </button>
                <div style={{ fontSize: 12, color: '#9ad0ff' }}>{i.path.split('/').slice(-1)[0]}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {showVideos && (
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ fontWeight: 700 }}>Videos</div>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
            {videos
              .filter(v => (cat === 'all' ? true : v.category === cat))
              .filter(v => (q ? v.path.toLowerCase().includes(q.toLowerCase()) : true))
              .map((v, idx) => (
                <div key={v.path + idx} style={{ border: '1px solid #1e2a44', borderRadius: 8, padding: 8, background: '#0f1524' }}>
                  <video src={v.path} controls muted style={{ width: '100%', borderRadius: 6 }} />
                  <div style={{ fontSize: 12, color: '#9ad0ff' }}>{v.category} / video</div>
                </div>
              ))
            }
          </div>
        </div>
      )}
    </div>
  )
}
