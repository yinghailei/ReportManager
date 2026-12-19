<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import DefaultLayout from '@/layouts/DefaultLayout.vue'

// TODO(后端接入 Step2)：数据改为异步加载后，用 ready 做渲染门控，避免空月份渲染出 Invalid Date
// import { useDataStore } from '@/stores/data'
// const dataStore = useDataStore()
//
// 模板最外层改为：
// <div v-if="!dataStore.ready" class="app-loading">数据加载中…</div>
// <template v-else>
//   ...原有模板内容...
// </template>
//
// 配套样式（非 scoped 或放在 global.css）：
// .app-loading {
//   display: flex; align-items: center; justify-content: center;
//   height: 100vh; color: var(--rm-text-secondary); font-size: 14px;
// }

const route = useRoute()
/** 大屏页使用独立全屏布局 */
const isFullscreen = computed(() => route.meta.fullscreen === true)
</script>

<template>
  <RouterView v-if="isFullscreen" />
  <DefaultLayout v-else>
    <RouterView v-slot="{ Component }">
      <Transition name="fade" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </DefaultLayout>
</template>
