import dayjs from 'dayjs'
import type { CompareResult, MetricDef } from '@/types'

/** 千分位格式化 */
export function formatNumber(value: number, decimals = 0): string {
  const fixed = value.toFixed(decimals)
  const [intPart, decimalPart] = fixed.split('.')
  const withSeparator = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return decimalPart ? `${withSeparator}.${decimalPart}` : withSeparator
}

/** 按指标定义格式化数值（百分比补 % 号） */
export function formatValue(value: number | null | undefined, metric: MetricDef | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '-'
  const decimals = metric?.decimals ?? 0
  const text = formatNumber(value, decimals)
  return metric?.unit === 'percent' ? `${text}%` : text
}

/** 紧凑格式化（图表坐标轴用，不加千分位） */
export function formatCompact(value: number, metric: MetricDef | undefined): string {
  const decimals = metric?.decimals ?? 0
  const suffix = metric?.unit === 'percent' ? '%' : ''
  return `${value.toFixed(decimals)}${suffix}`
}

/**
 * 计算环比 / 同比
 * - 数量类：返回相对变化率（百分比）
 * - 百分比类：返回百分点差值（pp），避免「96.5 到 97.5」被表述成 +1.03% 造成误解
 */
export function calcChange(
  current: number | undefined,
  previous: number | undefined,
  metric: MetricDef | undefined,
): CompareResult | null {
  if (current === undefined || previous === undefined) return null
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return null

  const diff = current - previous
  const isPercent = metric?.unit === 'percent'

  if (isPercent) {
    const pp = Number(diff.toFixed(2))
    const trend: CompareResult['trend'] = Math.abs(pp) < 0.05 ? 'flat' : pp > 0 ? 'up' : 'down'
    const sign = pp > 0 ? '+' : ''
    return {
      diff,
      rate: null,
      pp,
      trend,
      text: trend === 'flat' ? '0.0pp' : `${sign}${pp.toFixed(1)}pp`,
    }
  }

  if (previous === 0) {
    return {
      diff,
      rate: null,
      pp: null,
      trend: diff === 0 ? 'flat' : diff > 0 ? 'up' : 'down',
      text: diff === 0 ? '0.0%' : diff > 0 ? '新增' : '归零',
    }
  }

  const rate = (diff / Math.abs(previous)) * 100
  const rounded = Number(rate.toFixed(2))
  const trend: CompareResult['trend'] = Math.abs(rounded) < 0.05 ? 'flat' : rounded > 0 ? 'up' : 'down'
  const sign = rounded > 0 ? '+' : ''
  return {
    diff,
    rate: rounded,
    pp: null,
    trend,
    text: trend === 'flat' ? '0.0%' : `${sign}${rounded.toFixed(1)}%`,
  }
}

/** 上一个月 */
export function prevMonth(month: string): string {
  return dayjs(`${month}-01`).subtract(1, 'month').format('YYYY-MM')
}

/** 去年同月 */
export function sameMonthLastYear(month: string): string {
  return dayjs(`${month}-01`).subtract(1, 'year').format('YYYY-MM')
}

/** 月份区间（含首尾） */
export function listMonthsBetween(start: string, end: string): string[] {
  const result: string[] = []
  let cursor = dayjs(`${start}-01`)
  const endDate = dayjs(`${end}-01`)
  while (cursor.isBefore(endDate) || cursor.isSame(endDate)) {
    result.push(cursor.format('YYYY-MM'))
    cursor = cursor.add(1, 'month')
  }
  return result
}

/** 2026-10 → 2026年10月 */
export function formatMonthLabel(month: string): string {
  return dayjs(`${month}-01`).format('YYYY年M月')
}

/** 2026-10 → 26/10（图表坐标轴用） */
export function formatMonthShort(month: string): string {
  return dayjs(`${month}-01`).format('YY/MM')
}

/** 2026-10-15 08:30 → 2026-10-15 08:30 */
export function formatDateTime(value: string | undefined): string {
  if (!value) return '-'
  return dayjs(value).format('YYYY-MM-DD HH:mm')
}
