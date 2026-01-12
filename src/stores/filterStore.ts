import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type FilterType =
  | 'none'
  | 'grayscale'
  | 'invert'
  | 'blur'
  | 'sharpen'
  | 'edge'
  | 'emboss'
  | 'brightness'
  | 'contrast'
  | 'saturation'
  | 'hue'
  | 'vignette'

export interface FilterNode {
  id: string
  type: FilterType
  intensity: number // 0-1 或 -1 到 1（取决于滤镜类型）
  enabled: boolean
}

export interface FilterInfo {
  type: FilterType
  name: string
  description: string
  minValue: number
  maxValue: number
  defaultValue: number
  unit: string
}

export const FILTER_INFO: Record<FilterType, FilterInfo> = {
  none: { type: 'none', name: '原图', description: '无滤镜', minValue: 0, maxValue: 1, defaultValue: 1, unit: '' },
  grayscale: { type: 'grayscale', name: '灰度', description: '转换为灰度图', minValue: 0, maxValue: 1, defaultValue: 1, unit: '%' },
  invert: { type: 'invert', name: '反转', description: '反转颜色', minValue: 0, maxValue: 1, defaultValue: 1, unit: '%' },
  blur: { type: 'blur', name: '模糊', description: '高斯模糊', minValue: 0, maxValue: 1, defaultValue: 1, unit: '%' },
  sharpen: { type: 'sharpen', name: '锐化', description: '增强边缘', minValue: 0, maxValue: 1, defaultValue: 1, unit: '%' },
  edge: { type: 'edge', name: '边缘检测', description: 'Sobel 边缘', minValue: 0, maxValue: 1, defaultValue: 1, unit: '%' },
  emboss: { type: 'emboss', name: '浮雕', description: '3D 浮雕效果', minValue: 0, maxValue: 1, defaultValue: 1, unit: '%' },
  brightness: { type: 'brightness', name: '亮度', description: '调整亮度', minValue: -1, maxValue: 1, defaultValue: 0, unit: '' },
  contrast: { type: 'contrast', name: '对比度', description: '调整对比度', minValue: -1, maxValue: 1, defaultValue: 0, unit: '' },
  saturation: { type: 'saturation', name: '饱和度', description: '调整饱和度', minValue: 0, maxValue: 2, defaultValue: 1, unit: 'x' },
  hue: { type: 'hue', name: '色调', description: '色相旋转', minValue: 0, maxValue: 360, defaultValue: 0, unit: '°' },
  vignette: { type: 'vignette', name: '暗角', description: '边缘暗化', minValue: 0, maxValue: 1, defaultValue: 0.5, unit: '%' },
}

export type RenderMode = 'gpu' | 'cpu' | 'compare'

export const useFilterStore = defineStore('filter', () => {
  const filterChain = ref<FilterNode[]>([])
  const showComparison = ref(false)
  const comparisonPosition = ref(0.5)
  const activePreset = ref<string | null>(null)
  const renderMode = ref<RenderMode>('compare')

  const hasFilters = computed(() => filterChain.value.some(f => f.enabled))

  let idCounter = 0
  function generateId() {
    return `filter-${++idCounter}`
  }

  function addFilter(type: FilterType) {
    const info = FILTER_INFO[type]
    filterChain.value.push({
      id: generateId(),
      type,
      intensity: info.defaultValue,
      enabled: true,
    })
  }

  function removeFilter(id: string) {
    const index = filterChain.value.findIndex(f => f.id === id)
    if (index !== -1) {
      filterChain.value.splice(index, 1)
    }
  }

  function updateFilter(id: string, updates: Partial<FilterNode>) {
    const filter = filterChain.value.find(f => f.id === id)
    if (filter) {
      Object.assign(filter, updates)
    }
  }

  function moveFilter(fromIndex: number, toIndex: number) {
    const [filter] = filterChain.value.splice(fromIndex, 1)
    filterChain.value.splice(toIndex, 0, filter)
  }

  function clearFilters() {
    filterChain.value = []
    activePreset.value = null
  }

  function applyPreset(preset: FilterNode[]) {
    filterChain.value = preset.map(f => ({ ...f, id: generateId() }))
  }

  return {
    filterChain,
    showComparison,
    comparisonPosition,
    activePreset,
    renderMode,
    hasFilters,
    addFilter,
    removeFilter,
    updateFilter,
    moveFilter,
    clearFilters,
    applyPreset,
  }
})

