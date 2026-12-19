import type { Department } from '@/types'

/**
 * 部门档案（**仅 mock 数据生成使用**）
 *
 * scale：业务规模系数，影响「数量类」指标量级
 * quality：管理质量系数，影响「率类」指标水平（>1 更好，<1 更差）
 *
 * TODO(后端接入 Step4)：部门清单改由后端 Dataset.departments 提供后，
 * 本文件可整体删除。页面侧统一从 dataStore.departments 读取，无需改动。
 * 注意：DEPARTMENT_OPTIONS / DEPARTMENT_MAP / DEPT_COLORS / getDeptColor
 * 这四项目前在 src/ 内已无任何引用（死代码），可先行删除。
 */
export interface DeptProfile extends Department {
  scale: number
  quality: number
}

export const DEPARTMENTS: DeptProfile[] = [
  { id: 'd01', name: '研发一部', scale: 1.25, quality: 1.02 },
  { id: 'd02', name: '研发二部', scale: 1.1, quality: 0.98 },
  { id: 'd03', name: '网络产品部', scale: 0.95, quality: 1.05 },
  { id: 'd04', name: '云平台部', scale: 1.35, quality: 0.94 },
  { id: 'd05', name: '测试中心', scale: 0.8, quality: 1.0 },
  { id: 'd06', name: '硬件工程部', scale: 1.05, quality: 0.96 },
  { id: 'd07', name: '解决方案部', scale: 0.7, quality: 1.03 },
  { id: 'd08', name: '运维支持部', scale: 1.15, quality: 0.92 },
]

/** 简洁部门列表（用于下拉框等） */
export const DEPARTMENT_OPTIONS: Department[] = DEPARTMENTS.map(({ id, name }) => ({ id, name }))

/** 部门索引 */
export const DEPARTMENT_MAP: Record<string, Department> = DEPARTMENTS.reduce(
  (acc, item) => {
    acc[item.id] = { id: item.id, name: item.name }
    return acc
  },
  {} as Record<string, Department>,
)

/** 图表配色（按部门顺序循环使用） */
export const DEPT_COLORS = [
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
  '#ec4899',
  '#84cc16',
]

/** 取部门颜色 */
export function getDeptColor(index: number): string {
  return DEPT_COLORS[index % DEPT_COLORS.length]
}
