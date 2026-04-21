<template>
  <router-view />
  <!-- Global dialogs — rendered once so any store.push/ask surfaces
       regardless of which view is active. -->
  <Toaster />
  <ConfirmDialog />
</template>

<script setup lang="ts">
import Toaster from '@/shared/components/Toaster.vue'
import ConfirmDialog from '@/shared/components/ConfirmDialog.vue'
</script>
