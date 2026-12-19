import type { AlertLevel, MetricDef, ReportPayload } from '@/types'
import { DIMENSIONS } from '@/constants/metrics'

const LEVEL_FILL: Record<string, { bg: string; font: string }> = {
  minor: { bg: 'FFFFF3CD', font: 'FFB45309' },
  severe: { bg: 'FFFDE2E2', font: 'FFB91C1C' },
}

/** 写入一个「部门 × 指标」工作表，含两级表头与告警着色 */
function writeDataSheet(
  worksheet: import('exceljs').Worksheet,
  payload: ReportPayload,
  metrics: MetricDef[],
  title: string,
): void {
  worksheet.columns = [{ width: 16 }, ...metrics.map(() => ({ width: 17 }))]

  // 标题
  const titleRow = worksheet.addRow([title])
  worksheet.mergeCells(titleRow.number, 1, titleRow.number, metrics.length + 1)
  titleRow.height = 24
  const titleCell = titleRow.getCell(1)
  titleCell.font = { bold: true, size: 14 }
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' }

  // 一级表头：维度
  const groupRow = worksheet.addRow(['部门', ...metrics.map((metric) => metric.name)])
  groupRow.font = { bold: true, size: 11 }
  groupRow.alignment = { vertical: 'middle', horizontal: 'center' }
  groupRow.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF4FF' } }
    cell.border = { bottom: { style: 'thin', color: { argb: 'FFD6E0F5' } } }
  })

  // 数据行
  for (const row of payload.rows) {
    const dataRow = worksheet.addRow([
      row.deptName,
      ...metrics.map((metric) => {
        const value = row.values[metric.key]
        return value === undefined ? null : value
      }),
    ])
    metrics.forEach((metric, index) => {
      const cell = dataRow.getCell(index + 2)
      cell.numFmt = metric.unit === 'percent' ? '0.0"%"' : '#,##0'
      cell.alignment = { horizontal: 'right' }
      const level: AlertLevel = row.alerts[metric.key] ?? 'normal'
      const style = LEVEL_FILL[level]
      if (style) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.bg } }
        cell.font = { bold: level === 'severe', color: { argb: style.font } }
      }
    })
  }

  worksheet.views = [{ state: 'frozen', xSplit: 1, ySplit: 2 }]
  worksheet.autoFilter = { from: { row: 2, column: 1 }, to: { row: 2, column: metrics.length + 1 } }
}

/** 下载 Blob */
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * 使用 ExcelJS 导出带告警着色的多 Sheet 报表
 */
export async function exportWithExcelJS(payload: ReportPayload): Promise<void> {
  const ExcelJS = (await import('exceljs')).default
  const workbook = new ExcelJS.Workbook()
  workbook.creator = '部门管理指标报表系统'
  workbook.created = new Date()

  // 汇总（全部指标）
  writeDataSheet(
    workbook.addWorksheet('汇总'),
    payload,
    payload.metrics,
    `${payload.month} 部门管理指标汇总`,
  )

  // 分维度
  for (const dimension of DIMENSIONS) {
    const dimensionMetrics = payload.metrics.filter((metric) => metric.dimension === dimension.key)
    if (dimensionMetrics.length === 0) continue
    writeDataSheet(
      workbook.addWorksheet(dimension.name.slice(0, 31)),
      payload,
      dimensionMetrics,
      `${payload.month} ${dimension.name}`,
    )
  }

  // 告警明细
  const alertSheet = workbook.addWorksheet('告警明细')
  alertSheet.columns = [
    { header: '部门', key: 'deptName', width: 16 },
    { header: '指标', key: 'metricName', width: 26 },
    { header: '数值', key: 'value', width: 12 },
    { header: '级别', key: 'level', width: 10 },
    { header: '命中规则', key: 'ruleText', width: 30 },
    { header: '月份', key: 'month', width: 12 },
  ]
  alertSheet.getRow(1).font = { bold: true }
  alertSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF4FF' } }
  for (const item of payload.alertDetails) {
    const row = alertSheet.addRow({
      deptName: item.deptName,
      metricName: item.metricName,
      value: item.value,
      level: item.level === 'severe' ? '严重' : '轻微',
      ruleText: item.ruleText,
      month: item.month,
    })
    const style = LEVEL_FILL[item.level]
    if (style) {
      row.getCell(4).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: style.bg } }
      row.getCell(4).font = { bold: true, color: { argb: style.font } }
    }
  }
  alertSheet.views = [{ state: 'frozen', ySplit: 1 }]

  // 元信息
  const metaSheet = workbook.addWorksheet('元信息')
  metaSheet.columns = [
    { header: '报表信息', key: 'key', width: 24 },
    { header: '内容', key: 'value', width: 46 },
  ]
  metaSheet.getRow(1).font = { bold: true }
  for (const [key, value] of Object.entries(payload.meta)) {
    metaSheet.addRow({ key, value })
  }

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  downloadBlob(blob, `管理指标报表_${payload.month}_告警着色.xlsx`)
}
