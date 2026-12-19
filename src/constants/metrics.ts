import type { MetricDef, MetricDimension } from '@/types'

/** 维度定义（顺序即页面展示顺序） */
export const DIMENSIONS: Array<{
  key: MetricDimension
  name: string
  /** 快捷按钮用简称 */
  shortName: string
  color: string
}> = [
  { key: 'inventory', name: '物料和资产盘点', shortName: '盘点', color: '#3b82f6' },
  { key: 'lab', name: '实验室集中化管理', shortName: '实验室', color: '#10b981' },
  { key: 'online', name: '物料资产在线率', shortName: '在线率', color: '#f59e0b' },
]

/**
 * 23 个管理指标定义
 * 说明：百分比类指标统一以 0-100 的数值存储（如 96.5 表示 96.5%），
 * 因此门限阈值也按同一量纲填写（填 90 即 90%）。
 */
export const METRICS: MetricDef[] = [
  // ==================== 维度1：物料和资产盘点（12 项） ====================
  {
    key: 'material_total',
    name: '总物料数量',
    dimension: 'inventory',
    unit: 'count',
    decimals: 0,
    description: '当月纳入管理的物料条目总数',
    defaultEnabled: false,
  },
  {
    key: 'asset_total',
    name: '总资产数量',
    dimension: 'inventory',
    unit: 'count',
    decimals: 0,
    description: '当月纳入管理的资产条目总数',
    defaultEnabled: false,
  },
  {
    key: 'material_managed_rate',
    name: '总物料纳管率',
    dimension: 'inventory',
    unit: 'percent',
    decimals: 1,
    description: '已纳管物料数量 / 总物料数量',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'lt', value: 95 },
      { level: 'severe', op: 'lt', value: 90 },
    ],
  },
  {
    key: 'asset_managed_rate',
    name: '总资产纳管率',
    dimension: 'inventory',
    unit: 'percent',
    decimals: 1,
    description: '已纳管资产数量 / 总资产数量',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'lt', value: 95 },
      { level: 'severe', op: 'lt', value: 90 },
    ],
  },
  {
    key: 'risk_material_managed_rate',
    name: '风险物料纳管率',
    dimension: 'inventory',
    unit: 'percent',
    decimals: 1,
    description: '风险物料中已纳管的比例',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'lt', value: 90 },
      { level: 'severe', op: 'lt', value: 85 },
    ],
  },
  {
    key: 'risk_asset_managed_rate',
    name: '风险资产纳管率',
    dimension: 'inventory',
    unit: 'percent',
    decimals: 1,
    description: '风险资产中已纳管的比例',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'lt', value: 90 },
      { level: 'severe', op: 'lt', value: 85 },
    ],
  },
  {
    key: 'material_over_180d',
    name: '180天未盘点物料数量',
    dimension: 'inventory',
    unit: 'count',
    decimals: 0,
    description: '连续 180 天未执行盘点的物料条目数',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 60 },
      { level: 'severe', op: 'gt', value: 120 },
    ],
  },
  {
    key: 'asset_over_180d',
    name: '180天未盘点资产数量',
    dimension: 'inventory',
    unit: 'count',
    decimals: 0,
    description: '连续 180 天未执行盘点的资产条目数',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 50 },
      { level: 'severe', op: 'gt', value: 100 },
    ],
  },
  {
    key: 'material_cross_region',
    name: '跨地域挂账物料数量',
    dimension: 'inventory',
    unit: 'count',
    decimals: 0,
    description: '账面归属与实际存放地域不一致的物料数',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 30 },
      { level: 'severe', op: 'gt', value: 60 },
    ],
  },
  {
    key: 'material_cross_pdu',
    name: '跨PDU挂账物料数量',
    dimension: 'inventory',
    unit: 'count',
    decimals: 0,
    description: '账面归属与实际使用 PDU 不一致的物料数',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 20 },
      { level: 'severe', op: 'gt', value: 40 },
    ],
  },
  {
    key: 'asset_cross_region',
    name: '跨地域挂账资产数量',
    dimension: 'inventory',
    unit: 'count',
    decimals: 0,
    description: '账面归属与实际存放地域不一致的资产数',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 25 },
      { level: 'severe', op: 'gt', value: 50 },
    ],
  },
  {
    key: 'asset_cross_pdu',
    name: '跨PDU挂账资产数量',
    dimension: 'inventory',
    unit: 'count',
    decimals: 0,
    description: '账面归属与实际使用 PDU 不一致的资产数',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 15 },
      { level: 'severe', op: 'gt', value: 30 },
    ],
  },

  {
    key: 'material_abnormal_rfid',
    name: '异常RFID物料数量',
    dimension: 'inventory',
    unit: 'count',
    decimals: 0,
    description: 'RFID 标签状态异常（无法识别 / 重复绑定 / 信息不符）的物料条目数',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 10 },
      { level: 'severe', op: 'gt', value: 30 },
    ],
  },

  // ==================== 维度2：实验室集中化管理（6 项） ====================
  {
    key: 'env_total',
    name: '环境总数',
    dimension: 'lab',
    unit: 'count',
    decimals: 0,
    description: '部门下辖的实验室环境总数',
    defaultEnabled: false,
  },
  {
    key: 'env_centralized_rate',
    name: '环境集中化率',
    dimension: 'lab',
    unit: 'percent',
    decimals: 1,
    description: '已集中化环境数 / 环境总数',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'lt', value: 90 },
      { level: 'severe', op: 'lt', value: 80 },
    ],
  },
  {
    key: 'lab_count',
    name: '实验室个数',
    dimension: 'lab',
    unit: 'count',
    decimals: 0,
    description: '部门下辖实验室数量',
    defaultEnabled: false,
  },
  {
    key: 'centralized_lab_count',
    name: '集中化实验室数',
    dimension: 'lab',
    unit: 'count',
    decimals: 0,
    description: '已完成集中化改造的实验室数量',
    defaultEnabled: false,
  },
  {
    key: 'access_total',
    name: '门禁总数',
    dimension: 'lab',
    unit: 'count',
    decimals: 0,
    description: '实验室门禁点位总数',
    defaultEnabled: false,
  },
  {
    key: 'centralized_access_count',
    name: '集中化实验室门禁数',
    dimension: 'lab',
    unit: 'count',
    decimals: 0,
    description: '已纳入集中化管理的门禁点位数量',
    defaultEnabled: false,
  },

  // ==================== 维度3：物料资产在线率（4 项） ====================
  {
    key: 'station_offline',
    name: '基站未在线数量',
    dimension: 'online',
    unit: 'count',
    decimals: 0,
    description: '当月统计周期内未在线的基站数量',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 40 },
      { level: 'severe', op: 'gt', value: 80 },
    ],
  },
  {
    key: 'physical_online_rate',
    name: '实物在线率',
    dimension: 'online',
    unit: 'percent',
    decimals: 1,
    description: '在线实物数量 / 实物总数',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'lt', value: 97 },
      { level: 'severe', op: 'lt', value: 95 },
    ],
  },
  {
    key: 'physical_pending_return',
    name: '待清退实物数量',
    dimension: 'online',
    unit: 'count',
    decimals: 0,
    description: '已进入清退流程但尚未完成的实物数量',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 30 },
      { level: 'severe', op: 'gt', value: 60 },
    ],
  },
  {
    key: 'physical_unanalyzed_over_1m',
    name: '超一个月未分析实物数量',
    dimension: 'online',
    unit: 'count',
    decimals: 0,
    description: '超过一个月未完成在线率分析的实物数量',
    defaultEnabled: true,
    presetRules: [
      { level: 'minor', op: 'gt', value: 50 },
      { level: 'severe', op: 'gt', value: 100 },
    ],
  },
]

/** 指标 key 索引 */
export const METRIC_MAP: Record<string, MetricDef> = METRICS.reduce(
  (acc, metric) => {
    acc[metric.key] = metric
    return acc
  },
  {} as Record<string, MetricDef>,
)

/** 维度索引 */
export const DIMENSION_MAP = DIMENSIONS.reduce(
  (acc, item) => {
    acc[item.key] = item
    return acc
  },
  {} as Record<MetricDimension, (typeof DIMENSIONS)[number]>,
)

/** 按维度获取指标 */
export function getMetricsByDimension(dimension: MetricDimension): MetricDef[] {
  return METRICS.filter((metric) => metric.dimension === dimension)
}

/** 按 key 获取指标定义 */
export function findMetric(key: string): MetricDef | undefined {
  return METRIC_MAP[key]
}

/** 单位展示文本 */
export function getUnitLabel(unit: MetricDef['unit']): string {
  return unit === 'percent' ? '%' : '个'
}
