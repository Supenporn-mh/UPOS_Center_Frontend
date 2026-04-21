export interface Promotion {
  id?: number
  promoName: string
  promoCode: string
  promoImage: File
  usageRight: 'ALL' | 'MEM' | 'REG'
  promoType: 'DIS' | 'SPE' | 'FRG'
  conditionType: 'PTG' | 'SPD' | 'SCA'
  discountTypes?: 'PER' | 'FIX'
  discountPercent?: number
  discountValue?: number
  minimumPurchase: number
  purchaseConditionType?: 'ALL' | 'ANY'
  productRequired?: { productId: string, quantity: number }[]
  categoryRequired?: { categoryId: string, quantity: number }[]
  productExchange?: { productId: string, quantity: number, price: number }[]
  categoryExchange?: { categoryId: string, quantity: number, price: number }[]
  redeemConditionType?: 'ALL' | 'ANY'
  redeemProductType?: 'PRD' | 'CAT'
  startDate: Date
  endDate: Date
  startTime: string
  endTime: string
  quotaPerAll?: number
  quotaPerOrder?: number
  quotaPerPerson?: number
  upos?: string[]
  branch?: string[]
}

export interface Product {
  id: string
  name: string
  type: 'ITEM' | 'CATEGORY'
}

export interface HistoryRecord {
  timestamp: string
  receipt_no: string
  promo_code: string
  promo_name: string
  price: number
  discount: number
  cashier: string
}

export interface Panel {
  id: number
  name: string
  branch: string
  status: boolean
  items: PanelItem[]
  imageUrl?: string
}

export interface PanelItem {
  id: string
  name: string
}

export interface PaginationResult<T> {
  items: T[]
  pagination: {
    total: number
    page: number
    limit: number
  }
}
