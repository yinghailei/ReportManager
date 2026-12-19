<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import type { AlertLevel, MetricDef, TrendSeries } from '@/types'
import { METRIC_MAP } from '@/constants/metrics'
import { calcChange, formatValue, formatMonthShort, formatMonthLabel } from '@/utils/calc'
import EChart from './EChart.vue'
import AlertBadge from './AlertBadge.vue'

const props = defineProps<{
  months: string[]
  series: TrendSeries[]
  /** 最新月份的告警级别 */
  alertLevels: Record<string, AlertLevel>
}>()


function metricOf(key: string): MetricDef | undefined {
  return METRIC_MAP[key]
}

function latestValue(item: TrendSeries): number | undefined {
  for (let i = item.values.length - 1; i >= 0; i -= 1) {
    const value = item.values[i]
    if (value !== null && value !== undefined) return value
  }
  return undefined
}

function prevValue(item: TrendSeries): number | undefined {
  let found = 0
  for (let i = item.values.length - 1; i >= 0; i -= 1) {
    const value = item.values[i]
    if (value !== null && value !== undefined) {
      found += 1
      if (found === 2) return value
    }
  }
  return undefined
}

function buildOption(item: TrendSeries): EChartsOption {
  return {
    grid: { left: 2, right: 2, top: 6, bottom: 2 },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: props.months.map(formatMonthShort),
      show: false,
    },
    yAxis: { type: 'value', show: false, scale: true },
    tooltip: {
      trigger: 'axis',
      appendToBody: true,
      formatter: (params: unknown) => {
        const list = params as Array<{ axisValue: string; data: number | null; dataIndex: number }>
        if (!Array.isArray(list) || list.length === 0) return ''
        const point = list[0]
        const month = props.months[point.dataIndex]
        const metric = metricOf(item.key)
        return `${formatMonthLabel(month)}<br/>${item.name}：${formatValue(point.data, metric)}`
      },
    },
    series: [
      {
        type: 'line',
        data: item.values,
        smooth: true,
        symbol: 'none',
        lineStyle: { color: item.color, width: 1.6 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: `${item.color}55` },
              { offset: 1, color: `${item.color}05` },
            ],
          },
        },
      },
    ],
  }
}

const cards = computed(() =>
  props.series.map((item) => {
    const metric = metricOf(item.key)
    const current = latestValue(item)
    const previous = prevValue(item)
    return {
      series: item,
      metric,
      valueText: formatValue(current, metric),
      change: calcChange(current, previous, metric),
      level: props.alertLevels[item.key] ?? 'normal',
      option: buildOption(item),
    }
  }),
)
</script>

<template>
  <div class="small-multiples">
    <div
      v-for="card in cards"
      :key="card.series.key"
      class="sm-card rm-card"
      :class="card.level === 'severe' ? 'is-severe' : card.level === 'minor' ? 'is-minor' : ''"
    >
      <div class="sm-head">
        <span class="sm-name" :title="card.metric?.name">{{ card.metric?.name ?? card.series.key }}</span>
        <AlertBadge v-if="card.level !== 'normal'" :level="card.level" :show-normal="false" />
      </div>
      <div class="sm-value">
        {{ card.valueText }}
        <span v-if="card.change" class="sm-change" :class="card.change.trend">
          {{ card.change.text }}
        </span>
      </div>
      <EChart :option="card.option" :height="72" />
    </div>
  </div>
</template>

<style scoped>
.small-multiples {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 12px;
}

.sm-card {
  padding: 10px 12px 4px;
  border-left: 3px solid transparent;
}

.sm-card.is-minor {
  border-left-color: var(--rm-alert-minor-border);
}

.sm-card.is-severe {
  border-left-color: var(--rm-alert-severe-border);
}

.sm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.sm-name {
  font-size: 12.5px;
  color: var(--rm-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sm-value {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-top: 4px;
  font-size: 19px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.sm-change {
  font-size: 12px;
  font-weight: 600;
}

.sm-change.up {
  color: #ef4444;
}

.sm-change.down {
  color: #10b981;
}

.sm-change.flat {
  color: var(--rm-text-secondary);
}
</style>
