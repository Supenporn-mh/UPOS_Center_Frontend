import type { Promotion, Product, HistoryRecord } from '../types'

export const promotionsData: Promotion[] = [
  { id: 1, name: 'ลดสมาชิกใหม่ 15%', promo_code: 'NEW15', eligibility: 'MEMBER', promo_type: 'DISCOUNT', quota: 100, used_count: 45, status: 'ACTIVE', imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=400&q=80', start_datetime: '2026-03-01T00:01:00', end_datetime: '2026-12-31T23:59:00', is_recommended: true },
  { id: 2, name: 'ซื้อชาบู แถมโค้ก', promo_code: 'FREE-COKE', eligibility: 'ALL', promo_type: 'FREEBIE', quota: 50, used_count: 20, status: 'ACTIVE', imageUrl: '', start_datetime: '2026-03-10T10:00:00', end_datetime: '2026-04-10T22:00:00', is_recommended: false },
  { id: 3, name: 'Happy Hour 1 แถม 1', promo_code: 'HH-BOGO', eligibility: 'ALL', promo_type: 'FREEBIE', quota: 0, used_count: 128, status: 'ACTIVE', imageUrl: '', start_datetime: '2026-01-01T14:00:00', end_datetime: '2026-06-30T17:00:00', is_recommended: true },
  { id: 4, name: 'แลกซื้อน้ำดื่ม 5 บาท', promo_code: 'RDM-WATER', eligibility: 'ALL', promo_type: 'REDEMPTION', quota: 200, used_count: 180, status: 'ACTIVE', imageUrl: '', start_datetime: '2026-02-01T00:01:00', end_datetime: '2026-05-31T23:59:00', is_recommended: false },
  { id: 5, name: 'ส่วนลดวันเกิด 20%', promo_code: 'BDAY20', eligibility: 'MEMBER', promo_type: 'DISCOUNT', quota: 10, used_count: 2, status: 'ACTIVE', imageUrl: '', start_datetime: '2026-01-01T00:01:00', end_datetime: '2026-12-31T23:59:00', is_recommended: false },
  { id: 6, name: 'Seasonal Sale - Summer', promo_code: 'SUMMER24', eligibility: 'ALL', promo_type: 'DISCOUNT', quota: 500, used_count: 50, status: 'INACTIVE', imageUrl: '', start_datetime: '2026-04-01T09:00:00', end_datetime: '2026-04-30T21:00:00', is_recommended: false },
  { id: 7, name: 'Coffee Lover Set', promo_code: 'COFFEE-SET', eligibility: 'MEMBER', promo_type: 'REDEMPTION', quota: 100, used_count: 15, status: 'ACTIVE', imageUrl: '', start_datetime: '2026-03-15T08:00:00', end_datetime: '2026-09-15T20:00:00', is_recommended: false },
  { id: 8, name: 'Student Discount 10%', promo_code: 'STUDENT10', eligibility: 'ALL', promo_type: 'DISCOUNT', quota: 0, used_count: 320, status: 'ACTIVE', imageUrl: '', start_datetime: '2026-01-15T00:01:00', end_datetime: '2026-12-31T23:59:00', is_recommended: false },
]

export const productsData: Product[] = [
  { id: 'P001', name: 'สลัดไก่', type: 'ITEM' },
  { id: 'P002', name: 'ชาบู', type: 'ITEM' },
  { id: 'P003', name: 'โค้ก', type: 'ITEM' },
  { id: 'C001', name: 'เครื่องดื่ม', type: 'CATEGORY' },
  { id: 'C002', name: 'อาหารจานเดียว', type: 'CATEGORY' },
]

export const historyData: HistoryRecord[] = [
  { timestamp: '16/03/2026 14:30', receipt_no: 'INV-001', promo_code: 'NEW15', promo_name: 'ลดสมาชิกใหม่ 15%', price: 450, discount: -67.50, cashier: 'สมหญิง' },
  { timestamp: '16/03/2026 14:15', receipt_no: 'INV-002', promo_code: 'FREE-COKE', promo_name: 'ซื้อชาบู แถมโค้ก', price: 299, discount: 0, cashier: 'สมหญิง' },
  { timestamp: '15/03/2026 12:45', receipt_no: 'INV-003', promo_code: 'RDM-WATER', promo_name: 'แลกซื้อน้ำดื่ม 5 บาท', price: 5, discount: -15, cashier: 'พนักงาน A' },
  { timestamp: '15/03/2026 11:30', receipt_no: 'INV-004', promo_code: 'COFFEE-SET', promo_name: 'แลกซื้อ Coffee Lover Set', price: 89, discount: -110, cashier: 'พนักงาน B' },
  { timestamp: '14/03/2026 18:20', receipt_no: 'INV-005', promo_code: 'BDAY20', promo_name: 'ส่วนลดวันเกิด 20%', price: 1200, discount: -240, cashier: 'สมหญิง' },
  { timestamp: '14/03/2026 13:00', receipt_no: 'INV-006', promo_code: 'HH-BOGO', promo_name: 'Happy Hour 1 แถม 1', price: 199, discount: 0, cashier: 'พนักงาน A' },
]
