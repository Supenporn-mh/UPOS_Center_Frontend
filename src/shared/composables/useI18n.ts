import { computed, ref } from 'vue'

/**
 * Minimal i18n scaffolding — dictionary-backed `t(key)` with Thai default
 * and browser-language auto-detection.
 *
 * Intentionally dependency-free (no vue-i18n) so the app can evolve to a
 * proper library later without breaking call sites. The API surface mirrors
 * vue-i18n's `t()` so a future migration is mostly import-swap.
 *
 * Usage:
 *   const { t, locale, setLocale } = useI18n()
 *   t('common.save')  → "บันทึก" or "Save" depending on locale
 *
 * Keys not found in the active dictionary fall back to the `fallback` arg
 * (or the literal key) — so untranslated strings are obvious during dev.
 */

export type Locale = 'th' | 'en'

const DEFAULT_DICT: Record<Locale, Record<string, string>> = {
  th: {
    // ─── Common actions — used by shared components + every admin view ────
    'common.save': 'บันทึก',
    'common.saving': 'กำลังบันทึก...',
    'common.cancel': 'ยกเลิก',
    'common.delete': 'ลบ',
    'common.edit': 'แก้ไข',
    'common.create': 'สร้าง',
    'common.search': 'ค้นหา',
    'common.search_placeholder': 'ค้นหา...',
    'common.loading': 'กำลังโหลด',
    'common.no_data': 'ไม่พบข้อมูล',
    'common.confirm': 'ยืนยัน',
    'common.back': 'ย้อนกลับ',
    'common.close': 'ปิด',
    'common.actions': 'ดำเนินการ',
    'common.required': 'จำเป็น',
    'common.optional': 'optional',

    // Pagination + table
    'table.showing': 'แสดง',
    'table.of': 'จาก',
    'table.items': 'รายการ',
    'table.prev': 'ก่อนหน้า',
    'table.next': 'ถัดไป',

    // Status enum labels (center-service + tables-service share these)
    'status.active': 'ใช้งาน',
    'status.inactive': 'ปิด',
    'status.pending': 'รออนุมัติ',
    'status.suspended': 'ระงับ',
    'status.lost': 'สูญหาย',
    'status.replaced': 'เปลี่ยนใหม่',

    // Auth / session
    'auth.login': 'เข้าสู่ระบบ',
    'auth.logout': 'ออกจากระบบ',
    'auth.username': 'ชื่อผู้ใช้',
    'auth.password': 'รหัสผ่าน',
    'auth.access_key': 'Access Key',
    'auth.sign_in_button': 'ลงชื่อเข้าใช้',
    'auth.login_failed': 'เข้าสู่ระบบไม่สำเร็จ',

    // Forbidden page
    'forbidden.title': '403 — Forbidden',
    'forbidden.message': 'ไม่มีสิทธิ์ใช้งานหน้านี้',
    'forbidden.role_label': 'Role ปัจจุบัน',
    'forbidden.attempted': 'URL ที่พยายามเข้าถึง',
    'forbidden.go_home': 'กลับหน้าหลัก',

    // Header / locale
    'header.page_title_fallback': 'การจัดการ',
    'locale.th': 'ไทย',
    'locale.en': 'English',

    // ─── Column headers — shared across admin tables ──────────────────────
    'column.code': 'รหัส',
    'column.name': 'ชื่อ',
    'column.name_en': 'ชื่อ (EN)',
    'column.name_th': 'ชื่อ (TH)',
    'column.status': 'สถานะ',
    'column.sort_order': 'ลำดับ',
    'column.created_at': 'สร้างเมื่อ',
    'column.email': 'Email',
    'column.phone': 'โทร',
    'column.role': 'บทบาท',
    'column.username': 'Username',
    'column.card_no': 'หมายเลขบัตร',
    'column.types': 'ประเภท',
    'column.member': 'สมาชิก',
    'column.expiry': 'หมดอายุ',
    'column.price': 'ราคา',
    'column.branch': 'สาขา',
    'column.org': 'องค์กร',
    'column.max_amount': 'วงเงิน',

    // ─── Entity labels — used in create buttons / drawer titles ──────────
    'entity.upos.title': 'องค์กร',
    'entity.upos.create': 'เพิ่มองค์กร',
    'entity.upos.edit': 'แก้ไของค์กร',
    'entity.upos.delete_title': 'ลบองค์กร',

    'entity.branch.title': 'สาขา',
    'entity.branch.create': 'เพิ่มสาขา',
    'entity.branch.edit': 'แก้ไขสาขา',
    'entity.branch.delete_title': 'ลบสาขา',

    'entity.admin.title': 'ผู้ใช้ระบบ',
    'entity.admin.create': 'เพิ่มผู้ใช้',
    'entity.admin.edit': 'แก้ไขผู้ใช้',
    'entity.admin.delete_title': 'ลบผู้ใช้',

    'entity.member.title': 'สมาชิก',
    'entity.member.create': 'เพิ่มสมาชิก',
    'entity.member.edit': 'แก้ไขสมาชิก',
    'entity.member.delete_title': 'ลบสมาชิก',

    'entity.card.title': 'บัตร',
    'entity.card.create': 'เพิ่มบัตร',
    'entity.card.edit': 'แก้ไขบัตร',
    'entity.card.delete_title': 'ลบบัตร',

    'entity.category.title': 'หมวดหมู่',
    'entity.category.create': 'เพิ่มหมวดหมู่',
    'entity.category.edit': 'แก้ไขหมวดหมู่',
    'entity.category.delete_title': 'ลบหมวดหมู่',

    'entity.panel.title': 'หน้าจอ',
    'entity.panel.create': 'เพิ่มหน้าจอ',
    'entity.panel.edit': 'แก้ไขหน้าจอ',
    'entity.panel.delete_title': 'ลบหน้าจอ',

    'entity.product.title': 'สินค้า',
    'entity.product.create': 'เพิ่มสินค้า',
    'entity.product.edit': 'แก้ไขสินค้า',
    'entity.product.delete_title': 'ลบสินค้า',

    'entity.product_attribute.title': 'Attribute ของสินค้า',
    'entity.product_attribute.create': 'เพิ่ม Attribute',
    'entity.product_attribute.edit': 'แก้ไข Attribute',
    'entity.product_attribute.delete_title': 'ลบ Attribute',

    'entity.benefit_credit.title': 'สิทธิ์ Credit',
    'entity.benefit_credit.create': 'เพิ่มสิทธิ์ Credit',
    'entity.benefit_credit.edit': 'แก้ไขสิทธิ์ Credit',
    'entity.benefit_credit.delete_title': 'ลบสิทธิ์ Credit',

    'entity.benefit_food.title': 'สิทธิ์อาหาร',
    'entity.benefit_food.create': 'เพิ่มสิทธิ์อาหาร',
    'entity.benefit_food.edit': 'แก้ไขสิทธิ์อาหาร',
    'entity.benefit_food.delete_title': 'ลบสิทธิ์อาหาร',

    'entity.benefit_wallet.title': 'Wallet',
    'entity.benefit_wallet.create': 'เพิ่ม Wallet',
    'entity.benefit_wallet.edit': 'แก้ไข Wallet',
    'entity.benefit_wallet.delete_title': 'ลบ Wallet',

    // Generic delete confirmation template (entity-agnostic)
    'delete.confirm_message': 'ยืนยันการลบรายการนี้?',

    // ─── Form field labels (drawer bodies) ─────────────────────────────────
    // Generic fields shared across admin forms — kept separate from `column.*`
    // so column headers and form labels can diverge independently (e.g. a
    // column might say "รหัส" while the form uses "รหัสหมวดหมู่").
    'field.code': 'รหัส',
    'field.code_category': 'รหัสหมวดหมู่',
    'field.code_branch': 'รหัสสาขา',
    'field.code_member': 'รหัสสมาชิก',
    'field.code_product': 'รหัสสินค้า',
    'field.code_upos': 'รหัสองค์กร',
    'field.code_wallet': 'รหัส Wallet',
    'field.code_benefit': 'รหัสสิทธิ์',
    'field.name': 'ชื่อ',
    'field.name_th': 'ชื่อ (TH)',
    'field.name_en': 'ชื่อ (EN)',
    'field.name_branch_th': 'ชื่อสาขา (TH)',
    'field.name_branch_en': 'ชื่อสาขา (EN)',
    'field.name_product_th': 'ชื่อสินค้า (TH)',
    'field.name_benefit': 'ชื่อสิทธิ์',
    'field.name_combined': 'ชื่อ-นามสกุล (รวม)',
    'field.first_name': 'ชื่อ',
    'field.last_name': 'นามสกุล',
    'field.email': 'Email',
    'field.phone': 'เบอร์โทร',
    'field.status': 'สถานะ',
    'field.role': 'บทบาท',
    'field.username': 'Username',
    'field.password': 'Password',
    'field.api_key': 'API Key (optional)',
    'field.timezone': 'Timezone',
    'field.tax_id': 'เลขประจำตัวผู้เสียภาษี',
    'field.contact_person': 'ผู้ติดต่อ',
    'field.logo_url': 'Logo URL',
    'field.image_url': 'Image URL',
    'field.sort_order': 'ลำดับแสดง',
    'field.description': 'คำอธิบาย',
    'field.price_baht': 'ราคา (บาท)',
    'field.org': 'องค์กร',
    'field.branch': 'สาขา',
    'field.panel': 'หน้าจอ',
    'field.card_no': 'หมายเลขบัตร',
    'field.card_types': 'ประเภทบัตร',
    'field.member_link': 'ผูกกับสมาชิก (optional)',
    'field.expiry_iso': 'วันหมดอายุ (ISO 8601)',
    'field.max_amount_cycle': 'วงเงินสูงสุด (per cycle)',
    'field.per_use_amount_cap': 'วงเงินสูงสุดต่อครั้ง',
    'field.per_cycle_usage_count': 'จำนวนครั้งต่อรอบ',
    'field.per_cycle_amount': 'วงเงินต่อรอบ',
    'field.allow_rollover': 'สะสมยอดคงเหลือข้ามรอบ',
    'field.attribute_id': 'Attribute ID (external)',

    // ─── Benefits-admin custom layouts ─────────────────────────────────────
    'benefits.section.credits': 'สิทธิ์ Credit',
    'benefits.section.foods': 'สิทธิ์อาหาร',
    'benefits.section.wallets': 'Wallets',
    'benefits.employee.id': 'Employee ID',
    'benefits.employee.search_placeholder': 'ใส่ employeeId แล้วกด Enter หรือคลิก ค้นหา',
    'benefits.employee.searching': 'ค้นหา',
    'benefits.employee.showing_for': 'แสดงผลของ employeeId',
    'benefits.no_direct_assignment': 'ยังไม่มีสิทธิ์ที่ assign ไว้โดยตรง',
    'benefits.no_direct_wallet': 'ยังไม่มี wallet ที่ assign ไว้โดยตรง',
    'benefits.select_to_assign': '— เลือกเพื่อ assign —',
    'benefits.assign': 'Assign',
    'benefits.group_note': 'หมายเหตุ: แสดงเฉพาะสิทธิ์ที่ "assign โดยตรง" ต่อพนักงานคนนี้ — สิทธิ์ที่ได้จาก group membership จะไม่ขึ้นตรงนี้',
    'benefits.confirm_remove_credit': 'ยืนยันถอดสิทธิ์ Credit นี้?',
    'benefits.confirm_remove_food': 'ยืนยันถอดสิทธิ์อาหารนี้?',
    'benefits.confirm_remove_wallet': 'ยืนยันถอด Wallet นี้?',
    'benefits.action_remove': 'ถอด',

    // WalletUseView — unified POS-style benefit use
    'wallet_use.title': 'ค้นหาสิทธิ์ของพนักงาน',
    'wallet_use.fetch_eligibility': 'ดึงสิทธิ์ (OR eligibility)',
    'wallet_use.or_logic_note': 'ใช้ GET /wallet/benefit/employee — รวมสิทธิ์จาก group + direct-assign (OR logic ตาม contract §8)',
    'wallet_use.section_credits': 'Credits',
    'wallet_use.section_foods': 'อาหาร',
    'wallet_use.section_wallets': 'Wallets',
    'wallet_use.remaining': 'เหลือ',
    'wallet_use.cycle_end': 'รอบสิ้นสุด',
    'wallet_use.next_reset': 'รีเซ็ตรอบหน้า',
    'wallet_use.balance': 'ยอดคงเหลือ',
    'wallet_use.amount_placeholder': 'จำนวน',
    'wallet_use.amount_money_placeholder': 'จำนวนเงิน',
    'wallet_use.reference_placeholder': 'referenceId (optional — เช่น billNo / orderNo)',
    'wallet_use.no_eligibility': 'พนักงานนี้ไม่มีสิทธิ์ใดที่ใช้ได้',
    'wallet_use.selected_count': 'เลือกไว้',
    'wallet_use.items_unit': 'รายการ',
    'wallet_use.clear_selection': 'ล้างการเลือก',
    'wallet_use.use_batch': 'ใช้สิทธิ์ (batch transactional)',
    'wallet_use.processing': 'กำลังประมวลผล (transactional)...',
    'wallet_use.tx_note': 'ธุรกรรมทั้งหมดจะถูกสร้างร่วมในหนึ่ง session.withTransaction — ถ้ามีรายการไหนไม่ผ่าน (เช่นเกิน quota) ทุก usage จะ rollback พร้อมกัน',
    'wallet_use.success': 'ใช้สิทธิ์สำเร็จ',

    // ─── Drawer hints (documentary tooltips under form fields) ─────────────
    'hint.code_unique_org': 'ไม่ซ้ำภายในองค์กรเดียวกัน',
    'hint.code_unique_branch': 'ไม่ซ้ำภายในสาขาเดียวกัน (เว้นว่างได้สำหรับ external sync rows)',
    'hint.card_unique_compound': 'ไม่ซ้ำภายในองค์กรเดียวกัน (compound unique)',
    'hint.branch_in_selected_org': 'ต้องอยู่ในองค์กรที่เลือก',
    'hint.branch_in_org_above': 'ต้องอยู่ในองค์กรที่เลือกไว้ด้านบน',
    'hint.product_panel': 'สินค้าผูกกับหน้าจอ — 1 สินค้า 1 หน้าจอ',
    'hint.admin_role_scope': 'SUP/SYS = platform-level (ไม่ต้องเลือกองค์กร); ADM/ADB/KTC/CSH = ต้องเลือกองค์กร/สาขา',
    'hint.password_create_only': 'กำหนดเฉพาะตอนสร้างครั้งแรก; การเปลี่ยนรหัสผ่านภายหลังใช้หน้าจอแยก (backend TBD)',
    'hint.name_split': 'หรือกรอก nameTh อย่างเดียว backend จะ split คำท้ายเป็น lastName',
    'hint.name_combined_alt': 'ใช้แทน firstName + lastName ได้',
    'hint.expiry_empty_never': 'เว้นว่าง = ไม่หมดอายุ',
    'hint.upos_code_ref': 'ต้องตรงกับรหัสองค์กรที่มีอยู่',
    'hint.attribute_unique_product': 'คีย์ไม่ซ้ำภายใน product',
    'hint.member_optional': 'เว้นว่างได้ถ้ายังไม่มีผู้ใช้',
    'hint.api_key_example': 'เพิ่ม API key สำหรับ machine auth',
    'hint.no_branch_in_org': 'ไม่พบสาขาในองค์กรที่เลือก',
    'hint.no_panel_in_org': 'ไม่พบหน้าจอในองค์กรที่เลือก',
    'hint.no_member': 'ไม่พบสมาชิก',

    // ─── Delete confirm detail messages ────────────────────────────────────
    'delete.detail.member_card': 'CardData ที่ผูกกับสมาชิกนี้จะ block การลบจนกว่าจะถูกถอดบัตรก่อน',
    'delete.detail.card_member_block': 'backend จะ block ถ้ามีสมาชิกอ้างถึงบัตรนี้ผ่าน Member.cardId',
    'delete.detail.category_products': 'ระบบจะ block การลบถ้ายังมีสินค้า active อ้างถึงหมวดหมู่นี้',
    'delete.detail.panel_products': 'ระบบจะ block ถ้ายังมีสินค้า active อยู่',
    'delete.detail.product_attribute_cascade': 'ProductAttribute ทั้งหมดของสินค้านี้จะถูก cascade soft-delete ในธุรกรรมเดียวกัน',

    // ─── Benefit config option labels + amber banners ──────────────────────
    'benefit.rollover.no': 'ไม่สะสม (รีเซ็ตทุกรอบ)',
    'benefit.rollover.yes': 'สะสม (rollover)',
    'amber.benefit_credit_complex': 'การตั้ง frequencyConfig / groupIds / benefitProgram ที่ซับซ้อนกว่านี้ยังต้องทำผ่าน API โดยตรง — UI นี้เน้น CRUD พื้นฐาน; โครงสร้างเต็มดูที่ contracts/benefits-api.md §2.',
    'amber.benefit_food_complex': 'ตั้งค่า periodConfig (time-of-day window, frequency) และ groupIds ผ่าน API โดยตรง — contract §3.',
    'amber.benefit_wallet_tx_ops': 'การทำรายการ top-up / withdraw / use ใช้ endpoint แยก (POST /wallet/benefit-wallet/use|top-up|withdraw) ซึ่งเป็น ⚡ transactional ต้องรันบน replica set — contract §4.',
    'amber.note_label': 'หมายเหตุ:',

    // ─── Nav + page titles ─────────────────────────────────────────────────
    // Used in sidebar nav and as MainLayout header title (via route meta.titleKey).
    'nav.group.master_data': 'Master Data',
    'nav.group.benefits_admin': 'Benefits Admin',
    'nav.group.storefront': 'หน้าร้าน',
    'nav.group.benefits_workflow': 'Benefits',
    'nav.group.promotions': 'โปรโมชัน',

    'nav.upos': 'องค์กร (Upos)',
    'nav.branch': 'สาขา',
    'nav.admin': 'ผู้ใช้ระบบ',
    'nav.member': 'สมาชิก',
    'nav.card': 'บัตร',
    'nav.card_long': 'บัตร (CardData)',
    'nav.category': 'หมวดหมู่',
    'nav.category_long': 'หมวดหมู่สินค้า',
    'nav.panel': 'หน้าจอ',
    'nav.panel_long': 'หน้าจอ (Panel)',
    'nav.product': 'สินค้า',
    'nav.product_attribute': 'Attribute ของสินค้า',

    'nav.benefit_credit': 'สิทธิ์ Credit',
    'nav.benefit_food': 'สิทธิ์อาหาร',
    'nav.benefit_wallet': 'Wallets',
    'nav.employee_benefit': 'สิทธิ์พนักงาน',
    'nav.wallet_use': 'ใช้สิทธิ์ (Batch)',

    'nav.tables': 'จัดการโต๊ะ',
    'nav.order': 'รับออเดอร์ / ปิดบิล',
    'nav.kitchen': 'ครัว',
    'nav.table_tools': 'เครื่องมือโต๊ะ/บิล',

    // Page title suffixes (used by route meta.titleKey)
    'page.table_tools': 'เครื่องมือโต๊ะ/บิล',
    'page.order': 'รับออเดอร์ / ปิดบิล',

    // ─── Filter dropdowns ──────────────────────────────────────────────────
    'filter.all_org': 'ทุกองค์กร',
    'filter.all_branch': 'ทุกสาขา',
    'filter.all_panel': 'ทุกหน้าจอ',

    // ─── Sidebar user block ────────────────────────────────────────────────
    'sidebar.brand': 'ผู้ดูแลระบบ',
    'sidebar.user_placeholder': 'ผู้จัดการ',

    // ─── MemberView create-block header ────────────────────────────────────
    'member.account_block_title': 'บัญชีผู้ใช้งาน',
    'member.account_block_note': 'ระบบสร้าง User + Member พร้อมกัน (atomic transaction — P1-4). username + password จำเป็นตอนสร้าง; แก้ภายหลังผ่านหน้าจอ Admin',
  },
  en: {
    'common.save': 'Save',
    'common.saving': 'Saving...',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.create': 'Create',
    'common.search': 'Search',
    'common.search_placeholder': 'Search...',
    'common.loading': 'Loading',
    'common.no_data': 'No data',
    'common.confirm': 'Confirm',
    'common.back': 'Back',
    'common.close': 'Close',
    'common.actions': 'Actions',
    'common.required': 'required',
    'common.optional': 'optional',

    'table.showing': 'Showing',
    'table.of': 'of',
    'table.items': 'items',
    'table.prev': 'Previous',
    'table.next': 'Next',

    'status.active': 'Active',
    'status.inactive': 'Inactive',
    'status.pending': 'Pending',
    'status.suspended': 'Suspended',
    'status.lost': 'Lost',
    'status.replaced': 'Replaced',

    'auth.login': 'Sign in',
    'auth.logout': 'Sign out',
    'auth.username': 'Username',
    'auth.password': 'Password',
    'auth.access_key': 'Access Key',
    'auth.sign_in_button': 'Sign In',
    'auth.login_failed': 'Sign-in failed',

    'forbidden.title': '403 — Forbidden',
    'forbidden.message': 'You do not have permission to access this page',
    'forbidden.role_label': 'Current role',
    'forbidden.attempted': 'Attempted URL',
    'forbidden.go_home': 'Go home',

    'header.page_title_fallback': 'Management',
    'locale.th': 'Thai',
    'locale.en': 'English',

    // Column headers
    'column.code': 'Code',
    'column.name': 'Name',
    'column.name_en': 'Name (EN)',
    'column.name_th': 'Name (TH)',
    'column.status': 'Status',
    'column.sort_order': 'Order',
    'column.created_at': 'Created',
    'column.email': 'Email',
    'column.phone': 'Phone',
    'column.role': 'Role',
    'column.username': 'Username',
    'column.card_no': 'Card No.',
    'column.types': 'Types',
    'column.member': 'Member',
    'column.expiry': 'Expires',
    'column.price': 'Price',
    'column.branch': 'Branch',
    'column.org': 'Organization',
    'column.max_amount': 'Max Amount',

    // Entity labels
    'entity.upos.title': 'Organization',
    'entity.upos.create': 'Add Organization',
    'entity.upos.edit': 'Edit Organization',
    'entity.upos.delete_title': 'Delete Organization',

    'entity.branch.title': 'Branch',
    'entity.branch.create': 'Add Branch',
    'entity.branch.edit': 'Edit Branch',
    'entity.branch.delete_title': 'Delete Branch',

    'entity.admin.title': 'System User',
    'entity.admin.create': 'Add User',
    'entity.admin.edit': 'Edit User',
    'entity.admin.delete_title': 'Delete User',

    'entity.member.title': 'Member',
    'entity.member.create': 'Add Member',
    'entity.member.edit': 'Edit Member',
    'entity.member.delete_title': 'Delete Member',

    'entity.card.title': 'Card',
    'entity.card.create': 'Add Card',
    'entity.card.edit': 'Edit Card',
    'entity.card.delete_title': 'Delete Card',

    'entity.category.title': 'Category',
    'entity.category.create': 'Add Category',
    'entity.category.edit': 'Edit Category',
    'entity.category.delete_title': 'Delete Category',

    'entity.panel.title': 'Panel',
    'entity.panel.create': 'Add Panel',
    'entity.panel.edit': 'Edit Panel',
    'entity.panel.delete_title': 'Delete Panel',

    'entity.product.title': 'Product',
    'entity.product.create': 'Add Product',
    'entity.product.edit': 'Edit Product',
    'entity.product.delete_title': 'Delete Product',

    'entity.product_attribute.title': 'Product Attribute',
    'entity.product_attribute.create': 'Add Attribute',
    'entity.product_attribute.edit': 'Edit Attribute',
    'entity.product_attribute.delete_title': 'Delete Attribute',

    'entity.benefit_credit.title': 'Credit Benefit',
    'entity.benefit_credit.create': 'Add Credit Benefit',
    'entity.benefit_credit.edit': 'Edit Credit Benefit',
    'entity.benefit_credit.delete_title': 'Delete Credit Benefit',

    'entity.benefit_food.title': 'Food Benefit',
    'entity.benefit_food.create': 'Add Food Benefit',
    'entity.benefit_food.edit': 'Edit Food Benefit',
    'entity.benefit_food.delete_title': 'Delete Food Benefit',

    'entity.benefit_wallet.title': 'Wallet',
    'entity.benefit_wallet.create': 'Add Wallet',
    'entity.benefit_wallet.edit': 'Edit Wallet',
    'entity.benefit_wallet.delete_title': 'Delete Wallet',

    'delete.confirm_message': 'Confirm deletion of this item?',

    'field.code': 'Code',
    'field.code_category': 'Category Code',
    'field.code_branch': 'Branch Code',
    'field.code_member': 'Member Code',
    'field.code_product': 'Product Code',
    'field.code_upos': 'Org Code',
    'field.code_wallet': 'Wallet Code',
    'field.code_benefit': 'Benefit Code',
    'field.name': 'Name',
    'field.name_th': 'Name (TH)',
    'field.name_en': 'Name (EN)',
    'field.name_branch_th': 'Branch Name (TH)',
    'field.name_branch_en': 'Branch Name (EN)',
    'field.name_product_th': 'Product Name (TH)',
    'field.name_benefit': 'Benefit Name',
    'field.name_combined': 'Full Name (combined)',
    'field.first_name': 'First Name',
    'field.last_name': 'Last Name',
    'field.email': 'Email',
    'field.phone': 'Phone',
    'field.status': 'Status',
    'field.role': 'Role',
    'field.username': 'Username',
    'field.password': 'Password',
    'field.api_key': 'API Key (optional)',
    'field.timezone': 'Timezone',
    'field.tax_id': 'Tax ID',
    'field.contact_person': 'Contact Person',
    'field.logo_url': 'Logo URL',
    'field.image_url': 'Image URL',
    'field.sort_order': 'Display Order',
    'field.description': 'Description',
    'field.price_baht': 'Price (THB)',
    'field.org': 'Organization',
    'field.branch': 'Branch',
    'field.panel': 'Panel',
    'field.card_no': 'Card Number',
    'field.card_types': 'Card Types',
    'field.member_link': 'Linked Member (optional)',
    'field.expiry_iso': 'Expiry Date (ISO 8601)',
    'field.max_amount_cycle': 'Max Amount (per cycle)',
    'field.per_use_amount_cap': 'Max Amount per Use',
    'field.per_cycle_usage_count': 'Uses per Cycle',
    'field.per_cycle_amount': 'Amount per Cycle',
    'field.allow_rollover': 'Allow Rollover',
    'field.attribute_id': 'Attribute ID (external)',

    'benefits.section.credits': 'Credit Benefits',
    'benefits.section.foods': 'Food Benefits',
    'benefits.section.wallets': 'Wallets',
    'benefits.employee.id': 'Employee ID',
    'benefits.employee.search_placeholder': 'Enter employeeId and press Enter or click Search',
    'benefits.employee.searching': 'Search',
    'benefits.employee.showing_for': 'Showing for employeeId',
    'benefits.no_direct_assignment': 'No directly-assigned benefits',
    'benefits.no_direct_wallet': 'No directly-assigned wallet',
    'benefits.select_to_assign': '— Select to assign —',
    'benefits.assign': 'Assign',
    'benefits.group_note': 'Note: Shows only directly-assigned benefits — entitlements from group membership are not listed here',
    'benefits.confirm_remove_credit': 'Remove this Credit benefit?',
    'benefits.confirm_remove_food': 'Remove this Food benefit?',
    'benefits.confirm_remove_wallet': 'Remove this Wallet?',
    'benefits.action_remove': 'Remove',

    'wallet_use.title': 'Lookup employee eligibility',
    'wallet_use.fetch_eligibility': 'Fetch Eligibility (OR)',
    'wallet_use.or_logic_note': 'Uses GET /wallet/benefit/employee — unions group + direct-assign entitlements per contract §8',
    'wallet_use.section_credits': 'Credits',
    'wallet_use.section_foods': 'Foods',
    'wallet_use.section_wallets': 'Wallets',
    'wallet_use.remaining': 'Remaining',
    'wallet_use.cycle_end': 'Cycle ends',
    'wallet_use.next_reset': 'Next reset',
    'wallet_use.balance': 'Balance',
    'wallet_use.amount_placeholder': 'Amount',
    'wallet_use.amount_money_placeholder': 'Amount (THB)',
    'wallet_use.reference_placeholder': 'referenceId (optional — e.g. billNo / orderNo)',
    'wallet_use.no_eligibility': 'No eligible benefits for this employee',
    'wallet_use.selected_count': 'Selected',
    'wallet_use.items_unit': 'items',
    'wallet_use.clear_selection': 'Clear selection',
    'wallet_use.use_batch': 'Use (batch transactional)',
    'wallet_use.processing': 'Processing (transactional)...',
    'wallet_use.tx_note': 'All operations run inside one session.withTransaction — if any fail (e.g. quota exceeded), all usages roll back together',
    'wallet_use.success': 'Use succeeded',

    'hint.code_unique_org': 'Unique within the organization',
    'hint.code_unique_branch': 'Unique within the branch (blank allowed for external sync rows)',
    'hint.card_unique_compound': 'Unique within the organization (compound unique)',
    'hint.branch_in_selected_org': 'Must belong to the selected organization',
    'hint.branch_in_org_above': 'Must belong to the organization selected above',
    'hint.product_panel': 'Product binds to a panel — 1 product per panel',
    'hint.admin_role_scope': 'SUP/SYS = platform-level (no org required); ADM/ADB/KTC/CSH must pick an org/branch',
    'hint.password_create_only': 'Set on initial create only; password rotation uses a separate screen (backend TBD)',
    'hint.name_split': 'Or just fill nameTh — backend will split the last whitespace token as lastName',
    'hint.name_combined_alt': 'Use this instead of firstName + lastName',
    'hint.expiry_empty_never': 'Blank = never expires',
    'hint.upos_code_ref': 'Must match an existing organization code',
    'hint.attribute_unique_product': 'Key must be unique within the product',
    'hint.member_optional': 'Leave blank if no user linked yet',
    'hint.api_key_example': 'Optional API key for machine auth',
    'hint.no_branch_in_org': 'No branches found in the selected organization',
    'hint.no_panel_in_org': 'No panels found in the selected organization',
    'hint.no_member': 'No members found',

    'delete.detail.member_card': 'CardData linked to this member will block deletion until the card is removed first',
    'delete.detail.card_member_block': 'Backend will block if a member references this card via Member.cardId',
    'delete.detail.category_products': 'Backend will block deletion if any active product still references this category',
    'delete.detail.panel_products': 'Backend will block deletion if any active product still exists',
    'delete.detail.product_attribute_cascade': 'All ProductAttributes for this product will cascade soft-delete in the same transaction',

    'benefit.rollover.no': 'No rollover (resets each cycle)',
    'benefit.rollover.yes': 'Rollover enabled',
    'amber.benefit_credit_complex': 'frequencyConfig / groupIds / benefitProgram still need direct API config — this UI covers basic CRUD only; see contracts/benefits-api.md §2 for the full schema.',
    'amber.benefit_food_complex': 'Configure periodConfig (time-of-day window, frequency) and groupIds via API — contract §3.',
    'amber.benefit_wallet_tx_ops': 'top-up / withdraw / use operations use separate endpoints (POST /wallet/benefit-wallet/use|top-up|withdraw) that are ⚡ transactional and require a replica set — contract §4.',
    'amber.note_label': 'Note:',

    'nav.group.master_data': 'Master Data',
    'nav.group.benefits_admin': 'Benefits Admin',
    'nav.group.storefront': 'Storefront',
    'nav.group.benefits_workflow': 'Benefits',
    'nav.group.promotions': 'Promotions',

    'nav.upos': 'Organization',
    'nav.branch': 'Branch',
    'nav.admin': 'Users',
    'nav.member': 'Members',
    'nav.card': 'Cards',
    'nav.card_long': 'Cards (CardData)',
    'nav.category': 'Categories',
    'nav.category_long': 'Product Categories',
    'nav.panel': 'Panels',
    'nav.panel_long': 'Panels',
    'nav.product': 'Products',
    'nav.product_attribute': 'Product Attributes',

    'nav.benefit_credit': 'Credit Benefits',
    'nav.benefit_food': 'Food Benefits',
    'nav.benefit_wallet': 'Wallets',
    'nav.employee_benefit': 'Employee Benefits',
    'nav.wallet_use': 'Batch Use',

    'nav.tables': 'Floor Plan',
    'nav.order': 'Order / Checkout',
    'nav.kitchen': 'Kitchen',
    'nav.table_tools': 'Table/Bill Tools',

    'page.table_tools': 'Table/Bill Tools',
    'page.order': 'Order / Checkout',

    'filter.all_org': 'All organizations',
    'filter.all_branch': 'All branches',
    'filter.all_panel': 'All panels',

    'sidebar.brand': 'Admin Panel',
    'sidebar.user_placeholder': 'Manager',

    'member.account_block_title': 'User Account',
    'member.account_block_note': 'System creates User + Member together (atomic transaction — P1-4). username + password are required on create; later changes go through the Admin screen',
  },
}

// ─── Module-level state so every composable call shares the same locale ─────
function detectLocale(): Locale {
  // Wrap storage access — quota-exceeded browsers, privacy modes, and manually
  // corrupted values would otherwise bubble up during module init. Silent
  // fallback to browser-language detection keeps the UI responsive.
  try {
    const saved = localStorage.getItem('locale') as Locale | null
    if (saved === 'th' || saved === 'en') return saved
  } catch {
    // ignore — fall through to browser-lang detection
  }
  const browserLang = (navigator.language || 'th').toLowerCase()
  return browserLang.startsWith('en') ? 'en' : 'th'
}

const locale = ref<Locale>(detectLocale())
const dictionary = ref<Record<Locale, Record<string, string>>>(DEFAULT_DICT)

export function useI18n() {
  const t = (key: string, fallback?: string): string => {
    const dict = dictionary.value[locale.value]
    return dict[key] ?? fallback ?? key
  }

  const setLocale = (next: Locale) => {
    locale.value = next
    try { localStorage.setItem('locale', next) } catch { /* storage may be disabled */ }
  }

  /**
   * Register additional keys at runtime — useful for per-module overrides
   * without forcing every module to live inside this file. Merges into the
   * existing dictionary (does NOT replace).
   */
  const extend = (localeKey: Locale, entries: Record<string, string>) => {
    dictionary.value[localeKey] = { ...dictionary.value[localeKey], ...entries }
  }

  return {
    t,
    locale: computed(() => locale.value),
    setLocale,
    extend,
  }
}
