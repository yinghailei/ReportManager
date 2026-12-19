<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { DIMENSIONS, METRICS, METRIC_MAP, getMetricsByDimension } from '@/constants/metrics'
import type { AlertConfigMap, MetricDef } from '@/types'
import { useThresholdStore } from '@/stores/thresholds'
import { cloneAlertConfigs, validateRule } from '@/utils/alertEngine'
import ThresholdRuleEditor from '@/components/ThresholdRuleEditor.vue'

const thresholdStore = useThresholdStore()

const step = ref(1)
const selectedKeys = ref<string[]>([...thresholdStore.enabledKeys])
const draft = ref<AlertConfigMap>(cloneAlertConfigs(thresholdStore.configs))
const keyword = ref('')

/** 草稿是否与已保存配置不同 */
const dirty = computed(() => JSON.stringify(draft.value) !== JSON.stringify(thresholdStore.configs))

const dimensionGroups = computed(() =>
  DIMENSIONS.map((dimension) => ({
    ...dimension,
    metrics: getMetricsByDimension(dimension.key).filter((metric) =>
      keyword.value.trim() === ''
        ? true
        : metric.name.includes(keyword.value.trim()) || metric.key.includes(keyword.value.trim()),
    ),
  })),
)

const selectedMetrics = computed<MetricDef[]>(() =>
  selectedKeys.value.map((key) => METRIC_MAP[key]).filter((metric): metric is MetricDef => Boolean(metric)),
)

const totalRules = computed(() =>
  selectedKeys.value.reduce(
    (sum, key) => sum + (draft.value[key]?.enabled ? draft.value[key].rules.length : 0),
    0,
  ),
)

const invalidCount = computed(() => {
  let count = 0
  for (const key of selectedKeys.value) {
    const config = draft.value[key]
    if (!config || !config.enabled) continue
    for (const rule of config.rules) {
      if (validateRule(rule, METRIC_MAP[key])) count += 1
    }
  }
  return count
})

function isGroupSelected(metrics: MetricDef[]): boolean {
  return metrics.length > 0 && metrics.every((metric) => selectedKeys.value.includes(metric.key))
}

function toggleMetric(key: string, checked: boolean): void {
  if (checked) {
    if (!selectedKeys.value.includes(key)) selectedKeys.value.push(key)
  } else {
    selectedKeys.value = selectedKeys.value.filter((item) => item !== key)
  }
}

function toggleGroup(metrics: MetricDef[]): void {
  const keys = metrics.map((metric) => metric.key)
  if (isGroupSelected(metrics)) {
    selectedKeys.value = selectedKeys.value.filter((key) => !keys.includes(key))
  } else {
    selectedKeys.value = Array.from(new Set([...selectedKeys.value, ...keys]))
  }
}

function selectAll(): void {
  selectedKeys.value = METRICS.map((metric) => metric.key)
}

function clearAll(): void {
  selectedKeys.value = []
}

function goNext(): void {
  if (selectedKeys.value.length === 0) {
    ElMessage.warning('请至少选择一个需要配置门限的指标')
    return
  }
  step.value = 2
}

function copyRules(sourceKey: string): void {
  const source = draft.value[sourceKey]
  if (!source || source.rules.length === 0) {
    ElMessage.warning('该指标暂无可复制的规则')
    return
  }
  let count = 0
  for (const key of selectedKeys.value) {
    if (key === sourceKey) continue
    draft.value[key] = {
      metricKey: key,
      enabled: true,
      rules: source.rules.map((rule) => ({
        ...rule,
        id: `${rule.id}_copy_${key}`,
        metricKey: key,
      })),
    }
    count += 1
  }
  ElMessage.success(`已将「${METRIC_MAP[sourceKey]?.name}」的规则复制到 ${count} 个指标（请按需微调数值）`)
}

async function handleSave(): Promise<void> {
  const firstInvalid = selectedKeys.value.find((key) => {
    const config = draft.value[key]
    if (!config || !config.enabled) return false
    return config.rules.some((rule) => validateRule(rule, METRIC_MAP[key]) !== null)
  })
  if (firstInvalid) {
    const config = draft.value[firstInvalid]
    const badRule = config.rules.find((rule) => validateRule(rule, METRIC_MAP[firstInvalid]))
    ElMessage.error(
      `「${METRIC_MAP[firstInvalid]?.name}」规则不合法：${badRule ? validateRule(badRule, METRIC_MAP[firstInvalid]) : ''}`,
    )
    return
  }
  thresholdStore.save(draft.value)
  ElMessage.success(`门限配置已保存，共 ${totalRules.value} 条生效规则`)
}

async function handleReset(): Promise<void> {
  try {
    await ElMessageBox.confirm('将清除自定义门限并恢复内置推荐配置，是否继续？', '恢复默认', {
      type: 'warning',
      confirmButtonText: '恢复默认',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  thresholdStore.reset()
  draft.value = cloneAlertConfigs(thresholdStore.configs)
  selectedKeys.value = [...thresholdStore.enabledKeys]
  ElMessage.success('已恢复默认门限')
}

function handleReload(): void {
  draft.value = cloneAlertConfigs(thresholdStore.configs)
  selectedKeys.value = [...thresholdStore.enabledKeys]
  ElMessage.info('已重新载入当前已保存的配置')
}
</script>

<template>
  <div class="rm-page">
    <h2 class="rm-page-title">门限配置</h2>
    <p class="rm-page-desc">
      先勾选需要配置门限的指标，再为每个指标设置「轻微 / 严重」告警条件（大于、小于、等于、介于、不介于）。
      规则对所有部门统一生效，保存后自动应用到概览、对比与报表页面。
    </p>

    <div class="toolbar rm-card">
      <el-steps :active="step" simple class="steps">
        <el-step title="选择指标" />
        <el-step title="配置规则" />
      </el-steps>
      <el-tag type="info" effect="plain">
        已启用 {{ thresholdStore.enabledKeys.length }} 个指标 / {{ thresholdStore.totalRuleCount }} 条规则
      </el-tag>
      <span v-if="dirty" class="dirty-tag">
        <el-icon><WarningFilled /></el-icon>
        有未保存的修改
      </span>
    </div>

    <!-- ============ 步骤 1：批量选择指标 ============ -->
    <template v-if="step === 1">
      <div class="select-toolbar rm-card">
        <el-input v-model="keyword" placeholder="搜索指标名称" clearable style="width: 220px">
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <span class="selected-count">已选 {{ selectedKeys.length }} / {{ METRICS.length }}</span>
        <el-button size="small" @click="selectAll">全选</el-button>
        <el-button size="small" @click="clearAll">清空</el-button>
      </div>

      <div v-for="group in dimensionGroups" :key="group.key" class="group-card rm-card">
        <div class="group-head">
          <h3 class="rm-section-title" style="margin: 0">
            <i class="rm-section-dot" :style="{ background: group.color }" />
            {{ group.name }}
            <span class="dim-count">{{ group.metrics.length }} 项</span>
          </h3>
          <el-button link type="primary" size="small" @click="toggleGroup(group.metrics)">
            {{ isGroupSelected(group.metrics) ? '取消全选' : '全选' }}
          </el-button>
        </div>
        <div class="metric-checkbox-grid">
          <el-checkbox
            v-for="metric in group.metrics"
            :key="metric.key"
            :model-value="selectedKeys.includes(metric.key)"
            @update:model-value="(value: string | number | boolean) => toggleMetric(metric.key, Boolean(value))"
          >
            <span class="cb-name">{{ metric.name }}</span>
            <el-tag v-if="draft[metric.key]?.enabled" size="small" type="success" effect="plain">
              已配置
            </el-tag>
          </el-checkbox>
        </div>
      </div>

      <div class="footer-bar">
        <el-button type="primary" @click="goNext">下一步：配置规则</el-button>
      </div>
    </template>

    <!-- ============ 步骤 2：规则编辑 ============ -->
    <template v-else>
      <div class="editor-toolbar rm-card">
        <el-button size="small" @click="step = 1">
          <el-icon><ArrowLeft /></el-icon>
          返回选择
        </el-button>
        <span class="selected-count">{{ selectedMetrics.length }} 个指标 · {{ totalRules }} 条生效规则</span>
        <span v-if="invalidCount > 0" class="invalid-tip">
          <el-icon><WarningFilled /></el-icon>
          {{ invalidCount }} 条规则待修正
        </span>
        <div class="spacer" />
        <el-button size="small" @click="handleReload">重新载入</el-button>
        <el-button size="small" @click="handleReset">恢复默认</el-button>
        <el-button type="primary" size="small" @click="handleSave">保存配置</el-button>
      </div>

      <div class="editor-list">
        <ThresholdRuleEditor
          v-for="metric in selectedMetrics"
          :key="metric.key"
          :metric="metric"
          :config="draft[metric.key]"
          show-copy
          @copy="copyRules(metric.key)"
        />
      </div>

      <div class="footer-bar">
        <el-button @click="step = 1">上一步</el-button>
        <el-button type="primary" @click="handleSave">保存配置</el-button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 18px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.steps {
  flex: 1;
  min-width: 320px;
  max-width: 520px;
  background: transparent;
}

.dirty-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--rm-alert-minor-text);
}

.select-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.selected-count {
  font-size: 12px;
  color: var(--rm-text-secondary);
}

.group-card {
  padding: 14px 18px 16px;
  margin-bottom: 14px;
}

.group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.dim-count {
  font-size: 12px;
  font-weight: 400;
  color: var(--rm-text-secondary);
}

.metric-checkbox-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 4px 12px;
}

.metric-checkbox-grid :deep(.el-checkbox) {
  height: 30px;
  margin-right: 0;
}

.cb-name {
  font-size: 13px;
  margin-right: 6px;
}

.editor-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 18px;
  margin-bottom: 14px;
  flex-wrap: wrap;
  position: sticky;
  top: 0;
  z-index: 10;
}

.spacer {
  flex: 1;
}

.invalid-tip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #ef4444;
}

.editor-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.footer-bar {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 16px;
}
</style>
