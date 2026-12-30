<script setup lang="ts">
import RiderApprovalQueue from '../rider/RiderApprovalQueue.vue'
defineProps<{ focusId?: string }>()
</script>
<template><RiderApprovalQueue :focus-id="focusId" /></template>
