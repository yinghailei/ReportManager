import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

export type ThemeMode = 'light' | 'dark' | 'auto'

const THEME_KEY = 'report-manager:theme'

function loadTheme(): ThemeMode {
  const raw = localStorage.getItem(THEME_KEY)
  if (raw === 'light' || raw === 'dark' || raw === 'auto') return raw
  return 'light'
}

/** 全局界面状态：主题、侧边栏 */
export const useAppStore = defineStore('app', () => {
  const themeMode = ref<ThemeMode>(loadTheme())
  const sidebarCollapsed = ref(false)
  /** 系统是否处于深色模式 */
  const systemDark = ref(false)

  const isDark = computed(() => {
    if (themeMode.value === 'auto') return systemDark.value
    return themeMode.value === 'dark'
  })

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
  systemDark.value = mediaQuery.matches

  function applyTheme(): void {
    const root = document.documentElement
    root.classList.toggle('dark', isDark.value)
    root.setAttribute('data-theme', isDark.value ? 'dark' : 'light')
  }

  function setTheme(mode: ThemeMode): void {
    themeMode.value = mode
    localStorage.setItem(THEME_KEY, mode)
    applyTheme()
  }

  function toggleSidebar(): void {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  // 跟随系统主题
  mediaQuery.addEventListener('change', (event) => {
    systemDark.value = event.matches
    if (themeMode.value === 'auto') applyTheme()
  })

  /** 初始化（在 main.ts 中调用） */
  function init(): void {
    applyTheme()
  }

  return {
    themeMode,
    sidebarCollapsed,
    isDark,
    setTheme,
    toggleSidebar,
    init,
  }
})
