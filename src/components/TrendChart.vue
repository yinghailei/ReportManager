<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import type { ThresholdLine, TrendSeries } from '@/types'
import { formatMonthShort } from '@/utils/calc'
import { useAppStore } from '@/stores/app'
import EChart from './EChart.vue'

const props = withDefaults(
  defineProps<{
    months: string[]
    series: TrendSeries[]
    thresholds?: ThresholdLine[]
    height?: number
    /** 强制深色（大屏页使用），不传则跟随全局主题 */
    forceDark?: boolean
  }>(),
  { thresholds: () => [], height: 400, forceDark: undefined },
)

const appStore = useAppStore()

const isDarkMode = computed(() => props.forceDark ?? appStore.isDark)

const hasCount = computed(() => props.series.some((item) => item.unit === 'count'))
const hasPercent = computed(() => props.series.some((item) => item.unit === 'percent'))
const dualAxis = computed(() => hasCount.value && hasPercent.value)
/** 只有百分比指标时，主轴按百分比展示并自适应下限 */
const singlePercent = computed(() => !hasCount.value && hasPercent.value)

const axisColor = computed(() => (isDarkMode.value ? '#94a3b8' : '#6b7280'))
const splitLineColor = computed(() =>
  isDarkMode.value ? 'rgba(148,163,184,0.15)' : 'rgba(107,114,128,0.12)',
)
const legendColor = computed(() => (isDarkMode.value ? '#e2e8f0' : '#374151'))


const option = computed<EChartsOption>(() => {
  const thresholdMap = new Map<string, ThresholdLine[]>()
  for (const line of props.thresholds) {
    const list = thresholdMap.get(line.metricKey) ?? []
    list.push(line)
    thresholdMap.set(line.metricKey, list)
  }

  const chartSeries = props.series.map((item) => {
    const lines = thresholdMap.get(item.key) ?? []
    const yAxisIndex = dualAxis.value && item.unit === 'percent' ? 1 : 0
    return {
      name: item.name,
      type: 'line' as const,
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      showSymbol: props.months.length <= 12,
      connectNulls: true,
      yAxisIndex,
      data: item.values,
      itemStyle: { color: item.color },
      lineStyle: { width: 2, color: item.color },
      emphasis: { focus: 'series' as const },
      markLine:
        lines.length > 0
          ? {
              silent: true,
              symbol: 'none',
              data: lines.map((line) => ({
                yAxis: line.value,
                lineStyle: {
                  type: 'dashed' as const,
                  width: 1,
                  color: line.level === 'severe' ? '#ef4444' : '#f59e0b',
                },
                label: {
                  formatter: line.label,
                  position: 'insideEndTop' as const,
                  fontSize: 10,
                  color: line.level === 'severe' ? '#ef4444' : '#f59e0b',
                },
              })),
            }
          : undefined,
    }
  })

  return {
    grid: { left: 12, right: dualAxis.value ? 20 : 12, top: 48, bottom: props.months.length > 12 ? 58 : 30, containLabel: true },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross', crossStyle: { color: '#94a3b8' } },
      valueFormatter: (value) => (typeof value === 'number' ? String(value) : '-'),
    },
    legend: {
      type: 'scroll',
      top: 4,
      textStyle: { color: legendColor.value, fontSize: 12 },
      itemWidth: 14,
      itemHeight: 8,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: props.months.map(formatMonthShort),
      axisLine: { lineStyle: { color: splitLineColor.value } },
      axisLabel: { color: axisColor.value, fontSize: 11 },
      axisTick: { show: false },
    },
    yAxis: [
      {
        type: 'value',
        name: hasCount.value ? '数量（个）' : singlePercent.value ? '百分比（%）' : '',
        show: hasCount.value || singlePercent.value,
        ...(singlePercent.value
          ? {
              min: (value: { min: number; max: number }) => Math.max(0, Math.floor(value.min - 1)),
              max: 100,
            }
          : {}),
        nameTextStyle: { color: axisColor.value, fontSize: 11 },
        axisLabel: {
          color: axisColor.value,
          fontSize: 11,
          formatter: singlePercent.value ? '{value}%' : '{value}',
        },
        splitLine: { lineStyle: { color: splitLineColor.value, type: 'dashed' } },
      },
      {
        type: 'value',
        name: hasPercent.value && dualAxis.value ? '百分比（%）' : '',
        show: dualAxis.value,
        min: (value: { min: number; max: number }) => Math.max(0, Math.floor(value.min - 2)),
        max: 100,
        nameTextStyle: { color: axisColor.value, fontSize: 11 },
        axisLabel: { color: axisColor.value, fontSize: 11, formatter: '{value}%' },
        splitLine: { show: false },
      },
    ],
    dataZoom:
      props.months.length > 12
        ? [
            { type: 'inside', start: Math.max(0, 100 - (12 / props.months.length) * 100), end: 100 },
            { type: 'slider', height: 16, bottom: 8, borderColor: 'transparent', fillerColor: 'rgba(59,130,246,0.15)' },
          ]
        : [],
    series: chartSeries,
  }
})
</script>

<template>
  <EChart :option="option" :height="height" />
</template>
