import type { Dataset } from '@/types'

/** 数据集查询参数 */
export interface DatasetQuery {
  /** 加载最近多少个月，默认 24 */
  months?: number
  /** 起始月份（含），格式 YYYY-MM，优先于 months */
  startMonth?: string
  /** 结束月份（含），格式 YYYY-MM */
  endMonth?: string
}

/**
 * 数据集响应
 * 契约与前端 src/types/index.ts 中的 Dataset 完全一致：
 * {
 *   months: string[]                                       // 升序
 *   departments: { id, name }[]
 *   records: { [deptId]: { [month]: { [metricKey]: number } } }
 *   latestMonth: string
 *   cutoffAt: string                                       // 'YYYY-MM-DD HH:mm:ss'
 *   lastRefreshedAt: string
 * }
 */
export type DatasetResponse = Dataset

/** 刷新接口的返回：同步返回最新数据集 */
export type RefreshResponse = Dataset

/**
 * 异步任务式刷新的返回（后端若为重算任务，用此结构）
 * 此时前端需轮询 GET /dataset/refresh/{taskId} 或再次拉取 /dataset
 */
export interface RefreshTaskResponse {
  taskId: string
  status: 'pending' | 'running' | 'done' | 'failed'
  message?: string
}
