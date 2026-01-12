<script setup lang="ts">
import { computed } from 'vue'
import type { PerformanceMetrics } from '@/composables/usePerformance'

const props = defineProps<{
  metrics: PerformanceMetrics
  cpuTime?: number
}>()

const speedup = computed(() => {
  if (!props.cpuTime || props.cpuTime === 0 || props.metrics.gpuTime === 0) return null
  return (props.cpuTime / props.metrics.gpuTime).toFixed(1)
})
</script>

<template>
  <div class="monitor card">
    <div class="monitor__title card-title">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
      </svg>
      性能监控
    </div>
    <div class="monitor__grid">
      <div class="monitor__item">
        <span class="monitor__value monitor__value--gpu">{{ metrics.gpuTime.toFixed(2) }}</span>
        <span class="monitor__label">GPU 时间 (ms)</span>
      </div>
      <div v-if="cpuTime !== undefined" class="monitor__item">
        <span class="monitor__value monitor__value--cpu">{{ cpuTime.toFixed(2) }}</span>
        <span class="monitor__label">CPU 时间 (ms)</span>
      </div>
      <div class="monitor__item">
        <span class="monitor__value monitor__value--highlight">{{ metrics.fps }}</span>
        <span class="monitor__label">FPS</span>
      </div>
      <div class="monitor__item">
        <span class="monitor__value">{{ metrics.filterCount }}</span>
        <span class="monitor__label">滤镜数量</span>
      </div>
    </div>
    
    <!-- 加速比 -->
    <div v-if="speedup" class="monitor__speedup">
      <div class="speedup-bar">
        <div class="speedup-fill" :style="{ width: Math.min(100, Number(speedup) * 10) + '%' }"></div>
      </div>
      <span class="speedup-text">
        GPU 比 CPU 快 <strong>{{ speedup }}x</strong>
      </span>
    </div>
  </div>
</template>

<style scoped>
.monitor {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 100;
  min-width: 200px;
}

.monitor__title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.monitor__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.monitor__item {
  display: flex;
  flex-direction: column;
}

.monitor__value {
  font-size: 1.25rem;
  font-weight: 600;
  font-family: var(--font-mono);
  color: var(--text-primary);
}

.monitor__value--highlight {
  color: var(--accent-cyan);
}

.monitor__value--gpu {
  color: var(--accent-cyan);
}

.monitor__value--cpu {
  color: var(--accent-orange);
}

.monitor__label {
  font-size: 0.65rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.monitor__speedup {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--border-color);
}

.speedup-bar {
  height: 6px;
  background: var(--bg-tertiary);
  border-radius: 3px;
  overflow: hidden;
  margin-bottom: 0.5rem;
}

.speedup-fill {
  height: 100%;
  background: var(--gradient-primary);
  border-radius: 3px;
  transition: width 0.3s ease;
}

.speedup-text {
  font-size: 0.75rem;
  color: var(--text-secondary);
}

.speedup-text strong {
  color: var(--accent-cyan);
  font-weight: 600;
}

@media (max-width: 768px) {
  .monitor {
    position: static;
    margin-bottom: 1rem;
  }
}
</style>
