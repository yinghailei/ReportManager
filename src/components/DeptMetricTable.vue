<script setup lang="ts">
import { computed } from 'vue'
import type { AlertLevel, MetricDef, ReportRow } from '@/types'
import { useDataStore } from '@/stores/data'
import { useThresholdStore } from '@/stores/thresholds'
import { calcChange, formatValue } from '@/utils/calc'

const props = withDefaults(
  defineProps<{
    month: string
    deptIds: string[]
    metrics: MetricDef[]
    showMoM?: boolean
    showYoY?: boolean
    maxHeight?: string
  }>(),
  { showMoM: true, showYoY: false, maxHeight: '560px' },
)

const dataStore = useDataStore()
const thresholdStore = useThresholdStore()

const tableRows = computed<ReportRow[]>(() =>
  props.deptIds.map((deptId) => {
    const dept = dataStore.departments.find((item) => item.id === deptId)
    const values = dataStore.getValues(deptId, props.month)
    const alerts: Record<string, AlertLevel> = {}
    for (const metric of props.metrics) {
      const value = values[metric.key]
      alerts[metric.key] = value === undefined ? 'normal' : thresholdStore.levelOf(metric.key, value)
    }
    return { deptId, deptName: dept?.name ?? deptId, values, alerts }
  }),
)

/** 告警说明（悬停单元格时提示命中规则） */
function alertText(row: ReportRow, metric: MetricDef): string {
  const level = row.alerts[metric.key]
  const value = row.values[metric.key]
  if (level === 'normal' || value === undefined) return ''
  const result = thresholdStore.evaluate(metric.key, value)
  return `${result.level === 'severe' ? '严重' : '轻微'}：命中 ${result.text}`
}

function cellClassName(data: any): string {
  const row = data.row as ReportRow
  const column = data.column as { property?: string }
  const key = column.property
  if (!key) return ''
  const level = row.alerts[key]
  if (level === 'severe') return 'rm-alert-severe rm-alert-severe-cell'
  if (level === 'minor') return 'rm-alert-minor rm-alert-minor-cell'
  return ''
}

function prevBy(row: ReportRow, metric: MetricDef, kind: 'mom' | 'yoy'): number | undefined {
  return kind === 'mom'
    ? dataStore.getPrevValue(row.deptId, props.month, metric.key)
    : dataStore.getYoYValue(row.deptId, props.month, metric.key)
}

function changeText(row: ReportRow, metric: MetricDef, kind: 'mom' | 'yoy'): string {
  if (kind === 'mom' && !props.showMoM) return ''
  if (kind === 'yoy' && !props.showYoY) return ''
  const result = calcChange(row.values[metric.key], prevBy(row, metric, kind), metric)
  return result ? result.text : ''
}

function changeTrend(row: ReportRow, metric: MetricDef, kind: 'mom' | 'yoy'): string {
  const result = calcChange(row.values[metric.key], prevBy(row, metric, kind), metric)
  return result ? result.trend : 'flat'
}

const summary = computed(() => {
  let minor = 0
  let severe = 0
  for (const row of tableRows.value) {
    for (const metric of props.metrics) {
      const level = row.alerts[metric.key]
      if (level === 'minor') minor += 1
      if (level === 'severe') severe += 1
    }
  }
  return { minor, severe }
})

defineExpose({ tableRows, summary })
</script>

<template>
  <div class="metric-table">
    <div class="table-summary">
      <span class="summary-item">
        共 {{ tableRows.length }} 个部门 · {{ metrics.length }} 项指标
      </span>
      <el-tag v-if="summary.severe > 0" type="danger" effect="dark" size="small" round>
        严重 {{ summary.severe }}
      </el-tag>
      <el-tag v-if="summary.minor > 0" type="warning" effect="dark" size="small" round>
        轻微 {{ summary.minor }}
      </el-tag>
      <el-tag v-if="summary.minor === 0 && summary.severe === 0" type="success" size="small" round>
        全部正常
      </el-tag>
    </div>

    <el-table
      :data="tableRows"
      border
      stripe
      size="small"
      :max-height="maxHeight"
      :cell-class-name="cellClassName"
      style="width: 100%"
    >
      <el-table-column prop="deptName" label="部门" width="130" fixed />
      <el-table-column
        v-for="metric in metrics"
        :key="metric.key"
        :prop="metric.key"
        min-width="132"
        align="right"
      >
        <template #header>
          <div class="th-cell">
            <span class="th-name">{{ metric.name }}</span>
            <span class="th-unit">{{ metric.unit === 'percent' ? '%' : '个' }}</span>
          </div>
        </template>
        <template #default="{ row }">
          <el-tooltip
            :content="alertText(row, metric)"
            placement="top"
            :disabled="!alertText(row, metric)"
          >
            <div class="cell-body">
              <span class="cell-value">{{ formatValue(row.values[metric.key], metric) }}</span>
              <span
                v-if="showMoM && changeText(row, metric, 'mom')"
                class="cell-change"
                :class="changeTrend(row, metric, 'mom')"
              >
                环比 {{ changeText(row, metric, 'mom') }}
              </span>
              <span
                v-if="showYoY && changeText(row, metric, 'yoy')"
                class="cell-change"
                :class="changeTrend(row, metric, 'yoy')"
              >
                同比 {{ changeText(row, metric, 'yoy') }}
              </span>
            </div>
          </el-tooltip>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<style scoped>
.table-summary {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.summary-item {
  font-size: 12px;
  color: var(--rm-text-secondary);
  margin-right: auto;
}

.th-cell {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
}

.th-name {
  white-space: normal;
  line-height: 1.2;
  font-size: 12px;
}

.th-unit {
  font-size: 10px;
  opacity: 0.65;
}

.cell-body {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.25;
}

.cell-value {
  font-variant-numeric: tabular-nums;
}

.cell-change {
  font-size: 10px;
  opacity: 0.85;
  font-weight: 400;
}

.cell-change.up {
  color: #ef4444;
}

.cell-change.down {
  color: #10b981;
}

.cell-change.flat {
  color: var(--rm-text-secondary);
}

.cell-change.up,
.cell-change.down {
  color: inherit;
  opacity: 0.8;
}
</style>
