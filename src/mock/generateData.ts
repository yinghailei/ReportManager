/**
 * 模拟数据集生成器
 *
 * TODO(后端接入 Step4)：整文件删除
 * ⚠️ 仅用于前端 mock 模式。接入后端后：
 * 1) src/stores/data.ts 改为调用 src/api/dataset.ts 的 fetchDataset() / refreshDataset()
 * 2) 本文件与 ./metricSpecs.ts 可整体删除
 * 3) 同时移除 src/constants/departments.ts
 * 详见 docs/backend-integration.md
 */
import dayjs from 'dayjs'
import type { Dataset, MetricValues } from '@/types'
import { DEPARTMENTS, type DeptProfile } from '@/constants/departments'
import { ANOMALIES, GEN_SPECS, type GenSpec } from './metricSpecs'

/** 生成的历史月份数量 */
export const HISTORY_MONTH_COUNT = 24

/** 32 位伪随机数生成器（可复现） */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return function random(): number {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), 1 | t)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 字符串哈希（FNV-1a），让每个「部门 + 月份」拥有稳定的随机序列 */
function hashString(text: string): number {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function clamp(value: number, min?: number, max?: number): number {
  let result = value
  if (min !== undefined && result < min) result = min
  if (max !== undefined && result > max) result = max
  return result
}

/** 计算单个指标值 */
function computeValue(
  spec: GenSpec,
  dept: DeptProfile,
  monthIndex: number,
  total: number,
  rand: () => number,
): number {
  const base = spec.scaled ? spec.base * dept.scale : spec.base
  const drift = spec.drift ? spec.drift * ((monthIndex - total / 2) / total) : 0
  const wave = spec.wave ? Math.sin((monthIndex / total) * Math.PI * 3) * spec.wave : 0
  const quality = spec.quality ? (dept.quality - 1) * spec.quality : 0
  const noise = (rand() * 2 - 1) * spec.noise
  const raw = base * (1 + drift + wave) + quality + noise
  return clamp(raw, spec.min, spec.max)
}

/** 是否百分比类指标（以 0-100 存储，保留 1 位小数） */
function isPercentMetric(key: string): boolean {
  return key.endsWith('_rate')
}

/** 生成指定月份、全部部门的指标值 */
export function createMonthRecord(
  month: string,
  monthIndex: number,
  total: number,
  salt = 0,
): Record<string, MetricValues> {
  const result: Record<string, MetricValues> = {}
  for (const dept of DEPARTMENTS) {
    const rand = mulberry32(hashString(`${dept.id}|${month}|${salt}`))
    const values: MetricValues = {}
    for (const spec of GEN_SPECS) {
      const raw = computeValue(spec, dept, monthIndex, total, rand)
      values[spec.key] = isPercentMetric(spec.key) ? Number(raw.toFixed(1)) : Math.round(raw)
    }
    result[dept.id] = values
  }
  return result
}

/** 历史月份列表（升序，截止到上一个月，不含当月） */
export function getHistoryMonths(count = HISTORY_MONTH_COUNT): string[] {
  const end = dayjs().subtract(1, 'month').startOf('month')
  const months: string[] = []
  for (let i = count - 1; i >= 0; i -= 1) {
    months.push(end.subtract(i, 'month').format('YYYY-MM'))
  }
  return months
}

/** 构造包含 24 个月静态数据的完整数据集 */
export function buildDataset(): Dataset {
  const months = getHistoryMonths()
  const records: Dataset['records'] = {}
  for (const dept of DEPARTMENTS) {
    records[dept.id] = {}
  }

  months.forEach((month, index) => {
    const monthRecord = createMonthRecord(month, index, months.length)
    for (const dept of DEPARTMENTS) {
      records[dept.id][month] = monthRecord[dept.id]
    }
  })

  // 注入异常点，保证告警样式可见
  for (const anomaly of ANOMALIES) {
    const targetIndex = months.length - 1 - anomaly.monthFromEnd
    if (targetIndex < 0) continue
    const month = months[targetIndex]
    const deptRecord = records[anomaly.deptId]
    if (deptRecord && deptRecord[month]) {
      deptRecord[month][anomaly.key] = anomaly.value
    }
  }

  const latestMonth = months[months.length - 1]
  const cutoffAt = dayjs(`${latestMonth}-15`).format('YYYY-MM-DD HH:mm:ss')

  return {
    months,
    departments: DEPARTMENTS.map(({ id, name }) => ({ id, name })),
    records,
    latestMonth,
    cutoffAt,
    lastRefreshedAt: cutoffAt,
  }
}
