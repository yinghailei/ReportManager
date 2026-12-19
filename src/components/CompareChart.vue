<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import type { CompareSeries } from '@/types'
import { useAppStore } from '@/stores/app'
import EChart from './EChart.vue'

const props = withDefaults(
  defineProps<{
    categories: string[]
    series: CompareSeries[]
    /** 是否显示数据标签 */
    showLabel?: boolean
    height?: number
    /** 强制深色（大屏页使用） */
    forceDark?: boolean
  }>(),
  { showLabel: true, height: 380, forceDark: undefined },
)

const appStore = useAppStore()

const isDarkMode = computed(() => props.forceDark ?? appStore.isDark)
const axisColor = computed(() => (isDarkMode.value ? '#94a3b8' : '#6b7280'))
const splitLineColor = computed(() =>
  isDarkMode.value ? 'rgba(148,163,184,0.15)' : 'rgba(107,114,128,0.12)',
)
const legendColor = computed(() => (isDarkMode.value ? '#e2e8f0' : '#374151'))


const hasCount = computed(() => props.series.some((item) => item.unit === 'count'))
const hasPercent = computed(() => props.series.some((item) => item.unit === 'percent'))
const dualAxis = computed(() => hasCount.value && hasPercent.value)

const option = computed<EChartsOption>(() => ({
  grid: { left: 12, right: 12, top: 48, bottom: 12, containLabel: true },
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: {
    type: 'scroll',
    top: 4,
    textStyle: { color: legendColor.value, fontSize: 12 },
    itemWidth: 14,
    itemHeight: 8,
  },
  xAxis: {
    type: 'category',
    data: props.categories,
    axisLabel: { color: axisColor.value, fontSize: 11, interval: 0, rotate: props.categories.length > 8 ? 20 : 0 },
    axisTick: { show: false },
    axisLine: { lineStyle: { color: splitLineColor.value } },
  },
  yAxis: [
    {
      type: 'value',
      name: hasCount.value ? '数量（个）' : hasPercent.value ? '百分比（%）' : '',
      nameTextStyle: { color: axisColor.value, fontSize: 11 },
      axisLabel: {
        color: axisColor.value,
        fontSize: 11,
        formatter: hasCount.value ? '{value}' : '{value}%',
      },
      splitLine: { lineStyle: { color: splitLineColor.value, type: 'dashed' } },
    },
    {
      type: 'value',
      name: hasPercent.value && dualAxis.value ? '百分比（%）' : '',
      show: dualAxis.value,
      min: 0,
      max: 100,
      nameTextStyle: { color: axisColor.value, fontSize: 11 },
      axisLabel: { color: axisColor.value, fontSize: 11, formatter: '{value}%' },
      splitLine: { show: false },
    },
  ],
  series: props.series.map((item) => ({
    name: item.name,
    type: 'bar' as const,
    barMaxWidth: 42,
    yAxisIndex: dualAxis.value && item.unit === 'percent' ? 1 : 0,
    data: item.values,
    itemStyle: { color: item.color, borderRadius: [3, 3, 0, 0] },
    label: props.showLabel
      ? {
          show: true,
          position: 'top' as const,
          fontSize: 10,
          color: axisColor.value,
          formatter: item.unit === 'percent' ? '{c}%' : '{c}',
        }
      : { show: false },
  })),
}))
</script>

<template>
  <EChart :option="option" :height="height" />
</template>
