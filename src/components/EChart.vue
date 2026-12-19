<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import * as echarts from 'echarts'

const props = withDefaults(
  defineProps<{
    option: echarts.EChartsOption
    height?: number | string
  }>(),
  { height: 360 },
)

const container = ref<HTMLDivElement>()
const chart = shallowRef<echarts.ECharts>()
let observer: ResizeObserver | undefined

function handleResize(): void {
  chart.value?.resize()
}

function render(): void {
  if (!chart.value) return
  chart.value.setOption(props.option, true)
}

onMounted(() => {
  if (!container.value) return
  chart.value = echarts.init(container.value)
  render()
  window.addEventListener('resize', handleResize)
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(handleResize)
    observer.observe(container.value)
  }
})

watch(() => props.option, render, { deep: true })

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  observer?.disconnect()
  chart.value?.dispose()
  chart.value = undefined
})

defineExpose({ resize: handleResize })
</script>

<template>
  <div
    ref="container"
    class="echart"
    :style="{ height: typeof height === 'number' ? `${height}px` : height }"
  />
</template>

<style scoped>
.echart {
  width: 100%;
}
</style>
