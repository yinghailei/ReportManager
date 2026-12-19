import type { AlertConfigMap } from '@/types'
import { buildDefaultAlertConfigs } from '@/utils/alertEngine'
import { request } from './client'
import { ENDPOINTS } from './endpoints'
import { USE_MOCK } from './dataset'

/**
 * mock 模式下的"服务端存储"键
 * 与 stores/thresholds.ts 里的 localStorage 键区分开，避免互相干扰
 */
const MOCK_STORAGE_KEY = 'report-manager:mock-thresholds'

function readMock(): AlertConfigMap | null {
  try {
    const raw = localStorage.getItem(MOCK_STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AlertConfigMap
  } catch {
    return null
  }
}

function writeMock(configs: AlertConfigMap): void {
  try {
    localStorage.setItem(MOCK_STORAGE_KEY, JSON.stringify(configs))
  } catch {
    // 忽略隐私模式等存储异常
  }
}

/**
 * 读取门限配置
 * 返回结构与 src/types/index.ts 中的 AlertConfigMap 一致
 */
export async function fetchThresholds(): Promise<AlertConfigMap> {
  if (USE_MOCK) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    return readMock() ?? buildDefaultAlertConfigs()
  }
  return request<AlertConfigMap>(ENDPOINTS.thresholds, { method: 'GET' })
}

/**
 * 保存门限配置（整体覆盖）
 */
export async function saveThresholds(configs: AlertConfigMap): Promise<AlertConfigMap> {
  if (USE_MOCK) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    writeMock(configs)
    return configs
  }
  return request<AlertConfigMap>(ENDPOINTS.thresholds, { method: 'PUT', body: configs })
}

/**
 * 恢复后台内置的推荐门限
 */
export async function resetThresholds(): Promise<AlertConfigMap> {
  if (USE_MOCK) {
    await new Promise((resolve) => setTimeout(resolve, 150))
    const defaults = buildDefaultAlertConfigs()
    writeMock(defaults)
    return defaults
  }
  return request<AlertConfigMap>(ENDPOINTS.thresholdsReset, { method: 'POST' })
}
