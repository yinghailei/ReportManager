import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import dayjs from 'dayjs'
import type { Dataset, MetricValues } from '@/types'
import { HISTORY_MONTH_COUNT, buildDataset, createMonthRecord } from '@/mock/generateData'
// TODO(后端接入 Step2)：切换到后端数据源时，删除上一行 mock import，改为：
// import { fetchDataset, refreshDataset } from '@/api/dataset'
import { METRICS, METRIC_MAP } from '@/constants/metrics'

/**
 * 数据集仓库
 * 说明：当前数据由 mock 生成；接入后端时只需把 buildDataset / refresh 内部
 * 换成接口请求，其余页面无需改动。
 *
 * TODO(后端接入 Step2)：异步化改造要点（详见 docs/backend-integration.md）
 * 1) dataset 初始值改为 emptyDataset()，避免 Dataset | null 导致大量 TS 报错
 * 2) 新增 loading / ready / init()，由 main.ts 在挂载前 await
 * 3) App.vue 用 dataStore.ready 做渲染门控，避免空月份渲染出 Invalid Date
 */
export const useDataStore = defineStore('data', () => {
  const dataset = ref<Dataset>(buildDataset())
  // TODO(后端接入 Step2)：改为异步加载，参考实现（取消注释后删除上方一行）：
  // const dataset = ref<Dataset>(emptyDataset())
  // const loading = ref(false)
  // const ready = computed(() => dataset.value.months.length > 0)
  // async function init(): Promise<void> {
  //   loading.value = true
  //   try {
  //     dataset.value = await fetchDataset({ months: HISTORY_MONTH_COUNT })
  //   } finally {
  //     loading.value = false
  //   }
  // }
  const refreshing = ref(false)


  /** 全部月份（升序） */
  const months = computed(() => dataset.value.months)
  /** 月份倒序，用于下拉框（最新在前） */
  const monthsDesc = computed(() => [...dataset.value.months].reverse())
  const departments = computed(() => dataset.value.departments)
  const latestMonth = computed(() => dataset.value.latestMonth)
  const cutoffAt = computed(() => dataset.value.cutoffAt)
  const lastRefreshedAt = computed(() => dataset.value.lastRefreshedAt)

  /** 取某个部门某月的全部指标值 */
  function getValues(deptId: string, month: string): MetricValues {
    return dataset.value.records[deptId]?.[month] ?? {}
  }

  /** 取单个指标值 */
  function getValue(deptId: string, month: string, metricKey: string): number | undefined {
    return dataset.value.records[deptId]?.[month]?.[metricKey]
  }

  /** 取某部门某指标在指定月份区间内的序列 */
  function getSeries(deptId: string, metricKey: string, monthList: string[]): Array<number | null> {
    return monthList.map((month) => {
      const value = getValue(deptId, month, metricKey)
      return value === undefined ? null : value
    })
  }

  /**
   * 汇总某月多个部门
   * - mode = 'sum'（默认）：数量类求和、百分比类取平均，符合「总物料数量」等指标的字面语义
   * - mode = 'average'：全部取平均值，用于查看部门平均水平
   */
  function aggregateMonth(
    month: string,
    deptIds?: string[],
    mode: 'average' | 'sum' = 'sum',
  ): MetricValues {
    const targets = deptIds && deptIds.length > 0 ? deptIds : dataset.value.departments.map((d) => d.id)
    const result: MetricValues = {}
    for (const metric of METRICS) {
      let sum = 0
      let count = 0
      for (const deptId of targets) {
        const value = getValue(deptId, month, metric.key)
        if (value === undefined || Number.isNaN(value)) continue
        sum += value
        count += 1
      }
      if (count === 0) {
        result[metric.key] = 0
        continue
      }
      const useAverage = metric.unit === 'percent' || mode === 'average'
      result[metric.key] = useAverage
        ? Number((sum / count).toFixed(metric.decimals))
        : Math.round(sum)
    }
    return result
  }

  /** 取某部门指标的上月值 */
  function getPrevValue(deptId: string, month: string, metricKey: string): number | undefined {
    const index = dataset.value.months.indexOf(month)
    if (index <= 0) return undefined
    return getValue(deptId, dataset.value.months[index - 1], metricKey)
  }

  /** 取某部门指标去年同期值 */
  function getYoYValue(deptId: string, month: string, metricKey: string): number | undefined {
    const lastYear = dayjs(`${month}-01`).subtract(1, 'year').format('YYYY-MM')
    return getValue(deptId, lastYear, metricKey)
  }

  /** 指标的中文名 */
  function getMetricName(metricKey: string): string {
    return METRIC_MAP[metricKey]?.name ?? metricKey
  }

  /**
   * 模拟手动刷新：生成「当月」数据并置为最新月份
   * 真实场景下这里替换为后端接口调用即可
   *
   * TODO(后端接入 Step2)：替换为触发后端刷新 + 重新拉取，参考实现：
   * async function refresh(): Promise<string> {
   *   refreshing.value = true
   *   try {
   *     dataset.value = await refreshDataset()
   *     return dataset.value.latestMonth
   *   } finally {
   *     refreshing.value = false
   *   }
   * }
   * 注意：若后端是「异步重算任务」（返回 taskId），需要轮询到任务完成后再拉取，
   * 并在此期间保持 refreshing = true，否则用户点击后无任何反馈。
   */
  async function refresh(): Promise<string> {
    refreshing.value = true
    await new Promise((resolve) => setTimeout(resolve, 800))


    const now = dayjs()
    const month = now.format('YYYY-MM')
    const current = dataset.value
    const index = current.months.length
    const monthRecord = createMonthRecord(month, index, HISTORY_MONTH_COUNT, Date.now())

    if (!current.months.includes(month)) {
      current.months.push(month)
    }
    for (const dept of current.departments) {
      current.records[dept.id] = current.records[dept.id] ?? {}
      current.records[dept.id][month] = monthRecord[dept.id]
    }

    const timestamp = now.format('YYYY-MM-DD HH:mm:ss')
    current.latestMonth = month
    current.cutoffAt = timestamp
    current.lastRefreshedAt = timestamp

    refreshing.value = false
    return month
  }

  /**
   * 恢复初始模拟数据
   * TODO(后端接入 Step2)：接入后端后删除本方法；若需保留「重置」能力，
   * 改为重新调用 fetchDataset() 覆盖 dataset。
   */
  function resetDataset(): void {
    dataset.value = buildDataset()
  }

  return {
    dataset,
    refreshing,
    // TODO(后端接入 Step2)：新增暴露以下三项，供 main.ts / App.vue 使用
    // loading,
    // ready,
    // init,
    months,

    monthsDesc,
    departments,
    latestMonth,
    cutoffAt,
    lastRefreshedAt,
    getValues,
    getValue,
    getSeries,
    aggregateMonth,
    getPrevValue,
    getYoYValue,
    getMetricName,
    refresh,
    resetDataset,
  }
})
