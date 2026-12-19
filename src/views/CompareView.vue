<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { METRIC_MAP } from '@/constants/metrics'
import type { CompareSeries, MetricDef } from '@/types'
import { useDataStore } from '@/stores/data'
import { formatMonthLabel } from '@/utils/calc'
import MetricSelect from '@/components/MetricSelect.vue'
import CompareChart from '@/components/CompareChart.vue'
import DeptMetricTable from '@/components/DeptMetricTable.vue'

const dataStore = useDataStore()

const SERIES_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#06b6d4', '#ec4899', '#84cc16']

const selectedMonth = ref(dataStore.latestMonth)
const selectedMetrics = ref<string[]>(['material_managed_rate', 'asset_managed_rate', 'physical_online_rate'])
const selectedDeptIds = ref<string[]>(dataStore.departments.map((dept) => dept.id))
const showMoM = ref(true)
const showYoY = ref(false)

watch(
  () => dataStore.latestMonth,
  (month) => {
    selectedMonth.value = month
  },
)

const metrics = computed<MetricDef[]>(() =>
  selectedMetrics.value.map((key) => METRIC_MAP[key]).filter((metric): metric is MetricDef => Boolean(metric)),
)

const categories = computed(() =>
  selectedDeptIds.value.map(
    (id) => dataStore.departments.find((dept) => dept.id === id)?.name ?? id,
  ),
)

const compareSeries = computed<CompareSeries[]>(() =>
  metrics.value.map((metric, index) => ({
    key: metric.key,
    name: metric.name,
    unit: metric.unit,
    color: SERIES_COLORS[index % SERIES_COLORS.length],
    values: selectedDeptIds.value.map(
      (deptId) => dataStore.getValue(deptId, selectedMonth.value, metric.key) ?? null,
    ),
  })),
)

function selectAllDepts(): void {
  selectedDeptIds.value = dataStore.departments.map((dept) => dept.id)
}

function clearDepts(): void {
  selectedDeptIds.value = []
}
</script>

<template>
  <div class="rm-page">
    <h2 class="rm-page-title">部门对比</h2>
    <p class="rm-page-desc">
      选择月份与部门，对比各部门在同一指标上的表现；表格单元格命中门限时会以告警色标记。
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
        <span class="rm-filter-label">
          部门（{{ selectedDeptIds.length }}）
          <el-button link type="primary" size="small" @click="selectAllDepts">全选</el-button>
          <el-button link size="small" @click="clearDepts">清空</el-button>
        </span>
        <el-select
          v-model="selectedDeptIds"
          multiple
          collapse-tags
          collapse-tags-tooltip
          :max-collapse-tags="1"
          style="width: 240px"
          placeholder="请选择部门"
        >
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
        <span class="rm-filter-label">表格显示</span>
        <div class="switch-group">
          <el-checkbox v-model="showMoM">环比</el-checkbox>
          <el-checkbox v-model="showYoY">同比</el-checkbox>
        </div>
      </div>
    </div>

    <template v-if="selectedDeptIds.length === 0">
      <el-empty description="请至少选择一个部门" />
    </template>

    <template v-else-if="metrics.length === 0">
      <el-empty description="请至少选择一个指标" />
    </template>

    <template v-else>
      <div class="chart-card rm-card">
        <div class="chart-head">
          <span class="chart-title">{{ formatMonthLabel(selectedMonth) }} · 部门指标对比</span>
          <span class="chart-tip">每个指标一组柱，数量类与百分比类分别使用左右 Y 轴</span>
        </div>
        <CompareChart :categories="categories" :series="compareSeries" :height="380" />
      </div>

      <div class="table-card rm-card">
        <h3 class="rm-section-title">
          <i class="rm-section-dot" />
          数据明细
        </h3>
        <DeptMetricTable
          :month="selectedMonth"
          :dept-ids="selectedDeptIds"
          :metrics="metrics"
          :showMoM="showMoM"
          :showYoY="showYoY"
          max-height="620px"
        />
      </div>
    </template>
  </div>
</template>

<style scoped>
.chart-card {
  padding: 16px 18px 10px;
  margin-bottom: 16px;
}

.chart-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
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

.table-card {
  padding: 16px 18px 18px;
}

.switch-group {
  display: flex;
  align-items: center;
  gap: 12px;
  height: 32px;
}
</style>
