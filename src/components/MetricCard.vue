<script setup lang="ts">
import { computed } from 'vue'
import type { AlertLevel, MetricDef } from '@/types'
import { calcChange, formatValue } from '@/utils/calc'
import AlertBadge from './AlertBadge.vue'

const props = defineProps<{
  metric: MetricDef
  value: number | undefined
  prevValue?: number
  alertLevel: AlertLevel
  /** 汇总视图下的告警部门数，如 3/8 */
  alertMeta?: string
  /** 告警悬停提示（命中的部门明细） */
  alertTooltip?: string
  /** 变化方向是否「越小越好」——用于判断涨跌的颜色语义 */
  goodWhenDown?: boolean
}>()

const formatted = computed(() => formatValue(props.value, props.metric))
const change = computed(() => calcChange(props.value, props.prevValue, props.metric))

const alertClass = computed(() => {
  if (props.alertLevel === 'severe') return 'is-severe'
  if (props.alertLevel === 'minor') return 'is-minor'
  return ''
})

/** 环比颜色：数量类默认「涨=不好」，率类默认「涨=好」 */
const changeClass = computed(() => {
  if (!change.value || change.value.trend === 'flat') return 'flat'
  const isUp = change.value.trend === 'up'
  const goodWhenDown = props.goodWhenDown ?? props.metric.unit !== 'percent'
  const isGood = goodWhenDown ? !isUp : isUp
  return isGood ? 'good' : 'bad'
})
</script>

<template>
  <div class="metric-card rm-card" :class="alertClass">
    <div class="mc-head">
      <span class="mc-name">{{ metric.name }}</span>
      <el-tooltip :content="metric.description" placement="top">
        <el-icon class="mc-info"><InfoFilled /></el-icon>
      </el-tooltip>
    </div>

    <div class="mc-value">{{ formatted }}</div>

    <div class="mc-foot">
      <span class="mc-change" :class="changeClass">
        <el-icon v-if="change?.trend === 'up'"><CaretTop /></el-icon>
        <el-icon v-else-if="change?.trend === 'down'"><CaretBottom /></el-icon>
        <el-icon v-else><Minus /></el-icon>
        {{ change ? change.text : '-' }}
      </span>
      <span class="mc-label">环比</span>
      <el-tooltip
        v-if="alertLevel !== 'normal'"
        :content="alertTooltip"
        :disabled="!alertTooltip"
        placement="top"
      >
        <span class="mc-alert">
          <AlertBadge :level="alertLevel" :show-normal="false" />
          <span v-if="alertMeta" class="mc-alert-meta">{{ alertMeta }}</span>
        </span>
      </el-tooltip>
    </div>
  </div>
</template>

<style scoped>
.metric-card {
  padding: 12px 14px;
  border-left: 3px solid transparent;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.metric-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.1);
}

.metric-card.is-minor {
  border-left-color: var(--rm-alert-minor-border);
  background: var(--rm-alert-minor-bg);
}

.metric-card.is-severe {
  border-left-color: var(--rm-alert-severe-border);
  background: var(--rm-alert-severe-bg);
}

.mc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.mc-name {
  font-size: 12.5px;
  color: var(--rm-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mc-info {
  font-size: 13px;
  color: var(--rm-text-secondary);
  opacity: 0.6;
  flex-shrink: 0;
}

.mc-value {
  margin: 8px 0 6px;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}

.mc-foot {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
}

.mc-change {
  display: inline-flex;
  align-items: center;
  gap: 1px;
  font-weight: 600;
}

.mc-change.good {
  color: var(--rm-normal-text);
}

.mc-change.bad {
  color: var(--rm-alert-severe-border);
}

.mc-change.flat {
  color: var(--rm-text-secondary);
}

.mc-label {
  color: var(--rm-text-secondary);
}

.mc-alert {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.mc-alert-meta {
  font-size: 11px;
  font-weight: 600;
  color: var(--rm-text-secondary);
  font-variant-numeric: tabular-nums;
}
</style>
