import type { Component } from 'vue'

/**
 * Sidebar nav entry.
 *
 * Prefer `nameKey` (resolved through `useI18n().t()` at render time) so
 * labels retranslate on locale switch. `name` remains as a static fallback
 * for legacy entries or quick-and-dirty prototyping.
 */
export interface NavItem {
  name?: string
  /** i18n dictionary key — takes priority over `name` when both present. */
  nameKey?: string
  path: string
  icon: Component
  roles: string[]
}

export interface NavGroup {
  label?: string
  /** i18n dictionary key for the group label — takes priority over `label`. */
  labelKey?: string
  items: NavItem[]
}
