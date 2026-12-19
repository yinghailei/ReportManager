import type { MetricDef, ReportPayload } from '@/types'
import { DIMENSIONS } from '@/constants/metrics'

/** 生成列头（带单位） */
function metricHeader(metric: MetricDef): string {
  return `${metric.name}（${metric.unit === 'percent' ? '%' : '个'}）`
}

/** 维度工作表名（Excel 限制 31 字符） */
function sheetName(text: string): string {
  return text.slice(0, 31)
}

/**
 * 使用 SheetJS 导出多 Sheet 报表
 * 说明：SheetJS 社区版不支持写入单元格样式，若需要「告警着色」请使用
 * exportExcelStyled（基于 ExcelJS）。
 */
export async function exportWithSheetJS(payload: ReportPayload): Promise<void> {
  const XLSX = await import('xlsx')
  const workbook = XLSX.utils.book_new()

  // ============ 汇总 Sheet ============
  const header = ['部门', ...payload.metrics.map(metricHeader)]
  const dataRows = payload.rows.map((row) => [
    row.deptName,
    ...payload.metrics.map((metric) => row.values[metric.key] ?? null),
  ])
  const summarySheet = XLSX.utils.aoa_to_sheet([
    [`${payload.month} 部门管理指标汇总`],
    header,
    ...dataRows,
  ])
  summarySheet['!cols'] = [{ wch: 16 }, ...payload.metrics.map(() => ({ wch: 18 }))]
  summarySheet['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: header.length - 1 } }]
  XLSX.utils.book_append_sheet(workbook, summarySheet, '汇总')

  // ============ 分维度 Sheet ============
  for (const dimension of DIMENSIONS) {
    const dimensionMetrics = payload.metrics.filter((metric) => metric.dimension === dimension.key)
    if (dimensionMetrics.length === 0) continue
    const dimHeader = ['部门', ...dimensionMetrics.map(metricHeader)]
    const dimRows = payload.rows.map((row) => [
      row.deptName,
      ...dimensionMetrics.map((metric) => row.values[metric.key] ?? null),
    ])
    const sheet = XLSX.utils.aoa_to_sheet([dimHeader, ...dimRows])
    sheet['!cols'] = [{ wch: 16 }, ...dimensionMetrics.map(() => ({ wch: 18 }))]
    XLSX.utils.book_append_sheet(workbook, sheet, sheetName(dimension.name))
  }

  // ============ 告警明细 Sheet ============
  const alertHeader = ['部门', '指标', '数值', '级别', '命中规则', '月份']
  const alertRows = payload.alertDetails.map((item) => [
    item.deptName,
    item.metricName,
    item.value,
    item.level === 'severe' ? '严重' : '轻微',
    item.ruleText,
    item.month,
  ])
  const alertSheet = XLSX.utils.aoa_to_sheet([alertHeader, ...alertRows])
  alertSheet['!cols'] = [{ wch: 16 }, { wch: 24 }, { wch: 12 }, { wch: 10 }, { wch: 26 }, { wch: 12 }]
  XLSX.utils.book_append_sheet(workbook, alertSheet, '告警明细')

  // ============ 元信息 Sheet ============
  const metaRows = Object.entries(payload.meta).map(([key, value]) => [key, value])
  const metaSheet = XLSX.utils.aoa_to_sheet([['报表信息', '内容'], ...metaRows])
  metaSheet['!cols'] = [{ wch: 22 }, { wch: 42 }]
  XLSX.utils.book_append_sheet(workbook, metaSheet, '元信息')

  const filename = `管理指标报表_${payload.month}.xlsx`
  XLSX.writeFile(workbook, filename)
}
