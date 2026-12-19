/**
 * 模拟数据生成参数（**仅 mock 模式使用**）
 *
 * TODO(后端接入 Step4)：整文件删除，可与 ./generateData.ts 一并移除
 * 详见 docs/backend-integration.md
 */

/** 指标生成规则（模拟数据用） */
export interface GenSpec {
  key: string
  /** 部门 scale=1 时的基准值 */
  base: number
  /** 相对基准值的月度趋势幅度（正值=逐月上升） */
  drift?: number
  /** 周期性波动幅度（相对基准值） */
  wave?: number
  /** 随机噪声绝对幅度 */
  noise: number
  /** 是否按部门规模缩放 */
  scaled?: boolean
  /** 管理质量权重：quality 每高于 1 一个单位，指标增加该值（负数表示质量好则数值更低） */
  quality?: number
  min?: number
  max?: number
}

/** 23 个指标的模拟生成参数 */
export const GEN_SPECS: GenSpec[] = [
  // 维度1：物料和资产盘点
  { key: 'material_total', base: 9200, drift: 0.08, wave: 0.03, noise: 260, scaled: true, min: 2000 },
  { key: 'asset_total', base: 6400, drift: 0.05, wave: 0.02, noise: 200, scaled: true, min: 1500 },
  { key: 'material_managed_rate', base: 96, drift: 0.01, wave: 0.004, noise: 0.5, quality: 14, min: 80, max: 99.9 },
  { key: 'asset_managed_rate', base: 95.4, drift: 0.012, wave: 0.004, noise: 0.5, quality: 14, min: 80, max: 99.9 },
  { key: 'risk_material_managed_rate', base: 91.2, drift: 0.015, wave: 0.008, noise: 0.9, quality: 16, min: 70, max: 99.5 },
  { key: 'risk_asset_managed_rate', base: 90.6, drift: 0.015, wave: 0.008, noise: 0.9, quality: 16, min: 70, max: 99.5 },
  { key: 'material_over_180d', base: 58, drift: -0.1, wave: 0.16, noise: 12, scaled: true, quality: -55, min: 0 },
  { key: 'asset_over_180d', base: 46, drift: -0.08, wave: 0.14, noise: 10, scaled: true, quality: -48, min: 0 },
  { key: 'material_cross_region', base: 27, drift: -0.06, wave: 0.2, noise: 7, scaled: true, quality: -26, min: 0 },
  { key: 'material_cross_pdu', base: 19, drift: -0.05, wave: 0.18, noise: 5, scaled: true, quality: -20, min: 0 },
  { key: 'asset_cross_region', base: 22, drift: -0.05, wave: 0.18, noise: 6, scaled: true, quality: -24, min: 0 },
  { key: 'asset_cross_pdu', base: 14, drift: -0.04, wave: 0.16, noise: 4, scaled: true, quality: -16, min: 0 },
  // 维度2：实验室集中化管理
  { key: 'env_total', base: 260, drift: 0.02, wave: 0.01, noise: 8, scaled: true, min: 60 },
  { key: 'env_centralized_rate', base: 92.5, drift: 0.03, wave: 0.006, noise: 1.2, quality: 22, min: 60, max: 99.9 },
  { key: 'lab_count', base: 34, drift: 0.02, wave: 0.01, noise: 2, scaled: true, min: 8 },
  { key: 'centralized_lab_count', base: 26, drift: 0.06, wave: 0.01, noise: 2, scaled: true, min: 2 },
  { key: 'access_total', base: 520, drift: 0.03, wave: 0.015, noise: 16, scaled: true, min: 100 },
  { key: 'centralized_access_count', base: 410, drift: 0.06, wave: 0.015, noise: 18, scaled: true, min: 60 },
  // 维度3：物料资产在线率
  { key: 'station_offline', base: 36, drift: -0.1, wave: 0.2, noise: 9, scaled: true, quality: -42, min: 0 },
  { key: 'physical_online_rate', base: 97.6, drift: 0.008, wave: 0.003, noise: 0.5, quality: 16, min: 88, max: 99.9 },
  { key: 'physical_pending_return', base: 28, drift: -0.05, wave: 0.18, noise: 8, scaled: true, quality: -30, min: 0 },
  { key: 'physical_unanalyzed_over_1m', base: 45, drift: -0.06, wave: 0.16, noise: 11, scaled: true, quality: -40, min: 0 },
  { key: 'material_abnormal_rfid', base: 12, drift: -0.05, wave: 0.25, noise: 4, scaled: true, quality: -18, min: 0 },
]

/**
 * 刻意注入的异常点，保证页面打开就能看到「轻微 / 严重」告警效果。
 * monthFromEnd：0 表示最新月份，1 表示上一个月，以此类推。
 */
export const ANOMALIES: Array<{ deptId: string; monthFromEnd: number; key: string; value: number }> = [
  { deptId: 'd08', monthFromEnd: 0, key: 'physical_online_rate', value: 93.6 },
  { deptId: 'd04', monthFromEnd: 0, key: 'material_over_180d', value: 168 },
  { deptId: 'd02', monthFromEnd: 0, key: 'station_offline', value: 96 },
  { deptId: 'd06', monthFromEnd: 0, key: 'material_managed_rate', value: 89.2 },
  { deptId: 'd02', monthFromEnd: 1, key: 'asset_cross_region', value: 58 },
  { deptId: 'd05', monthFromEnd: 3, key: 'risk_asset_managed_rate', value: 83.4 },
  { deptId: 'd07', monthFromEnd: 5, key: 'env_centralized_rate', value: 78.5 },
  { deptId: 'd03', monthFromEnd: 8, key: 'physical_pending_return', value: 72 },
  { deptId: 'd06', monthFromEnd: 0, key: 'material_abnormal_rfid', value: 42 },
]
