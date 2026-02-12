import { useMemo, useState } from 'react'
import { createOrder, orderWhatsAppLink } from '../api'
import type { Order } from '../types'

export default function CartPage() {
  const key = 'cart'
  const [items, setItems] = useState<any[]>(JSON.parse(localStorage.getItem(key) || '[]'))
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState('')
  const [payment, setPayment] = useState('efectivo')
  const normalize = (u?: string) => {
    if (!u) return ''
    let s = u.replace(/\\/g, '/')
    if (s.startsWith('public/')) s = s.slice(6)
    if (!/^https?:\/\//.test(s) && !s.startsWith('/')) s = '/' + s
    return s
  }

  const total = useMemo(() => {
    return items.reduce((acc, i) => acc + i.price * i.quantity, 0)
  }, [items])

  const remove = (idx: number) => {
    const next = items.filter((_, i) => i !== idx)
    setItems(next)
    localStorage.setItem(key, JSON.stringify(next))
  }

  const checkout = async () => {
    const order: Order = {
      customer_name: name,
      customer_phone: phone,
      customer_email: email || undefined,
      items,
      total,
      payment_method: payment,
      notes: notes || undefined,
      status: 'pending'
    }
    await createOrder(order)
    const url = await orderWhatsAppLink(order)
    window.open(url, '_blank')
  }

  return (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: '1.3fr 1fr' }}>
      <div style={{ display: 'grid', gap: 12 }}>
        {items.length === 0 && <div>Carrito vacío</div>}
        {items.map((i, idx) => (
          <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: '1px solid #1e2a44', borderRadius: 8, padding: 12, background: '#0f1524' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 64, height: 64, borderRadius: 8, overflow: 'hidden', background: '#0a0f1a', border: '1px solid #1e2a44' }}>
                <img
                  src={normalize(i.image) || `https://picsum.photos/seed/${encodeURIComponent(i.product_id)}-thumb/128/128`}
                  alt={i.product_name || i.product_id}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                  onError={(e) => {
                    const target = e.currentTarget as HTMLImageElement
                    target.src = `https://picsum.photos/seed/${encodeURIComponent(i.product_id)}-thumb/128/128`
                  }}
                />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>{i.product_name || i.product_id}</div>
                <div style={{ fontSize: 12, color: '#9ad0ff' }}>{i.variant ? `${i.variant.size} ${i.variant.color}` : 'Sin variante'}</div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div>${(i.price * i.quantity).toFixed(2)}</div>
              <button onClick={() => remove(idx)} style={{ background: '#103a62', color: '#cfe2ff', padding: '6px 10px', borderRadius: 8, border: 'none' }}>Eliminar</button>
            </div>
          </div>
        ))}
      </div>
      <div style={{ border: '1px solid #1e2a44', borderRadius: 12, padding: 12, background: '#0f1524', display: 'grid', gap: 10 }}>
        <div style={{ fontWeight: 700 }}>Checkout</div>
        <input placeholder="Nombre" value={name} onChange={e => setName(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
        <input placeholder="Teléfono" value={phone} onChange={e => setPhone(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
        <input placeholder="Email (opcional)" value={email} onChange={e => setEmail(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }} />
        <select value={payment} onChange={e => setPayment(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px' }}>
          <option value="efectivo">Efectivo</option>
          <option value="transferencia">Transferencia</option>
          <option value="tarjeta">Tarjeta</option>
        </select>
        <textarea placeholder="Notas" value={notes} onChange={e => setNotes(e.target.value)} style={{ background: '#0f1524', color: '#e6eefc', border: '1px solid #1e2a44', borderRadius: 8, padding: '8px 12px', minHeight: 100 }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>Total: ${total.toFixed(2)}</div>
          <button onClick={checkout} style={{ background: '#153055', color: '#cfe2ff', padding: '10px 14px', borderRadius: 8, border: 'none' }}>Enviar por WhatsApp</button>
        </div>
      </div>
    </div>
  )
}
