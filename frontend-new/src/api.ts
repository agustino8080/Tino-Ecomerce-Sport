import axios from 'axios'
import type { Product, Order } from './types'

const baseURL = import.meta.env.VITE_API_URL || '/api'

export async function createProduct(p: any): Promise<Product> {
  const { data } = await axios.post(`${baseURL}/products`, p)
  return data
}

export async function getProducts(params?: Record<string, any>): Promise<Product[]> {
  const { data } = await axios.get(`${baseURL}/products`, { params })
  return data
}

export async function getProduct(id: string): Promise<Product> {
  const { data } = await axios.get(`${baseURL}/products/${id}`)
  return data
}

export async function getSubcategories(): Promise<Record<string, string[]>> {
  const { data } = await axios.get(`${baseURL}/subcategories`)
  return data
}

export async function updateProduct(id: string, p: any): Promise<Product> {
  const { data } = await axios.put(`${baseURL}/products/${id}`, p)
  return data
}

export async function deleteProduct(id: string): Promise<{ ok: boolean }> {
  const { data } = await axios.delete(`${baseURL}/products/${id}`)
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

export async function listImages(params?: { category?: string, subcategory?: string }) {
  const { data } = await axios.get(`${baseURL}/images-index`, { params })
  return data as Array<{ category: string, subcategory: string, path: string }>
}

export async function listVideos(params?: { category?: string }) {
  const { data } = await axios.get(`${baseURL}/videos-index`, { params })
  return data as Array<{ category: string, path: string }>
}

export async function dedupeImages() {
  const { data } = await axios.post(`${baseURL}/images-dedupe`)
  return data as { ok: boolean, kept: number, deleted: number }
}

export async function repairImages() {
  const { data } = await axios.post(`${baseURL}/images-repair`)
  return data as { ok: boolean, moved: number, skipped: number }
}

export async function bootstrapImages() {
  const { data } = await axios.post(`${baseURL}/images-bootstrap`)
  return data as { ok: boolean, created: number }
}
