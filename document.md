# 部门管理指标报表系统 · 开发指导书

> **版本**：v1.0.0 ｜ **更新日期**：2026-11-06
> **代码位置**：`d:\Laya游戏开发项目学习\ReportManager`
> **当前状态**：纯前端模拟数据（未接后端），已预留完整后端接入方案

---

## 目录

| 章节 | 内容 |
|---|---|
| [一、系统概述](#一系统概述) | 业务背景、当前状态、核心能力 |
| [二、快速开始](#二快速开始) | 环境要求、常用命令、访问入口 |
| [三、技术栈](#三技术栈) | 依赖清单与选型说明 |
| [四、功能清单](#四功能清单) | 6 个页面 + 通用能力 + 特色交互 |
| [五、代码结构与文件职责](#五代码结构与文件职责) | 目录树、分层架构、数据流 |
| [六、指标字典（23 项）](#六指标字典23-项) | 指标 key 对照表、口径说明、新增指标 |
| [七、告警门限机制](#七告警门限机制) | 规则模型、判定算法、配置流程 |
| [八、模拟数据机制](#八模拟数据机制) | 生成规则、刷新语义、汇总口径 |
| [九、后端交互改造指南](#九后端交互改造指南) | **接口契约 + 四步切换 + 变更应对手册** |
| [十、开发规范](#十开发规范) | 命名、组件写法、检查清单 |
| [十一、FAQ](#十一faq) | 高频问题排查 |
| [十二、附录](#十二附录) | 文件清单、TODO 速查、变更记录 |

---

## 一、系统概述

### 1.1 业务背景

按月记录与追踪部门的关键管理指标，覆盖 **3 个维度、23 个指标**：

| 维度 | 指标数 | 核心关注 |
|---|---|---|
| 物料和资产盘点 | 13 | 纳管率、超期未盘点、跨地域/跨 PDU 挂账 |
| 实验室集中化管理 | 6 | 环境与门禁的集中化率 |
| 物料资产在线率 | 4 | 基站在线、实物在线率、待清退、超期未分析 |

### 1.2 当前状态

系统目前运行在 **纯前端模拟模式**：

- 数据由 `src/mock/generateData.ts` 用固定随机种子生成，**24 个月 × 8 个部门 × 23 个指标**
- 门限配置保存在浏览器 `localStorage`
- 无登录、无权限、无后端依赖，可作为独立静态站点部署
- **后端接入代码已写好但未启用**（`src/api/` 目录，19 处 `TODO(后端接入` 标记）

### 1.3 核心能力一览

| 能力 | 说明 |
|---|---|
| 指标概览 | 单月 23 项指标卡片 + 环比 + 告警高亮 + 告警清单 |
| 趋势分析 | 时间维度多指标折线，双 Y 轴 ⇄ 分卡片小图，门限参考线 |
| 部门对比 | 同月多部门横向对比，柱状图 + 告警着色表格（环比/同比） |
| 报表导出 | Excel 双版本导出（数据版多 Sheet / 告警着色版） |
| 门限配置 | 两级告警 × 7 种运算符，支持批量选指标、规则复制、试算器 |
| 数据大屏 | 1920×1080 自适应，KPI + 趋势 + 排名 + 告警动态 |
| 主题切换 | 浅色 / 深色 / 跟随系统，localStorage 记忆 |
| 手动刷新 | 生成当月数据并置为最新月份，同步更新截止时间 |

---

## 二、快速开始

### 2.1 环境要求

| 项 | 要求 |
|---|---|
| Node.js | ≥ 20（当前环境 v24.10.0） |
| npm | ≥ 10（当前环境 11.6.1） |
| 浏览器 | Chrome / Edge 最新版（需支持 ES2022） |

### 2.2 常用命令

```bash
npm install          # 安装依赖
npm run dev          # 开发模式 → http://127.0.0.1:5173
npm run build        # 类型检查 + 生产构建（输出 dist/）
npm run preview      # 预览构建产物
npm run typecheck    # 仅类型检查（vue-tsc --noEmit）
```

> `npm run build` 会先执行 `vue-tsc --noEmit`，**类型不通不会产出 dist**。

### 2.3 访问入口

系统使用 **Hash 路由**，可直接静态部署，无需服务端 rewrite 配置。

| 路由 | 页面 |
|---|---|
| `/#/overview` | 指标概览（默认首页） |
| `/#/trend` | 趋势分析 |
| `/#/compare` | 部门对比 |
| `/#/report` | 报表导出 |
| `/#/settings` | 门限配置 |
| `/#/screen` | 数据大屏（独立全屏布局） |

---

### 2.4 VS Code 调试配置

项目已内置 `.vscode/` 配置，打开文件夹即可直接使用。

**调试配置（launch.json）**

| 配置名 | 用途 |
|---|---|
| `Vite Dev Server (Chrome)` | 自动启动 dev server 并打开 Chrome，支持 `.vue` / `.ts` 源码断点 |
| `Attach to Chrome (:9222)` | 附加到已开启远程调试端口的 Chrome |
| `Preview Build (Chrome)` | 调试 `dist/` 构建产物（需先 `npm run build`） |

**任务（tasks.json）**：`dev` / `preview` / `build` / `typecheck`，`preLaunchTask` 会自动拉起对应 npm 脚本。

**使用方式**

1. 按 `F5` → 选 `Vite Dev Server (Chrome)` → 在 `.vue` / `.ts` 中打断点
2. 或按 `Ctrl+Shift+B` 直接构建
3. 附加调试：先以 `chrome.exe --remote-debugging-port=9222` 启动 Chrome，再选 `Attach to Chrome (:9222)`

---

## 三、技术栈

### 3.1 运行时依赖

| 依赖 | 版本 | 用途 |
|---|---|---|
| vue | ^3.5.45 | 框架（组合式 API + `<script setup>`） |
| vue-router | ^4.6.4 | Hash 路由 |
| pinia | ^3.0.4 | 状态管理（3 个 store） |
| element-plus | ^2.14.7 | UI 组件库 |
| @element-plus/icons-vue | ^2.3.2 | 图标（全局注册） |
| echarts | ^6.1.0 | 折线图 / 柱状图 |
| dayjs | ^1.11.23 | 月份运算与格式化 |
| xlsx（SheetJS） | ^0.18.5 | Excel 导出（多 Sheet，无样式） |
| exceljs | ^4.4.0 | Excel 导出（带告警着色） |

### 3.2 开发依赖

| 依赖 | 版本 | 用途 |
|---|---|---|
| vite | ^8.3.6 | 构建工具 |
| @vitejs/plugin-vue | ^6.0.10 | Vue SFC 编译 |
| typescript | ~5.9.0 | 类型系统 |
| vue-tsc | ^3.3.14 | Vue 单文件组件类型检查 |
| @types/node | ^22.10.0 | Node 类型（vite.config.ts 使用） |

### 3.3 选型说明

- **为什么用 Hash 路由**：产物可直接用 `file://` 或任意静态服务器打开，不需要 404 回退配置
- **为什么两个 Excel 库**：SheetJS 社区版**不支持写入单元格样式**，告警橙/红底色只能用 ExcelJS 实现；因此"数据版"用 SheetJS（快、多 Sheet 方便），"着色版"用 ExcelJS
- **为什么不用 SCSS**：主题色通过 CSS 变量（`--rm-*`）实现，纯 CSS 已足够，减少构建依赖
- **ECharts 全量引入**：为简化使用，已在 `vite.config.ts` 中拆成独立 chunk，不影响首屏主包

---

## 四、功能清单

### 4.1 指标概览 `/overview`

| 区域 | 功能 |
|---|---|
| 筛选栏 | 统计月份（默认最新月份）、部门（"全部部门（汇总）"或单部门） |
| 统计徽标 | 严重 N / 轻微 M / 指标总数 23 |
| 指标卡片区 | 按 3 个维度分组，每组一张卡片网格；每张卡片含：指标名、当前值、环比、告警色边框与徽标 |
| 告警清单 | 命中门限的指标列表：指标名 / 级别 / 命中规则 / 数值 |

**汇总口径**：选择「全部部门」时，**数量类指标求和**（如总物料数量 = 全部门合计），**比率类指标取部门均值**。
> **告警口径**：汇总视图不对合计值判定，改为逐部门判定后统计命中数量（如「4/8 个部门超限」），避免合计值必然突破单部门门限而误报。

### 4.2 趋势分析 `/trend`

| 区域 | 功能 |
|---|---|
| 部门 | 单选，默认第一个部门 |
| 指标 | 多选，按维度分组，附维度快捷 chip |
| 月份区间 | 起止月份选择 + 「近6月 / 近12月 / 全部」快捷按钮 |
| 视图切换 | **双轴折线** ⇄ **分卡片小图** |
| 门限参考线 | 虚线标注（橙=轻微、红=严重），**选中指标 ≤ 2 个时才绘制** |
| 数据缩放 | 月份 > 12 时自动出现 dataZoom 滑块 |
| 拥挤提示 | 选中指标 > 8 个时顶部出现警告条 |

**双轴规则**：同时存在数量类与百分比类指标时，左轴=数量（个）、右轴=百分比（%）；
若全为百分比指标，则主轴自动切换为百分比并自适应下限（避免 95%~99% 的波动被 0~100 压平）。

**分卡片模式**：每个指标一张独立小卡片，含当前值、环比、迷你面积图、告警徽标。

### 4.3 部门对比 `/compare`

| 区域 | 功能 |
|---|---|
| 月份 | 默认最新月份 |
| 部门 | 多选，默认全选，支持全选/清空 |
| 指标 | 多选，默认 3 项（总物料纳管率、总资产纳管率、实物在线率） |
| 表格显示 | 环比 / 同比 复选框，控制单元格内副行文字 |
| 柱状图 | 分组柱状图，X 轴为部门，每个指标一组柱子 |
| 明细表 | 行=部门、列=指标；单元格显示数值 + 环比/同比 + 告警底色与左侧色条 |

### 4.4 报表导出 `/report`

| 区域 | 功能 |
|---|---|
| 筛选 | 月份、部门（默认全选）、指标（默认全部 23 项） |
| 实时统计 | 显示"X 个部门 · Y 项指标 · 共 Z 个数据单元格"+ 告警数量徽标 |
| 预览表 | 与对比页同款表格（不含环比/同比） |
| **导出 Excel（告警着色）** | 基于 ExcelJS：多 Sheet + 冻结窗格 + 自动筛选 + 告警单元格填色 |
| **导出 Excel（数据版）** | 基于 SheetJS：多 Sheet 纯数据，体积小、速度快 |

**Excel 结构**（两个版本一致）：`汇总` / `维度1-物料和资产盘点` / `维度2-实验室集中化管理` / `维度3-物料资产在线率` / `告警明细` / `元信息`

### 4.5 门限配置 `/settings`

采用**两步式**流程：

**步骤 1 · 选择指标**
- 按 3 个维度分组的复选框网格
- 支持：搜索指标名、分组全选/取消、一键全选、一键清空
- 已配置门限的指标带「已配置」标签；显示"已选 N / 23"

**步骤 2 · 配置规则**
- 每个指标一张编辑器卡片：启用开关、`+轻微`、`+严重`、`复制到其他`
- 每条规则一行：级别下拉 + 运算符下拉 + 数值输入（或区间上下限）+ 自然语言预览
- **试算器**：输入任意数值，实时显示会命中哪一级告警
- **复制到其他**：把当前指标的全部规则批量套用到其他已选指标
- 工具栏：返回选择 / 重新载入 / 恢复默认 / 保存配置
- 顶部显示"有未保存的修改"，底部实时统计"不合法规则数"

### 4.6 数据大屏 `/screen`

独立全屏布局，1920×1080 设计稿 + `transform: scale()` 自适应缩放，固定深色。

| 位置 | 内容 |
|---|---|
| 顶部 | 标题、数据截止月份、刷新时间、实时时钟、返回系统 |
| 左列 | 3 个维度各取前 4 项指标，数值按告警级别变色 |
| 中列 | 关键指标 12 个月趋势图 + 各部门实物在线率排名柱状图 |
| 右列 | 告警动态列表（最多 12 条）+ 部门在线率排行榜 |

### 4.7 通用能力

| 能力 | 位置 | 说明 |
|---|---|---|
| 手动刷新 | 顶栏 | 生成当月数据并置为最新月份，更新"数据截止/最近刷新"时间，各页面月份自动跟随 |
| 主题切换 | 顶栏 | 浅色 / 深色 / 跟随系统，localStorage 记忆，大屏固定深色 |
| 侧栏折叠 | 顶栏 | 展开 208px / 折叠 64px |
| 告警着色 | 全站 | 卡片左边框+底色、表格单元格底色+左侧色条、趋势图虚线、大屏数值变色 |
| 环比/同比 | 对比页表格 | 数量类用 `%` 变化，百分比类用 **pp（百分点）** |

### 4.8 特色交互

1. **维度快捷选择**：指标选择器下方一排 chip（`全部 23` / `盘点 13` / `实验室 6` / `在线率 4` / `清空`），点击即**只选中该维度全部指标**，当前选择恰好等于某维度时高亮
2. **规则试算器**：配置门限时可输入任意数值验证判定结果，避免"配了规则但不知是否生效"
3. **规则复制**：把已调好的门限规则一键批量应用到其他指标，再按需微调数值
4. **门限参考线**：趋势图上直接画出告警阈值虚线，直观看出何时越线

---

## 五、代码结构与文件职责

### 5.1 完整目录树（括号内为行数）

```
ReportManager/
├─ index.html
├─ package.json                      依赖与脚本
├─ vite.config.ts                    构建配置 + /api 代理（已注释预留）
├─ tsconfig.json                     TS 配置（路径别名 @/* → src/*）
├─ .env.development / .env.production / .env.example   环境变量
├─ README.md                         项目简介
├─ document.md                       本文档
├─ docs/backend-integration.md       后端接入速查
├─ public/favicon.svg
└─ src/
   ├─ main.ts                  (39)  应用入口：注册 pinia/router/EP/图标、初始化主题
   ├─ App.vue                  (36)  根组件：全屏路由（大屏）与普通布局分流
   ├─ env.d.ts                 (12)  Vite 客户端类型 + 模块声明
   │
   ├─ api/                           ★ 后端接入层（当前未被引用）
   │  ├─ client.ts            (153)  fetch 封装：超时/错误/token/401
   │  ├─ endpoints.ts          (21)  接口路径常量
   │  ├─ types.ts              (38)  请求与响应 DTO
   │  ├─ dataset.ts            (43)  fetchDataset / refreshDataset（含 mock 分支）
   │  └─ thresholds.ts         (66)  门限读写（含 mock 分支）
   │
   ├─ types/index.ts          (174)  全部类型定义（Dataset / AlertRule / ReportRow…）
   ├─ constants/
   │  ├─ metrics.ts           (332)  23 个指标字典 + 3 个维度定义 + 默认门限
   │  └─ departments.ts        (57)  8 个部门档案（仅 mock 生成用）
   │
   ├─ mock/                           ★ 模拟数据源（接入后端后可整体删除）
   │  ├─ generateData.ts      (137)  24 个月数据生成 + 异常点注入
   │  └─ metricSpecs.ts        (71)  生成参数表 + ANOMALIES
   │
   ├─ stores/                         状态层（唯一数据源）
   │  ├─ data.ts              (193)  数据集、聚合、环比/同比、手动刷新
   │  ├─ thresholds.ts        (121)  门限规则 + localStorage 持久化
   │  └─ app.ts                (64)  主题模式、侧栏折叠
   │
   ├─ utils/                          纯函数能力层
   │  ├─ alertEngine.ts       (179)  规则引擎：matchRule / evaluateMetric / describeRule / validateRule
   │  ├─ calc.ts              (115)  formatValue / calcChange / prevMonth / formatMonthLabel
   │  ├─ exportXlsx.ts         (74)  SheetJS 多 Sheet 导出
   │  └─ exportExcelStyled.ts (147)  ExcelJS 带告警着色导出
   │
   ├─ router/index.ts          (59)  路由 + NAV_ROUTES（侧边导航配置）
   ├─ layouts/DefaultLayout.vue(270) 侧边栏 + 顶栏（截止时间/刷新/主题/大屏入口）
   ├─ styles/global.css              主题 CSS 变量、卡片、告警样式、筛选栏
   │
   ├─ components/                    可复用组件
   │  ├─ EChart.vue            (61)  ECharts 容器（自适应 + 自动销毁）
   │  ├─ TrendChart.vue       (152)  双 Y 轴折线 + 门限虚线
   │  ├─ SmallMultipleCharts.vue(190) 分卡片小图网格
   │  ├─ CompareChart.vue      (97)  分组柱状图
   │  ├─ DeptMetricTable.vue  (226)  告警着色表格（环比/同比）
   │  ├─ MetricCard.vue       (140)  概览页指标卡片
   │  ├─ AlertBadge.vue        (53)  正常/轻微/严重徽标
   │  ├─ MetricSelect.vue     (244)  按维度分组的指标多选 + 维度快捷 chip
   │  ├─ MonthRangePicker.vue  (79)  月份区间选择
   │  └─ ThresholdRuleEditor.vue(276) 门限规则编辑器 + 试算器
   │
   └─ views/                         页面
      ├─ OverviewView.vue     (214)  指标概览
      ├─ TrendView.vue        (213)  趋势分析
      ├─ CompareView.vue      (187)  部门对比
      ├─ ReportView.vue       (256)  报表导出
      ├─ SettingsView.vue     (367)  门限配置
      └─ ScreenView.vue       (531)  数据大屏
```

### 5.2 五层架构

```
┌───────────────────────────────────────────────┐
│ 视图层  src/views/         页面编排：筛选条件 + 区块组合      │
│         ↓ props / emit                         │
│ 组件层  src/components/    可复用 UI：图表 / 表格 / 选择器    │
│         ↓ store 调用                            │
│ 状态层  src/stores/        唯一数据源：数据、门限、主题        │
│         ↓ 纯函数调用                             │
│ 能力层  src/utils/         规则引擎 / 格式化 / 导出           │
│         ↓                                       │
│ 数据层  src/mock/  或  src/api/     ★ 唯一可替换的一层        │
└───────────────────────────────────────────────┘
```

**核心约束**：视图层与组件层**只能**通过 store 取数，禁止直接 import `mock/` 或 `api/`。
因此后端接入时视图与组件零改动。

### 5.3 数据流

```
mock/generateData.buildDataset()
          │
          ▼
stores/data.ts  dataset ──┬─ getValues(deptId, month)
  (ref<Dataset>)          ├─ getSeries(deptId, metric, months)
                          ├─ aggregateMonth(month, deptIds, mode)
                          ├─ getPrevValue / getYoYValue
                          └─ refresh() / latestMonth / cutoffAt
                                    │
                                    ▼
        ┌───────────────┬───────────────┬──────────────┐
        │ Overview      │ Trend         │ Compare      │
        │ Report        │ Screen        │ Settings     │
        └───────────────┴───────────────┴──────────────┘
                                    │
stores/thresholds.ts  configs ──────┤ evaluate(metricKey, value) → AlertResult
  (localStorage)                    ▼
                          alertEngine.evaluateMetric()
                                    │
                                    ▼
                    告警级别 → 卡片边框 / 表格底色 / 门限虚线 / 大屏变色
```

### 5.4 关键文件详解

| 文件 | 职责 | 关键导出 |
|---|---|---|
| `constants/metrics.ts` | 指标与维度的唯一字典 | `METRICS`(23)、`DIMENSIONS`、`METRIC_MAP`、`getMetricsByDimension` |
| `types/index.ts` | 全站类型契约 | `Dataset`、`MetricDef`、`AlertRule`、`AlertConfigMap`、`ReportRow`、`TrendSeries` |
| `utils/alertEngine.ts` | 规则判定（无副作用） | `matchRule`、`evaluateMetric`、`describeRule`、`validateRule`、`buildDefaultAlertConfigs` |
| `stores/data.ts` | 数据访问唯一入口 | `months`、`departments`、`latestMonth`、`getValue(s)`、`aggregateMonth`、`refresh` |
| `stores/thresholds.ts` | 门限唯一入口 | `configs`、`evaluate`、`levelOf`、`save`、`reset` |
| `utils/calc.ts` | 格式化与时间计算 | `formatValue`、`calcChange`、`prevMonth`、`formatMonthLabel`、`listMonthsBetween` |
| `router/index.ts` | 路由与导航 | `NAV_ROUTES`（侧栏据此渲染，新增页面只改这里） |

---

## 六、指标字典（23 项）

**唯一来源**：`src/constants/metrics.ts`。新增/修改指标只改这一个文件。

### 6.1 维度 1 · 物料和资产盘点（13 项）

| key | 名称 | 单位 | 内置默认门限 |
|---|---|---|---|
| `material_total` | 总物料数量 | 个 | 不启用 |
| `asset_total` | 总资产数量 | 个 | 不启用 |
| `material_managed_rate` | 总物料纳管率 | % | < 95 轻微 / < 90 严重 |
| `asset_managed_rate` | 总资产纳管率 | % | < 95 / < 90 |
| `risk_material_managed_rate` | 风险物料纳管率 | % | < 90 / < 85 |
| `risk_asset_managed_rate` | 风险资产纳管率 | % | < 90 / < 85 |
| `material_over_180d` | 180天未盘点物料数量 | 个 | > 60 / > 120 |
| `asset_over_180d` | 180天未盘点资产数量 | 个 | > 50 / > 100 |
| `material_cross_region` | 跨地域挂账物料数量 | 个 | > 30 / > 60 |
| `material_cross_pdu` | 跨PDU挂账物料数量 | 个 | > 20 / > 40 |
| `asset_cross_region` | 跨地域挂账资产数量 | 个 | > 25 / > 50 |
| `asset_cross_pdu` | 跨PDU挂账资产数量 | 个 | > 15 / > 30 |
| `material_abnormal_rfid` | 异常RFID物料数量 | 个 | > 10 / > 30 |

### 6.2 维度 2 · 实验室集中化管理（6 项）

| key | 名称 | 单位 | 内置默认门限 |
|---|---|---|---|
| `env_total` | 环境总数 | 个 | 不启用 |
| `env_centralized_rate` | 环境集中化率 | % | < 90 / < 80 |
| `lab_count` | 实验室个数 | 个 | 不启用 |
| `centralized_lab_count` | 集中化实验室数 | 个 | 不启用 |
| `access_total` | 门禁总数 | 个 | 不启用 |
| `centralized_access_count` | 集中化实验室门禁数 | 个 | 不启用 |

### 6.3 维度 3 · 物料资产在线率（4 项）

| key | 名称 | 单位 | 内置默认门限 |
|---|---|---|---|
| `station_offline` | 基站未在线数量 | 个 | > 40 / > 80 |
| `physical_online_rate` | 实物在线率 | % | < 97 / < 95 |
| `physical_pending_return` | 待清退实物数量 | 个 | > 30 / > 60 |
| `physical_unanalyzed_over_1m` | 超一个月未分析实物数量 | 个 | > 50 / > 100 |

> **维度 3 不含「总物料数量 / 总资产数量」**，这两项已在维度 1 中定义，避免重复统计。

### 6.4 百分比口径（重要）

- 百分比类指标以 **0–100 的数值存储**，例如 `96.5` 表示 96.5%
- 展示时由 `formatValue()` 补 `%` 号
- **门限阈值也按同一量纲填写**（想设 90% 就填 `90`，不是 `0.9`）
- 若后端返回 0–1，必须在 api 适配层 `× 100`（详见 9.8）

### 6.5 新增一个指标的 4 步操作

1. **定义指标**：在 `src/constants/metrics.ts` 的 `METRICS` 数组追加一项
   ```ts
   {
     key: 'material_lost',          // 全局唯一，snake_case
     name: '丢失物料数量',
     dimension: 'inventory',        // inventory | lab | online
     unit: 'count',                 // count | percent
     decimals: 0,
     description: '当月登记为丢失状态的物料条目数',
     defaultEnabled: true,
     presetRules: [
       { level: 'minor', op: 'gt', value: 5 },
       { level: 'severe', op: 'gt', value: 20 },
     ],
   }
   ```
2. **（仅 mock 模式）** 在 `src/mock/metricSpecs.ts` 的 `GEN_SPECS` 加一行生成参数，否则图表上该指标全为 `0`
3. **后端提供数据**：`Dataset.records[deptId][month]['material_lost'] = 数值`
4. 无需改任何页面 —— 选择器、卡片、表格、图表、门限配置会自动包含新指标

---

## 七、告警门限机制

### 7.1 规则数据模型

每个指标可配置**多条**规则，一条规则 = 级别 + 条件：

```ts
interface AlertRule {
  id: string
  metricKey: string
  level: 'minor' | 'severe'      // 轻微 / 严重
  op: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'between' | 'notBetween'
  value: number | null           // 单值运算符使用
  min: number | null             // 区间运算符使用
  max: number | null
  enabled: boolean
}

interface MetricAlertConfig {
  metricKey: string
  enabled: boolean               // 该指标是否参与判定
  rules: AlertRule[]
}
```

**运算符对照**

| op | 含义 | 语义 |
|---|---|---|
| `gt` | 大于 | 值 > 阈值 时告警 |
| `gte` | 大于等于 | 值 ≥ 阈值 时告警 |
| `lt` | 小于 | 值 < 阈值 时告警 |
| `lte` | 小于等于 | 值 ≤ 阈值 时告警 |
| `eq` | 等于 | 与阈值相等（带容差）时告警 |
| `between` | 介于（含边界） | 值落在 [min, max] 内时告警 |
| `notBetween` | 不介于 | 值落在 [min, max] 外时告警 |

### 7.2 判定算法

```
输入：metricKey、value、全部指标配置
1. 若该指标未启用、无规则 → 返回 normal
2. 遍历规则，筛出命中的（enabled === true 且条件成立）
3. 命中集合中：
   - 存在 severe 规则 → severe
   - 否则存在 minor 规则 → minor
   - 否则 → normal
```

**关键规则**

- **严重优先**：同一指标可同时配"≥100 严重 / ≥80 轻微"，值 120 会判为严重而非轻微
- **容差判定**：`eq` 使用 `10^(-decimals)/2` 作为容差（0 位小数 0.5，1 位小数 0.05），避免浮点误差
- 判定入口统一为 `thresholdStore.evaluate(metricKey, value)`，全站无第二处实现

### 7.3 配置流程

```
步骤1 选择指标
  ├ 按维度分组勾选 / 搜索 / 分组全选 / 一键全选 / 一键清空
  └ 显示"已选 N / 23"，已配置的指标带标签

步骤2 配置规则
  ├ 每个指标：启用开关 +「+轻微」+「+严重」+「复制到其他」
  ├ 每条规则：级别 ▼ + 运算符 ▼ + 数值（区间则两个输入框）
  ├ 自然语言预览：「当值 > 60 个 时 → 轻微」
  ├ 试算器：输入任意数值 → 立即显示命中级别与规则
  └ 保存 → 校验通过后写入；恢复默认 → 回到内置推荐值
```

**校验规则**：单值运算符必须填数值；区间必须 `min ≤ max`；百分比指标阈值须在 0–100 内。

### 7.4 告警呈现位置

| 位置 | 表现 |
|---|---|
| 概览卡片 | 左边框 + 背景色（橙/红）+ 右上角徽标 |
| 表格单元格 | 单元格底色 + 左侧 3px 色条 + 悬停提示命中规则 |
| 趋势图 | 门限虚线（橙=轻微、红=严重），仅当选中指标 ≤ 2 个时绘制 |
| 大屏 | KPI 数值变色 + 告警动态列表 |
| 告警清单 | 概览页底部表格 + 报表页统计徽标 |

### 7.5 持久化

- **当前**：`localStorage['report-manager:alert-configs:v1']`
- 结构：`AlertConfigMap`（`metricKey → MetricAlertConfig`）
- 读取时对缺失指标用内置默认值补齐，保证版本升级不丢配置
- 接入后端后改为 `GET / PUT /thresholds`（见第九章）

---

## 八、模拟数据机制

### 8.1 生成规则

| 项 | 说明 |
|---|---|
| 月份范围 | 截止到**上一个月**，往前推 24 个月（不含当月） |
| 部门 | `src/constants/departments.ts` 中 8 个，带 `scale`（规模系数）与 `quality`（质量系数） |
| 随机种子 | 每个 `部门 + 月份` 用 FNV-1a 哈希作为种子 → **数据可复现，刷新页面不变** |
| 趋势 | `drift`（线性趋势）+ `wave`（正弦周期）+ `noise`（噪声） |
| 异常注入 | `ANOMALIES` 表在指定月份对指定部门写入越界值，保证打开页面即可看到轻微/严重告警 |

### 8.2 刷新语义

```
点击「手动刷新」→ 等待 800ms（模拟请求）→ 生成「当月」数据
                → 若当月已存在则覆盖 → 置为 latestMonth
                → cutoffAt / lastRefreshedAt 更新为当前时间
                → 各页面通过 watch 自动跟随最新月份
```

### 8.3 汇总口径

`aggregateMonth(month, deptIds?, mode)`：

| mode | 数量类 | 百分比类 |
|---|---|---|
| `sum`（默认） | 求和 | 平均值 |
| `average` | 各部门平均值 | 各部门平均值 |

概览页与大屏使用默认的 `sum`：数量类展示全部门合计，比率类展示部门均值；汇总视图的告警由 `src/utils/aggregateAlerts.ts` 的 `scanMetricAlerts()` 逐部门判定后统计。

---

## 九、后端交互改造指南

> **本系统的设计前提**：所有数据访问都收敛在 2 个 store 里。
> 因此接入后端时，**6 个页面 + 9 个组件零改动**，只需改 `stores/` 并启用 `src/api/`。

### 9.1 改造总览：19 处 TODO 定位

全局搜索：`grep -rn "TODO(后端接入" src/ vite.config.ts`

| 步骤 | 文件 | 行号 | 改造内容 |
|---|---|---|---|
| **Step 1** | `vite.config.ts` | 15 | 启用 `/api` 代理 |
| | `.env.development` / `.env.production` | 11-12 | `VITE_API_BASE_URL`、`VITE_USE_MOCK` |
| **Step 2** | `src/stores/data.ts` | 6 | import 改为 `@/api/dataset` |
| | | 15 | store 异步化改造要点说明 |
| | | 22 | `buildDataset()` → `emptyDataset()` + `init()` |
| | | 119 | `refresh()` 改为调后端 |
| | | 162 | `resetDataset()` 处理 |
| | | 172 | `return` 需新增暴露 `init`/`ready`/`loading` |
| | `src/main.ts` | 29 | 先 `await init()` 再挂载 |
| | `src/App.vue` | 6 | `ready` 渲染门控 + 骨架屏 |
| | `src/views/TrendView.vue` | 25 | 补 `watch` 兜底（唯一缺失的页面） |
| **Step 3** | `src/stores/thresholds.ts` | 12 | `loadConfigs()` → `fetchThresholds()` |
| | | 78 | `save()` → `saveThresholds()` |
| | | 96 | `reset()` → `resetThresholds()` |
| **Step 4** | `src/mock/generateData.ts` | 4 | 整文件删除 |
| | `src/mock/metricSpecs.ts` | 4 | 整文件删除 |
| | `src/constants/departments.ts` | 9 | 部门改由后端提供，本文件删除 |
| **辅助** | `src/api/client.ts` | 41 | token 读取方式 |
| | | 111 | 401 跳转处理 |
| | `src/api/dataset.ts` | 17 | 与 store 对接说明 |

### 9.2 接口清单（REST）

| 方法 | 路径 | 入参 | 返回 | 前端调用点 |
|---|---|---|---|---|
| GET | `/dataset` | `months` / `startMonth` / `endMonth` | `Dataset` | `dataStore.loadDataset()` |
| POST | `/dataset/refresh` | — | `Dataset` 或 `{ taskId, status }` | `dataStore.refresh()` |
| GET | `/thresholds` | — | `AlertConfigMap` | `thresholdStore.load()` |
| PUT | `/thresholds` | `AlertConfigMap` | `AlertConfigMap` | `thresholdStore.save()` |
| POST | `/thresholds/reset` | — | `AlertConfigMap` | `thresholdStore.reset()` |
| GET | `/metrics`（可选） | — | `MetricDef[]` | 启动时校验 key 一致性 |
| GET | `/departments`（可选） | — | `Department[]` | 通常已含在 Dataset 中 |

### 9.3 数据契约

#### Dataset（最重要）

```json
{
  "months": ["2024-11", "2024-12", "...", "2026-10"],
  "departments": [{ "id": "d01", "name": "研发一部" }],
  "records": {
    "d01": {
      "2026-10": { "material_total": 9290, "material_managed_rate": 96.5 }
    }
  },
  "latestMonth": "2026-10",
  "cutoffAt": "2026-10-15 00:00:00",
  "lastRefreshedAt": "2026-10-15 00:00:00"
}
```

| 字段 | 约束 |
|---|---|
| `months` | **升序**数组，`latestMonth` 必须是最后一个 |
| `records` | 三层嵌套 `deptId → month → metricKey → number` |
| 数值 | 百分比类为 **0–100**；数量类为整数 |
| 时间 | 格式 `YYYY-MM-DD HH:mm:ss` |

#### AlertConfigMap

```json
{
  "material_over_180d": {
    "metricKey": "material_over_180d",
    "enabled": true,
    "rules": [{
      "id": "rule_1",
      "metricKey": "material_over_180d",
      "level": "minor",
      "op": "gt",
      "value": 60,
      "min": null,
      "max": null,
      "enabled": true
    }]
  }
}
```

#### metricKey 清单

> 必须是这 23 个之一，**拼错不会报错，只会让该列静默显示 `-`**。
>
> `material_total` `asset_total` `material_managed_rate` `asset_managed_rate` `risk_material_managed_rate` `risk_asset_managed_rate` `material_over_180d` `asset_over_180d` `material_cross_region` `material_cross_pdu` `asset_cross_region` `asset_cross_pdu` `material_abnormal_rfid` `env_total` `env_centralized_rate` `lab_count` `centralized_lab_count` `access_total` `centralized_access_count` `station_offline` `physical_online_rate` `physical_pending_return` `physical_unanalyzed_over_1m`

### 9.4 环境变量与代理

配置文件：根目录 `.env.development` / `.env.production` / `.env.local`（不提交）

```bash
VITE_API_BASE_URL=/api    # 接口基地址
VITE_USE_MOCK=true        # true=走 mock，false=走真实接口
```

**Vite 加载优先级**：`.env.[mode].local` > `.env.local` > `.env.[mode]` > `.env`

**代理配置**（`vite.config.ts`，已注释预留）：

```ts
server: {
  proxy: {
    '/api': {
      target: 'http://127.0.0.1:8080',
      changeOrigin: true,
      // rewrite: (path) => path.replace(/^\/api/, ''),
    },
  },
},
```

**4 个注意点**：① 变量必须 `VITE_` 前缀才会暴露给浏览器；② 值都是**字符串**，所以代码用 `!== 'false'` 判断；③ 改 `.env` 后**必须重启 dev server**；④ 当前 `api/` 未被引用，改它暂时无效果。

### 9.5 api 层文件说明

| 文件 | 职责 | 关键点 |
|---|---|---|
| `client.ts` | fetch 封装 | 15s 超时（AbortController）、`ApiError` 统一异常、token 注入、401 钩子；导出 `request/get/post/put/del` |
| `endpoints.ts` | 路径常量 | **路径变更只改这一处** |
| `types.ts` | DTO | `DatasetQuery`、`RefreshTaskResponse` |
| `dataset.ts` | 数据集接口 | `fetchDataset()` / `refreshDataset()`，内置 `USE_MOCK` 分支 |
| `thresholds.ts` | 门限接口 | `fetchThresholds()` / `saveThresholds()` / `resetThresholds()`，同样含 mock 分支 |

**mock 开关**（`dataset.ts:12`）：

```ts
export const USE_MOCK: boolean = import.meta.env.VITE_USE_MOCK !== 'false'
```

不配置也走 mock（安全兜底），只有显式写 `false` 才连后端。

### 9.6 四步切换指南

#### Step 1 · 打通链路

1. `vite.config.ts` 取消 `proxy` 注释，改后端地址
2. `.env.development` 保持 `VITE_USE_MOCK=true`，先验证 api 层 mock 分支
3. 改为 `VITE_USE_MOCK=false`，确认能拿到真实数据

> 此时页面仍走 store 的 mock，只验证 api 层。

#### Step 2 · 数据仓库异步化（影响最大）

`src/stores/data.ts`：

```ts
import { fetchDataset, refreshDataset } from '@/api/dataset'

function emptyDataset(): Dataset {
  return { months: [], departments: [], records: {}, latestMonth: '', cutoffAt: '', lastRefreshedAt: '' }
}

const dataset = ref<Dataset>(emptyDataset())
const loading = ref(false)
const ready = computed(() => dataset.value.months.length > 0)

async function init(): Promise<void> {
  loading.value = true
  try {
    dataset.value = await fetchDataset({ months: HISTORY_MONTH_COUNT })
  } finally {
    loading.value = false
  }
}

async function refresh(): Promise<string> {
  refreshing.value = true
  try {
    dataset.value = await refreshDataset()
    return dataset.value.latestMonth
  } finally {
    refreshing.value = false
  }
}
```

`src/main.ts`：

```ts
useAppStore().init()
useDataStore().init().finally(() => app.mount('#app'))
```

`src/App.vue`：

```vue
<div v-if="!dataStore.ready" class="app-loading">数据加载中…</div>
<template v-else> ...原有模板... </template>
```

`src/views/TrendView.vue`（唯一需补 watch 的页面）：

```ts
watch(() => dataStore.months, (list) => {
  if (list.length === 0) return
  if (!startMonth.value) startMonth.value = list[Math.max(0, list.length - 12)]
  if (!endMonth.value) endMonth.value = dataStore.latestMonth
}, { immediate: true })
```

#### Step 3 · 门限配置后端化

```ts
// src/stores/thresholds.ts
const configs = ref<AlertConfigMap>(buildDefaultAlertConfigs())

async function load(): Promise<void> {
  configs.value = await fetchThresholds()
}
async function save(next: AlertConfigMap): Promise<void> {
  configs.value = await saveThresholds(next)
}
async function reset(): Promise<void> {
  configs.value = await resetThresholds()
}
```

`SettingsView.vue` 的 `handleSave` / `handleReset` 已是 `async`，加 `await` 即可。

#### Step 4 · 收尾

1. 删除 `src/mock/` 整个目录
2. 删除 `src/constants/departments.ts`
3. 删除 `api/dataset.ts` 与 `api/thresholds.ts` 中的 `USE_MOCK` 分支
4. store 的 `catch` 中加 `ElMessage.error(error.message)`
5. 快速切换月份时如需请求，用 `AbortController` 取消上一次

---

### 9.7 六个必须注意的坑

| # | 坑 | 后果 | 对策 |
|---|---|---|---|
| 1 | **异步时序** | `ref(dataStore.latestMonth)` 在 setup 时取空值 → 页面显示 `Invalid Date` | 用 `ready` 做渲染门控；`TrendView` 补 watch |
| 2 | **`Dataset \| null`** | 15+ 处 TS 报错 + 到处空判断 | 用 `emptyDataset()` 占位，类型仍是 `Dataset` |
| 3 | **百分比量纲** | 后端 0–1、前端 0–100 → 显示 `1.0%`、告警全部静默失效 | 在 api 适配层统一 `× 100`，只此一处 |
| 4 | **metricKey 不一致** | 不报错，该列显示 `-` 且不参与告警 | 后端启动时与 6.1~6.3 的 key 清单对账 |
| 5 | **刷新语义** | 后端若为异步任务，点一次没反馈 | 轮询 `taskId`，期间保持 `refreshing = true` |
| 6 | **门限归属主体** | 未明确是全局/按用户/按部门 | 只影响 `configs` 来源，判定函数签名不变 |

---

### 9.8 接口变更应对手册 ★

> **核心原则：所有后端差异都在 `src/api/` 内消化，`stores` 与 `views` 保持不动。**

#### A. 只需改 1 个文件的情况

| 后端实际情况 | 改哪里 | 怎么改 |
|---|---|---|
| 接口路径变了（如 `/api/v2/report/dataset`） | `src/api/endpoints.ts` | 改常量值，1 处 |
| 鉴权方式不同（Cookie / 自定义 Header） | `src/api/client.ts` → `getAuthToken()` | 返回对应凭证 |
| 错误码/错误消息字段不同（`code`/`msg`/`error`） | `src/api/client.ts` → `extractMessage()` | 调整取值字段 |
| 接口基地址不同 | `.env.*` 的 `VITE_API_BASE_URL` | 改环境变量，不重启不会生效 |

#### B. 需要改 `src/api/dataset.ts` 的情况（加适配层）

| 后端实际情况 | 适配做法 |
|---|---|
| 返回字段名不同（`dept_list` / `data` / `items`） | 新增 `adaptDataset(raw)`，在 `fetchDataset` 返回前做字段映射 |
| 返回**扁平数组** | `[{ deptId, month, values }]` → `reduce` 组装成 `records` 三层结构 |
| 百分比是 **0–1** | 在 `adaptDataset` 里对 `unit === 'percent'` 的 key `× 100`（**唯一转换点**） |
| 一次只返回单月 | 循环/并发请求后合并成完整 `Dataset` 再返回（store 无感知） |
| 月份格式为 `2026/10` 或时间戳 | 在 `adaptDataset` 统一转为 `YYYY-MM` |
| 返回分页 | 多页合并后返回完整 `Dataset` |
| 返回 `{ code, data }` 包装 | 在 `client.ts` 加统一解包，或在 `fetchDataset` 里取 `.data` |

**适配层模板**：

```ts
// src/api/dataset.ts
function adaptDataset(raw: any): Dataset {
  // 1) 字段改名
  // 2) 扁平数组 → 三层嵌套
  // 3) 百分比 0-1 → 0-100
  // 4) 月份格式归一
  return { months, departments, records, latestMonth, cutoffAt, lastRefreshedAt } as Dataset
}

export async function fetchDataset(query: DatasetQuery = {}): Promise<Dataset> {
  if (USE_MOCK) { /* ... */ }
  const raw = await request<any>(ENDPOINTS.dataset, { method: 'GET', query })
  return adaptDataset(raw)
}
```

#### C. 需要改 `stores/data.ts` 的情况（接口被拆分时）

| 后端实际情况 | 改法 |
|---|---|
| 拆成"趋势接口 / 快照接口" | api 层新增 `fetchSeries()` / `fetchSnapshot()`；store 新增对应方法；**view 仍调用 store** |
| 需要按部门分别查询 | 在 `fetchDataset` 内并发请求后合并，保持 store 形态不变 |
| 增量加载（懒加载历史月份） | store 增加 `loadMoreMonths()`，合并进 `dataset.months` 与 `records` |

> 判断标准：**只要返回的数据形状仍是 `Dataset`，store 与 view 就都不用改**。

#### D. 需要改 `stores/thresholds.ts` 的情况

| 后端实际情况 | 改法 |
|---|---|
| 门限按用户区分 | `fetchThresholds()` 内部自动带用户上下文，store 不改 |
| 门限按部门区分 | `evaluate()` 增加 deptId 参数 → 同步改 `alertEngine.evaluateMetric()` 与调用处（影响面较大，需评估） |
| 推荐门限由后端维护 | 删除 `constants/metrics.ts` 中的 `presetRules`，`buildDefaultAlertConfigs()` 改为用接口数据 |

#### E. 新增一个接口的标准流程（3 步）

以"导出后端生成的 Excel"为例：

```ts
// 1) src/api/endpoints.ts
export const ENDPOINTS = {
  // ...
  reportExport: '/report/export',
}

// 2) src/api/report.ts（新建）
import { request } from './client'
import { ENDPOINTS } from './endpoints'
import { USE_MOCK } from './dataset'

export async function exportReport(month: string): Promise<Blob> {
  if (USE_MOCK) return new Blob([])
  return request<Blob>(ENDPOINTS.reportExport, { method: 'GET', query: { month } })
}

// 3) 在 view / store 中调用（不要直接 fetch）
const blob = await exportReport(month)
```

#### F. 变更影响面速查

| 改动类型 | 影响文件数 | 是否需要回归测试页面 |
|---|---|---|
| 仅接口路径 | 1（`endpoints.ts`） | 否 |
| 返回结构字段名 | 1（`dataset.ts` 适配层） | 建议全页面 |
| 百分比量纲 | 1（`dataset.ts` 适配层） | **必须**全页面（告警是否正确） |
| 接口拆分 | 3（api + store + 可能的 view） | **必须** |
| 门限按部门 | 4+（api + store + alertEngine + 调用处） | **必须** |

---

## 十、开发规范

### 10.1 命名约定

| 对象 | 规则 | 示例 |
|---|---|---|
| 组件文件 | PascalCase | `TrendChart.vue` |
| 页面文件 | PascalCase + `View` 后缀 | `OverviewView.vue` |
| 工具/模块文件 | camelCase | `alertEngine.ts`、`generateData.ts` |
| Store 文件 | 小写单词 | `data.ts`、`thresholds.ts` |
| `metricKey` | snake_case，且**用数值后缀表达时间维度** | `material_over_180d`、`physical_unanalyzed_over_1m` |
| 类型 / 接口 | PascalCase | `Dataset`、`AlertRule` |
| CSS 变量 | `--rm-` 前缀 | `--rm-card-bg`、`--rm-alert-severe-bg` |
| 组件内样式类 | 短横线 + 组件前缀 | `.mc-head`、`.re-row`、`.sc-panel` |

### 10.2 组件编写约定

```vue
<script setup lang="ts">
// 1) 先 import（vue → 第三方 → @/ 内部，按类型分组）
// 2) defineProps / withDefaults
// 3) defineEmits
// 4) ref / computed
// 5) 方法
</script>

<template>
  <!-- 模板内不做复杂计算，一律用 computed -->
</template>

<style scoped>
/* 只用 CSS 变量，不写死颜色 */
</style>
```

**硬性要求**

1. **禁止**在 `views/` 或 `components/` 直接 `import` `@/mock/*` 或 `@/api/*` —— 只能经由 store
2. 图表必须通过 `<EChart :option="...">` 渲染，不要自己 `echarts.init`（已封装自适应与销毁）
3. 颜色一律用 `var(--rm-*)`，保证深色主题自动生效
4. 所有金额/数值展示用 `formatValue()`，不要手写 `toFixed`

### 10.3 类型定义位置

| 类型 | 位置 |
|---|---|
| 全局业务类型（Dataset / AlertRule / ReportRow） | `src/types/index.ts` |
| 指标字典相关 | `src/constants/metrics.ts` |
| 组件私有 props/emit | 组件内部 `defineProps` |
| api 请求/响应 DTO | `src/api/types.ts` |

> `<script setup>` 中**不能** `export` 类型，需要复用的类型必须放到 `types/index.ts`。

### 10.4 样式与主题

- 主题变量定义在 `src/styles/global.css` 的 `:root` 与 `html.dark`
- Element Plus 深色由 `html.dark` 类 + `element-plus/theme-chalk/dark/css-vars.css` 驱动
- 切换主题调用 `appStore.setTheme('light' | 'dark' | 'auto')`
- 大屏页固定深色：图表组件传 `force-dark`，CSS 不依赖主题变量

### 10.5 提交前检查清单

```bash
npm run typecheck    # 1. 类型必须通过
npm run build        # 2. 构建必须成功
```

- [ ] 新增/修改的指标 key 与 `constants/metrics.ts` 一致
- [ ] 百分比类指标数值在 0–100 区间
- [ ] 新增的可视元素在深色主题下检查过
- [ ] 涉及数据的改动，在 6 个页面都点过一遍
- [ ] 新增后端交互代码放在 `src/api/`，未在组件里直接 fetch
- [ ] 如果改了 store 方法签名，同步检查所有调用点

---

## 十一、FAQ

**Q1：修改 `.env` 里的 `VITE_USE_MOCK` 为什么不生效？**

两个可能：① 没重启 dev server（环境变量在启动时注入，热更新不会重读）；② 当前 `src/api/` 未被任何模块引用，改它本来就不会影响页面 —— 必须先完成 Step 2 的 store 异步化。

**Q2：表格里明明有超限数值，为什么没有告警着色？**

按顺序排查：① 该指标在门限配置页是否「启用」；② 规则是否被误删或 `enabled=false`；③ 阈值量纲是否正确（`90` 而不是 `0.9`）；④ 该指标是否属于默认不启用门限的类型（`material_total`、`asset_total`、`env_total`、`lab_count` 等）。
可用配置页的**试算器**直接验证当前规则。

**Q3：报表里某一列全是 `-`？**

说明 `dataset.records` 中缺少该 `metricKey`。常见原因：后端 key 拼错、mock 的 `GEN_SPECS` 没加该指标、或该月数据未生成。

**Q4：如何修改部门名称？**

改 `src/constants/departments.ts` 的 `DEPARTMENTS` 数组（仅 mock 模式有效）。
接入后端后，部门名称由 `Dataset.departments` 提供，改后端即可。

**Q5：如何调整默认门限？**

改 `src/constants/metrics.ts` 中对应指标的 `presetRules`，然后在门限配置页点「恢复默认」。
已有用户配置不会被自动覆盖（localStorage 优先）。

**Q6：如何新增一个页面？**

1. `src/views/XxxView.vue`
2. `src/router/index.ts` 的 `NAV_ROUTES` 加一项（侧栏会自动渲染）
3. 大屏等特殊布局用 `meta.fullscreen: true`

**Q7：如何调整大屏分辨率设计稿？**

`src/views/ScreenView.vue` 的 `updateScale()` 中 `1920 / 1080` 改为目标尺寸；CSS 中 `.screen-stage` 的宽高同步调整。

---

## 十二、附录

### 12.1 常用命令

```bash
npm run dev                          # 开发
npm run build                        # 构建（含类型检查）
npm run preview                      # 预览产物
npm run typecheck                    # 仅类型检查

# 定位所有后端改造点
grep -rn "TODO(后端接入" src/ vite.config.ts

# 检查产物是否误打包了 api 层（应为 0）
Select-String -Path dist/assets/*.js -Pattern 'VITE_USE_MOCK'
```

### 12.2 关键文件速查

| 我想改… | 打开 |
|---|---|
| 指标名称/单位/默认门限 | `src/constants/metrics.ts` |
| 部门名称 | `src/constants/departments.ts` |
| 告警判定逻辑 | `src/utils/alertEngine.ts` |
| 环比/同比算法 | `src/utils/calc.ts` |
| 主题颜色 | `src/styles/global.css` |
| 侧边导航菜单 | `src/router/index.ts` |
| Excel 导出内容 | `src/utils/exportXlsx.ts` / `exportExcelStyled.ts` |
| 接口地址 | `src/api/endpoints.ts` |
| 接口鉴权/超时 | `src/api/client.ts` |
| 后端数据适配 | `src/api/dataset.ts` |

### 12.3 已知限制

| 限制 | 说明 |
|---|---|
| 无登录与权限 | 任何人可进入门限配置页 |
| 门限全局统一 | 不支持按部门差异化配置 |
| 分卡片图性能 | 同屏指标过多（> 12）时会创建较多 ECharts 实例 |
| 同比数据 | 超出 24 个月范围时同比显示 `-` |
| 移动端 | 未适配，以桌面与大屏为主 |
| SheetJS 版本 | npm 上停更于 0.18.5，仅用于导出（不解析外来文件），风险可控 |

### 12.4 变更记录

| 版本 | 日期 | 内容 |
|---|---|---|
| v1.0.0 | 2026-11-06 | 首版：6 个页面、22 个指标、门限规则引擎、双 Excel 导出、大屏；预留后端接入方案（19 处 TODO） |
| v1.0.1 | 2026-11-06 | 新增指标 `material_abnormal_rfid`（异常RFID物料数量，>10 轻微 / >30 严重）；大屏改为指标白名单展示 |

---

> 文档结束。如有疑问，先查 **第九章 9.8 接口变更应对手册**，它覆盖了 90% 的后端对接场景。
