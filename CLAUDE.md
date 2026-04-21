# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## MUST READ ก่อนเริ่มงานทุกครั้ง

- @../apocaly/now.md
- @../apocaly/frontend/center-frontend.md
- @../apocaly/contracts/gateway-public-api.md
- @../apocaly/standards/error-response.md
- @../apocaly/standards/auth-header.md
- @../apocaly/standards/naming-convention.md

## Commands

```bash
bun install        # install deps
bun run dev        # vite dev server (http://localhost:5173)
bun run build      # type-check + vite build → dist/
bun run preview    # preview production build
```

No test runner is configured yet.

## ⚠️ Hard rules

1. **Gateway only** — every API call must use `src/shared/utils/http.ts`. Do NOT create per-module axios instances. Any URL pointing to port 9200/9201/9202/9203 is a bug.
2. **Errors via ApiError** — never read `err.response.data` directly. The http interceptor already wraps everything into `ApiError { code, message, status, traceId, details }`. Use `useApiError().toUserMessage(err)` in views.
3. **Auth header** — JWT is attached by the request interceptor automatically. Never pass token in URL/query params.
4. **New endpoint** → add to `../apocaly/contracts/gateway-public-api.md` first, then implement FE.
5. **i18n** — all user-visible Thai strings must go through `t()` from `useI18n()`. Do NOT inline Thai strings in templates.

## Architecture

### Module pattern

Each feature module lives in `src/modules/{name}/` and exports exactly:
- `routes` — `RouteRecordRaw[]` (from `router.ts`)
- `navGroup` — `NavGroup` (from `index.ts`)

Modules are registered once in `src/router/index.ts` — the order in `modules[]` controls sidebar order. Adding a new module = add entry to that array.

### CRUD admin view pattern

All center + benefits-admin views follow the same pattern using shared components from `src/modules/center/components/`:
- `DataTable.vue` — paginated list with search + column config + edit/delete actions
- `FormDrawer.vue` — slide-in panel for create/edit forms
- `FormField.vue` — labeled input wrapper (text / select / textarea / custom slot)
- `StatusBadge.vue` — colored pill for `active/inactive/pending/…` status values
- `Typeahead.vue` (in `src/shared/components/`) — dual sync/async searchable dropdown

When adding a new admin view, import these from `@/modules/center/components` or `@/shared/components` rather than building from scratch.

### HTTP helpers

`src/shared/utils/http.ts` exports:
- `get<T>`, `post<T>`, `put<T>`, `del<T>` — unwrap `{ data: T }` envelope automatically
- `list<T>` — returns full `{ data, total, page, limit }` for paginated endpoints
- `http` — raw AxiosInstance for cases that need full response inspection

### i18n

`src/shared/composables/useI18n.ts` is a custom dependency-free implementation (not vue-i18n). API mirrors vue-i18n so migration is mostly an import swap later.

```ts
const { t, locale, setLocale } = useI18n()
t('common.save')          // → "บันทึก" | "Save"
t('entity.upos.create')   // per entity/section keys
```

Locale persists to `localStorage.locale`. Dictionary is seeded in `useI18n.ts`; modules can extend it via `extend(locale, entries)` at init time.

### State / auth

`src/stores/authStore.ts` — token + user hydration. State is stored in localStorage as `token`, `user`, `upos`. On cold start, `hydrateFromToken()` decodes JWT payload (no signature verify — server-side only) to rebuild user context if the blob is missing.

`src/shared/composables/usePlatformRole.ts` — returns `ComputedRef<boolean>` true for SUP/SYS roles. Use this to conditionally show/hide UPOS filter dropdowns and platform-only UI.

### Role constants

Use `ROLE` from `src/shared/constants.ts` rather than raw strings:
```ts
import { ROLE } from '@/shared/constants'
// ROLE.ADMIN = 'ADM', ROLE.SUPER_ADMIN = 'SUP', ROLE.ADMIN_BRANCH = 'ADB', etc.
```

Route `meta.roles` and `NavItem.roles` are arrays of these string values.

### Toast + confirm

- `useToastStore()` from `src/stores/toastStore.ts` — `push(level, message)` with levels `success/error/warning/info`
- `useConfirm()` from `src/stores/confirmStore.ts` — `await confirm({ title, message, variant })` returns `Promise<boolean>`. Use `variant: 'danger'` for deletes, `variant: 'warning'` for reversible destructive actions.
- `useApiError().showError(err)` — pushes an ApiError to the toast queue with traceId as detail

Never use browser `alert()` or `confirm()`.

### Socket.IO

`src/shared/utils/socket.ts` exports a `getSocket()` singleton. JWT attached via `auth` factory on connect. Tear down with `disconnectSocket()` on logout (handled automatically by `authStore.clearAuth()`). Used in `KitchenView` and `OrderView` — subscribe to events in `onMounted`, unsubscribe in `onUnmounted`.

`VITE_SOCKET_URL` intentionally bypasses the gateway (WebSocket upgrades aren't proxied) — this is an approved rule-1 exception.

## Environment (dev)

| Key | Default |
|---|---|
| `VITE_GATEWAY_URL` | `http://localhost:9100/api/v1` |
| `VITE_SOCKET_URL` | `http://localhost:9204` |
| `VITE_CUSTOMER_FRONTEND_URL` | `http://localhost:5174` |

## Workflow

1. **อ่าน `now.md`** ก่อนเริ่ม
2. **New endpoint needed** → add contract first, then implement
3. **API shape change** → แจ้ง + หยุดรอ — ไม่แก้ backend เอง
4. **After completion** → update `now.md`; add to `todo/done` for large phases
