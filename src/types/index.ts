/** 指标维度 */
export type MetricDimension = 'inventory' | 'lab' | 'online'

/** 指标单位：个 / 百分比（存储为 0-100 的数值） */
export type MetricUnit = 'count' | 'percent'

/** 门限比较运算符 */
export type CompareOp = 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'between' | 'notBetween'

/** 告警级别 */
export type AlertLevel = 'normal' | 'minor' | 'severe'

/** 指标定义 */
export interface MetricDef {
  /** 唯一标识，同时作为数据字段名 */
  key: string
  /** 展示名称 */
  name: string
  /** 所属维度 */
  dimension: MetricDimension
  /** 单位类型 */
  unit: MetricUnit
  /** 小数位 */
  decimals: number
  /** 口径说明 */
  description: string
  /** 是否默认开启门限配置 */
  defaultEnabled: boolean
  /** 内置推荐门限（用于「恢复默认」） */
  presetRules?: PresetRule[]
}

/** 预设门限规则 */
export interface PresetRule {
  level: 'minor' | 'severe'
  op: CompareOp
  value?: number
  min?: number
  max?: number
}

/** 部门 */
export interface Department {
  id: string
  name: string
}

/** 单个月份下所有指标的值 */
export type MetricValues = Record<string, number>

/** 单个部门的月度序列：month(YYYY-MM) -> 指标值集合 */
export type DeptSeries = Record<string, MetricValues>

/** 全量数据集 */
export interface Dataset {
  /** 升序排列的月份列表 */
  months: string[]
  departments: Department[]
  /** deptId -> month -> metricKey -> value */
  records: Record<string, DeptSeries>
  /** 数据截止月份（最新月份） */
  latestMonth: string
  /** 数据截止时间，展示为「数据截止：YYYY-MM-DD」 */
  cutoffAt: string
  /** 最近一次刷新时间 */
  lastRefreshedAt: string
}

/** 单条告警规则 */
export interface AlertRule {
  id: string
  metricKey: string
  level: 'minor' | 'severe'
  op: CompareOp
  /** 单值运算符（gt/gte/lt/lte/eq）使用 */
  value: number | null
  /** 区间运算符（between/notBetween）使用 */
  min: number | null
  max: number | null
  enabled: boolean
}

/** 单个指标的告警配置 */
export interface MetricAlertConfig {
  metricKey: string
  /** 是否启用该指标的门限判定 */
  enabled: boolean
  rules: AlertRule[]
}

/** metricKey -> 指标告警配置 */
export type AlertConfigMap = Record<string, MetricAlertConfig>

/** 告警判定结果 */
export interface AlertResult {
  level: AlertLevel
  /** 命中的规则 */
  matchedRules: AlertRule[]
  /** 命中说明，如「> 120 → 严重」 */
  text: string
}

/** 表格/报表中的一行 */
export interface ReportRow {
  deptId: string
  deptName: string
  values: MetricValues
  /** metricKey -> 告警级别 */
  alerts: Record<string, AlertLevel>
}

/** 告警明细 */
export interface AlertDetail {
  deptId: string
  deptName: string
  month: string
  metricKey: string
  metricName: string
  value: number
  level: 'minor' | 'severe'
  ruleText: string
}

/** 环比/同比结果 */
export interface CompareResult {
  /** 差值 */
  diff: number
  /** 相对变化率（百分比数值），百分比类指标为 null */
  rate: number | null
  /** 百分点差值，百分比类指标专用 */
  pp: number | null
  /** 变化方向 */
  trend: 'up' | 'down' | 'flat'
  /** 展示文本 */
  text: string
}

/** Excel 导出载荷 */
export interface ReportPayload {
  /** 报表月份 */
  month: string
  departments: Department[]
  metrics: MetricDef[]
  rows: ReportRow[]
  alertDetails: AlertDetail[]
  meta: Record<string, string>
}

/** 趋势图单条系列 */
export interface TrendSeries {
  key: string
  name: string
  unit: MetricUnit
  color: string
  values: Array<number | null>
}

/** 趋势图门限参考线 */
export interface ThresholdLine {
  metricKey: string
  level: 'minor' | 'severe'
  value: number
  label: string
}

/** 对比图单条系列（按部门或按指标） */
export interface CompareSeries {
  key: string
  name: string
  color: string
  values: Array<number | null>
  unit: MetricUnit
}

