<template>
  <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider" :class="classes">
    <span class="w-1.5 h-1.5 rounded-full mr-1.5" :class="dotClass" />
    {{ label }}
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from '@/shared/composables/useI18n'

/**
 * Small status pill used in list tables. Maps the common status enums
 * emitted by center-service to a consistent green/gray/red/yellow style,
 * with labels sourced from the i18n dictionary (`status.*` keys).
 */
const props = defineProps<{
  status: string
}>()

const { t } = useI18n()

interface StyleSpec { classes: string; dot: string; key: string }

const STYLE_BY_STATUS: Record<string, StyleSpec> = {
  active:    { classes: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500', key: 'status.active' },
  inactive:  { classes: 'bg-slate-100 text-slate-500',    dot: 'bg-slate-400',   key: 'status.inactive' },
  pending:   { classes: 'bg-amber-50 text-amber-700',     dot: 'bg-amber-500',   key: 'status.pending' },
  suspended: { classes: 'bg-red-50 text-red-700',         dot: 'bg-red-500',     key: 'status.suspended' },
  lost:      { classes: 'bg-red-50 text-red-700',         dot: 'bg-red-500',     key: 'status.lost' },
  replaced:  { classes: 'bg-amber-50 text-amber-700',     dot: 'bg-amber-500',   key: 'status.replaced' },
}

const style = computed<StyleSpec>(() =>
  STYLE_BY_STATUS[props.status] ?? { classes: 'bg-slate-100 text-slate-500', dot: 'bg-slate-400', key: '' },
)
const classes = computed(() => style.value.classes)
const dotClass = computed(() => style.value.dot)
const label = computed(() => style.value.key ? t(style.value.key) : props.status)
</script>
