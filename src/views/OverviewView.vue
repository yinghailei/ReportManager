<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { DIMENSIONS, METRICS, getMetricsByDimension } from '@/constants/metrics'
import { useDataStore } from '@/stores/data'
import { useThresholdStore } from '@/stores/thresholds'
import { formatMonthLabel, prevMonth } from '@/utils/calc'
import { formatScanCount, formatScanTooltip, scanMetricAlerts } from '@/utils/aggregateAlerts'
import type { AlertLevel } from '@/types'
import type { MetricAlertScan } from '@/utils/aggregateAlerts'
import MetricCard from '@/components/MetricCard.vue'
import AlertBadge from '@/components/AlertBadge.vue'

const dataStore = useDataStore()
const thresholdStore = useThresholdStore()

const selectedMonth = ref(dataStore.latestMonth)
const selectedDept = ref<string>('all')

// 刷新后自动跟随最新月份
watch(
  () => dataStore.latestMonth,
  (month) => {
    selectedMonth.value = month
  },
)

const values = computed(() =>
  selectedDept.value === 'all'
    ? dataStore.aggregateMonth(selectedMonth.value)
    : dataStore.getValues(selectedDept.value, selectedMonth.value),
)

const prevValues = computed(() => {
  const month = prevMonth(selectedMonth.value)
  if (!dataStore.months.includes(month)) return {}
  return selectedDept.value === 'all'
    ? dataStore.aggregateMonth(month)
    : dataStore.getValues(selectedDept.value, month)
})

/** 是否「全部部门」汇总视图 */
const isAll = computed(() => selectedDept.value === 'all')

/** 汇总视图下：逐部门扫描各指标的告警情况 */
const alertScans = computed<Record<string, MetricAlertScan>>(() => {
  if (!isAll.value) return {}
  const map: Record<string, MetricAlertScan> = {}
  for (const metric of METRICS) {
    map[metric.key] = scanMetricAlerts(
      metric.key,
      dataStore.departments,
      (deptId) => dataStore.getValue(deptId, selectedMonth.value, metric.key),
      thresholdStore.configs,
    )
  }
  return map
})

/** 卡片告警级别：汇总视图按部门统计，单部门视图直接判定 */
function cardAlertLevel(metricKey: string): AlertLevel {
  if (isAll.value) return alertScans.value[metricKey]?.level ?? 'normal'
  const value = values.value[metricKey]
  return value === undefined ? 'normal' : thresholdStore.levelOf(metricKey, value)
}

/** 卡片告警计数，如 3/8（仅汇总视图） */
function cardAlertMeta(metricKey: string): string {
  if (!isAll.value) return ''
  const scan = alertScans.value[metricKey]
  return scan ? formatScanCount(scan) : ''
}

/** 卡片告警悬停提示 */
function cardAlertTooltip(metricKey: string): string {
  if (isAll.value) {
    const scan = alertScans.value[metricKey]
    if (!scan || scan.deptCount === 0) return ''
    return `命中 ${scan.deptCount}/${scan.totalDepts} 个部门｜${formatScanTooltip(scan)}`
  }
  const value = values.value[metricKey]
  if (value === undefined) return ''
  const result = thresholdStore.evaluate(metricKey, value)
  return result.level === 'normal' ? '' : result.text
}
const alertList = computed(() => {
  type Row = {
    key: string
    name: string
    value: number
    level: 'minor' | 'severe'
    text: string
    countLabel: string
    tooltip: string
  }
  const list: Row[] = []

  for (const metric of METRICS) {
    const value = values.value[metric.key]
    if (value === undefined) continue

    if (isAll.value) {
      // 汇总视图：按命中部门数统计，不对合计值判定
      const scan = alertScans.value[metric.key]
      if (!scan || scan.level === 'normal') continue
      list.push({
        key: metric.key,
        name: metric.name,
        value,
        level: scan.level,
        text: scan.details[0]?.text ?? '',
        countLabel: formatScanCount(scan),
        tooltip: formatScanTooltip(scan),
      })
      continue
    }

    // 单部门视图：直接判定
    const result = thresholdStore.evaluate(metric.key, value)
    if (result.level === 'normal') continue
    list.push({
      key: metric.key,
      name: metric.name,
      value,
      level: result.level,
      text: result.text,
      countLabel: '',
      tooltip: '',
    })
  }

  return list.sort((a, b) => (a.level === b.level ? 0 : a.level === 'severe' ? -1 : 1))
})

const stats = computed(() => ({
  severe: alertList.value.filter((item) => item.level === 'severe').length,
  minor: alertList.value.filter((item) => item.level === 'minor').length,
  total: METRICS.length,
}))

const dimensionGroups = computed(() =>
  DIMENSIONS.map((dimension) => ({
    ...dimension,
    metrics: getMetricsByDimension(dimension.key),
  })),
)

const deptLabel = computed(() =>
  selectedDept.value === 'all'
    ? '全部部门'
    : (dataStore.departments.find((item) => item.id === selectedDept.value)?.name ?? ''),
)
</script>

<template>
  <div class="rm-page">
    <h2 class="rm-page-title">指标概览</h2>
    <p class="rm-page-desc">
      查看选定月份各维度指标的当前值与环比变化，命中门限的指标会以告警色高亮。
    </p>

    <div class="rm-filter-bar rm-card">
      <div class="rm-filter-item">
        <span class="rm-filter-label">统计月份</span>
        <el-select v-model="selectedMonth" style="width: 150px">
          <el-option
            v-for="month in dataStore.monthsDesc"
            :key="month"
            :label="formatMonthLabel(month)"
            :value="month"
          />
        </el-select>
      </div>
      <div class="rm-filter-item">
        <span class="rm-filter-label">部门</span>
        <el-select v-model="selectedDept" style="width: 170px">
          <el-option label="全部部门（汇总）" value="all" />
          <el-option
            v-for="dept in dataStore.departments"
            :key="dept.id"
            :label="dept.name"
            :value="dept.id"
          />
        </el-select>
      </div>
      <div class="overview-stats">
        <el-tag type="danger" effect="dark" round>严重 {{ stats.severe }}</el-tag>
        <el-tag type="warning" effect="dark" round>轻微 {{ stats.minor }}</el-tag>
        <el-tag type="success" effect="plain" round>指标总数 {{ stats.total }}</el-tag>
      </div>
    </div>

    <div class="summary-line">
      {{ formatMonthLabel(selectedMonth) }} · {{ deptLabel }}
      <span class="summary-tip">{{ isAll ? '（数量类为全部门合计，比率类为部门均值；告警按部门分别判定）' : '（当前为单部门原始数据）' }}</span>
    </div>

    <section v-for="group in dimensionGroups" :key="group.key" class="dimension-block">
      <h3 class="rm-section-title">
        <i class="rm-section-dot" :style="{ background: group.color }" />
        {{ group.name }}
        <span class="dim-count">{{ group.metrics.length }} 项</span>
      </h3>
      <div class="metric-grid">
        <MetricCard
          v-for="metric in group.metrics"
          :key="metric.key"
          :metric="metric"
          :value="values[metric.key]"
          :prev-value="prevValues[metric.key]"
          :alert-level="cardAlertLevel(metric.key)"
          :alert-meta="cardAlertMeta(metric.key)"
          :alert-tooltip="cardAlertTooltip(metric.key)"
        />
      </div>
    </section>

    <section class="alert-section rm-card">
      <h3 class="rm-section-title">
        <i class="rm-section-dot" style="background: #ef4444" />
        告警清单
        <span class="dim-count">{{ alertList.length }} 条</span>
      </h3>
      <el-table v-if="alertList.length > 0" :data="alertList" size="small" border>
        <el-table-column prop="name" label="指标" min-width="200" />
        <el-table-column label="级别" width="110">
          <template #default="{ row }">
            <AlertBadge :level="row.level" :show-normal="false" />
          </template>
        </el-table-column>
        <el-table-column label="涉及部门" width="100" align="center">
          <template #default="{ row }">
            <span v-if="row.countLabel">{{ row.countLabel }}</span>
            <span v-else class="muted">-</span>
          </template>
        </el-table-column>
        <el-table-column label="命中规则" min-width="220">
          <template #default="{ row }">
            <el-tooltip :content="row.tooltip" :disabled="!row.tooltip" placement="top">
              <span>{{ row.text }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column label="数值" width="140" align="right">
          <template #default="{ row }">
            <span :class="row.level === 'severe' ? 'value-danger' : 'value-warning'">
              {{ row.value }}
            </span>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-else description="当前月份没有触发任何告警" :image-size="80" />
    </section>
  </div>
</template>

<style scoped>
.overview-stats {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
  align-self: flex-end;
}

.summary-line {
  margin-bottom: 12px;
  font-size: 13px;
  font-weight: 600;
}

.summary-tip {
  font-weight: 400;
  font-size: 12px;
  color: var(--rm-text-secondary);
}

.dimension-block {
  margin-bottom: 18px;
}

.dim-count {
  font-size: 12px;
  font-weight: 400;
  color: var(--rm-text-secondary);
}

.metric-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(196px, 1fr));
  gap: 12px;
}

.alert-section {
  padding: 16px 18px 18px;
  margin-top: 4px;
}

.value-danger {
  color: var(--rm-alert-severe-text);
  font-weight: 700;
}

.value-warning {
  color: var(--rm-alert-minor-text);
  font-weight: 600;
}

.muted {
  color: var(--rm-text-secondary);
}
</style>

