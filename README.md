# UPOS Center Frontend

ระบบจัดการร้านอาหาร — Frontend สำหรับผู้ดูแลระบบ (Admin & Super Admin)

## Tech Stack

- **Vue 3** + Composition API
- **TypeScript**
- **Vite** — Build tool
- **Tailwind CSS** — Styling
- **Pinia** — State management
- **Vue Router** — Routing
- **Axios** — HTTP client
- **Lucide Vue Next** — Icons

## Project Structure

```
src/
├── App.vue                          # Root component (<router-view />)
├── main.ts                          # Entry point
├── style.css                        # Global styles
│
├── router/
│   └── index.ts                     # Router กลาง (รวม routes จากทุก module)
│
├── shared/                          # ของที่ใช้ร่วมกันข้าม module
│   ├── layouts/
│   │   └── MainLayout.vue           # Layout หลัก (sidebar + header)
│   ├── components/                  # Shared UI components
│   ├── composables/                 # Shared composables
│   ├── types/                       # Shared TypeScript types
│   └── utils/
│       └── axios.ts                 # Axios instance factory
│
└── modules/                         # Feature modules
    ├── table-management/            # Module: จัดการโต๊ะ
    │   ├── index.ts                 # Export routes + navItems
    │   ├── router.ts                # Routes ของ module
    │   ├── types/                   # Types เฉพาะ module
    │   ├── services/                # API services เฉพาะ module
    │   ├── views/                   # Page components
    │   └── components/              # Components เฉพาะ module
    ├── benefits/                    # Module: สวัสดิการ
    │   ├── index.ts
    │   ├── router.ts
    │   ├── types/
    │   ├── services/
    │   ├── views/
    │   ├── components/ui/           # Shared UI components ของ module
    │   └── utils/
    └── promotions/                  # Module: โปรโมชัน
        ├── index.ts
        ├── router.ts
        ├── types/
        ├── services/
        ├── views/
        ├── components/ui/
        └── composables/
```

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) (recommended) or Node.js >= 18

### Installation

```bash
bun install
```

### Environment Variables

Copy `.env.example` and create your `.env` file:

```bash
cp .env.example .env
```

Available variables:

| Variable | Description | Default |
|---|---|---|
| `VITE_TABLES_API` | Base URL ของ API สำหรับจัดการโต๊ะ, โซน, และ session — ใช้ใน module `table-management` | `http://localhost:3001/api` |
| `VITE_ORDER_API` | Base URL ของ API สำหรับจัดการออเดอร์และรายการสั่งอาหาร — ใช้ใน module `order-management` | `http://localhost:3002/api` |
| `VITE_CUSTOMER_FRONTEND_URL` | URL ของหน้าเว็บฝั่งลูกค้า — ใช้สำหรับสร้าง QR Code ที่ลิงก์ไปยังหน้าสั่งอาหารของโต๊ะนั้นๆ | `http://localhost:5174` |

> **หมายเหตุ:** Vite กำหนดให้ environment variable ที่จะใช้ในฝั่ง client ต้องขึ้นต้นด้วย `VITE_` เท่านั้น ตัวแปรที่ไม่มี prefix นี้จะไม่ถูก expose ให้ฝั่ง browser

### Development

```bash
bun run dev
```

App runs at `http://localhost:5176`

### Build

```bash
bun run build
```

### Preview Production Build

```bash
bun run preview
```

## Adding a New Module

1. Create a new folder under `src/modules/`:

```
src/modules/order-management/
├── index.ts          # Export routes + navItems
├── router.ts         # Routes array
├── types/
├── services/
├── views/
└── components/
```

2. Export `routes` and `navItems` from `index.ts`:

```ts
import { ShoppingCart } from 'lucide-vue-next'
import type { NavItem } from '@/shared/types'

export { routes } from './router'

export const navItems: NavItem[] = [
  { name: 'จัดการออเดอร์', path: '/orders', icon: ShoppingCart, roles: ['admin', 'super-admin'] },
]
```

3. Register the module in `src/router/index.ts`:

```ts
import * as orderManagement from '@/modules/order-management'

const modules = [tableManagement, orderManagement]
```

Sidebar menu will be updated automatically based on user role.

## Current Modules

| Module | Path Prefix | Description |
|---|---|---|
| `table-management` | `/tables` | จัดการโต๊ะ, โซน, เมนู, เปิด-ปิดเซสชัน |
| `benefits` | `/benefits` | สวัสดิการ, จัดการสาขา, ผู้ใช้, พนักงาน, Wallet |
| `promotions` | `/promotions` | โปรโมชัน, ประวัติการใช้งาน, รายงาน, POS Display, Panel |

## Roles

| Role | Description |
|---|---|
| `super-admin` | Full access to all modules |
| `admin` | Limited access based on navItems roles config |
