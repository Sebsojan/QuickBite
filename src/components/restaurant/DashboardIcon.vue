<script setup lang="ts">
defineProps<{ name: string; size?: number }>()
const paths: Record<string, string> = {
  chef:'M6 13a4 4 0 1 1 0-8 6 6 0 0 1 12 0 4 4 0 1 1 0 8v7H6z M6 17h12',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  bag:'M4 7h16l1 14H3z M8 9V6a4 4 0 0 1 8 0v3',
  menu:'M4 3v7a3 3 0 0 0 6 0V3 M7 3v19 M16 22V3c4 2 5 6 5 10h-5',
  chart:'M3 3v18h18 M7 16v-4 M12 16V8 M17 16V4',
  star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z',
  settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z',
  collapse:'m11 17-5-5 5-5 m7 10-5-5 5-5',
  expand:'m6 7 5 5-5 5 m7-10 5 5-5 5',
  down:'m6 9 6 6 6-6',
  clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2',
  bell:'M18 8a6 6 0 0 0-12 0c0 8-3 8-3 10h18c0-2-3-2-3-10 M10 21h4',
  arrow:'M4 12h15m-6-6 6 6-6 6',
  pot:'M4 10h16v10H4z M2 10h20 M8 7c-3-3 3-3 0-6 M14 7c-3-3 3-3 0-6',
  ready:'M3 17h18 M5 14a7 7 0 0 1 14 0z M12 5V3 M2 20h20',
  check:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M7 12l3 3 7-7',
  user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2c0-7 16-7 16 0v2',
  logout:'M10 3H4v18h6 M10 12h11m-5-5 5 5-5 5',
  close:'m6 6 12 12 M18 6 6 18',
  right:'m9 6 6 6-6 6',
}
</script>
<template><svg :width="size ?? 20" :height="size ?? 20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="paths[name] || paths.grid"/></svg></template>
