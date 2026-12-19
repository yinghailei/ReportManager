<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AlertConfigMap, MetricAlertConfig, MetricDef } from '@/types'
import { OP_OPTIONS, describeRule, evaluateMetric, validateRule, createRuleId } from '@/utils/alertEngine'
import AlertBadge from './AlertBadge.vue'

const props = withDefaults(
  defineProps<{
    metric: MetricDef
    config: MetricAlertConfig
    showCopy?: boolean
  }>(),
  { showCopy: false },
)

const testerValue = ref<number | null>(null)

const previews = computed(() =>
  props.config.rules.map((rule) => ({
    rule,
    text: describeRule(rule, props.metric),
    error: validateRule(rule, props.metric),
  })),
)

const hasError = computed(() => previews.value.some((item) => item.error !== null))

function addRule(level: 'minor' | 'severe'): void {
  const isPercent = props.metric.unit === 'percent'
  props.config.rules.push({
    id: createRuleId(),
    metricKey: props.metric.key,
    level,
    op: isPercent ? 'lt' : 'gt',
    value: null,
    min: null,
    max: null,
    enabled: true,
  })
  props.config.enabled = true
}

function removeRule(index: number): void {
  props.config.rules.splice(index, 1)
}

function onOpChange(ruleIndex: number): void {
  const rule = props.config.rules[ruleIndex]
  if (rule.op === 'between' || rule.op === 'notBetween') {
    rule.min = rule.value ?? rule.min ?? 0
    rule.max = rule.max ?? (rule.min ?? 0) + 10
  } else {
    rule.value = rule.value ?? rule.min ?? 0
  }
}

function setNumber(ruleIndex: number, field: 'value' | 'min' | 'max', value: number | undefined): void {
  const rule = props.config.rules[ruleIndex]
  rule[field] = typeof value === 'number' && Number.isFinite(value) ? value : null
}

const testResult = computed(() => {
  if (testerValue.value === null || Number.isNaN(testerValue.value)) return null
  const configs = { [props.metric.key]: props.config } as AlertConfigMap
  return evaluateMetric(props.metric.key, testerValue.value, configs)
})
</script>

<template>
  <div class="rule-editor rm-card" :class="{ 'is-off': !config.enabled }">
    <div class="re-head">
      <div class="re-title">
        <span class="re-name">{{ metric.name }}</span>
        <el-tag size="small" :type="metric.unit === 'percent' ? 'warning' : 'info'" effect="plain">
          {{ metric.unit === 'percent' ? '%' : '个' }}
        </el-tag>
        <el-tooltip :content="metric.description" placement="top">
          <el-icon class="re-info"><InfoFilled /></el-icon>
        </el-tooltip>
      </div>
      <div class="re-actions">
        <el-switch v-model="config.enabled" size="small" active-text="启用" inline-prompt />
        <el-button link type="primary" size="small" @click="addRule('minor')">+ 轻微</el-button>
        <el-button link type="danger" size="small" @click="addRule('severe')">+ 严重</el-button>
        <el-button v-if="showCopy" link size="small" @click="$emit('copy')">复制到其他</el-button>
      </div>
    </div>

    <div v-if="config.rules.length === 0" class="re-empty">暂无规则，点击右上角「+ 轻微 / + 严重」添加</div>

    <div v-for="(item, index) in previews" :key="item.rule.id" class="re-row">
      <el-select v-model="item.rule.level" size="small" style="width: 92px">
        <el-option label="轻微" value="minor" />
        <el-option label="严重" value="severe" />
      </el-select>

      <span class="re-when">当值</span>

      <el-select
        v-model="item.rule.op"
        size="small"
        style="width: 150px"
        @change="onOpChange(index)"
      >
        <el-option v-for="op in OP_OPTIONS" :key="op.value" :label="op.label" :value="op.value" />
      </el-select>

      <template v-if="item.rule.op === 'between' || item.rule.op === 'notBetween'">
        <el-input-number
          :model-value="item.rule.min ?? undefined"
          :controls="false"
          size="small"
          style="width: 104px"
          @update:model-value="(v: number | undefined) => setNumber(index, 'min', v)"
        />
        <span class="re-when">~</span>
        <el-input-number
          :model-value="item.rule.max ?? undefined"
          :controls="false"
          size="small"
          style="width: 104px"
          @update:model-value="(v: number | undefined) => setNumber(index, 'max', v)"
        />
      </template>
      <el-input-number
        v-else
        :model-value="item.rule.value ?? undefined"
        :controls="false"
        size="small"
        style="width: 120px"
        @update:model-value="(v: number | undefined) => setNumber(index, 'value', v)"
      />

      <span class="re-unit">{{ metric.unit === 'percent' ? '%' : '个' }}</span>
      <span class="re-then">时</span>

      <AlertBadge :level="item.rule.level" :show-normal="false" />

      <span class="re-preview">{{ item.text }}</span>

      <el-tooltip v-if="item.error" :content="item.error" placement="top">
        <el-icon class="re-error"><WarningFilled /></el-icon>
      </el-tooltip>

      <el-button link type="danger" size="small" class="re-del" @click="removeRule(index)">
        <el-icon><Delete /></el-icon>
      </el-button>
    </div>

    <div v-if="config.rules.length > 0" class="re-tester">
      <span class="re-tester-label">试算</span>
      <el-input-number
        v-model="testerValue"
        :controls="false"
        size="small"
        style="width: 120px"
        placeholder="输入数值"
      />
      <span class="re-unit">{{ metric.unit === 'percent' ? '%' : '个' }}</span>
      <template v-if="testResult">
        <el-icon><Right /></el-icon>
        <AlertBadge :level="testResult.level" />
        <span class="re-preview">{{ testResult.level === 'normal' ? '不触发告警' : `命中：${testResult.text}` }}</span>
      </template>
    </div>

    <div v-if="hasError" class="re-warn">
      <el-icon><WarningFilled /></el-icon>
      存在未填写或不合法的规则，保存前请修正
    </div>
  </div>
</template>

<style scoped>
.rule-editor {
  padding: 12px 14px;
  transition: opacity 0.2s ease;
}

.rule-editor.is-off {
  opacity: 0.62;
}

.re-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.re-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  font-size: 13.5px;
}

.re-info {
  font-size: 13px;
  color: var(--rm-text-secondary);
  opacity: 0.6;
  cursor: help;
}

.re-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.re-empty {
  margin-top: 8px;
  font-size: 12px;
  color: var(--rm-text-secondary);
}

.re-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 10px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--rm-bg);
}

.re-when,
.re-then,
.re-unit {
  font-size: 12px;
  color: var(--rm-text-secondary);
}

.re-preview {
  font-size: 12px;
  color: var(--rm-text-secondary);
}

.re-error {
  color: #ef4444;
  font-size: 14px;
}

.re-del {
  margin-left: auto;
}

.re-tester {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed var(--rm-border);
  font-size: 12px;
}

.re-tester-label {
  color: var(--rm-text-secondary);
  font-weight: 600;
}

.re-warn {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 12px;
  color: #ef4444;
}
</style>

