<script setup lang="ts">
import { computed } from 'vue'
import { formatMonthLabel } from '@/utils/calc'

const props = defineProps<{
  /** 可选月份（升序） */
  months: string[]
  start: string
  end: string
}>()

const emit = defineEmits<{
  'update:start': [value: string]
  'update:end': [value: string]
}>()

const options = computed(() =>
  [...props.months].reverse().map((month) => ({ value: month, label: formatMonthLabel(month) })),
)

function pickRecent(count: number): void {
  const list = props.months
  const end = list[list.length - 1]
  const start = list[Math.max(0, list.length - count)]
  emit('update:start', start)
  emit('update:end', end)
}

function handleStart(value: string): void {
  emit('update:start', value)
  if (props.end < value) emit('update:end', value)
}

function handleEnd(value: string): void {
  emit('update:end', value)
  if (props.start > value) emit('update:start', value)
}
</script>

<template>
  <div class="month-range">
    <el-select
      :model-value="start"
      filterable
      style="width: 130px"
      @update:model-value="handleStart"
    >
      <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
    </el-select>
    <span class="range-sep">至</span>
    <el-select :model-value="end" filterable style="width: 130px" @update:model-value="handleEnd">
      <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
    </el-select>
    <div class="quick">
      <el-button link type="primary" size="small" @click="pickRecent(6)">近6月</el-button>
      <el-button link type="primary" size="small" @click="pickRecent(12)">近12月</el-button>
      <el-button link type="primary" size="small" @click="pickRecent(24)">全部</el-button>
    </div>
  </div>
</template>

<style scoped>
.month-range {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.range-sep {
  color: var(--rm-text-secondary);
  font-size: 13px;
}

.quick {
  display: flex;
  align-items: center;
}
</style>
