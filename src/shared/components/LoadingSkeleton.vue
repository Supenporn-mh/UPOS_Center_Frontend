<template>
  <div
    v-for="n in (props.count ?? 1)"
    :key="n"
    class="animate-pulse bg-slate-200/70 rounded-xl"
    :class="heightClass"
    :style="props.width ? { width: props.width } : undefined"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'

/**
 * Single-purpose pulse-animated placeholder. Stack via `count` to render
 * a column of skeleton rows; override `height` for different row sizes or
 * `width` for a percentage/px width.
 *
 * Parents control layout — wrap in a flex/grid container as needed. Each
 * skeleton gets `mt-2` applied automatically when count > 1 via gap in
 * the parent (consumer's responsibility).
 */
const props = defineProps<{
  /** How many rows to render. Defaults to 1. */
  count?: number
  /** Tailwind height class — defaults to `h-4` for text-line height. */
  height?: string
  /** Optional inline width (e.g. `60%` or `200px`). Defaults to full width. */
  width?: string
}>()

const heightClass = computed(() => props.height ?? 'h-4')
</script>
