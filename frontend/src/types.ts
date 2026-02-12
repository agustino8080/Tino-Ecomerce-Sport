export type Variant = {
  size: string
  color: string
  stock: number
}

export type Product = {
  id: string
  name: string
  description: string
  price: number
  images: string[]
  category: 'hombre' | 'mujer' | 'accesorios'
  subcategory?: 'zapatos' | 'ropa' | 'accesorios'
  variants: Variant[]
}

export type OrderItem = {
  product_id: string
  variant?: Variant
  quantity: number
  price: number
}

export type Order = {
  id?: string
  customer_name: string
  customer_phone: string
  customer_email?: string
  items: OrderItem[]
  total: number
  status?: 'pending' | 'confirmed' | 'completed' | 'cancelled'
  payment_method?: string
  notes?: string
}
