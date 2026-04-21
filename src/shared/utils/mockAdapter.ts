/**
 * Demo mock adapter — intercepts ALL axios requests when VITE_MOCK_API=true.
 * No service files or views need to change; flip the env var to switch modes.
 *
 * In-memory CRUD state resets on page reload (browser session only).
 */
import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'

// ─── Helpers ─────────────────────────────────────────────────────────────────

const delay = (ms = 130) => new Promise(r => setTimeout(r, ms))

let _seq = 1
function uid(prefix = 'id') {
  return `${prefix}-${Date.now()}-${(_seq++).toString(36)}`
}

function paged<T>(
  items: T[],
  rawParams: Record<string, unknown> = {},
): { data: T[]; total: number; page: number; limit: number } {
  const page = parseInt(String(rawParams.page ?? '1'), 10)
  const limit = parseInt(String(rawParams.limit ?? rawParams.pageSize ?? '20'), 10)
  const search = String(rawParams.search ?? '').toLowerCase()

  let filtered = items
  if (search) {
    filtered = items.filter(item => JSON.stringify(item).toLowerCase().includes(search))
  }
  const start = (page - 1) * limit
  return { data: filtered.slice(start, start + limit), total: filtered.length, page, limit }
}

function wrap(data: unknown) {
  return { data }
}

function wrapId(id: string) {
  return { data: { id } }
}

function now() {
  return new Date().toISOString()
}

// ─── JWT helper ───────────────────────────────────────────────────────────────

function makeDemoJwt(role = 'SUP', uposCode = 'SIAM01') {
  const b64 = (obj: unknown) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  const ts = Math.floor(Date.now() / 1000)
  const header = b64({ alg: 'HS256', typ: 'JWT' })
  const payload = b64({
    userId: 'admin-demo',
    username: 'demo_admin',
    role,
    uposId: 'upos-1',
    uposCode,
    iat: ts,
    exp: ts + 86400 * 30,
  })
  return `${header}.${payload}.demo_sig`
}

// ─── 1. Seed data (mutable — CRUD ops update in place) ───────────────────────

const uposList: Record<string, unknown>[] = [
  { id: 'upos-1', code: 'SIAM01', name: 'ร้านอาหารสยามสแควร์', nameEn: 'Siam Square Restaurant', status: 'active', taxId: '0105563000001', contactPerson: 'คุณสมชาย ใจดี', timezone: 'Asia/Bangkok', logoUrl: '', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'upos-2', code: 'SUKH01', name: 'บิสโทรสุขุมวิท', nameEn: 'Sukhumvit Bistro', status: 'active', taxId: '0105563000002', contactPerson: 'คุณสมหญิง มีสุข', timezone: 'Asia/Bangkok', logoUrl: '', createdAt: '2026-01-15T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const branchList: Record<string, unknown>[] = [
  { id: 'branch-1', code: 'BR001', name: 'สาขาสยาม', nameEn: 'Siam Branch', uposCode: 'SIAM01', upos: 'upos-1', status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'branch-2', code: 'BR002', name: 'สาขาพารากอน', nameEn: 'Paragon Branch', uposCode: 'SIAM01', upos: 'upos-1', status: 'active', createdAt: '2026-01-20T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'branch-3', code: 'BR003', name: 'สาขาสุขุมวิท', nameEn: 'Sukhumvit Branch', uposCode: 'SUKH01', upos: 'upos-2', status: 'active', createdAt: '2026-02-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const adminList: Record<string, unknown>[] = [
  { id: 'admin-1', username: 'demo_admin', nameTh: 'ผู้ดูแลระบบ', nameEn: 'Demo Admin', email: 'admin@siam.demo', phone: '081-234-5678', role: 'ADM', uposId: 'upos-1', branchId: 'branch-1', status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'admin-2', username: 'branch_mgr', nameTh: 'ผู้จัดการสาขา', nameEn: 'Branch Manager', email: 'manager@siam.demo', phone: '081-345-6789', role: 'ADB', uposId: 'upos-1', branchId: 'branch-1', status: 'active', createdAt: '2026-01-10T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'admin-3', username: 'cashier1', nameTh: 'พนักงานแคชเชียร์', nameEn: 'Cashier 1', email: 'cashier@siam.demo', phone: '081-456-7890', role: 'CSH', uposId: 'upos-1', branchId: 'branch-1', status: 'active', createdAt: '2026-01-15T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'admin-4', username: 'kitchen1', nameTh: 'พนักงานครัว', nameEn: 'Kitchen Staff', email: 'kitchen@siam.demo', phone: '081-567-8901', role: 'KTC', uposId: 'upos-1', branchId: 'branch-1', status: 'active', createdAt: '2026-01-20T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'admin-5', username: 'sup_user', nameTh: 'ซูเปอร์แอดมิน', nameEn: 'Super Admin', email: 'sup@upos.demo', phone: '089-999-0001', role: 'SUP', status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const memberList: Record<string, unknown>[] = [
  { id: 'mem-1', code: 'MEM001', firstName: 'สมชาย', lastName: 'ใจดี', nameTh: 'สมชาย ใจดี', nameEn: 'Somchai Jaidee', phone: '081-111-1111', email: 'somchai@demo.com', uposId: 'upos-1', branchId: 'branch-1', status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'mem-2', code: 'MEM002', firstName: 'สมหญิง', lastName: 'มีสุข', nameTh: 'สมหญิง มีสุข', nameEn: 'Somying Meesouk', phone: '081-222-2222', email: 'somying@demo.com', uposId: 'upos-1', branchId: 'branch-1', status: 'active', createdAt: '2026-01-10T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'mem-3', code: 'MEM003', firstName: 'วิชัย', lastName: 'เข้มแข็ง', nameTh: 'วิชัย เข้มแข็ง', nameEn: 'Wichai Khemkhaeng', phone: '081-333-3333', uposId: 'upos-1', branchId: 'branch-2', status: 'active', createdAt: '2026-02-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'mem-4', code: 'MEM004', firstName: 'นภา', lastName: 'บริสุทธิ์', nameTh: 'นภา บริสุทธิ์', nameEn: 'Napa Borisut', phone: '081-444-4444', uposId: 'upos-2', branchId: 'branch-3', status: 'inactive', createdAt: '2026-02-15T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'mem-5', code: 'MEM005', firstName: 'กิตติ', lastName: 'ดีงาม', nameTh: 'กิตติ ดีงาม', nameEn: 'Kitti Deengam', phone: '081-555-5555', uposId: 'upos-1', branchId: 'branch-1', status: 'active', createdAt: '2026-03-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const cardList: Record<string, unknown>[] = [
  { id: 'card-1', uposId: 'upos-1', cardNo: 'CARD-0001', memberId: 'mem-1', types: ['CREDIT', 'WALLET'], status: 'active', expiryDate: '2027-12-31T00:00:00.000Z', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'card-2', uposId: 'upos-1', cardNo: 'CARD-0002', memberId: 'mem-2', types: ['CREDIT'], status: 'active', expiryDate: '2027-06-30T00:00:00.000Z', createdAt: '2026-01-10T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'card-3', uposId: 'upos-1', cardNo: 'CARD-0003', memberId: null, types: ['WALLET'], status: 'active', createdAt: '2026-02-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const categoryList: Record<string, unknown>[] = [
  { id: 'cat-1', uposId: 'upos-1', code: 'CAT001', name: 'อาหารจานหลัก', nameEn: 'Main Course', sortOrder: 1, status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'cat-2', uposId: 'upos-1', code: 'CAT002', name: 'อาหารประเภทเนื้อ', nameEn: 'Meat Dishes', sortOrder: 2, status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'cat-3', uposId: 'upos-1', code: 'CAT003', name: 'เครื่องดื่ม', nameEn: 'Beverages', sortOrder: 3, status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'cat-4', uposId: 'upos-2', code: 'CAT004', name: 'ของหวาน', nameEn: 'Desserts', sortOrder: 4, status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const panelList: Record<string, unknown>[] = [
  { id: 'panel-1', uposId: 'upos-1', branchId: 'branch-1', code: 'PNL001', name: 'เมนูอาหาร', nameEn: 'Food Menu', sortOrder: 1, status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'panel-2', uposId: 'upos-1', branchId: 'branch-2', code: 'PNL002', name: 'เมนูเครื่องดื่ม', nameEn: 'Drink Menu', sortOrder: 2, status: 'active', createdAt: '2026-01-10T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const productList: Record<string, unknown>[] = [
  { id: 'prod-1', uposId: 'upos-1', panelId: 'panel-1', code: 'PRD001', name: 'ข้าวผัดกุ้ง', nameEn: 'Shrimp Fried Rice', description: 'ข้าวผัดกุ้งสดกับไข่และผัก', price: 120, sortOrder: 1, status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'prod-2', uposId: 'upos-1', panelId: 'panel-1', code: 'PRD002', name: 'ต้มยำกุ้ง', nameEn: 'Tom Yum Goong', description: 'ต้มยำกุ้งสูตรดั้งเดิม รสชาติเข้มข้น', price: 180, sortOrder: 2, status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'prod-3', uposId: 'upos-1', panelId: 'panel-1', code: 'PRD003', name: 'ผัดไทยกุ้งสด', nameEn: 'Pad Thai with Shrimp', description: 'ผัดไทยเส้นจันทร์ กุ้งสด ถั่วงอก', price: 130, sortOrder: 3, status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'prod-4', uposId: 'upos-1', panelId: 'panel-1', code: 'PRD004', name: 'แกงเขียวหวานไก่', nameEn: 'Green Curry Chicken', description: 'แกงเขียวหวานไก่ใส่มะเขือ', price: 150, sortOrder: 4, status: 'active', createdAt: '2026-01-10T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'prod-5', uposId: 'upos-1', panelId: 'panel-2', code: 'PRD005', name: 'น้ำมะพร้าว', nameEn: 'Coconut Water', price: 60, sortOrder: 1, status: 'active', createdAt: '2026-01-10T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'prod-6', uposId: 'upos-1', panelId: 'panel-2', code: 'PRD006', name: 'ชาไทย', nameEn: 'Thai Tea', price: 50, sortOrder: 2, status: 'active', createdAt: '2026-01-15T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const productAttributeList: Record<string, unknown>[] = [
  { id: 'attr-1', productId: 'prod-1', attributeId: 'ATTR001', name: 'ระดับความเผ็ด', values: [{ id: 'v1', name: 'ไม่เผ็ด', price: 0 }, { id: 'v2', name: 'เผ็ดน้อย', price: 0 }, { id: 'v3', name: 'เผ็ดมาก', price: 0 }], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'attr-2', productId: 'prod-2', attributeId: 'ATTR002', name: 'ขนาด', values: [{ id: 'v4', name: 'เล็ก (S)', price: 0 }, { id: 'v5', name: 'ใหญ่ (L)', price: 30 }], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const benefitCreditList: Record<string, unknown>[] = [
  { id: 'bc-1', uposCodes: ['SIAM01'], code: 'BC001', name: 'เครดิตอาหารรายวัน', details: 'เครดิตสำหรับอาหารกลางวันพนักงาน', frequencyConfig: { type: 'DAILY', amount: 100 }, rollover: false, maxAmount: 100, groupIds: ['grp-1'], status: 'ACTIVE', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'bc-2', uposCodes: ['SIAM01', 'SUKH01'], code: 'BC002', name: 'โบนัสพิเศษประจำเดือน', details: 'เครดิตพิเศษสำหรับพนักงานดีเด่น', frequencyConfig: { type: 'MONTHLY', amount: 500 }, rollover: true, maxAmount: 500, groupIds: [], status: 'ACTIVE', createdAt: '2026-02-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const benefitFoodList: Record<string, unknown>[] = [
  { id: 'bf-1', uposCodes: ['SIAM01'], code: 'BF001', name: 'มื้อเที่ยงพนักงาน', details: 'อาหารกลางวันฟรีสำหรับพนักงาน', frequencyConfig: { type: 'DAILY', count: 1 }, groupIds: ['grp-1'], status: 'ACTIVE', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'bf-2', uposCodes: ['SIAM01'], code: 'BF002', name: 'อาหารเย็น OT', details: 'อาหารเย็นสำหรับพนักงานทำงานล่วงเวลา', frequencyConfig: { type: 'DAILY', count: 1 }, groupIds: [], status: 'ACTIVE', createdAt: '2026-02-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const benefitWalletList: Record<string, unknown>[] = [
  { id: 'bw-1', uposCodes: ['SIAM01'], code: 'BW001', name: 'กระเป๋าเงินพนักงาน', details: 'กระเป๋าเงินสำหรับซื้ออาหารและเครื่องดื่ม', frequencyConfig: { type: 'MONTHLY' }, maxUsagePerCycle: 10, maxAmountPerUse: 100, maxAmountPerCycle: 500, groupIds: [], status: 'ACTIVE', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const groupList: Record<string, unknown>[] = [
  { id: 'grp-1', uposCodes: ['SIAM01'], code: 'GRP001', name: 'พนักงานทั่วไป', description: 'กลุ่มพนักงานประจำทั้งหมด', memberCount: 3, status: 'ACTIVE', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'grp-2', uposCodes: ['SIAM01'], code: 'GRP002', name: 'ผู้บริหาร', description: 'กลุ่มผู้บริหารและหัวหน้างาน', memberCount: 1, status: 'ACTIVE', createdAt: '2026-01-10T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const employeeList: Record<string, unknown>[] = [
  { id: 'emp-1', employeeNo: 'EMP001', firstName: 'สมชาย', lastName: 'ใจดี', nameTh: 'สมชาย ใจดี', uposCode: 'SIAM01', branchCode: 'BR001', position: 'พนักงานเสิร์ฟ', status: 'active', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'emp-2', employeeNo: 'EMP002', firstName: 'สมหญิง', lastName: 'มีสุข', nameTh: 'สมหญิง มีสุข', uposCode: 'SIAM01', branchCode: 'BR001', position: 'หัวหน้าครัว', status: 'active', createdAt: '2026-01-05T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'emp-3', employeeNo: 'EMP003', firstName: 'วิชัย', lastName: 'เข้มแข็ง', nameTh: 'วิชัย เข้มแข็ง', uposCode: 'SIAM01', branchCode: 'BR002', position: 'แคชเชียร์', status: 'active', createdAt: '2026-01-10T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'emp-4', employeeNo: 'EMP004', firstName: 'นภา', lastName: 'บริสุทธิ์', nameTh: 'นภา บริสุทธิ์', uposCode: 'SUKH01', branchCode: 'BR003', position: 'พนักงานเสิร์ฟ', status: 'active', createdAt: '2026-01-15T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const benefitUsageList: Record<string, unknown>[] = [
  { id: 'bu-1', employeeId: 'emp-1', employeeNo: 'EMP001', benefitId: 'bc-1', benefitCode: 'BC001', benefitName: 'เครดิตอาหารรายวัน', kind: 'CREDIT', amount: 85, uposCode: 'SIAM01', createdAt: '2026-04-20T12:30:00.000Z' },
  { id: 'bu-2', employeeId: 'emp-2', employeeNo: 'EMP002', benefitId: 'bf-1', benefitCode: 'BF001', benefitName: 'มื้อเที่ยงพนักงาน', kind: 'FOOD', amount: 1, uposCode: 'SIAM01', createdAt: '2026-04-20T12:45:00.000Z' },
  { id: 'bu-3', employeeId: 'emp-1', employeeNo: 'EMP001', benefitId: 'bw-1', benefitCode: 'BW001', benefitName: 'กระเป๋าเงินพนักงาน', kind: 'WALLET', amount: 45, uposCode: 'SIAM01', createdAt: '2026-04-20T13:00:00.000Z' },
  { id: 'bu-4', employeeId: 'emp-3', employeeNo: 'EMP003', benefitId: 'bc-1', benefitCode: 'BC001', benefitName: 'เครดิตอาหารรายวัน', kind: 'CREDIT', amount: 100, uposCode: 'SIAM01', createdAt: '2026-04-21T08:30:00.000Z' },
]

const uposBenefitList: Record<string, unknown>[] = [
  { id: 'ube-1', uposCode: 'SIAM01', benefitId: 'bc-1', enabled: true, startDate: '2026-01-01T00:00:00.000Z', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'ube-2', uposCode: 'SIAM01', benefitId: 'bf-1', enabled: true, startDate: '2026-01-01T00:00:00.000Z', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'ube-3', uposCode: 'SIAM01', benefitId: 'bw-1', enabled: false, createdAt: '2026-03-01T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

const promotionList: Record<string, unknown>[] = [
  { id: 'promo-1', code: 'PROMO001', name: 'ลด 20% เมนูอาหารจานหลัก', type: 'DISCOUNT', status: 'active', recommended: true, discount: 20, discountType: 'PERCENT', startDate: '2026-04-01T00:00:00.000Z', endDate: '2026-04-30T23:59:59.000Z', imageUrl: '', createdAt: '2026-03-25T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'promo-2', code: 'PROMO002', name: 'ซื้อ 2 แถม 1 เครื่องดื่ม', type: 'FREEBIE', status: 'active', recommended: false, startDate: '2026-04-01T00:00:00.000Z', endDate: '2026-05-31T23:59:59.000Z', imageUrl: '', createdAt: '2026-03-20T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'promo-3', code: 'PROMO003', name: 'สะสมแต้มรับส่วนลด 50 บาท', type: 'REDEMPTION', status: 'inactive', recommended: false, startDate: '2026-05-01T00:00:00.000Z', endDate: '2026-06-30T23:59:59.000Z', imageUrl: '', createdAt: '2026-04-10T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
  { id: 'promo-4', code: 'PROMO004', name: 'แพ็คเกจครอบครัว 4 ที่นั่ง', type: 'DISCOUNT', status: 'active', recommended: true, discount: 15, discountType: 'PERCENT', startDate: '2026-04-15T00:00:00.000Z', endDate: '2026-12-31T23:59:59.000Z', imageUrl: '', createdAt: '2026-04-14T00:00:00.000Z', updatedAt: '2026-04-19T00:00:00.000Z' },
]

// Zones with both id and _id (tables too) so OrderView + FloorPlan both work
const zoneList: Record<string, unknown>[] = [
  {
    id: 'zone-1', _id: 'zone-1', name: 'Main Hall', isActive: true, uposCode: 'SIAM01',
    tables: [
      { id: 'table-1', _id: 'table-1', name: 'A1', number: 'A1', seats: 4, zoneId: 'zone-1', status: 'OCCUPIED', zone: { name: 'Main Hall' }, sessions: [] },
      { id: 'table-2', _id: 'table-2', name: 'A2', number: 'A2', seats: 4, zoneId: 'zone-1', status: 'FREE', zone: { name: 'Main Hall' }, sessions: [] },
      { id: 'table-3', _id: 'table-3', name: 'A3', number: 'A3', seats: 4, zoneId: 'zone-1', status: 'FREE', zone: { name: 'Main Hall' }, sessions: [] },
      { id: 'table-4', _id: 'table-4', name: 'A4', number: 'A4', seats: 4, zoneId: 'zone-1', status: 'FREE', zone: { name: 'Main Hall' }, sessions: [] },
      { id: 'table-5', _id: 'table-5', name: 'A5', number: 'A5', seats: 4, zoneId: 'zone-1', status: 'FREE', zone: { name: 'Main Hall' }, sessions: [] },
    ],
  },
  {
    id: 'zone-2', _id: 'zone-2', name: 'VIP Room', isActive: true, uposCode: 'SIAM01',
    tables: [
      { id: 'table-6', _id: 'table-6', name: 'V1', number: 'V1', seats: 6, zoneId: 'zone-2', status: 'FREE', zone: { name: 'VIP Room' }, sessions: [] },
      { id: 'table-7', _id: 'table-7', name: 'V2', number: 'V2', seats: 6, zoneId: 'zone-2', status: 'FREE', zone: { name: 'VIP Room' }, sessions: [] },
    ],
  },
]

const orderList: Record<string, unknown>[] = [
  {
    id: 'ord-1', tableId: 'table-1', orderNo: 'SIAM0120260420001', orderedBy: 'CASHIER', deviceId: 'POS-01',
    items: [
      { id: 'item-1', productId: 'prod-1', productName: 'ข้าวผัดกุ้ง', qty: 2, price: 120, status: 'SERVED' },
      { id: 'item-2', productId: 'prod-5', productName: 'น้ำมะพร้าว', qty: 2, price: 60, status: 'SERVED' },
    ],
    createdAt: '2026-04-20T12:00:00.000Z',
  },
]

// ─── 2. Generic CRUD ──────────────────────────────────────────────────────────

function crudHandler(
  items: Record<string, unknown>[],
  m: string,
  rest: string[],
  body: Record<string, unknown>,
  params: Record<string, unknown>,
): unknown {
  const [segment] = rest

  // list() helper in http.ts returns res.data directly — response body must be { data, total, page, limit }
  if (m === 'get' && segment === 'list') return paged(items, params as Record<string, string>)
  if (m === 'get' && segment && segment !== 'list') return wrap(items.find(i => i.id === segment) ?? null)

  if (m === 'post' && !segment) {
    const item = { id: uid(), ...body, createdAt: now(), updatedAt: now() }
    items.push(item)
    return wrapId(item.id as string)
  }

  if (m === 'put' && segment) {
    const idx = items.findIndex(i => i.id === segment)
    if (idx !== -1) items[idx] = { ...items[idx], ...body, updatedAt: now() }
    return wrapId(segment)
  }

  if (m === 'delete' && segment) {
    const idx = items.findIndex(i => i.id === segment)
    if (idx !== -1) items.splice(idx, 1)
    return wrap({})
  }

  return wrap({})
}

// ─── 3. Route handlers ────────────────────────────────────────────────────────

function routeAuth(m: string, seg: string[], body: Record<string, unknown>): unknown {
  if (seg[0] === 'login' && m === 'post') {
    const token = makeDemoJwt('SUP', 'SIAM01')
    return wrap({ token, expiresIn: 86400 * 30, user: { id: 'admin-demo', username: (body.username as string) || 'demo_admin', role: 'SUP', uposId: 'upos-1', uposCode: 'SIAM01' } })
  }
  if (seg[0] === 'access-key' && m === 'post') {
    const token = makeDemoJwt('SYS', 'SIAM01')
    return wrap({ token, expiresIn: 86400 * 30, upos: { id: 'upos-1', code: 'SIAM01', name: 'ร้านอาหารสยามสแควร์', role: 'SYS' } })
  }
  if (seg[0] === 'logout') return wrap({ message: 'Logged out' })
  if (seg[0] === 'me') return wrap({ id: 'admin-demo', username: 'demo_admin', role: 'SUP', uposId: 'upos-1', uposCode: 'SIAM01' })
  return wrap({})
}

function routeCenter(m: string, seg: string[], body: Record<string, unknown>, params: Record<string, unknown>): unknown {
  const [entity, ...rest] = seg
  switch (entity) {
    case 'upos':
      if (rest[0] === 'code' && rest[1]) return wrap(uposList.find(u => u.code === rest[1]) ?? null)
      return crudHandler(uposList, m, rest, body, params)
    case 'branch': return crudHandler(branchList, m, rest, body, params)
    case 'admin': return crudHandler(adminList, m, rest, body, params)
    case 'member': return crudHandler(memberList, m, rest, body, params)
    case 'card': return crudHandler(cardList, m, rest, body, params)
    case 'category': return crudHandler(categoryList, m, rest, body, params)
    case 'panel': return crudHandler(panelList, m, rest, body, params)
    case 'product': return crudHandler(productList, m, rest, body, params)
    case 'product-attribute': return crudHandler(productAttributeList, m, rest, body, params)
    case 'order': return wrap({ message: 'Order placed', orderNo: `SIAM${Date.now().toString().slice(-8)}` })
    default:
      console.warn('[Mock] center unhandled:', entity, rest)
      return wrap({})
  }
}

function routeWallet(m: string, seg: string[], body: Record<string, unknown>, params: Record<string, unknown>): unknown {
  const [entity, ...rest] = seg

  switch (entity) {
    case 'benefit-credit': return crudHandler(benefitCreditList, m, rest, body, params)
    case 'benefit-food': return crudHandler(benefitFoodList, m, rest, body, params)

    case 'benefit-wallet': {
      if (rest[0] === 'use' || rest[0] === 'top-up' || rest[0] === 'withdraw') {
        return wrap({ id: uid('ledger'), walletId: body.walletId, employeeId: body.employeeId, amount: body.amount, balanceAfter: 450, kind: rest[0].toUpperCase().replace('-', '_'), createdAt: now() })
      }
      return crudHandler(benefitWalletList, m, rest, body, params)
    }

    case 'employee-group': {
      // GET /employee-group/employee/:empId
      if (rest[0] === 'employee' && rest[1] && !rest[2]) {
        if (m === 'get') return wrap([{ employeeId: rest[1], groupId: 'grp-1', uposCode: 'SIAM01', createdAt: '2026-01-01T00:00:00.000Z' }])
        if (m === 'post') return wrap({ employeeId: rest[1], groupId: body.groupId, uposCode: body.uposCode, createdAt: now() })
      }
      // DELETE /employee-group/employee/:empId/group/:groupId
      if (rest[0] === 'employee' && rest[2] === 'group') return wrap({})
      // GET /employee-group/group/:groupId/employees
      if (rest[0] === 'group' && rest[2] === 'employees') {
        return wrap([{ employeeId: 'emp-1', employeeName: 'สมชาย ใจดี', joinedAt: '2026-01-01T00:00:00.000Z' }, { employeeId: 'emp-2', employeeName: 'สมหญิง มีสุข', joinedAt: '2026-01-05T00:00:00.000Z' }])
      }
      // Group CRUD
      if (rest[0] === 'benefits' || rest[1] === 'benefits') {
        if (m === 'get') return wrap([...benefitCreditList, ...benefitFoodList])
        if (m === 'put') return wrap({})
      }
      return crudHandler(groupList, m, rest, body, params)
    }

    case 'employee-benefit': {
      if (!rest[1]) {
        // GET /employee-benefit/:empId
        return wrap({ credits: [...benefitCreditList], foods: [...benefitFoodList], wallets: [...benefitWalletList] })
      }
      // assign / unassign ops — just return success
      return wrap({})
    }

    case 'benefit': {
      if (rest[0] === 'eligibility') {
        return wrap({
          credits: benefitCreditList.map(c => ({ ...c, remaining: c.maxAmount ?? 100, cycleEnd: '2026-04-30T23:59:59.000Z' })),
          foods: benefitFoodList.map(f => ({ ...f, remaining: 1, nextResetAt: '2026-04-21T00:00:00.000Z' })),
          wallets: benefitWalletList.map(w => ({ ...w, balance: 350, cycleEnd: '2026-04-30T23:59:59.000Z' })),
        })
      }
      if (rest[0] === 'use') return wrap({ success: true, results: [] })
      if (rest[0] === 'config') return wrap({ DAILY: 'รายวัน', WEEKLY: 'รายสัปดาห์', MONTHLY: 'รายเดือน', YEARLY: 'รายปี', CYCLE: 'ตามรอบ' })
      return wrap({})
    }

    case 'employee': {
      if (rest[0] === 'list') return wrap(paged(employeeList, params as Record<string, string>))
      if (rest[0]) return wrap(employeeList.find(e => e.employeeNo === rest[0]) ?? null)
      return wrap({})
    }

    case 'benefit-usage':
      if (rest[0] === 'list') return wrap(paged(benefitUsageList, params as Record<string, string>))
      return wrap({})

    case 'sync': return wrap({ synced: true, message: 'ซิงก์ข้อมูลสำเร็จ' })

    case 'upos-benefit': {
      if (rest[0] === 'list') return wrap(paged(uposBenefitList, params as Record<string, string>))
      if (rest[0] === 'upsert' && m === 'put') {
        const existing = uposBenefitList.findIndex(u => u.uposCode === body.uposCode && u.benefitId === body.benefitId)
        if (existing !== -1) { uposBenefitList[existing] = { ...uposBenefitList[existing], ...body, updatedAt: now() } }
        else { uposBenefitList.push({ id: uid('ube'), ...body, createdAt: now(), updatedAt: now() }) }
        return wrap({ id: uid('ube'), ...body })
      }
      return wrap({})
    }

    default:
      console.warn('[Mock] wallet unhandled:', entity, rest)
      return wrap({})
  }
}

function routeOrder(m: string, seg: string[], body: Record<string, unknown>): unknown {
  const [entity, ...rest] = seg

  if (entity === 'zones') {
    if (m === 'get' && !rest[0]) {
      // Return Zone[] directly — FloorPlan expects zoneRes.data = Zone[]
      return zoneList
    }
    if (m === 'post') {
      const z = { id: uid('zone'), _id: uid('zone'), name: (body.name as string) ?? 'Zone', isActive: true, tables: [], uposCode: body.upos }
      zoneList.push(z)
      return z
    }
    if (m === 'put' && rest[0] === 'status' && rest[1]) {
      const z = zoneList.find(z => z.id === rest[1])
      if (z) z.isActive = body.status === 'ACTIVE'
      return z ?? {}
    }
    if (m === 'put' && rest[0]) {
      const z = zoneList.find(z => z.id === rest[0])
      if (z) { if (body.name) z.name = body.name; if (body.upos) z.uposCode = body.upos }
      return z ?? {}
    }
    if (m === 'delete' && rest[0]) {
      const idx = zoneList.findIndex(z => z.id === rest[0])
      if (idx !== -1) zoneList.splice(idx, 1)
      return {}
    }
  }

  if (entity === 'tables') {
    const allTables = (zoneList as Array<{ id: string; name: string; tables: Record<string, unknown>[] }>).flatMap(z => z.tables)
    if (m === 'get' && !rest[0]) return allTables
    if (m === 'post') {
      const zoneId = body.zone as string
      const table = { id: uid('tbl'), _id: uid('tbl'), name: body.name ?? 'T', number: body.name ?? 'T', seats: body.seats ?? 4, zoneId, status: 'FREE', zone: { name: '' }, sessions: [] }
      const zone = (zoneList as Array<{ id: string; name: string; tables: Record<string, unknown>[] }>).find(z => z.id === zoneId)
      if (zone) { table.zone = { name: zone.name }; zone.tables.push(table) }
      return table
    }
    if (m === 'put' && rest[0] === 'reserve' && rest[1]) return { message: 'Table reserved', tableId: rest[1] }
    if (m === 'put' && rest[0]) {
      const table = allTables.find(t => t.id === rest[0])
      if (table) { if (body.name) { table.name = body.name; table.number = body.name } if (body.seats) table.seats = body.seats }
      return table ?? {}
    }
    if (m === 'delete' && rest[0]) {
      for (const zone of zoneList as Array<{ tables: Record<string, unknown>[] }>) {
        const idx = zone.tables.findIndex(t => t.id === rest[0])
        if (idx !== -1) { zone.tables.splice(idx, 1); break }
      }
      return {}
    }
  }

  if (entity === 'orders') {
    // GET /order/orders/history/:tableId
    if (rest[0] === 'history' && rest[1]) {
      const tableOrders = orderList.filter(o => o.tableId === rest[1])
      return { data: tableOrders, total: tableOrders.length }
    }
    // POST /order/orders/
    if (m === 'post' && !rest[0]) {
      const orderNo = `DEMO${Date.now().toString().slice(-8)}`
      const items = ((body.items as unknown[]) ?? []).map((item: unknown) => ({ id: uid('item'), ...(item as object), status: 'PENDING' }))
      const newOrder = { id: uid('ord'), tableId: body.tableId, orderNo, orderedBy: body.orderedBy ?? 'CASHIER', items, createdAt: now() }
      orderList.push(newOrder as Record<string, unknown>)
      const itemIds = items.map((i: Record<string, unknown>) => i.id)
      return { message: 'Order created', orderNo, orderId: newOrder.id, itemIds }
    }
    // DELETE /order/orders/
    if (m === 'delete' && !rest[0]) return {}
    // PUT /order/orders/items/send-kitchen
    if (m === 'put' && rest[0] === 'items' && rest[1] === 'send-kitchen') return {}
    // PUT /order/orders/items/served
    if (m === 'put' && rest[0] === 'items' && rest[1] === 'served') return {}
    // PUT /order/orders/table-move
    if (m === 'put' && rest[0] === 'table-move') return {}
    // PUT /order/orders/table-combine
    if (m === 'put' && rest[0] === 'table-combine') return {}
    // PUT /order/orders/bill-combine
    if (m === 'put' && rest[0] === 'bill-combine') return {}
    // POST /order/orders/bill/:tableId
    if (m === 'post' && rest[0] === 'bill' && rest[1]) {
      return { message: 'Checkout successful', billNo: `BILL${Date.now().toString().slice(-6)}`, total: 480 }
    }
  }

  if (entity === 'kitchen') {
    if (m === 'put' && rest[0] === 'print') return {}
  }

  console.warn('[Mock] order unhandled:', m, entity, rest)
  return {}
}

function routePromotion(m: string, seg: string[], _body: Record<string, unknown>, params: Record<string, unknown>): unknown {
  if (seg[0] !== 'promotions') return wrap({})

  const rest = seg.slice(1)

  // GET /promotion/promotions — getPromotions() reads res.data directly
  if (m === 'get' && !rest[0]) return paged(promotionList, params as Record<string, string>)

  // GET /promotion/promotions/:id
  if (m === 'get' && rest[0] && !rest[1]) return wrap(promotionList.find(p => p.id === rest[0]) ?? promotionList[0])

  // PUT /promotion/promotions/:id/status
  if (m === 'put' && rest[0] && rest[1] === 'status') {
    const p = promotionList.find(p => p.id === rest[0])
    if (p) p.status = p.status === 'active' ? 'inactive' : 'active'
    return wrap(p ?? {})
  }

  // PUT /promotion/promotions/:id/recommended
  if (m === 'put' && rest[0] && rest[1] === 'recommended') {
    const p = promotionList.find(p => p.id === rest[0])
    if (p) p.recommended = !p.recommended
    return wrap(p ?? {})
  }

  // POST /promotion/promotions
  if (m === 'post' && !rest[0]) {
    const p = { id: uid('promo'), code: `PROMO${promotionList.length + 1}`.padStart(7, '0'), status: 'active', recommended: false, createdAt: now(), updatedAt: now() }
    promotionList.push(p)
    return wrap(p)
  }

  // PUT /promotion/promotions/:id
  if (m === 'put' && rest[0] && !rest[1]) {
    const idx = promotionList.findIndex(p => p.id === rest[0])
    if (idx !== -1) promotionList[idx] = { ...promotionList[idx], updatedAt: now() }
    return wrap(promotionList[idx] ?? {})
  }

  // DELETE /promotion/promotions/:id
  if (m === 'delete' && rest[0]) {
    const idx = promotionList.findIndex(p => p.id === rest[0])
    if (idx !== -1) promotionList.splice(idx, 1)
    return wrap({})
  }

  // GET /promotion/promotions/options/*
  if (m === 'get' && rest[0] === 'options') return wrap([])

  return wrap({})
}

// ─── 4. Top-level router ─────────────────────────────────────────────────────

function routeMock(
  method: string,
  url: string,
  body: unknown,
  params: unknown,
): unknown {
  const m = method.toLowerCase()
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  const p = (params && typeof params === 'object' ? params : {}) as Record<string, unknown>

  // Strip leading slash and query string, then split
  const seg = url.replace(/^\//, '').split('?')[0].split('/').filter(Boolean)
  const svc = seg[0]

  if (svc === 'health') return { status: 'OK', message: 'Service is healthy (mock)' }
  if (svc === 'auth') return routeAuth(m, seg.slice(1), b)
  if (svc === 'center') return routeCenter(m, seg.slice(1), b, p)
  if (svc === 'wallet') return routeWallet(m, seg.slice(1), b, p)
  if (svc === 'order') return routeOrder(m, seg.slice(1), b)
  if (svc === 'promotion') return routePromotion(m, seg.slice(1), b, p)

  console.warn('[Mock] unhandled service:', m.toUpperCase(), url)
  return {}
}

// ─── 5. Axios adapter ────────────────────────────────────────────────────────

export const mockAdapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  await delay()

  const url = config.url ?? ''
  const method = config.method ?? 'get'
  const params = config.params ?? {}

  let body: unknown = null
  if (config.data) {
    if (typeof config.data === 'string') {
      try { body = JSON.parse(config.data) } catch { body = config.data }
    } else {
      body = config.data
    }
  }

  const responseData = routeMock(method, url, body, params)

  return {
    data: responseData,
    status: 200,
    statusText: 'OK',
    headers: { 'content-type': 'application/json' },
    config,
    request: {},
  }
}
