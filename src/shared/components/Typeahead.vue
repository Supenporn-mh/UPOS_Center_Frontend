<template>
  <div class="relative" ref="wrapper">
    <input
      :value="displayValue"
      @input="onInput"
      @focus="open = true"
      @keydown="onKeydown"
      :placeholder="placeholder"
      :disabled="disabled"
      type="text"
      autocomplete="off"
      class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white disabled:opacity-60 transition"
    />

    <Transition name="fade">
      <ul
        v-if="open && (visibleOptions.length || loading || emptyHint)"
        class="absolute z-30 w-full mt-1 max-h-64 overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-lg"
      >
        <li v-if="loading" class="px-4 py-2.5 text-sm text-slate-400">
          กำลังค้นหา...
        </li>
        <li
          v-for="(opt, idx) in visibleOptions"
          :key="opt.value"
          @mousedown.prevent="select(opt)"
          @mouseenter="active = idx"
          class="px-4 py-2.5 text-sm cursor-pointer transition"
          :class="idx === active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'"
        >
          <div class="font-bold">{{ opt.label }}</div>
          <div v-if="opt.hint" class="text-xs text-slate-400 mt-0.5">{{ opt.hint }}</div>
        </li>
        <li v-if="!loading && !visibleOptions.length && emptyHint" class="px-4 py-2.5 text-sm text-slate-400 italic">
          {{ emptyHint }}
        </li>
      </ul>
    </Transition>
  </div>
</template>

<script setup lang="ts" generic="T">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

/**
 * Searchable dropdown with two modes:
 *
 * - **Sync** (default): pass `options` upfront; component filters client-side.
 *   Best when the option set fits in memory (<~500 rows).
 *
 * - **Async**: pass an `asyncSearch` function; component debounces keystrokes
 *   (250ms) and calls it. Best for open-ended lookups (members, products).
 *
 * `modelValue` is the currently-selected option's `value`. Emits
 * `update:modelValue` when the user picks an option (or clears the input).
 *
 * Keyboard: ArrowUp/Down move active row, Enter selects, Escape closes.
 * Click-outside dismisses without selecting.
 */
export interface TypeaheadOption {
  value: string
  label: string
  /** Optional small-font subtitle shown under the label */
  hint?: string
  /** Original row data if consumers want to `@select` the whole object */
  raw?: T
}

const props = withDefaults(
  defineProps<{
    modelValue: string
    options?: TypeaheadOption[]
    asyncSearch?: (query: string) => Promise<TypeaheadOption[]>
    placeholder?: string
    disabled?: boolean
    /** Shown in the dropdown when no matches — e.g. "ไม่พบสมาชิก" */
    emptyHint?: string
    /** Debounce ms for async mode. Defaults to 250. */
    debounce?: number
  }>(),
  {
    options: () => [],
    placeholder: '',
    disabled: false,
    emptyHint: 'ไม่พบผลลัพธ์',
    debounce: 250,
  },
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
  (e: 'select', option: TypeaheadOption): void
}>()

const wrapper = ref<HTMLDivElement | null>(null)
const open = ref(false)
const active = ref(0)

/** The text currently typed (may differ from selected label mid-edit). */
const query = ref('')

/** Async mode only: last fetched option set. */
const asyncOptions = ref<TypeaheadOption[]>([])
const loading = ref(false)
let debounceTimer: ReturnType<typeof setTimeout> | null = null

/**
 * What the <input> shows. When closed, render the *selected* label (not the
 * last query) so the field reads like a completed pick. When open + typing,
 * render `query` so keystrokes are visible.
 */
const displayValue = computed(() => {
  if (open.value) return query.value
  const selected = allOptions.value.find((o) => o.value === props.modelValue)
  return selected?.label ?? ''
})

/** All options we know about — union of sync options + async cache. */
const allOptions = computed<TypeaheadOption[]>(() =>
  props.asyncSearch ? asyncOptions.value : props.options,
)

const visibleOptions = computed<TypeaheadOption[]>(() => {
  // Async mode: backend already narrowed; just show what it returned
  if (props.asyncSearch) return asyncOptions.value
  // Sync mode: filter by case-insensitive substring on label + hint
  const q = query.value.trim().toLowerCase()
  if (!q) return props.options
  return props.options.filter((o) =>
    `${o.label} ${o.hint ?? ''}`.toLowerCase().includes(q),
  )
})

watch(visibleOptions, () => {
  // Keep active row in-bounds when the list shrinks
  if (active.value >= visibleOptions.value.length) active.value = 0
})

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  query.value = value
  open.value = true
  active.value = 0

  if (props.asyncSearch) {
    // Debounce async queries so we don't flood the backend on every keystroke
    if (debounceTimer) clearTimeout(debounceTimer)
    if (!value.trim()) {
      asyncOptions.value = []
      return
    }
    loading.value = true
    debounceTimer = setTimeout(async () => {
      try {
        asyncOptions.value = await props.asyncSearch!(value.trim())
      } finally {
        loading.value = false
      }
    }, props.debounce)
  }

  // Typing clears the selection until user commits with Enter/click —
  // prevents a stale selected-id from lingering when label no longer matches.
  if (props.modelValue) emit('update:modelValue', '')
}

function select(opt: TypeaheadOption) {
  emit('update:modelValue', opt.value)
  emit('select', opt)
  query.value = opt.label
  open.value = false
}

function onKeydown(e: KeyboardEvent) {
  if (!open.value && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    open.value = true
    return
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    active.value = Math.min(active.value + 1, visibleOptions.value.length - 1)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    active.value = Math.max(active.value - 1, 0)
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const opt = visibleOptions.value[active.value]
    if (opt) select(opt)
  } else if (e.key === 'Escape') {
    open.value = false
  }
}

function onClickOutside(e: MouseEvent) {
  if (!wrapper.value) return
  if (!wrapper.value.contains(e.target as Node)) open.value = false
}

onMounted(() => {
  document.addEventListener('mousedown', onClickOutside)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', onClickOutside)
  if (debounceTimer) clearTimeout(debounceTimer)
})
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
