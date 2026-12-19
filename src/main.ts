import { createApp, type Component } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import 'element-plus/dist/index.css'
import 'element-plus/theme-chalk/dark/css-vars.css'
import '@/styles/global.css'

import App from './App.vue'
import router from './router'
import { useAppStore } from '@/stores/app'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(ElementPlus, { locale: zhCn })

// 全局注册 Element Plus 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component as Component)
}

// 初始化主题（浅色 / 深色 / 跟随系统）
useAppStore().init()

// TODO(后端接入 Step2)：数据改为异步加载后，需等 init() 完成再挂载，避免页面拿到空月份
// 参考实现（顶部补充：import { useDataStore } from '@/stores/data'；import { ElMessage } from 'element-plus'）：
// useDataStore()
//   .init()
//   .catch((error) => {
//     console.error(error)
//     ElMessage.error('数据加载失败，请刷新重试')
//   })
//   .finally(() => app.mount('#app'))
console.log('VITE_USE_MOCK =', import.meta.env.VITE_USE_MOCK)
app.mount('#app')
