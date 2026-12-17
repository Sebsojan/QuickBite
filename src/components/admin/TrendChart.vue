<script setup lang="ts">
import { computed, ref } from 'vue'
const props = defineProps<{ values: { date: Date; count: number }[] }>()
const hover = ref<number>()
const points = computed(() =>
  props.values.map((d, i) => ({
    x: (i * 600) / (props.values.length - 1),
    y: 180 - d.count * 0.6,
    ...d,
  })),
)
const path = computed(() => points.value.map((p) => p.x + ',' + p.y).join(' '))
const ticks = computed(() =>
  Array.from(
    { length: 7 },
    (_, i) => points.value[Math.round((i * (points.value.length - 1)) / 6)]!,
  ),
)
</script>
<template>
  <div class="plot">
    <div
      v-for="v in [0, 50, 100, 150, 200, 250, 300]"
      :key="v"
      class="grid"
      :style="{ bottom: v / 3 + '%' }"
    >
      <span>{{ v }}</span>
    </div>
    <svg
      viewBox="0 0 600 180"
      preserveAspectRatio="none"
      role="img"
      :aria-label="'Daily orders: ' + values.map((v) => v.count).join(', ')"
    >
      <defs>
        <linearGradient id="adminFill" x2="0" y2="1">
          <stop stop-color="#ea1242" stop-opacity=".78" />
          <stop offset="100%" stop-color="#c90030" stop-opacity=".08" />
        </linearGradient>
      </defs>
      <polygon :points="'0,180 ' + path + ' 600,180'" fill="url(#adminFill)" />
      <polyline
        :points="path"
        fill="none"
        stroke="#ff214f"
        stroke-width="3"
        vector-effect="non-scaling-stroke"
      />
    </svg>
    <div
      v-for="p in ticks"
      :key="p.x"
      class="tick"
      :style="{ left: p.x / 6 + '%' }"
    >
      {{
        p.date.toLocaleDateString(
          'en-IN',
          values.length === 7
            ? { weekday: 'short' }
            : { day: 'numeric', month: 'short' },
        )
      }}
    </div>
    <div
      v-for="(p, i) in points"
      :key="i"
      class="hit"
      :style="{ left: p.x / 6 + '%', width: 100 / (values.length - 1) + '%' }"
      @pointerenter="hover = i"
      @pointerleave="hover = undefined"
    >
      <span
        v-if="values.length === 7 || hover === i"
        :style="{ top: p.y / 1.8 + '%' }"
        ><b>{{ p.count }}</b></span
      >
    </div>
  </div>
</template>
<style scoped>
.plot {
  height: clamp(150px, 20vh, 226px);
  margin: 42px 22px 36px 39px;
  position: relative;
  font-size: 12px;
  color: #c3c3cb;
}
svg,
.hit {
  position: absolute;
  height: 100%;
  top: 0;
}
svg {
  width: 100%;
  overflow: visible;
}
.grid {
  position: absolute;
  width: 100%;
  border-top: 1px solid #37373f;
}
.grid span {
  position: absolute;
  right: calc(100% + 10px);
  transform: translateY(-50%);
}
.tick,
.hit {
  position: absolute;
  transform: translateX(-50%);
}
.tick {
  top: calc(100% + 12px);
  white-space: nowrap;
}
.hit span {
  position: absolute;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 8px;
  height: 8px;
  background: white;
  border: 2px solid #fa1949;
  border-radius: 50%;
}
b {
  position: absolute;
  bottom: 9px;
  left: 50%;
  transform: translateX(-50%);
  color: white;
}
@media (max-width: 520px) {
  .plot {
    font-size: 10px;
    margin-inline: 28px 14px;
  }
  .tick:nth-of-type(odd) {
    display: none;
  }
}
</style>
