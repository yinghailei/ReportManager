<script setup lang="ts">
import { computed } from 'vue'
import type { AlertLevel } from '@/types'

const props = withDefaults(defineProps<{ level: AlertLevel; showNormal?: boolean }>(), {
  showNormal: true,
})

const label = computed(() => {
  if (props.level === 'severe') return '严重'
  if (props.level === 'minor') return '轻微'
  return '正常'
})
</script>

<template>
  <span v-if="level !== 'normal' || showNormal" class="alert-badge" :class="`is-${level}`">
    <el-icon v-if="level === 'severe'"><CircleCloseFilled /></el-icon>
    <el-icon v-else-if="level === 'minor'"><WarningFilled /></el-icon>
    <el-icon v-else><CircleCheckFilled /></el-icon>
    {{ label }}
  </span>
</template>

<style scoped>
.alert-badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
}

.is-normal {
  color: var(--rm-normal-text);
  background: rgba(16, 185, 129, 0.12);
}

.is-minor {
  color: var(--rm-alert-minor-text);
  background: var(--rm-alert-minor-bg);
  box-shadow: inset 0 0 0 1px var(--rm-alert-minor-border);
}

.is-severe {
  color: var(--rm-alert-severe-text);
  background: var(--rm-alert-severe-bg);
  box-shadow: inset 0 0 0 1px var(--rm-alert-severe-border);
}
</style>
