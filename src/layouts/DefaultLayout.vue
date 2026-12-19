<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { NAV_ROUTES } from '@/router'
import { useDataStore } from '@/stores/data'
import { useAppStore, type ThemeMode } from '@/stores/app'
import { formatDateTime, formatMonthLabel } from '@/utils/calc'

const route = useRoute()
const router = useRouter()
const dataStore = useDataStore()
const appStore = useAppStore()

const collapsed = computed(() => appStore.sidebarCollapsed)
const cutoffLabel = computed(() => formatDateTime(dataStore.cutoffAt))
const refreshedLabel = computed(() => formatDateTime(dataStore.lastRefreshedAt))
const themeIcon = computed(() => (appStore.isDark ? 'Moon' : 'Sunny'))

async function handleRefresh(): Promise<void> {
  const month = await dataStore.refresh()
  ElMessage.success(`数据已刷新，最新月份更新为 ${formatMonthLabel(month)}`)
}

function handleTheme(command: string): void {
  appStore.setTheme(command as ThemeMode)
}

function openScreen(): void {
  const resolved = router.resolve({ name: 'screen' })
  window.open(resolved.href, '_blank')
}
</script>

<template>
  <div class="layout">
    <aside class="sidebar" :class="{ 'is-collapsed': collapsed }">
      <div class="logo">
        <span class="logo-mark">M</span>
        <span v-show="!collapsed" class="logo-text">管理指标报表</span>
      </div>
      <el-menu
        class="layout-menu"
        :default-active="route.path"
        :collapse="collapsed"
        :collapse-transition="false"
        router
      >
        <el-menu-item v-for="item in NAV_ROUTES" :key="item.path" :index="item.path">
          <el-icon><component :is="item.meta.icon" /></el-icon>
          <template #title>{{ item.meta.title }}</template>
        </el-menu-item>
      </el-menu>
      <div v-show="!collapsed" class="sidebar-footer">模拟数据 · V1.0</div>
    </aside>

    <div class="main">
      <header class="header">
        <div class="header-left">
          <el-button text class="icon-btn" @click="appStore.toggleSidebar()">
            <el-icon :size="18">
              <Expand v-if="collapsed" />
              <Fold v-else />
            </el-icon>
          </el-button>
          <span class="header-title">{{ route.meta.title }}</span>
        </div>

        <div class="header-right">
          <div class="header-info">
            <span class="info-item">
              <el-icon><Calendar /></el-icon>
              数据截止 {{ cutoffLabel }}
            </span>
            <span class="info-item">
              <el-icon><Refresh /></el-icon>
              最近刷新 {{ refreshedLabel }}
            </span>
          </div>

          <el-button
            type="primary"
            plain
            size="small"
            :loading="dataStore.refreshing"
            @click="handleRefresh"
          >
            <el-icon v-if="!dataStore.refreshing"><Refresh /></el-icon>
            手动刷新
          </el-button>

          <el-dropdown trigger="click" @command="handleTheme">
            <el-button text class="icon-btn" title="切换主题">
              <el-icon :size="18"><component :is="themeIcon" /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="light" :disabled="appStore.themeMode === 'light'">
                  浅色主题
                </el-dropdown-item>
                <el-dropdown-item command="dark" :disabled="appStore.themeMode === 'dark'">
                  深色主题
                </el-dropdown-item>
                <el-dropdown-item command="auto" :disabled="appStore.themeMode === 'auto'">
                  跟随系统
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>

          <el-button text class="icon-btn" title="打开数据大屏" @click="openScreen">
            <el-icon :size="18"><FullScreen /></el-icon>
          </el-button>
        </div>
      </header>

      <main class="content">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  height: 100%;
  overflow: hidden;
}

.sidebar {
  display: flex;
  flex-direction: column;
  width: 208px;
  flex-shrink: 0;
  background: var(--rm-sidebar-bg);
  transition: width 0.2s ease;
}

.sidebar.is-collapsed {
  width: 64px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 56px;
  padding: 0 16px;
  color: #fff;
  overflow: hidden;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.logo-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 7px;
  background: linear-gradient(135deg, #3b82f6, #6366f1);
  font-weight: 700;
  font-size: 14px;
}

.logo-text {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.layout-menu {
  --el-menu-bg-color: transparent;
  --el-menu-text-color: var(--rm-sidebar-text);
  --el-menu-active-color: #ffffff;
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.08);
  border-right: none;
  flex: 1;
  padding-top: 8px;
}

.layout-menu :deep(.el-menu-item) {
  height: 44px;
  border-radius: 6px;
  margin: 2px 8px;
}

.layout-menu :deep(.el-menu-item.is-active) {
  background: linear-gradient(90deg, rgba(59, 130, 246, 0.95), rgba(59, 130, 246, 0.55));
}

.sidebar-footer {
  padding: 12px 16px;
  font-size: 12px;
  color: rgba(203, 213, 225, 0.6);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.main {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-direction: column;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 56px;
  padding: 0 16px;
  flex-shrink: 0;
  background: var(--rm-header-bg);
  border-bottom: 1px solid var(--rm-border);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.header-title {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.header-info {
  display: flex;
  gap: 14px;
  margin-right: 6px;
  font-size: 12px;
  color: var(--rm-text-secondary);
}

.info-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
}

.icon-btn {
  padding: 6px;
  min-height: auto;
}

.content {
  flex: 1;
  overflow: auto;
  min-height: 0;
}

@media (max-width: 960px) {
  .header-info {
    display: none;
  }
}
</style>
