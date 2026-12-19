import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { AlertConfigMap, AlertLevel, AlertResult, MetricAlertConfig } from '@/types'
import { METRICS } from '@/constants/metrics'
import { buildDefaultAlertConfigs, cloneAlertConfigs, evaluateMetric } from '@/utils/alertEngine'

const STORAGE_KEY = 'report-manager:alert-configs:v1'

/**
 * 从 localStorage 读取配置，缺失的指标用默认配置补齐
 *
 * TODO(后端接入 Step3)：改为从后端读取（详见 docs/backend-integration.md）
 * 1) import { fetchThresholds, saveThresholds, resetThresholds } from '@/api/thresholds'
 * 2) const configs = ref<AlertConfigMap>(buildDefaultAlertConfigs())
 *    async function load(): Promise<void> { configs.value = await fetchThresholds() }
 * 3) 在 main.ts 的启动流程中 await 一次 load()
 * 注意：若后端改为「按用户 / 按部门」存门限，只需替换 configs 的来源，
 *       evaluateMetric(metricKey, value, configs) 的签名无需变动。
 */
function loadConfigs(): AlertConfigMap {
  const defaults = buildDefaultAlertConfigs()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaults
    const parsed = JSON.parse(raw) as AlertConfigMap
    if (!parsed || typeof parsed !== 'object') return defaults
    for (const metric of METRICS) {
      const existing = parsed[metric.key]
      if (!existing) {
        parsed[metric.key] = defaults[metric.key]
        continue
      }
      parsed[metric.key] = {
        metricKey: metric.key,
        enabled: Boolean(existing.enabled),
        rules: Array.isArray(existing.rules) ? existing.rules : [],
      }
    }
    return parsed
  } catch {
    return defaults
  }
}

/**
 * 告警门限仓库
 * 规则粒度：全局统一（不区分部门），每个指标可配置多条「条件 + 级别」规则。
 */
export const useThresholdStore = defineStore('thresholds', () => {
  const configs = ref<AlertConfigMap>(loadConfigs())

  /** 已启用门限的指标 key 列表 */
  const enabledKeys = computed(() =>
    METRICS.filter((metric) => configs.value[metric.key]?.enabled).map((metric) => metric.key),
  )

  /** 规则总条数 */
  const totalRuleCount = computed(() =>
    Object.values(configs.value).reduce((sum, config) => sum + (config.enabled ? config.rules.length : 0), 0),
  )

  function getConfig(metricKey: string): MetricAlertConfig | undefined {
    return configs.value[metricKey]
  }

  /** 判定告警级别（全站统一入口） */
  function evaluate(metricKey: string, value: number): AlertResult {
    return evaluateMetric(metricKey, value, configs.value)
  }

  function levelOf(metricKey: string, value: number): AlertLevel {
    return evaluateMetric(metricKey, value, configs.value).level
  }

  /**
   * 保存配置到 localStorage
   *
   * TODO(后端接入 Step3)：改为写后端，参考实现：
   * async function save(next: AlertConfigMap): Promise<void> {
   *   configs.value = await saveThresholds(next)
   * }
   * 调用方 SettingsView.vue 的 handleSave 已是 async，只需 await 即可。
   */
  function save(next: AlertConfigMap): void {
    configs.value = cloneAlertConfigs(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(configs.value))
    } catch {
      // 忽略隐私模式等存储异常
    }
  }

  /**
   * 恢复内置推荐门限
   *
   * TODO(后端接入 Step3)：改为调用后端重置接口：
   * async function reset(): Promise<void> {
   *   configs.value = await resetThresholds()
   * }
   * 若推荐门限由后端维护，则前端 constants/metrics.ts 中的 presetRules 可移除。
   */
  function reset(): void {
    configs.value = buildDefaultAlertConfigs()
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  return {
    configs,
    enabledKeys,
    totalRuleCount,
    getConfig,
    evaluate,
    levelOf,
    save,
    reset,
  }
})
