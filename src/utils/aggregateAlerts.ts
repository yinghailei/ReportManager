import type { AlertConfigMap, AlertLevel, Department } from '@/types'
import { evaluateMetric } from './alertEngine'

/** 单个指标在多个部门上的告警扫描结果 */
export interface MetricAlertScan {
  /** 最高告警级别（无命中为 normal） */
  level: AlertLevel
  /** 触发告警的部门数 */
  deptCount: number
  /** 参与统计的部门总数 */
  totalDepts: number
  /** 命中明细，用于展示具体部门 */
  details: Array<{
    deptId: string
    deptName: string
    value: number
    level: 'minor' | 'severe'
    text: string
  }>
}

/**
 * 跨部门扫描单个指标的告警情况
 *
 * 汇总视图下「合计值」不能直接套用单部门门限（会必然超标），
 * 因此改为逐部门判定后统计命中数量，例如「3/8 个部门超限」。
 *
 * @param metricKey   指标 key
 * @param departments 参与统计的部门列表
 * @param getValue    取某部门该指标值（由调用方注入，避免依赖 store）
 * @param configs     门限配置
 */
export function scanMetricAlerts(
  metricKey: string,
  departments: Department[],
  getValue: (deptId: string) => number | undefined,
  configs: AlertConfigMap,
): MetricAlertScan {
  const details: MetricAlertScan['details'] = []
  let hasSevere = false
  let hasMinor = false

  for (const dept of departments) {
    const value = getValue(dept.id)
    if (value === undefined || Number.isNaN(value)) continue
    const result = evaluateMetric(metricKey, value, configs)
    if (result.level === 'normal') continue
    if (result.level === 'severe') hasSevere = true
    else hasMinor = true
    details.push({
      deptId: dept.id,
      deptName: dept.name,
      value,
      level: result.level,
      text: result.text,
    })
  }

  const level: AlertLevel = hasSevere ? 'severe' : hasMinor ? 'minor' : 'normal'

  return {
    level,
    deptCount: details.length,
    totalDepts: departments.length,
    details,
  }
}

/** 告警计数文本，如 3/8 */
export function formatScanCount(scan: MetricAlertScan): string {
  if (scan.deptCount === 0) return ''
  return `${scan.deptCount}/${scan.totalDepts}`
}

/** 悬停提示文本，如「研发二部 96（> 40 个）；云平台部 50（> 40 个）」 */
export function formatScanTooltip(scan: MetricAlertScan): string {
  if (scan.details.length === 0) return ''
  return scan.details.map((item) => `${item.deptName} ${item.value}（${item.text}）`).join('；')
}