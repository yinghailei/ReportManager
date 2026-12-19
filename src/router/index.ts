import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'

/** 侧边栏导航（顺序即展示顺序） */
export const NAV_ROUTES: Array<RouteRecordRaw & { meta: { title: string; icon: string } }> = [
  {
    path: '/overview',
    name: 'overview',
    component: () => import('@/views/OverviewView.vue'),
    meta: { title: '指标概览', icon: 'DataBoard' },
  },
  {
    path: '/trend',
    name: 'trend',
    component: () => import('@/views/TrendView.vue'),
    meta: { title: '趋势分析', icon: 'TrendCharts' },
  },
  {
    path: '/compare',
    name: 'compare',
    component: () => import('@/views/CompareView.vue'),
    meta: { title: '部门对比', icon: 'Histogram' },
  },
  {
    path: '/report',
    name: 'report',
    component: () => import('@/views/ReportView.vue'),
    meta: { title: '报表导出', icon: 'Document' },
  },
  {
    path: '/settings',
    name: 'settings',
    component: () => import('@/views/SettingsView.vue'),
    meta: { title: '门限配置', icon: 'SetUp' },
  },
]

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/overview' },
  ...NAV_ROUTES,
  {
    path: '/screen',
    name: 'screen',
    component: () => import('@/views/ScreenView.vue'),
    meta: { title: '数据大屏', fullscreen: true },
  },
  { path: '/:pathMatch(.*)*', redirect: '/overview' },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

router.afterEach((to) => {
  const title = (to.meta.title as string | undefined) ?? ''
  document.title = title ? `${title} · 部门管理指标报表系统` : '部门管理指标报表系统'
})

export default router
