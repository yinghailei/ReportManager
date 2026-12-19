<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { DIMENSIONS, METRICS, METRIC_MAP } from '@/constants/metrics'
import type { CompareSeries, MetricDef, MetricDimension, TrendSeries } from '@/types'
import { formatScanTooltip, scanMetricAlerts } from '@/utils/aggregateAlerts'
import type { MetricAlertScan } from '@/utils/aggregateAlerts'
import { useDataStore } from '@/stores/data'
import { useThresholdStore } from '@/stores/thresholds'
import { formatDateTime, formatMonthLabel, formatValue } from '@/utils/calc'
import TrendChart from '@/components/TrendChart.vue'
import CompareChart from '@/components/CompareChart.vue'

const router = useRouter()
const dataStore = useDataStore()
const thresholdStore = useThresholdStore()

const scale = ref(1)
const clock = ref(dayjs())

let timer: ReturnType<typeof setInterval> | undefined

function updateScale(): void {
  scale.value = Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
}

onMounted(() => {
  updateScale()
  window.addEventListener('resize', updateScale)
  timer = setInterval(() => {
    clock.value = dayjs()
  }, 1000)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateScale)
  if (timer) clearInterval(timer)
})

const latestMonth = computed(() => dataStore.latestMonth)
const months12 = computed(() => dataStore.months.slice(-12))
const clockText = computed(() => clock.value.format('YYYY-MM-DD HH:mm:ss'))

/** 大屏每个维度展示的指标（白名单，按展示顺序） */
const SCREEN_METRIC_PICKS: Record<MetricDimension, string[]> = {
  inventory: ['material_total', 'material_managed_rate', 'material_over_180d', 'material_abnormal_rfid'],
  lab: ['env_total', 'env_centralized_rate', 'lab_count', 'access_total'],
  online: [
    'station_offline',
    'physical_online_rate',
    'physical_pending_return',
    'physical_unanalyzed_over_1m',
  ],
}

const dimensionGroups = computed(() =>
  DIMENSIONS.map((dimension) => ({
    ...dimension,
    metrics: (SCREEN_METRIC_PICKS[dimension.key] ?? [])
      .map((key) => METRIC_MAP[key])
      .filter((metric): metric is MetricDef => Boolean(metric)),
  })),
)

/** 全部门汇总值 */
const aggregate = computed(() => dataStore.aggregateMonth(latestMonth.value))

/** 跨部门告警扫描（大屏固定展示全部部门） */
const alertScans = computed<Record<string, MetricAlertScan>>(() => {
  const map: Record<string, MetricAlertScan> = {}
  for (const metric of METRICS) {
    map[metric.key] = scanMetricAlerts(
      metric.key,
      dataStore.departments,
      (deptId) => dataStore.getValue(deptId, latestMonth.value, metric.key),
      thresholdStore.configs,
    )
  }
  return map
})

/** KPI 告警级别：按部门统计 */
function kpiAlertLevel(metricKey: string): string {
  return alertScans.value[metricKey]?.level ?? 'normal'
}

/** KPI 悬停提示：命中部门明细 */
function kpiAlertTooltip(metricKey: string): string {
  const scan = alertScans.value[metricKey]
  if (!scan || scan.level === 'normal') return ''
  return `${scan.deptCount}/${scan.totalDepts} 个部门超限：${formatScanTooltip(scan)}`
}

const trendSeries = computed<TrendSeries[]>(() => {
  const keys = ['material_managed_rate', 'physical_online_rate']
  const colors = ['#38bdf8', '#34d399']
  const deptId = dataStore.departments[0]?.id ?? ''
  return keys.map((key, index) => {
    const metric = METRIC_MAP[key]
    return {
      key,
      name: metric?.name ?? key,
      unit: metric?.unit ?? 'percent',
      color: colors[index],
      values: dataStore.getSeries(deptId, key, months12.value),
    }
  })
})

const rankingMetric = computed(() => METRIC_MAP['physical_online_rate'])

const ranking = computed(() => {
  const metric = rankingMetric.value
  return dataStore.departments
    .map((dept) => {
      const value = dataStore.getValue(dept.id, latestMonth.value, metric.key)
      const level = value === undefined ? 'normal' : thresholdStore.levelOf(metric.key, value)
      return { id: dept.id, name: dept.name, value: value ?? 0, level }
    })
    .sort((a, b) => b.value - a.value)
})

const rankingSeries = computed<CompareSeries[]>(() => [
  {
    key: rankingMetric.value.key,
    name: rankingMetric.value.name,
    unit: 'percent',
    color: '#38bdf8',
    values: ranking.value.map((item) => item.value),
  },
])

const alertItems = computed(() => {
  const list: Array<{
    dept: string
    metric: string
    value: number
    level: 'minor' | 'severe'
    text: string
  }> = []
  for (const dept of dataStore.departments) {
    const values = dataStore.getValues(dept.id, latestMonth.value)
    for (const [key, value] of Object.entries(values)) {
      const result = thresholdStore.evaluate(key, value)
      if (result.level === 'normal') continue
      list.push({
        dept: dept.name,
        metric: METRIC_MAP[key]?.name ?? key,
        value,
        level: result.level,
        text: result.text,
      })
    }
  }
  return list.sort((a, b) => (a.level === b.level ? 0 : a.level === 'severe' ? -1 : 1)).slice(0, 12)
})

function levelClass(level: string): string {
  if (level === 'severe') return 'is-severe'
  if (level === 'minor') return 'is-minor'
  return ''
}

function close(): void {
  router.push('/overview')
}
</script>

<template>
  <div class="screen-root">
    <div class="screen-stage" :style="{ transform: `scale(${scale})` }">
      <header class="sc-header">
        <div class="sc-title">
          <span class="sc-logo">M</span>
          <div>
            <h1>部门管理指标数据大屏</h1>
            <p>物料资产盘点 · 实验室集中化 · 物料资产在线率</p>
          </div>
        </div>
        <div class="sc-header-right">
          <div class="sc-meta">
            <span>数据截止 {{ formatMonthLabel(latestMonth) }}</span>
            <span>刷新于 {{ formatDateTime(dataStore.lastRefreshedAt) }}</span>
          </div>
          <div class="sc-clock">{{ clockText }}</div>
          <el-button class="sc-close" size="small" @click="close">返回系统</el-button>
        </div>
      </header>

      <div class="sc-body">
        <aside class="sc-left">
          <section v-for="group in dimensionGroups" :key="group.key" class="sc-panel">
            <h2 class="sc-panel-title" :style="{ '--dot': group.color }">{{ group.name }}</h2>
            <ul class="kpi-list">
              <li v-for="metric in group.metrics" :key="metric.key" class="kpi-item">
                <span class="kpi-name">{{ metric.name }}</span>
                <span
                  class="kpi-value"
                  :class="levelClass(kpiAlertLevel(metric.key))"
                  :title="kpiAlertTooltip(metric.key)"
                >
                  {{ formatValue(aggregate[metric.key], metric) }}
                </span>
              </li>
            </ul>
          </section>
        </aside>

        <section class="sc-center">
          <div class="sc-panel chart-panel">
            <h2 class="sc-panel-title" style="--dot: #38bdf8">
              {{ dataStore.departments[0]?.name }} · 关键指标趋势（近 12 个月）
            </h2>
            <TrendChart :months="months12" :series="trendSeries" :height="330" force-dark />
          </div>
          <div class="sc-panel chart-panel">
            <h2 class="sc-panel-title" style="--dot: #34d399">
              各部门实物在线率排名（{{ formatMonthLabel(latestMonth) }}）
            </h2>
            <CompareChart
              :categories="ranking.map((item) => item.name)"
              :series="rankingSeries"
              :height="300"
              :show-label="false"
              force-dark
            />
          </div>
        </section>

        <aside class="sc-right">
          <section class="sc-panel alert-panel">
            <h2 class="sc-panel-title" style="--dot: #f87171">
              告警动态
              <span class="sc-count">{{ alertItems.length }}</span>
            </h2>
            <ul v-if="alertItems.length > 0" class="alert-list">
              <li
                v-for="(item, index) in alertItems"
                :key="index"
                class="alert-item"
                :class="levelClass(item.level)"
              >
                <span class="alert-dept">{{ item.dept }}</span>
                <span class="alert-metric">{{ item.metric }}</span>
                <span class="alert-value">{{ item.value }}</span>
              </li>
            </ul>
            <p v-else class="sc-empty">当前月份无告警</p>
          </section>

          <section class="sc-panel">
            <h2 class="sc-panel-title" style="--dot: #a78bfa">部门实物在线率排行</h2>
            <ul class="kpi-list">
              <li v-for="item in ranking" :key="item.id" class="kpi-item">
                <span class="kpi-name">{{ item.name }}</span>
                <span class="kpi-value" :class="levelClass(item.level)">
                  {{ item.value.toFixed(1) }}%
                </span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.screen-root {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #050b18;
}

.screen-stage {
  width: 1920px;
  height: 1080px;
  flex-shrink: 0;
  padding: 18px 24px 22px;
  display: flex;
  flex-direction: column;
  transform-origin: center center;
  background: radial-gradient(circle at 50% -10%, #10294a 0%, #050b18 62%);
  color: #e2e8f0;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* ===== 顶部 ===== */
.sc-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 76px;
  flex-shrink: 0;
  border-bottom: 1px solid rgba(56, 189, 248, 0.18);
  margin-bottom: 12px;
}

.sc-title {
  display: flex;
  align-items: center;
  gap: 14px;
}

.sc-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  font-size: 20px;
  font-weight: 700;
  background: linear-gradient(135deg, #38bdf8, #6366f1);
  color: #04101f;
}

.sc-title h1 {
  margin: 0;
  font-size: 26px;
  letter-spacing: 2px;
  background: linear-gradient(90deg, #e0f2fe, #38bdf8);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.sc-title p {
  margin: 2px 0 0;
  font-size: 12px;
  letter-spacing: 3px;
  color: rgba(148, 197, 255, 0.6);
}

.sc-header-right {
  display: flex;
  align-items: center;
  gap: 18px;
}

.sc-meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 12px;
  color: rgba(148, 197, 255, 0.7);
  text-align: right;
}

.sc-clock {
  font-size: 20px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #38bdf8;
  letter-spacing: 1px;
}

.sc-close {
  color: #93c5fd;
  border: 1px solid rgba(56, 189, 248, 0.35);
  background: transparent;
}

/* ===== 主体三列 ===== */
.sc-body {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 400px 1fr 400px;
  gap: 16px;
}

.sc-left,
.sc-center,
.sc-right {
  display: grid;
  gap: 16px;
  min-height: 0;
}

.sc-left {
  grid-template-rows: repeat(3, 1fr);
}

.sc-center {
  grid-template-rows: 56% 1fr;
}

.sc-right {
  grid-template-rows: 1.35fr 1fr;
}

/* ===== 面板 ===== */
.sc-panel {
  position: relative;
  min-height: 0;
  padding: 12px 16px;
  border-radius: 10px;
  border: 1px solid rgba(56, 189, 248, 0.18);
  background: linear-gradient(180deg, rgba(15, 40, 70, 0.75), rgba(8, 20, 38, 0.65));
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.sc-panel::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(56, 189, 248, 0.8), transparent);
}

.sc-panel-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 10px;
  font-size: 15px;
  font-weight: 600;
  color: #dbeafe;
  flex-shrink: 0;
}

.sc-panel-title::before {
  content: '';
  width: 4px;
  height: 15px;
  border-radius: 2px;
  background: var(--dot, #38bdf8);
}

.sc-count {
  margin-left: auto;
  font-size: 12px;
  font-weight: 400;
  color: #f87171;
}

/* ===== KPI 列表 ===== */
.kpi-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: auto;
}

.kpi-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 7px 10px;
  border-radius: 6px;
  background: rgba(56, 189, 248, 0.06);
  font-size: 13px;
}

.kpi-name {
  color: rgba(203, 213, 225, 0.8);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kpi-value {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #7dd3fc;
}

.kpi-value.is-minor {
  color: #fbbf24;
}

.kpi-value.is-severe {
  color: #f87171;
}

/* ===== 图表区 ===== */
.chart-panel {
  padding-bottom: 4px;
}

/* ===== 告警列表 ===== */
.alert-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow: auto;
}

.alert-item {
  display: grid;
  grid-template-columns: 88px 1fr 62px;
  gap: 8px;
  align-items: center;
  padding: 6px 10px;
  border-radius: 6px;
  font-size: 12.5px;
  background: rgba(248, 113, 113, 0.08);
  border-left: 3px solid #f87171;
}

.alert-item.is-minor {
  background: rgba(251, 191, 36, 0.08);
  border-left-color: #fbbf24;
}

.alert-item.is-severe {
  background: rgba(248, 113, 113, 0.12);
  border-left-color: #ef4444;
}

.alert-dept {
  color: #e2e8f0;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.alert-metric {
  color: rgba(203, 213, 225, 0.75);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.alert-value {
  text-align: right;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #fbbf24;
}

.alert-item.is-severe .alert-value {
  color: #f87171;
}

.sc-empty {
  margin: 0;
  font-size: 13px;
  color: rgba(148, 163, 184, 0.7);
}
</style>

