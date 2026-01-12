<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useFilterStore } from '@/stores/filterStore'

const props = withDefaults(defineProps<{
  width: number
  height: number
  maxWidth?: number
  maxHeight?: number
}>(), {
  maxWidth: 900,
  maxHeight: 500
})

const filterStore = useFilterStore()
const { showComparison, comparisonPosition } = storeToRefs(filterStore)

const canvas = ref<HTMLCanvasElement | null>(null)
const sliderRef = ref<HTMLDivElement | null>(null)
const isDragging = ref(false)

const displaySize = computed(() => {
  let w = props.width
  let h = props.height
  
  if (w > props.maxWidth) {
    h = (h / w) * props.maxWidth
    w = props.maxWidth
  }
  
  if (h > props.maxHeight) {
    w = (w / h) * props.maxHeight
    h = props.maxHeight
  }
  
  return { width: w, height: h }
})

function handleSliderMouseDown(e: MouseEvent) {
  isDragging.value = true
  updatePosition(e.clientX)
}

function handleMouseMove(e: MouseEvent) {
  if (isDragging.value) {
    updatePosition(e.clientX)
  }
}

function handleMouseUp() {
  isDragging.value = false
}

function updatePosition(clientX: number) {
  if (!canvas.value) return
  const rect = canvas.value.getBoundingClientRect()
  const x = clientX - rect.left
  filterStore.comparisonPosition = Math.max(0, Math.min(1, x / rect.width))
}

onMounted(() => {
  window.addEventListener('mousemove', handleMouseMove)
  window.addEventListener('mouseup', handleMouseUp)
})

defineExpose({
  canvas,
})
</script>

<template>
  <div class="canvas-container fade-in">
    <div class="canvas-wrapper" :style="{ width: displaySize.width + 'px', height: displaySize.height + 'px' }">
      <canvas
        ref="canvas"
        :width="width"
        :height="height"
        :style="{ width: displaySize.width + 'px', height: displaySize.height + 'px' }"
      />
      
      <!-- 对比滑块 -->
      <div
        v-if="showComparison"
        ref="sliderRef"
        class="comparison-slider"
        :style="{ left: (comparisonPosition * 100) + '%' }"
        @mousedown="handleSliderMouseDown"
      >
        <div class="slider-line" />
        <div class="slider-handle">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8 5l-5 7 5 7M16 5l5 7-5 7" />
          </svg>
        </div>
        <div class="slider-labels">
          <span class="label-left">原图</span>
          <span class="label-right">效果</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.canvas-container {
  display: flex;
  justify-content: center;
  margin-bottom: 1.5rem;
}

.canvas-wrapper {
  position: relative;
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
}

canvas {
  display: block;
}

.comparison-slider {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 4px;
  transform: translateX(-50%);
  cursor: ew-resize;
  z-index: 10;
}

.slider-line {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  background: linear-gradient(to bottom, var(--accent-cyan), var(--accent-purple));
  transform: translateX(-50%);
  box-shadow: 0 0 10px rgba(0, 245, 212, 0.5);
}

.slider-handle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 36px;
  height: 36px;
  background: var(--gradient-primary);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--bg-primary);
  box-shadow: var(--shadow-md);
  transition: transform var(--transition-fast);
}

.slider-handle:hover {
  transform: translate(-50%, -50%) scale(1.1);
}

.slider-labels {
  position: absolute;
  top: 1rem;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 0.5rem;
  font-size: 0.7rem;
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.label-left {
  transform: translateX(-100%);
  padding-right: 0.5rem;
  color: var(--text-muted);
}

.label-right {
  padding-left: 0.5rem;
  color: var(--accent-cyan);
}
</style>

