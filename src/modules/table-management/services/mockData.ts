import type { Zone, Table, Session, Tier, Category } from '../types'

let nextId = 100
const genId = () => String(nextId++)

export const mockTiers: Tier[] = [
  { id: 'tier-1', name: 'Standard', price: 299, duration: 90, description: 'Basic buffet' },
  { id: 'tier-2', name: 'Premium', price: 499, duration: 120, description: 'Premium selection' },
]

export const mockCategories: Category[] = [
  {
    id: 'cat-1', name: 'Meats', menus: [
      { id: 'menu-1', name: 'Wagyu Beef Wellington', nameTh: 'วากิวบีฟเวลลิงตัน', description: 'Succulent Wagyu beef wrapped in mushroom duxelles and puff pastry.', image: 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=800&auto=format&fit=crop', categoryId: 'cat-1', status: 'AVAILABLE' },
      { id: 'menu-2', name: 'Crispy Pork Belly', nameTh: 'หมูกรอบสไตล์กูร์เมต์', description: 'Double-cooked pork belly with a honey balsamic glaze.', image: 'https://images.unsplash.com/photo-1606471191009-63994c53433b?q=80&w=800&auto=format&fit=crop', categoryId: 'cat-1', status: 'AVAILABLE' },
    ]
  },
  {
    id: 'cat-2', name: 'Vegetables', menus: [
      { id: 'menu-3', name: 'Garden Fresh Medley', nameTh: 'เมนูผักสวนรักธรรมชาติ', description: 'Seasonal organic vegetables from local farms.', image: 'https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?q=80&w=800&auto=format&fit=crop', categoryId: 'cat-2', status: 'AVAILABLE' },
    ]
  },
  {
    id: 'cat-3', name: 'Drinks', menus: [
      { id: 'menu-4', name: 'Fine Mineral Water', nameTh: 'น้ำแร่ธรรมชาติบริสุทธิ์', price: 20, description: 'Naturally filtered volcanic mineral water.', image: 'https://images.unsplash.com/photo-1560023907-5f339617ea30?q=80&w=800&auto=format&fit=crop', categoryId: 'cat-3', status: 'AVAILABLE' },
    ]
  },
]

export const mockZones: Zone[] = [
  {
    id: 'zone-1', name: 'Main Hall', isActive: true, tables: [
      { id: 'table-1', number: 'A1', seats: 4, zoneId: 'zone-1', status: 'OCCUPIED', zone: { name: 'Main Hall' }, sessions: [{ id: 'demo', tableId: 'table-1', tierId: 'tier-1', customerCount: 2, status: 'ACTIVE', token: 'demo-token', startTime: new Date(Date.now() - 30 * 60000).toISOString(), orders: [] }] },
      { id: 'table-2', number: 'A2', seats: 4, zoneId: 'zone-1', status: 'FREE', zone: { name: 'Main Hall' }, sessions: [] },
      { id: 'table-3', number: 'A3', seats: 4, zoneId: 'zone-1', status: 'FREE', zone: { name: 'Main Hall' }, sessions: [] },
      { id: 'table-4', number: 'A4', seats: 4, zoneId: 'zone-1', status: 'FREE', zone: { name: 'Main Hall' }, sessions: [] },
      { id: 'table-5', number: 'A5', seats: 4, zoneId: 'zone-1', status: 'FREE', zone: { name: 'Main Hall' }, sessions: [] },
    ]
  },
  {
    id: 'zone-2', name: 'VIP Room', isActive: true, tables: [
      { id: 'table-6', number: 'V1', seats: 4, zoneId: 'zone-2', status: 'FREE', zone: { name: 'VIP Room' }, sessions: [] },
      { id: 'table-7', number: 'V2', seats: 4, zoneId: 'zone-2', status: 'FREE', zone: { name: 'VIP Room' }, sessions: [] },
    ]
  },
]

export function getAllTables(): Table[] {
  return mockZones.flatMap(z => z.tables)
}

export function findZoneByTableId(tableId: string): Zone | undefined {
  return mockZones.find(z => z.tables.some(t => t.id === tableId))
}
