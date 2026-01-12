<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useFilterStore, FILTER_INFO, type FilterType } from '@/stores/filterStore'

const filterStore = useFilterStore()
const { filterChain } = storeToRefs(filterStore)

const availableFilters = computed(() => {
  return Object.values(FILTER_INFO).filter(f => f.type !== 'none')
})

function formatValue(type: FilterType, value: number): string {
  const info = FILTER_INFO[type]
  if (info.unit === '%') {
    return `${Math.round(value * 100)}%`
  } else if (info.unit === '°') {
    return `${Math.round(value)}°`
  } else if (info.unit === 'x') {
    return `${value.toFixed(1)}x`
  } else if (info.minValue < 0) {
    return value >= 0 ? `+${Math.round(value * 100)}` : `${Math.round(value * 100)}`
  }
  return `${Math.round(value * 100)}%`
}
</script>

<template>
  <div class="filter-chain card">
    <div class="filter-chain__header">
      <span class="card-title">滤镜链</span>
      <button 
        v-if="filterChain.length > 0"
        class="btn btn-ghost btn-sm"
        @click="filterStore.clearFilters()"
      >
        清空
      </button>
    </div>

    <!-- 滤镜列表 -->
    <div v-if="filterChain.length > 0" class="filter-chain__list">
      <div
        v-for="(filter, index) in filterChain"
        :key="filter.id"
        class="filter-item"
        :class="{ 'filter-item--disabled': !filter.enabled }"
      >
        <div class="filter-item__header">
          <label class="filter-item__toggle">
            <input
              type="checkbox"
              :checked="filter.enabled"
              @change="filterStore.updateFilter(filter.id, { enabled: !filter.enabled })"
            />
            <span class="filter-item__name">{{ FILTER_INFO[filter.type].name }}</span>
          </label>
          <span class="filter-item__value">{{ formatValue(filter.type, filter.intensity) }}</span>
          <button class="filter-item__remove" @click="filterStore.removeFilter(filter.id)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <input
          type="range"
          class="slider"
          :min="FILTER_INFO[filter.type].minValue"
          :max="FILTER_INFO[filter.type].maxValue"
          :step="FILTER_INFO[filter.type].maxValue > 2 ? 1 : 0.01"
          :value="filter.intensity"
          @input="filterStore.updateFilter(filter.id, { intensity: parseFloat(($event.target as HTMLInputElement).value) })"
        />
        <div v-if="index < filterChain.length - 1" class="filter-item__arrow">↓</div>
      </div>
    </div>

    <div v-else class="filter-chain__empty">
      <p>点击下方添加滤镜</p>
    </div>

    <!-- 添加滤镜按钮 -->
    <div class="filter-chain__add">
      <div class="add-filter-grid">
        <button
          v-for="filter in availableFilters"
          :key="filter.type"
          class="add-filter-btn"
          @click="filterStore.addFilter(filter.type)"
        >
          {{ filter.name }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.filter-chain {
  margin-bottom: 1rem;
}

.filter-chain__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.75rem;
}

.filter-chain__list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.filter-item {
  background: var(--bg-tertiary);
  border-radius: var(--radius-md);
  padding: 0.75rem;
  transition: opacity var(--transition-fast);
}

.filter-item--disabled {
  opacity: 0.5;
}

.filter-item__header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}

.filter-item__toggle {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex: 1;
  cursor: pointer;
}

.filter-item__toggle input {
  accent-color: var(--accent-cyan);
}

.filter-item__name {
  font-weight: 500;
  font-size: 0.9rem;
}

.filter-item__value {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--accent-cyan);
  min-width: 50px;
  text-align: right;
}

.filter-item__remove {
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 0.25rem;
  display: flex;
  transition: color var(--transition-fast);
}

.filter-item__remove:hover {
  color: var(--accent-pink);
}

.filter-item__arrow {
  text-align: center;
  color: var(--text-muted);
  font-size: 0.8rem;
  margin-top: 0.5rem;
}

.filter-chain__empty {
  text-align: center;
  padding: 1.5rem;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.filter-chain__add {
  border-top: 1px solid var(--border-color);
  padding-top: 0.75rem;
}

.add-filter-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.add-filter-btn {
  background: var(--bg-secondary);
  border: 1px solid var(--border-color);
  color: var(--text-secondary);
  padding: 0.35rem 0.75rem;
  border-radius: var(--radius-sm);
  font-size: 0.8rem;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.add-filter-btn:hover {
  border-color: var(--accent-cyan);
  color: var(--accent-cyan);
  background: rgba(0, 245, 212, 0.1);
}
</style>

