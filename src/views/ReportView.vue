<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import dayjs from 'dayjs'
import { ElMessage } from 'element-plus'
import { METRIC_MAP } from '@/constants/metrics'
import type { AlertDetail, MetricDef, ReportPayload, ReportRow } from '@/types'
import { useDataStore } from '@/stores/data'
import { useThresholdStore } from '@/stores/thresholds'
import { formatDateTime, formatMonthLabel } from '@/utils/calc'
import { exportWithSheetJS } from '@/utils/exportXlsx'
import { exportWithExcelJS } from '@/utils/exportExcelStyled'
import MetricSelect from '@/components/MetricSelect.vue'
import DeptMetricTable from '@/components/DeptMetricTable.vue'

const dataStore = useDataStore()
const thresholdStore = useThresholdStore()

const selectedMonth = ref(dataStore.latestMonth)
const selectedDeptIds = ref<string[]>(dataStore.departments.map((dept) => dept.id))
const selectedMetrics = ref<string[]>(Object.keys(METRIC_MAP))
const exporting = ref<'sheetjs' | 'styled' | null>(null)

watch(
  () => dataStore.latestMonth,
  (month) => {
    selectedMonth.value = month
  },
)

const metrics = computed<MetricDef[]>(() =>
  selectedMetrics.value
    .map((key) => METRIC_MAP[key])
    .filter((metric): metric is MetricDef => Boolean(metric)),
)

const summary = computed(() => {
  let minor = 0
  let severe = 0
  for (const deptId of selectedDeptIds.value) {
    const values = dataStore.getValues(deptId, selectedMonth.value)
    for (const metric of metrics.value) {
      const value = values[metric.key]
      if (value === undefined) continue
      const level = thresholdStore.levelOf(metric.key, value)
      if (level === 'minor') minor += 1
      if (level === 'severe') severe += 1
    }
  }
  return { minor, severe, cells: selectedDeptIds.value.length * metrics.value.length }
})

function buildPayload(): ReportPayload {
  const rows: ReportRow[] = selectedDeptIds.value.map((deptId) => {
    const dept = dataStore.departments.find((item) => item.id === deptId)
    const values = dataStore.getValues(deptId, selectedMonth.value)
    const alerts: Record<string, 'normal' | 'minor' | 'severe'> = {}
    for (const metric of metrics.value) {
      const value = values[metric.key]
      alerts[metric.key] = value === undefined ? 'normal' : thresholdStore.levelOf(metric.key, value)
    }
    return { deptId, deptName: dept?.name ?? deptId, values, alerts }
  })

  const alertDetails: AlertDetail[] = []
  for (const row of rows) {
    for (const metric of metrics.value) {
      const level = row.alerts[metric.key]
      if (level === 'normal') continue
      const value = row.values[metric.key]
      if (value === undefined) continue
      alertDetails.push({
        deptId: row.deptId,
        deptName: row.deptName,
        month: selectedMonth.value,
        metricKey: metric.key,
        metricName: metric.name,
        value,
        level,
        ruleText: thresholdStore.evaluate(metric.key, value).text,
      })
    }
  }

  return {
    month: selectedMonth.value,
    departments: dataStore.departments,
    metrics: metrics.value,
    rows,
    alertDetails,
    meta: {
      报表月份: selectedMonth.value,
      部门数量: String(rows.length),
      指标数量: String(metrics.value.length),
      告警数量: `严重 ${alertDetails.filter((item) => item.level === 'severe').length} / 轻微 ${alertDetails.filter((item) => item.level === 'minor').length}`,
      数据截止月份: dataStore.latestMonth,
      数据截止时间: formatDateTime(dataStore.cutoffAt),
      最近刷新时间: formatDateTime(dataStore.lastRefreshedAt),
      门限规则: `${thresholdStore.enabledKeys.length} 个指标已启用，共 ${thresholdStore.totalRuleCount} 条规则`,
      导出时间: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    },
  }
}

async function handleExport(kind: 'sheetjs' | 'styled'): Promise<void> {
  if (selectedDeptIds.value.length === 0 || metrics.value.length === 0) {
    ElMessage.warning('请至少选择一个部门和一项指标')
    return
  }
  exporting.value = kind
  try {
    const payload = buildPayload()
    if (kind === 'sheetjs') {
      await exportWithSheetJS(payload)
      ElMessage.success('已导出 Excel（数据版，不含单元格着色）')
    } else {
      await exportWithExcelJS(payload)
      ElMessage.success('已导出 Excel（告警着色版）')
    }
  } catch (error) {
    console.error(error)
    ElMessage.error('导出失败，请重试')
  } finally {
    exporting.value = null
  }
}

function selectAllDepts(): void {
  selectedDeptIds.value = dataStore.departments.map((dept) => dept.id)
}
</script>

<template>
  <div class="rm-page">
    <h2 class="rm-page-title">报表导出</h2>
    <p class="rm-page-desc">
      选择月份、部门与指标，预览后导出 Excel。数据版包含多 Sheet 明细；着色版会把命中的告警单元格填充为橙/红底色。
    </p>

    <div class="rm-filter-bar rm-card">
      <div class="rm-filter-item">
        <span class="rm-filter-label">报表月份</span>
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
        </span>
        <el-select
          v-model="selectedDeptIds"
          multiple
          collapse-tags
          :max-collapse-tags="1"
          collapse-tags-tooltip
          style="width: 240px"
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
        <span class="rm-filter-label">指标（{{ selectedMetrics.length }}）</span>
        <MetricSelect v-model="selectedMetrics" width="360px" />
      </div>

      <div class="export-actions">
        <el-button
          type="primary"
          :loading="exporting === 'styled'"
          :disabled="exporting !== null"
          @click="handleExport('styled')"
        >
          <el-icon><Download /></el-icon>
          导出 Excel（告警着色）
        </el-button>
        <el-button
          :loading="exporting === 'sheetjs'"
          :disabled="exporting !== null"
          @click="handleExport('sheetjs')"
        >
          <el-icon><Download /></el-icon>
          导出 Excel（数据版）
        </el-button>
      </div>
    </div>

    <div class="info-bar">
      <span>
        {{ formatMonthLabel(selectedMonth) }} · {{ selectedDeptIds.length }} 个部门 ·
        {{ metrics.length }} 项指标 · 共 {{ summary.cells }} 个数据单元格
      </span>
      <el-tag v-if="summary.severe > 0" type="danger" effect="dark" size="small" round>
        严重 {{ summary.severe }}
      </el-tag>
      <el-tag v-if="summary.minor > 0" type="warning" effect="dark" size="small" round>
        轻微 {{ summary.minor }}
      </el-tag>
      <el-tag v-if="summary.severe === 0 && summary.minor === 0" type="success" size="small" round>
        全部正常
      </el-tag>
    </div>

    <div class="table-card rm-card">
      <h3 class="rm-section-title">
        <i class="rm-section-dot" />
        报表预览
      </h3>
      <DeptMetricTable
        v-if="selectedDeptIds.length > 0 && metrics.length > 0"
        :month="selectedMonth"
        :dept-ids="selectedDeptIds"
        :metrics="metrics"
        :showMoM="false"
        :showYoY="false"
        max-height="640px"
      />
      <el-empty v-else description="请至少选择一个部门和一项指标" :image-size="80" />
    </div>
  </div>
</template>

<style scoped>
.export-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: auto;
  align-self: flex-end;
}

.info-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 12px;
  color: var(--rm-text-secondary);
}

.table-card {
  padding: 16px 18px 18px;
}
</style>
