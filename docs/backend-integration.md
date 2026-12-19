# 后端接入指南

> 📘 完整开发指导书（功能清单 / 代码结构 / 接口改造全流程）见项目根目录 **[`document.md`](../document.md)**。
> 本文档为后端对接的**速查版**，聚焦接口契约与切换步骤。

本文档说明前端如何与后端对接数据。

> **当前状态**：系统运行在 **纯前端模拟模式**，数据来自 `src/mock/`，门限配置存在浏览器 localStorage。
> `src/api/` 目录下的代码已写好但**未被任何模块引用**，因此不影响现有运行。
> 接入后端时按本文档「四、切换步骤」逐步取消注释即可。

---

## 一、当前数据流

```
src/mock/generateData.ts  ──buildDataset()──┐
src/mock/metricSpecs.ts    ──gen params───┤
src/constants/departments.ts ─────────────┘
                                           ▼
                             src/stores/data.ts  (dataset)
                                           │ getValues / getSeries / aggregateMonth / getPrevValue / getYoYValue
                                           ▼
                     6 个 view（Overview / Trend / Compare / Report / Settings / Screen）
                     + DeptMetricTable / TrendChart / CompareChart / SmallMultipleCharts / MetricCard

src/utils/alertEngine.ts + src/constants/metrics.ts
                                           ▼
                             src/stores/thresholds.ts  (localStorage)
                                           │ evaluate / levelOf
                                           ▼
                     全站告警样式（卡片 / 表格单元格 / 趋势门限线 / 大屏）
```

**关键结论**：所有数据访问都收敛在 2 个 store 里，6 个业务页面和全部图表组件**不需要任何改动**。

---

## 二、改造点清单（共 15 处，全部为 `TODO(后端接入` 注释）

| # | 文件 | 位置 | 说明 |
|---|---|---|---|
| 1 | `src/stores/data.ts` | import 区 | 改为从 `@/api/dataset` 取数，移除 `@/mock/generateData` |
| 2 | `src/stores/data.ts` | `dataset` 初始化 | `buildDataset()` → `emptyDataset()` + `loading` / `ready` / `init()` |
| 3 | `src/stores/data.ts` | `refresh()` | 改为 `await refreshDataset()` 后替换 dataset |
| 4 | `src/stores/data.ts` | `resetDataset()` | 接入后删除，或改为重新拉取 |
| 5 | `src/stores/data.ts` | `return {}` | 需新增暴露 `init` / `ready` / `loading` |
| 6 | `src/stores/thresholds.ts` | `loadConfigs()` | 改为 `await fetchThresholds()` |
| 7 | `src/stores/thresholds.ts` | `save()` | 改为 `await saveThresholds()` |
| 8 | `src/stores/thresholds.ts` | `reset()` | 改为 `await resetThresholds()` |
| 9 | `vite.config.ts` | `server` | 启用 `proxy` 转发 `/api` |
| 10 | `src/main.ts` | 挂载前 | 改为数据就绪后再 `app.mount()` |
| 11 | `src/App.vue` | 模板 | 增加 `v-if="!dataStore.ready"` 骨架屏 |
| 12 | `src/views/TrendView.vue` | `startMonth` / `endMonth` | 异步加载后需 watch `months` 重新初始化 |
| 13 | `src/constants/departments.ts` | 文件头 | 后端提供部门后本文件仅 mock 使用 |
| 14 | `src/mock/generateData.ts` | 文件头 | 由 `src/api/dataset.ts` 替代 |
| 15 | `src/mock/metricSpecs.ts` | 文件头 | 同上 |

快速定位：

```bash
grep -rn "TODO(后端接入" src/
```

---

## 三、接口契约

### 3.1 `GET /dataset`

拉取数据集。

**Query**

| 参数 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `months` | number | 否 | 加载最近 N 个月，默认 24 |
| `startMonth` | string | 否 | 起始月份 `YYYY-MM`（含），优先于 months |
| `endMonth` | string | 否 | 结束月份 `YYYY-MM`（含） |

**Response**

```json
{
  "months": ["2024-11", "2024-12", "...", "2026-10"],
  "departments": [
    { "id": "d01", "name": "研发一部" }
  ],
  "records": {
    "d01": {
      "2026-10": {
        "material_total": 9290,
        "material_managed_rate": 96.5
      }
    }
  },
  "latestMonth": "2026-10",
  "cutoffAt": "2026-10-15 00:00:00",
  "lastRefreshedAt": "2026-10-15 00:00:00"
}
```

**约束**

- `months` 必须**升序**，且 `latestMonth` 必须是最后一个
- `records` 是三层嵌套：`deptId → month → metricKey → number`
- 百分比类指标必须是 **0–100** 的数值（`96.5` 表示 96.5%），**不是 0–1**
- `metricKey` 必须与 `src/constants/metrics.ts` 中的 22 个 key 完全一致（见 3.4）

### 3.2 `POST /dataset/refresh`

触发数据重算（每月 15 日自动 / 用户手动刷新）。

**Response（同步模式）**：同 `GET /dataset` 的完整结构。

**Response（异步任务模式）**：

```json
{ "taskId": "task_20261115_001", "status": "running", "message": "正在汇总..." }
```

异步模式下前端需轮询后再调 `GET /dataset`，并把顶栏 `refreshing` 状态维持到任务结束。

### 3.3 门限配置

| 方法 | 路径 | 入参 | 返回 |
|---|---|---|---|
| GET | `/thresholds` | — | `AlertConfigMap` |
| PUT | `/thresholds` | `AlertConfigMap` | `AlertConfigMap` |
| POST | `/thresholds/reset` | — | `AlertConfigMap`（后端内置推荐值） |

**AlertConfigMap 结构**

```json
{
  "material_over_180d": {
    "metricKey": "material_over_180d",
    "enabled": true,
    "rules": [
      {
        "id": "rule_1",
        "metricKey": "material_over_180d",
        "level": "minor",
        "op": "gt",
        "value": 60,
        "min": null,
        "max": null,
        "enabled": true
      }
    ]
  }
}
```

- `level`：`minor`（轻微）/ `severe`（严重），判定时 **severe 优先**
- `op`：`gt` `gte` `lt` `lte` `eq` `between` `notBetween`
- 单值运算符用 `value`；区间运算符用 `min` / `max`
- `enabled: false` 表示该指标不参与告警判定

### 3.4 指标 key 清单（前后端唯一契约）

| 维度 | key |
|---|---|
| 物料和资产盘点 | `material_total` `asset_total` `material_managed_rate` `asset_managed_rate` `risk_material_managed_rate` `risk_asset_managed_rate` `material_over_180d` `asset_over_180d` `material_cross_region` `material_cross_pdu` `asset_cross_region` `asset_cross_pdu` |
| 实验室集中化管理 | `env_total` `env_centralized_rate` `lab_count` `centralized_lab_count` `access_total` `centralized_access_count` |
| 物料资产在线率 | `station_offline` `physical_online_rate` `physical_pending_return` `physical_unanalyzed_over_1m` |

> key 拼错**不会报错**，只会导致该列显示 `-` 且不参与告警 —— 建议后端在启动时与这份清单做一次对账。

---

## 四、切换步骤（4 步，每步可独立验收）

### Step 1 · 打通链路（后端返回 mock 同结构数据）

1. `vite.config.ts` 中取消 `proxy` 注释，改为后端实际地址
2. `.env.development` 保持 `VITE_USE_MOCK=true` 先验证 `src/api/dataset.ts` 的 mock 分支可用
3. 把 `VITE_USE_MOCK` 改为 `false`，确认能拿到真实数据

> 此时页面仍走 `stores/data.ts` 的 mock，仅验证 api 层本身。

### Step 2 · 数据仓库异步化（影响最大的一步）

```ts
// src/stores/data.ts
import { fetchDataset, refreshDataset } from '@/api/dataset'

function emptyDataset(): Dataset {
  return {
    months: [],
    departments: [],
    records: {},
    latestMonth: '',
    cutoffAt: '',
    lastRefreshedAt: '',
  }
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
useDataStore()
  .init()
  .finally(() => app.mount('#app'))
```

`src/App.vue`：

```vue
<template>
  <div v-if="!dataStore.ready" class="app-loading">加载中…</div>
  <RouterView v-else v-if="isFullscreen" />
  ...
</template>
```

`src/views/TrendView.vue`：

```ts
watch(
  () => dataStore.months,
  (list) => {
    if (list.length === 0) return
    if (!startMonth.value) startMonth.value = list[Math.max(0, list.length - 12)]
    if (!endMonth.value) endMonth.value = dataStore.latestMonth
  },
  { immediate: true },
)
```

### Step 3 · 门限配置后端化

```ts
// src/stores/thresholds.ts
const configs = ref<AlertConfigMap>(buildDefaultAlertConfigs())
const loaded = ref(false)

async function load(): Promise<void> {
  configs.value = await fetchThresholds()
  loaded.value = true
}

async function save(next: AlertConfigMap): Promise<void> {
  configs.value = await saveThresholds(next)
}

async function reset(): Promise<void> {
  configs.value = await resetThresholds()
}
```

`SettingsView.vue` 里的 `handleSave` / `handleReset` 已经是 `async`，只需 `await` 一下；`main.ts` 的 `init()` 里串行调用即可。

### Step 4 · 收尾

1. 删除 `src/mock/` 整个目录，以及 `src/constants/departments.ts` 中的 `DEPARTMENTS` / `scale` / `quality`（仅 mock 使用）
2. 删除 `src/api/dataset.ts` 与 `src/api/thresholds.ts` 中的 `USE_MOCK` 分支
3. 全局错误提示：在 `stores` 的 catch 中调用 `ElMessage.error(error.message)`
4. 并发去重：快速切换月份时如需请求，用 `AbortController` 取消上一次

---

## 五、6 个必须注意的坑

### 1. 异步时序（最容易踩）

4 个页面用 `ref(dataStore.latestMonth)` 在 setup 时**取值一次**：

- `OverviewView.vue` / `CompareView.vue` / `ReportView.vue` 已有 `watch(() => dataStore.latestMonth)` 兜底 ✅
- **`TrendView.vue` 的 `startMonth` / `endMonth` 没有 watch** ❌ → 必须按 Step 2 补上

另外 `formatMonthLabel('')` 会输出 `Invalid Date`，所以 `emptyDataset()` 的 `latestMonth` 必须是空串且页面不能渲染（用 `ready` 门控）。

### 2. 不要把 `dataset` 改成 `Dataset | null`

否则 `dataset.value.records` 等 15+ 处触发 TS 报错，还要到处加空判断。用 `emptyDataset()` 占位最省事。

### 3. 百分比量纲（最隐蔽）

前端存 **0–100**，门限阈值也是 0–100。
如果后端返回 **0–1**，会出现：界面显示 `1.0%`、所有告警静默失效。
→ 必须在一处显式 `× 100`，并加断言。

### 4. 指标 key 一致性

见 3.4。key 不一致不会抛错，只会静默丢数据。

### 5. 刷新语义

- 后端**同步**返回 → 直接 `dataset.value = await refreshDataset()`
- 后端**异步任务** → 需要 `taskId` 轮询，`refreshing` 状态要维持到任务结束，否则用户点一次没有任何反馈

### 6. 门限的归属主体

现在是"全局一份、存在浏览器"。
接入前需明确：**全局一份** / **每用户一份** / **每部门一份**。
好消息是 `evaluateMetric(metricKey, value, configs)` 的签名不用变，只换 `configs` 的来源。

---

## 六、mock 模式说明

`src/api/dataset.ts` 与 `src/api/thresholds.ts` 都内置 mock 分支：

```ts
export const USE_MOCK: boolean = import.meta.env.VITE_USE_MOCK !== 'false'
```

| 场景 | `VITE_USE_MOCK` | 行为 |
|---|---|---|
| 默认 / 未配置 | （空） | 走 mock，`buildDataset()` |
| 故意开启 mock | `true` | 走 mock |
| 关闭 mock | `false` | 走真实 `fetch` |

mock 模式下：

- `fetchDataset()` 延迟 200ms 返回 `buildDataset()`（便于验证 loading 态）
- `refreshDataset()` 延迟 800ms 返回 `buildDataset()`
- 门限的 mock 存储在 `localStorage['report-manager:mock-thresholds']`，与现有 store 的 `report-manager:alert-configs:v1` 隔离

好处：后端未就绪时，前端可以先取消 store 里的注释、把 `USE_MOCK` 保持 `true`，**完整验证异步改造是否正确**，后端一上线只改一个环境变量即可切换。

---

## 七、文件清单

**新增（9 个）**

```
src/api/client.ts            请求封装（超时 / 错误 / token / 401）
src/api/endpoints.ts         接口路径常量
src/api/types.ts             请求与响应 DTO
src/api/dataset.ts           数据集拉取 + 刷新（含 mock 分支）
src/api/thresholds.ts        门限读写（含 mock 分支）
.env.development             开发环境变量
.env.production              生产环境变量
.env.example                 模板
docs/backend-integration.md  本文档
```

**仅加注释（9 个）**

```
src/stores/data.ts · src/stores/thresholds.ts · vite.config.ts · src/main.ts
src/App.vue · src/views/TrendView.vue · src/constants/departments.ts
src/mock/generateData.ts · src/mock/metricSpecs.ts
```

**无需改动**：`src/constants/metrics.ts`、`src/utils/alertEngine.ts`、`src/utils/calc.ts`、6 个 view、9 个 component、两个 Excel 导出工具。

