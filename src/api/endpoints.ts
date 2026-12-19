/**
 * 接口路径常量（统一维护，便于后端调整网关前缀）
 *
 * ⚠️ 当前未被任何模块 import，不影响现有运行。
 */
export const ENDPOINTS = {
  /** 数据集（部门 × 月份 × 指标） */
  dataset: '/dataset',
  /** 触发数据刷新（每月 15 日 / 手动刷新） */
  datasetRefresh: '/dataset/refresh',
  /** 门限配置读写 */
  thresholds: '/thresholds',
  /** 恢复默认门限 */
  thresholdsReset: '/thresholds/reset',
  /** 指标字典（可选，用于前后端 key 校验） */
  metrics: '/metrics',
  /** 部门列表（可选，通常已包含在 dataset 内） */
  departments: '/departments',
} as const

export type EndpointKey = keyof typeof ENDPOINTS
