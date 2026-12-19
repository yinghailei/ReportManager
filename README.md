# 部门管理指标报表系统（前台模拟版）

> 📘 **完整开发指导书：[`document.md`](document.md)** —— 含功能清单、代码结构、指标字典、门限机制、**后端接口改造方法与变更应对手册**。

用于按月记录、分析部门的关键管理指标，覆盖 **物料和资产盘点**、**实验室集中化管理**、**物料资产在线率** 三个维度共 **23 个指标**，支持趋势分析、部门对比、告警门限配置、报表导出与数据大屏。

当前版本为**纯前台模拟系统**：数据由固定种子生成，无后端依赖；门限配置保存在浏览器 localStorage。

---

## 一、快速开始

```bash
npm install
npm run dev        # 开发模式，默认 http://127.0.0.1:5173
npm run build      # 类型检查 + 生产构建（输出 dist/）
npm run preview    # 预览构建产物
npm run typecheck  # 仅执行 vue-tsc 类型检查
```

环境要求：Node.js ≥ 20、npm ≥ 10。

---

## 二、技术栈

| 依赖 | 版本 | 说明 |
|---|---|---|
| Vue | 3.5 | 组合式 API + `<script setup>` |
| Vite | 8 | 构建工具 |
| TypeScript | 5.9 | 全量类型约束 |
| Vue Router | 4.6 | Hash 路由（可直接静态部署） |
| Pinia | 3.0 | 状态管理 |
| Element Plus | 2.14 | UI 组件 + 深色主题变量 |
| ECharts | 6.1 | 折线图 / 柱状图 |
| Day.js | 1.11 | 日期处理 |
| SheetJS (xlsx) | 0.18 | Excel 导出（数据版，多 Sheet） |
| ExcelJS | 4.4 | Excel 导出（告警着色版） |

---

## 三、页面与路由

| 路由 | 页面 | 功能 |
|---|---|---|
| `/overview` | 指标概览 | 选定月份 + 部门，展示 23 个指标卡片、环比、告警清单 |
| `/trend` | 趋势分析 | 部门 + 多指标 + 月份区间，双 Y 轴折线图 ⇄ 分卡片小图，门限参考线 |
| `/compare` | 部门对比 | 月份 + 多部门 + 多指标，分组柱状图 + 带告警样式的明细表（环比/同比） |
| `/report` | 报表导出 | 预览报表并导出 Excel（数据版 / 告警着色版） |
| `/settings` | 门限配置 | 步骤 1 批量勾选指标 → 步骤 2 逐条配置告警规则，含试算器 |
| `/screen` | 数据大屏 | 1920×1080 自适应缩放，KPI + 趋势 + 排名 + 告警滚动 |

> **指标快速选择**：趋势、对比、报表三个页面的指标选择器下方都有一排维度快捷按钮
> （`全部 23` / `盘点 13` / `实验室 6` / `在线率 4` / `清空`）。
> 点击任一维度即**只选中该维度的全部指标**（替换当前选择），当前选择恰好等于某维度时按钮高亮。

顶栏提供：数据截止时间、最近刷新时间、**手动刷新**、**主题切换**（浅色/深色/跟随系统）、**打开大屏**。

---

## 四、23 个指标清单（key 对照表）

### 维度 1 · 物料和资产盘点（13 项）

| 指标 key | 名称 | 单位 | 内置默认门限 |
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

### 维度 2 · 实验室集中化管理（6 项）

| 指标 key | 名称 | 单位 | 内置默认门限 |
|---|---|---|---|
| `env_total` | 环境总数 | 个 | 不启用 |
| `env_centralized_rate` | 环境集中化率 | % | < 90 / < 80 |
| `lab_count` | 实验室个数 | 个 | 不启用 |
| `centralized_lab_count` | 集中化实验室数 | 个 | 不启用 |
| `access_total` | 门禁总数 | 个 | 不启用 |
| `centralized_access_count` | 集中化实验室门禁数 | 个 | 不启用 |

### 维度 3 · 物料资产在线率（4 项）

| 指标 key | 名称 | 单位 | 内置默认门限 |
|---|---|---|---|
| `station_offline` | 基站未在线数量 | 个 | > 40 / > 80 |
| `physical_online_rate` | 实物在线率 | % | < 97 / < 95 |
| `physical_pending_return` | 待清退实物数量 | 个 | > 30 / > 60 |
| `physical_unanalyzed_over_1m` | 超一个月未分析实物数量 | 个 | > 50 / > 100 |

> **百分比口径**：以 0-100 的数值存储（96.5 表示 96.5%），门限阈值按同一量纲填写（填 90 即 90%）。
> **维度 3 已去掉「总物料数量 / 总资产数量」**，避免与维度 1 重复。

---

## 五、告警门限规则

### 5.1 规则模型

每个指标可配置**多条**规则，每条规则 = 告警级别 + 比较条件：

- 级别：`轻微 (minor)` / `严重 (severe)`
- 运算符：`>` `≥` `<` `≤` `=` `介于（含边界）` `不介于`
- 判定优先级：**严重 > 轻微**；未启用 / 无规则 / 未命中 → 正常

```ts
interface AlertRule {
  metricKey: string
  level: 'minor' | 'severe'
  op: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'between' | 'notBetween'
  value: number | null   // 单值运算符
  min: number | null     // 区间运算符
  max: number | null
  enabled: boolean
}
```

`=` 使用按小数位的容差判定（0 位小数容差 0.5，1 位小数 0.05），避免浮点误差。

### 5.2 配置流程

1. **选择指标**：按维度分组勾选、支持搜索 / 分组全选 / 一键全选
2. **配置规则**：每个指标可加多条「轻微 / 严重」规则，实时显示自然语言预览（如「当值 < 95.0% 时 → 严重」）
3. **试算器**：输入任意数值，立即显示会命中哪一级告警
4. **复制到其他**：把一个指标的规则批量套用到其他已选指标
5. **保存**：写入 localStorage；「恢复默认」可回到内置推荐门限

### 5.3 告警呈现

| 位置 | 表现 |
|---|---|
| 指标卡片 | 橙色/红色左边框 + 背景 + 徽标 |
| 数据表格 | 单元格底色 + 左侧色条 + 悬停提示命中规则 |
| 趋势图 | 门限虚线（橙=轻微，红=严重），指标数 ≤ 2 时显示 |
| 大屏 | KPI 数值变色 + 告警动态列表 |

---

## 六、目录结构

```
src/
├─ main.ts / App.vue / env.d.ts
├─ router/index.ts                 # 路由与侧边导航配置
├─ layouts/DefaultLayout.vue       # 侧边栏 + 顶栏（刷新/主题/大屏）
├─ styles/global.css               # 主题变量（浅/深）、卡片、告警样式
├─ types/index.ts                  # 全部类型定义
├─ constants/
│  ├─ metrics.ts                   # 23 个指标字典 + 维度定义
│  └─ departments.ts               # 8 个部门档案（含模拟参数）
├─ mock/
│  ├─ metricSpecs.ts               # 模拟数据生成参数 + 异常注入点
│  └─ generateData.ts              # 24 个月数据集生成
├─ stores/
│  ├─ app.ts                       # 主题 / 侧边栏
│  ├─ data.ts                      # 数据集、聚合、环比、刷新
│  └─ thresholds.ts                # 门限规则 + localStorage 持久化
├─ utils/
│  ├─ alertEngine.ts               # 规则引擎（判定 / 描述 / 校验）
│  ├─ calc.ts                      # 格式化、环比/同比、月份工具
│  ├─ exportXlsx.ts                # SheetJS 导出（多 Sheet，无着色）
│  └─ exportExcelStyled.ts         # ExcelJS 导出（告警着色）
├─ components/
│  ├─ EChart.vue                   # ECharts 容器（自适应 + 销毁）
│  ├─ TrendChart.vue               # 双 Y 轴折线 + 门限虚线
│  ├─ SmallMultipleCharts.vue      # 分卡片小图
│  ├─ CompareChart.vue             # 分组柱状图
│  ├─ DeptMetricTable.vue          # 告警着色表格（含环比/同比）
│  ├─ MetricCard.vue / AlertBadge.vue
│  ├─ MetricSelect.vue             # 按维度分组的指标多选
│  ├─ MonthRangePicker.vue
│  └─ ThresholdRuleEditor.vue      # 规则编辑 + 试算
└─ views/
   ├─ OverviewView.vue / TrendView.vue / CompareView.vue
   ├─ ReportView.vue / SettingsView.vue / ScreenView.vue
```

---

## 七、模拟数据的运行规则

- 启动时生成 **24 个月**（截止到上一个月，不含当月）静态数据，固定随机种子 → 每次打开数据一致
- 8 个部门 × 24 个月 × 23 指标；刻意注入若干异常点，保证打开页面即可看到轻微/严重告警
- **手动刷新**：生成「当月」数据并置为最新月份，同时更新顶栏「数据截止 / 最近刷新」时间
- 概览页「全部部门」：**数量类指标求和**（如总物料数量 = 全部门合计）、**比率类指标取部门均值**；告警不做合计值判定，而是按部门分别判定后统计命中数量（如「4/8 个部门超限」）

---

## 八、接入真实后端

> 完整说明见 **[`docs/backend-integration.md`](docs/backend-integration.md)**（接口契约、4 步切换指南、6 个注意事项）。

**当前状态**：`src/api/` 下已写好请求封装与接口调用（含 `VITE_USE_MOCK` 开关），但**未被任何模块引用**，因此不会进入构建产物，现有模拟数据运行完全不受影响。

**改造点（共 19 处 `TODO(后端接入` 注释，可全局搜索定位）**

| 步骤 | 文件 | 说明 |
|---|---|---|
| Step 1 | `vite.config.ts` · `.env.*` | 启用 `/api` 代理、配置基地址 |
| Step 2 | `src/stores/data.ts`（6 处）· `src/main.ts` · `src/App.vue` · `src/views/TrendView.vue` | 数据仓库异步化 + 加载门控 |
| Step 3 | `src/stores/thresholds.ts`（3 处） | 门限配置改为后端读写 |
| Step 4 | `src/mock/*` · `src/constants/departments.ts` | 收尾删除 mock 相关代码 |

**唯一数据契约**（`Dataset`，后端按此结构返回即可）：

```ts
interface Dataset {
  months: string[]                                   // 升序，如 ['2024-11', ..., '2026-10']
  departments: { id: string; name: string }[]
  records: Record<string, Record<string, Record<string, number>>>  // deptId -> month -> metricKey -> value
  latestMonth: string
  cutoffAt: string
  lastRefreshedAt: string
}
```

**两个必须提前对齐的约定**

1. 百分比类指标以 **0–100** 存储（`96.5` 表示 96.5%），门限阈值同量纲
2. `metricKey` 必须与 `src/constants/metrics.ts` 的 23 个 key 完全一致

---

## 九、已知限制

- 无登录与角色权限（任何人可进入门限配置页）
- 门限为**全局统一**，不支持按部门差异化配置
- 大数据量（超过 12 个月 × 20+ 指标）时，分卡片小图会创建较多 ECharts 实例，建议控制同屏指标数量
- 24 个月之外的同比（YoY）会显示 `-`
- 未做移动端适配（大屏与桌面为主）

