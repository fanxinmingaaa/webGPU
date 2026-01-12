<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useFilterStore, type FilterNode } from '@/stores/filterStore'
import { PRESET_STYLES, presetToFilterNodes } from '@/presets/styles'

const filterStore = useFilterStore()
const { activePreset } = storeToRefs(filterStore)

function applyPreset(presetId: string) {
  const preset = PRESET_STYLES.find(p => p.id === presetId)
  if (!preset) return

  const nodes = presetToFilterNodes(preset) as FilterNode[]
  filterStore.applyPreset(nodes)
  filterStore.activePreset = presetId
}
</script>

<template>
  <div class="presets">
    <div class="card-title">预设风格</div>
    <div class="presets__scroll">
      <div class="presets__list">
        <button
          v-for="preset in PRESET_STYLES"
          :key="preset.id"
          class="preset-card"
          :class="{ 'preset-card--active': activePreset === preset.id }"
          @click="applyPreset(preset.id)"
        >
          <span class="preset-card__icon">{{ preset.icon }}</span>
          <span class="preset-card__name">{{ preset.name }}</span>
          <span class="preset-card__desc">{{ preset.description }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.presets {
  margin-bottom: 1rem;
}

.presets__scroll {
  overflow-x: auto;
  margin: 0 -0.5rem;
  padding: 0.5rem;
}

.presets__list {
  display: flex;
  gap: 0.75rem;
}

.preset-card {
  flex-shrink: 0;
  width: 120px;
  padding: 1rem 0.75rem;
  background: var(--bg-card);
  backdrop-filter: blur(10px);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-normal);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.35rem;
}

.preset-card:hover {
  border-color: var(--border-hover);
  background: var(--bg-tertiary);
  transform: translateY(-2px);
}

.preset-card--active {
  border-color: var(--accent-cyan);
  background: rgba(0, 245, 212, 0.1);
  box-shadow: 0 0 20px rgba(0, 245, 212, 0.2);
}

.preset-card__icon {
  font-size: 1.5rem;
}

.preset-card__name {
  font-weight: 600;
  font-size: 0.9rem;
}

.preset-card__desc {
  font-size: 0.65rem;
  color: var(--text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>

