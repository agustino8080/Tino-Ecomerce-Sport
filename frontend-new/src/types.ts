export type Product = {
  id: string
  name: string
  category: 'hombre' | 'mujer' | 'accesorios'
  subcategory?: 'ropa' | 'zapatos' | 'accesorios' | 'video'
  price: number
  images: string[]
  description?: string
  sizes?: ('S' | 'M' | 'L' | 'XL')[]
  hidden?: boolean
}

export type CartItem = {
  product_id: string
  product_name?: string
  image?: string
  quantity: number
  price: number
  variant?: { size?: string, color?: string }
}

export type Order = {
  customer_name: string
  customer_phone: string
  customer_email?: string
  items: CartItem[]
  total: number
  payment_method: string
  notes?: string
  status: 'pending' | 'done'
}
