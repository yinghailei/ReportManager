<script setup lang="ts">
import { computed, ref } from 'vue'
import { METRIC_MAP } from '@/constants/metrics'
import type { ThresholdLine, TrendSeries } from '@/types'
import { useDataStore } from '@/stores/data'
import { useThresholdStore } from '@/stores/thresholds'
import { formatMonthLabel } from '@/utils/calc'
import MetricSelect from '@/components/MetricSelect.vue'
import MonthRangePicker from '@/components/MonthRangePicker.vue'
import TrendChart from '@/components/TrendChart.vue'
import SmallMultipleCharts from '@/components/SmallMultipleCharts.vue'

const dataStore = useDataStore()
const thresholdStore = useThresholdStore()

const SERIES_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16']

const selectedDept = ref<string>(dataStore.departments[0]?.id ?? '')
const selectedMetrics = ref<string[]>(['material_managed_rate', 'material_over_180d'])
const viewMode = ref<'single' | 'card'>('single')

const defaultStart = computed(() => dataStore.months[Math.max(0, dataStore.months.length - 12)])
const startMonth = ref(defaultStart.value)
const endMonth = ref(dataStore.latestMonth)
// TODO(后端接入 Step2)：数据异步加载后，months / departments 初始为空，
// 上述 selectedDept、startMonth、endMonth 会锁定在空值（本页是唯一缺少兜底 watch 的页面）。
// 需在顶部 import 中补充 watch，并添加：
// watch(
//   () => dataStore.months,
//   (list) => {
//     if (list.length === 0) return
//     if (!startMonth.value) startMonth.value = list[Math.max(0, list.length - 12)]
//     if (!endMonth.value) endMonth.value = dataStore.latestMonth
//   },
//   { immediate: true },
// )
// watch(
//   () => dataStore.departments,
//   (list) => {
//     if (!selectedDept.value && list.length > 0) selectedDept.value = list[0].id
//   },
//   { immediate: true },
// )

const monthList = computed(() =>
  dataStore.months.filter((month) => month >= startMonth.value && month <= endMonth.value),
)

const series = computed<TrendSeries[]>(() =>
  selectedMetrics.value.map((key, index) => {
    const metric = METRIC_MAP[key]
    return {
      key,
      name: metric?.name ?? key,
      unit: metric?.unit ?? 'count',
      color: SERIES_COLORS[index % SERIES_COLORS.length],
      values: dataStore.getSeries(selectedDept.value, key, monthList.value),
    }
  }),
)

/** 门限参考线：指标数 <= 2 时才绘制，避免线条过多影响阅读 */
const thresholds = computed<ThresholdLine[]>(() => {
  if (selectedMetrics.value.length > 2) return []
  const lines: ThresholdLine[] = []
  for (const key of selectedMetrics.value) {
    const config = thresholdStore.getConfig(key)
    const metric = METRIC_MAP[key]
    if (!config || !config.enabled || !metric) continue
    for (const rule of config.rules) {
      if (!rule.enabled) continue
      const isRange = rule.op === 'between' || rule.op === 'notBetween'
      if (isRange) continue
      if (rule.value === null) continue
      lines.push({
        metricKey: key,
        level: rule.level,
        value: rule.value,
        label: `${rule.level === 'severe' ? '严重' : '轻微'} ${rule.value}${metric.unit === 'percent' ? '%' : ''}`,
      })
    }
  }
  return lines
})

/** 最新月份的告警级别（分卡片模式用于高亮） */
const latestAlertLevels = computed(() => {
  const result: Record<string, 'normal' | 'minor' | 'severe'> = {}
  const month = monthList.value[monthList.value.length - 1]
  for (const key of selectedMetrics.value) {
    const value = dataStore.getValue(selectedDept.value, month, key)
    result[key] = value === undefined ? 'normal' : thresholdStore.levelOf(key, value)
  }
  return result
})

const tooMany = computed(() => selectedMetrics.value.length > 8)

const currentDeptName = computed(
  () => dataStore.departments.find((item) => item.id === selectedDept.value)?.name ?? '',
)
</script>

<template>
  <div class="rm-page">
    <h2 class="rm-page-title">趋势分析</h2>
    <p class="rm-page-desc">
      选择部门、指标与月份区间，查看指标随时间的变化趋势；数量类与百分比类指标会自动分列左右 Y 轴。
    </p>

    <div class="rm-filter-bar rm-card">
      <div class="rm-filter-item">
        <span class="rm-filter-label">部门</span>
        <el-select v-model="selectedDept" style="width: 170px">
          <el-option
            v-for="dept in dataStore.departments"
            :key="dept.id"
            :label="dept.name"
            :value="dept.id"
          />
        </el-select>
      </div>

      <div class="rm-filter-item">
        <span class="rm-filter-label">指标（可多选）</span>
        <MetricSelect v-model="selectedMetrics" width="360px" />
      </div>

      <div class="rm-filter-item">
        <span class="rm-filter-label">月份区间</span>
        <MonthRangePicker
          :months="dataStore.months"
          v-model:start="startMonth"
          v-model:end="endMonth"
        />
      </div>

      <div class="rm-filter-item">
        <span class="rm-filter-label">视图</span>
        <el-radio-group v-model="viewMode" size="small">
          <el-radio-button value="single">双轴折线</el-radio-button>
          <el-radio-button value="card">分卡片小图</el-radio-button>
        </el-radio-group>
      </div>
    </div>

    <el-alert
      v-if="tooMany"
      type="warning"
      :closable="false"
      show-icon
      title="已选择超过 8 个指标，建议减少指标数量或切换为分卡片小图模式，以免图表过于拥挤。"
      style="margin-bottom: 12px"
    />

    <div class="chart-card rm-card">
      <div class="chart-head">
        <div class="chart-title">
          {{ currentDeptName }} · {{ formatMonthLabel(monthList[0] ?? '') }} ~
          {{ formatMonthLabel(monthList[monthList.length - 1] ?? '') }}
        </div>
        <div class="chart-tip">
          <template v-if="viewMode === 'single' && thresholds.length > 0">
            虚线为门限参考线（橙色=轻微，红色=严重）
          </template>
          <template v-else-if="selectedMetrics.length > 2">
            指标数超过 2 个时不显示门限参考线
          </template>
        </div>
      </div>

      <TrendChart
        v-if="viewMode === 'single'"
        :months="monthList"
        :series="series"
        :thresholds="thresholds"
        :height="440"
      />
      <SmallMultipleCharts
        v-else
        :months="monthList"
        :series="series"
        :alert-levels="latestAlertLevels"
      />
    </div>
  </div>
</template>

<style scoped>
.chart-card {
  padding: 16px 18px 10px;
}

.chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.chart-title {
  font-size: 14px;
  font-weight: 600;
}

.chart-tip {
  font-size: 12px;
  color: var(--rm-text-secondary);
}
</style>

