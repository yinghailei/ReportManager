import type {
  AlertConfigMap,
  AlertLevel,
  AlertResult,
  AlertRule,
  CompareOp,
  MetricAlertConfig,
  MetricDef,
} from '@/types'
import { METRICS, METRIC_MAP } from '@/constants/metrics'

/** 运算符下拉选项 */
export const OP_OPTIONS: Array<{ value: CompareOp; label: string }> = [
  { value: 'gt', label: '大于' },
  { value: 'gte', label: '大于等于' },
  { value: 'lt', label: '小于' },
  { value: 'lte', label: '小于等于' },
  { value: 'eq', label: '等于' },
  { value: 'between', label: '介于（含边界）' },
  { value: 'notBetween', label: '不介于（区间外）' },
]

/** 运算符符号，用于自然语言描述 */
export const OP_SYMBOL: Record<CompareOp, string> = {
  gt: '>',
  gte: '≥',
  lt: '<',
  lte: '≤',
  eq: '=',
  between: '介于',
  notBetween: '不介于',
}

export const LEVEL_LABEL: Record<AlertLevel, string> = {
  normal: '正常',
  minor: '轻微',
  severe: '严重',
}

let ruleSeq = 0
/** 生成规则 id */
export function createRuleId(): string {
  ruleSeq += 1
  return `rule_${Date.now().toString(36)}_${ruleSeq}`
}

/**
 * 等值比较容差：按指标小数位计算，避免浮点误差导致「等于」判定失败。
 * 0 位小数 → 0.5；1 位小数 → 0.05
 */
export function ruleTolerance(decimals: number): number {
  return Math.pow(10, -decimals) / 2
}

/** 单条规则是否命中 */
export function matchRule(rule: AlertRule, value: number, decimals: number): boolean {
  if (!rule.enabled) return false
  const tol = ruleTolerance(decimals)
  switch (rule.op) {
    case 'gt':
      return rule.value !== null && value > rule.value + tol
    case 'gte':
      return rule.value !== null && value >= rule.value - tol
    case 'lt':
      return rule.value !== null && value < rule.value - tol
    case 'lte':
      return rule.value !== null && value <= rule.value + tol
    case 'eq':
      return rule.value !== null && Math.abs(value - rule.value) <= tol
    case 'between':
      return rule.min !== null && rule.max !== null && value >= rule.min - tol && value <= rule.max + tol
    case 'notBetween':
      return rule.min !== null && rule.max !== null && (value < rule.min - tol || value > rule.max + tol)
    default:
      return false
  }
}

/** 格式化数值（用于规则描述） */
function formatNumber(num: number, decimals: number, unit: MetricDef['unit']): string {
  const text = num.toFixed(decimals)
  return unit === 'percent' ? `${text}%` : `${text} 个`
}

/** 规则的自然语言描述，如「小于 95.0%」 */
export function describeRule(rule: AlertRule, metric: MetricDef | undefined): string {
  const decimals = metric?.decimals ?? 0
  const unit = metric?.unit ?? 'count'
  const symbol = OP_SYMBOL[rule.op]
  if (rule.op === 'between' || rule.op === 'notBetween') {
    const min = rule.min === null ? '?' : formatNumber(rule.min, decimals, unit)
    const max = rule.max === null ? '?' : formatNumber(rule.max, decimals, unit)
    return `${symbol} ${min} ~ ${max}`
  }
  const val = rule.value === null ? '?' : formatNumber(rule.value, decimals, unit)
  return `${symbol} ${val}`
}

/** 规则校验，返回错误信息；通过返回 null */
export function validateRule(rule: AlertRule, metric: MetricDef | undefined): string | null {
  const isRange = rule.op === 'between' || rule.op === 'notBetween'
  if (isRange) {
    if (rule.min === null || rule.max === null) return '请填写区间的上下限'
    if (rule.min > rule.max) return '区间下限不能大于上限'
  } else if (rule.value === null) {
    return '请填写阈值'
  }
  if (metric?.unit === 'percent') {
    const nums = isRange ? [rule.min, rule.max] : [rule.value]
    for (const num of nums) {
      if (num !== null && (num < 0 || num > 100)) return '百分比指标阈值应在 0 ~ 100 之间'
    }
  }
  return null
}

/**
 * 判定一个指标值的告警级别
 * 规则优先级：严重 > 轻微；未启用或未命中 → 正常
 */
export function evaluateMetric(
  metricKey: string,
  value: number,
  configs: AlertConfigMap,
): AlertResult {
  const metric = METRIC_MAP[metricKey]
  const config = configs[metricKey]
  if (!metric || !config || !config.enabled || config.rules.length === 0) {
    return { level: 'normal', matchedRules: [], text: '' }
  }
  const decimals = metric.decimals
  const matched = config.rules.filter((rule) => matchRule(rule, value, decimals))
  if (matched.length === 0) {
    return { level: 'normal', matchedRules: [], text: '' }
  }
  const severe = matched.filter((rule) => rule.level === 'severe')
  const level: AlertLevel = severe.length > 0 ? 'severe' : 'minor'
  const decisive = severe.length > 0 ? severe : matched
  const text = decisive.map((rule) => describeRule(rule, metric)).join(' 或 ')
  return { level, matchedRules: decisive, text }
}

/** 仅取级别 */
export function getAlertLevel(metricKey: string, value: number, configs: AlertConfigMap): AlertLevel {
  return evaluateMetric(metricKey, value, configs).level
}

/** 由预设规则构建单个指标的默认配置 */
export function buildDefaultConfig(metric: MetricDef): MetricAlertConfig {
  const rules: AlertRule[] = (metric.presetRules ?? []).map((preset) => ({
    id: createRuleId(),
    metricKey: metric.key,
    level: preset.level,
    op: preset.op,
    value: preset.value ?? null,
    min: preset.min ?? null,
    max: preset.max ?? null,
    enabled: true,
  }))
  return {
    metricKey: metric.key,
    enabled: rules.length > 0,
    rules,
  }
}

/** 构建全量默认告警配置 */
export function buildDefaultAlertConfigs(): AlertConfigMap {
  const map: AlertConfigMap = {}
  for (const metric of METRICS) {
    map[metric.key] = buildDefaultConfig(metric)
  }
  return map
}

/** 深拷贝告警配置 */
export function cloneAlertConfigs(configs: AlertConfigMap): AlertConfigMap {
  return JSON.parse(JSON.stringify(configs)) as AlertConfigMap
}
