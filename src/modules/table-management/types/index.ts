export interface Zone {
  id: string
  name: string
  isActive: boolean
  tables: Table[]
}

export interface Table {
  id: string
  number: string
  seats: number
  zoneId: string
  status: 'FREE' | 'OCCUPIED' | 'CHECKING_BILL' | 'CLEANING'
  zone?: { name: string }
  sessions?: Session[]
}

export interface Session {
  id: string
  tableId: string
  tierId: string
  customerCount: number
  status: 'ACTIVE' | 'CLOSED'
  token: string
  startTime: string
  orders: any[]
}

export interface Tier {
  id: string
  name: string
  price: number
  duration: number
  description?: string
}

export interface Category {
  id: string
  name: string
  menus: Menu[]
}

export interface Menu {
  id: string
  name: string
  nameTh?: string
  price?: number
  description?: string
  descriptionTh?: string
  image?: string
  categoryId: string
  status: string
}
