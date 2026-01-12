<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useFilterStore, type RenderMode } from '@/stores/filterStore'

const emit = defineEmits<{
  download: []
  reset: []
}>()

const filterStore = useFilterStore()
const { showComparison, renderMode } = storeToRefs(filterStore)

function toggleComparison() {
  filterStore.showComparison = !filterStore.showComparison
}

function setRenderMode(mode: RenderMode) {
  filterStore.renderMode = mode
}
</script>

<template>
  <div class="control-bar">
    <!-- 渲染模式切换 -->
    <div class="render-mode-group">
      <span class="mode-label">渲染模式:</span>
      <div class="mode-buttons">
        <button
          class="mode-btn"
          :class="{ active: renderMode === 'gpu' }"
          @click="setRenderMode('gpu')"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <path d="M9 9h6v6H9z" />
          </svg>
          GPU
        </button>
        <button
          class="mode-btn"
          :class="{ active: renderMode === 'cpu' }"
          @click="setRenderMode('cpu')"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="4" y="4" width="16" height="16" rx="2" />
            <line x1="9" y1="9" x2="9" y2="15" />
            <line x1="15" y1="9" x2="15" y2="15" />
          </svg>
          CPU
        </button>
        <button
          class="mode-btn mode-btn--compare"
          :class="{ active: renderMode === 'compare' }"
          @click="setRenderMode('compare')"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 8L22 12L18 16" />
            <path d="M6 8L2 12L6 16" />
            <line x1="2" y1="12" x2="22" y2="12" />
          </svg>
          对比
        </button>
      </div>
    </div>

    <div class="action-buttons">
      <button
        class="btn btn-secondary"
        :class="{ active: showComparison }"
        @click="toggleComparison"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <line x1="12" y1="3" x2="12" y2="21" />
        </svg>
        对比原图
      </button>
      
      <button class="btn btn-primary" @click="emit('download')">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        下载图片
      </button>
      
      <button class="btn btn-ghost" @click="emit('reset')">
        重新选择
      </button>
    </div>
  </div>
</template>

<style scoped>
.control-bar {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem 0;
}

.render-mode-group {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  justify-content: center;
}

.mode-label {
  font-size: 0.85rem;
  color: var(--text-secondary);
  font-family: var(--font-mono);
}

.mode-buttons {
  display: flex;
  background: var(--bg-tertiary);
  border-radius: var(--radius-md);
  padding: 4px;
  gap: 4px;
}

.mode-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.5rem 0.75rem;
  background: transparent;
  border: none;
  color: var(--text-muted);
  font-size: 0.85rem;
  font-family: var(--font-mono);
  cursor: pointer;
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.mode-btn:hover {
  color: var(--text-primary);
  background: var(--bg-secondary);
}

.mode-btn.active {
  background: var(--accent-cyan);
  color: var(--bg-primary);
}

.mode-btn--compare.active {
  background: var(--gradient-warm);
}

.action-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
}

@media (max-width: 640px) {
  .render-mode-group {
    flex-direction: column;
  }
  
  .action-buttons {
    flex-direction: column;
  }
  
  .action-buttons .btn {
    width: 100%;
  }
}
</style>
