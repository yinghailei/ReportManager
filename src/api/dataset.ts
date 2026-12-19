import type { Dataset } from '@/types'
import { buildDataset } from '@/mock/generateData'
import { request } from './client'
import { ENDPOINTS } from './endpoints'
import type { DatasetQuery, DatasetResponse, RefreshResponse } from './types'

/**
 * 是否使用本地模拟数据
 * - 未配置 VITE_USE_MOCK 或值不为 'false' → 走 mock（保证现有行为不变）
 * - 配置为 'false' → 走真实后端接口
 */
export const USE_MOCK: boolean = import.meta.env.VITE_USE_MOCK !== 'false'

/**
 * 拉取数据集（部门 × 月份 × 指标）
 *
 * TODO(后端接入)：启用后把 src/stores/data.ts 的 buildDataset() 换成本函数。
 * mock 分支会在接入完成后删除，届时同时移除对 @/mock/generateData 的依赖。
 */
export async function fetchDataset(query: DatasetQuery = {}): Promise<Dataset> {
  if (USE_MOCK) {
    await new Promise((resolve) => setTimeout(resolve, 200))
    return buildDataset()
  }
  return request<DatasetResponse>(ENDPOINTS.dataset, {
    method: 'GET',
    query: query as Record<string, unknown>,
  })
}

/**
 * 触发数据刷新（每月 15 日自动 / 用户手动刷新），返回刷新后的最新数据集
 *
 * 若后端为重算任务（耗时较长），会返回 { taskId, status }，
 * 此时应轮询后再调用 fetchDataset() 获取最新数据。
 */
export async function refreshDataset(): Promise<Dataset> {
  if (USE_MOCK) {
    await new Promise((resolve) => setTimeout(resolve, 800))
    return buildDataset()
  }
  return request<RefreshResponse>(ENDPOINTS.datasetRefresh, { method: 'POST' })
}
