<script setup lang="ts">
import { computed } from 'vue'
import { DIMENSIONS, METRICS, getMetricsByDimension } from '@/constants/metrics'
import type { MetricDef } from '@/types'

const props = withDefaults(
  defineProps<{
    modelValue: string[]
    placeholder?: string
    disabled?: boolean
    width?: string
    /** 是否在下方显示「一键只选某个维度」的快捷按钮 */
    showDimensionBar?: boolean
  }>(),
  { placeholder: '请选择指标', disabled: false, width: '340px', showDimensionBar: true },
)

const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()

const groups = computed(() =>
  DIMENSIONS.map((dimension) => ({
    ...dimension,
    keys: getMetricsByDimension(dimension.key).map((metric) => metric.key),
    metrics: getMetricsByDimension(dimension.key),
  })),
)

const inner = computed({
  get: () => props.modelValue,
  set: (value: string[]) => emit('update:modelValue', value),
})

const allKeys = computed(() => METRICS.map((metric) => metric.key))

const isAllSelected = computed(
  () => props.modelValue.length === allKeys.value.length,
)

/** 当前选择是否「恰好只包含」某一维度的全部指标 */
function isOnlyDimension(keys: string[]): boolean {
  if (props.modelValue.length !== keys.length) return false
  return keys.every((key) => props.modelValue.includes(key))
}

function toggleAll(): void {
  emit('update:modelValue', isAllSelected.value ? [] : allKeys.value)
}

/** 只选中某个维度的全部指标（替换当前选择） */
function selectOnlyDimension(keys: string[]): void {
  emit('update:modelValue', [...keys])
}

function clearAll(): void {
  emit('update:modelValue', [])
}

function unitLabel(metric: MetricDef): string {
  return metric.unit === 'percent' ? '%' : '个'
}
</script>

<template>
  <div class="metric-select">
    <el-select
      v-model="inner"
      multiple
      filterable
      collapse-tags
      collapse-tags-tooltip
      :max-collapse-tags="3"
      :placeholder="placeholder"
      :disabled="disabled"
      :style="{ width }"
    >
      <template #header>
        <div class="select-header">
          <span class="select-count">已选 {{ modelValue.length }} / {{ allKeys.length }}</span>
          <el-button link type="primary" size="small" @click="toggleAll">
            {{ isAllSelected ? '清空' : '全选' }}
          </el-button>
        </div>
      </template>

      <el-option-group
        v-for="group in groups"
        :key="group.key"
        :label="`${group.name}（${group.keys.length} 项）`"
      >
        <el-option
          v-for="metric in group.metrics"
          :key="metric.key"
          :label="metric.name"
          :value="metric.key"
        >
          <span class="option-name">{{ metric.name }}</span>
          <span class="option-unit">{{ unitLabel(metric) }}</span>
        </el-option>
      </el-option-group>
    </el-select>

    <div v-if="showDimensionBar" class="dimension-bar">
      <span class="bar-label">快速选择</span>
      <button
        type="button"
        class="dim-chip"
        :class="{ 'is-active': isAllSelected }"
        :disabled="disabled"
        title="选中全部指标"
        @click="selectOnlyDimension(allKeys)"
      >
        全部
        <span class="chip-count">{{ allKeys.length }}</span>
      </button>
      <button
        v-for="group in groups"
        :key="group.key"
        type="button"
        class="dim-chip"
        :class="{ 'is-active': isOnlyDimension(group.keys) }"
        :disabled="disabled"
        :title="`只选「${group.name}」的 ${group.keys.length} 个指标`"
        @click="selectOnlyDimension(group.keys)"
      >
        <i class="chip-dot" :style="{ background: group.color }" />
        {{ group.shortName }}
        <span class="chip-count">{{ group.keys.length }}</span>
      </button>
      <button
        type="button"
        class="dim-chip is-ghost"
        :disabled="disabled"
        title="清空全部指标"
        @click="clearAll"
      >
        清空
      </button>
    </div>
  </div>
</template>

<style scoped>
.metric-select {
  display: inline-block;
  max-width: 100%;
  vertical-align: top;
}

/* ===== 维度快捷选择条 ===== */
.dimension-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  max-width: 100%;
}

.bar-label {
  font-size: 12px;
  color: var(--rm-text-secondary);
}

.dim-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 24px;
  padding: 0 9px;
  border-radius: 12px;
  border: 1px solid var(--rm-border);
  background: var(--rm-card-bg);
  color: var(--rm-text-secondary);
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  transition: all 0.15s ease;
  white-space: nowrap;
}

.dim-chip:hover:not(:disabled) {
  border-color: var(--rm-primary);
  color: var(--rm-primary);
}

.dim-chip.is-active {
  background: var(--rm-primary);
  border-color: var(--rm-primary);
  color: #fff;
}

.dim-chip.is-active .chip-dot {
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.7);
}

.dim-chip.is-ghost {
  border-style: dashed;
}

.dim-chip:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.chip-dot {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.chip-count {
  font-size: 11px;
  opacity: 0.7;
}

.dim-chip.is-active .chip-count {
  opacity: 0.85;
}

.select-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 2px 4px 6px;
  border-bottom: 1px solid var(--rm-border);
  margin-bottom: 4px;
}

.select-count {
  font-size: 12px;
  color: var(--rm-text-secondary);
}

.option-name {
  float: left;
}

.option-unit {
  float: right;
  color: var(--rm-text-secondary);
  font-size: 12px;
}
</style>
