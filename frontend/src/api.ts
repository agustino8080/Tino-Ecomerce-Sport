import axios from 'axios'
import type { Product, Order } from './types'

const baseURL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export async function getProducts(params?: Record<string, any>): Promise<Product[]> {
  const { data } = await axios.get(`${baseURL}/products`, { params })
  return data
}

export async function getProduct(id: string): Promise<Product> {
  const { data } = await axios.get(`${baseURL}/products/${id}`)
  return data
}

export async function createOrder(order: Order) {
  const { data } = await axios.post(`${baseURL}/orders`, order)
  return data
}

export async function orderWhatsAppLink(order: Order) {
  const { data } = await axios.post(`${baseURL}/whatsapp/order-link`, order)
  return data.url as string
}

export async function uploadImage(payload: { file: File, category: string, subcategory: string, name?: string }) {
  const form = new FormData()
  form.append('file', payload.file)
  form.append('category', payload.category)
  form.append('subcategory', payload.subcategory)
  if (payload.name) form.append('name', payload.name)
  const { data } = await axios.post(`${baseURL}/upload-image`, form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return data as { path: string, ok: boolean }
}
