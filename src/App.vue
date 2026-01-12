<script setup lang="ts">
import { ref, shallowRef, watch, onMounted, onUnmounted, nextTick, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useImageStore } from '@/stores/imageStore'
import { useFilterStore } from '@/stores/filterStore'
import { useWebGPU } from '@/composables/useWebGPU'
import { useImageProcessor } from '@/composables/useImageProcessor'
import { useCPUProcessor } from '@/composables/useCPUProcessor'
import { usePerformance } from '@/composables/usePerformance'
import { TextureRenderer } from '@/webgpu/renderer'

import ImageDropzone from '@/components/ImageDropzone.vue'
import CanvasView from '@/components/CanvasView.vue'
import FilterChain from '@/components/FilterChain.vue'
import PresetGallery from '@/components/PresetGallery.vue'
import ControlBar from '@/components/ControlBar.vue'
import PerformanceMonitor from '@/components/PerformanceMonitor.vue'
import ErrorDisplay from '@/components/ErrorDisplay.vue'

// 默认测试图片
import defaultImageUrl from '@/assets/testImg.jpg'

// Stores
const imageStore = useImageStore()
const filterStore = useFilterStore()
const { isLoaded, imageWidth, imageHeight, imageBitmap } = storeToRefs(imageStore)
const { filterChain, showComparison, comparisonPosition, renderMode } = storeToRefs(filterStore)

// WebGPU
const webgpu = useWebGPU()
const { isSupported, error } = webgpu

// Performance
const performance = usePerformance()
const { metrics } = performance

// CPU Processor
const cpuProcessor = useCPUProcessor()
const cpuTime = ref(0)

// Refs
const gpuCanvasViewRef = ref<InstanceType<typeof CanvasView> | null>(null)
const cpuCanvasViewRef = ref<InstanceType<typeof CanvasView> | null>(null)
const cpuCompareCanvasRef = ref<HTMLCanvasElement | null>(null)
const canvasContext = shallowRef<GPUCanvasContext | null>(null)
const processor = shallowRef<ReturnType<typeof useImageProcessor> | null>(null)
const renderer = shallowRef<TextureRenderer | null>(null)

// 加载默认图片
async function loadDefaultImage() {
  await imageStore.loadImageFromUrl(defaultImageUrl)
  
  // 等待 DOM 更新
  await nextTick()
  
  await setupCanvasAndRender()
}

// 设置 canvas 并渲染
async function setupCanvasAndRender() {
  if (!imageBitmap.value || !processor.value) return
  
  const mode = renderMode.value
  
  // 根据模式配置对应的 canvas
  if (mode === 'gpu' || mode === 'compare') {
    if (gpuCanvasViewRef.value?.canvas) {
      canvasContext.value = webgpu.configureCanvas(gpuCanvasViewRef.value.canvas)
    }
  }
  
  // 加载图片到 GPU 处理器
  await processor.value.loadImage(imageBitmap.value)
  
  // 加载图片到 CPU 处理器
  cpuProcessor.loadImage(imageBitmap.value)
  
  // 更新性能指标
  performance.updateTextureMemory(processor.value.getTextureMemory())
  
  // 渲染
  render()
}

// 初始化 WebGPU
onMounted(async () => {
  try {
    const ctx = await webgpu.init()
    if (ctx) {
      renderer.value = new TextureRenderer(ctx)
      processor.value = useImageProcessor(ctx)
      performance.startFPSCounter()
      
      // 自动加载默认图片
      await loadDefaultImage()
    }
  } catch (e) {
    console.error('WebGPU 初始化失败:', e)
  }
})

onUnmounted(() => {
  performance.stopFPSCounter()
  processor.value?.cleanup()
  cpuProcessor.cleanup()
})

// 处理文件上传
async function handleFileUpload(file: File) {
  await imageStore.loadImage(file)
  
  // 等待 DOM 更新（CanvasView 组件挂载）
  await nextTick()
  
  await setupCanvasAndRender()
}

// 渲染
function render() {
  if (!processor.value || !renderer.value) return

  const mode = renderMode.value

  // GPU 渲染
  if (mode === 'gpu' || mode === 'compare') {
    if (!canvasContext.value) return
    
    const startTime = globalThis.performance.now()

    const outputTexture = processor.value.applyFilterChain(filterChain.value)
    const sourceTexture = processor.value.getSourceTexture()

    if (outputTexture && sourceTexture) {
      if (showComparison.value) {
        renderer.value.renderComparison(
          sourceTexture,
          outputTexture,
          canvasContext.value,
          comparisonPosition.value
        )
      } else {
        renderer.value.render(outputTexture, canvasContext.value)
      }
    }

    const endTime = globalThis.performance.now()
    performance.updateGPUTime(endTime - startTime)
    performance.recordFrame()
  }

  // CPU 渲染
  if (mode === 'cpu' || mode === 'compare') {
    const result = cpuProcessor.applyFilterChain(filterChain.value)
    if (result) {
      cpuTime.value = result.time
      
      // 如果是 CPU 模式，渲染到 CPU canvas
      if (mode === 'cpu') {
        const canvas = cpuCanvasViewRef.value?.canvas
        if (canvas) {
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.putImageData(result.imageData, 0, 0)
          }
        }
      }
      
      // 如果是对比模式，渲染到对比 CPU canvas
      if (mode === 'compare' && cpuCompareCanvasRef.value) {
        const ctx = cpuCompareCanvasRef.value.getContext('2d')
        if (ctx) {
          ctx.putImageData(result.imageData, 0, 0)
        }
      }
    }
  }

  // 更新滤镜数量
  const enabledFilters = filterChain.value.filter(f => f.enabled && f.type !== 'none')
  performance.updateFilterCount(enabledFilters.length)
}

// 监听滤镜变化
watch(
  [filterChain, showComparison, comparisonPosition],
  () => {
    if (isLoaded.value) {
      render()
    }
  },
  { deep: true }
)

// 监听渲染模式变化
watch(
  renderMode,
  async (newMode, oldMode) => {
    if (!isLoaded.value) return
    
    await nextTick()
    
    // 如果切换到 GPU 或对比模式，需要重新配置 GPU canvas
    if ((newMode === 'gpu' || newMode === 'compare') && gpuCanvasViewRef.value?.canvas) {
      canvasContext.value = webgpu.configureCanvas(gpuCanvasViewRef.value.canvas)
    }
    
    render()
  }
)

// 下载图片
function handleDownload() {
  const mode = renderMode.value
  const canvas = mode === 'cpu' 
    ? cpuCanvasViewRef.value?.canvas 
    : gpuCanvasViewRef.value?.canvas
  if (!canvas) return

  const link = document.createElement('a')
  link.download = `webgpu-filter-${Date.now()}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
}

// 重置
function handleReset() {
  imageStore.reset()
  filterStore.clearFilters()
  cpuProcessor.cleanup()
  cpuTime.value = 0
}

// 计算 canvas 最大尺寸
const canvasMaxWidth = computed(() => renderMode.value === 'compare' ? 440 : 900)
const canvasMaxHeight = computed(() => 500)

// 计算 canvas 显示尺寸
function getDisplaySize(w: number, h: number) {
  let width = w
  let height = h
  
  if (width > canvasMaxWidth.value) {
    height = (height / width) * canvasMaxWidth.value
    width = canvasMaxWidth.value
  }
  
  if (height > canvasMaxHeight.value) {
    width = (width / height) * canvasMaxHeight.value
    height = canvasMaxHeight.value
  }
  
  return { width, height }
}
</script>

<template>
  <div class="app">
    <!-- 错误显示 -->
    <ErrorDisplay v-if="!isSupported" :message="error || ''" />

    <!-- 主应用 -->
    <main v-else class="main">
      <!-- 头部 -->
      <header class="header">
        <h1><span class="gradient-text">WebGPU</span> 图像滤镜 Pro</h1>
        <p class="subtitle">GPU 加速的实时图像处理 · 滤镜链 · 预设风格</p>
      </header>

      <!-- 性能监控 -->
      <PerformanceMonitor 
        v-if="isLoaded" 
        :metrics="metrics" 
        :cpu-time="renderMode === 'compare' || renderMode === 'cpu' ? cpuTime : undefined"
      />

      <!-- 上传区域 -->
      <ImageDropzone v-if="!isLoaded" @file="handleFileUpload" />

      <!-- 图片编辑区域 -->
      <template v-if="isLoaded">
        <!-- Canvas 区域 -->
        <div class="canvas-area" :class="{ 'canvas-area--compare': renderMode === 'compare' }">
          <!-- GPU Canvas -->
          <div v-if="renderMode === 'gpu' || renderMode === 'compare'" class="canvas-panel">
            <div v-if="renderMode === 'compare'" class="canvas-label canvas-label--gpu">
              <span class="label-icon">⚡</span> GPU (WebGPU)
              <span class="label-time">{{ metrics.gpuTime.toFixed(2) }}ms</span>
            </div>
            <CanvasView
              ref="gpuCanvasViewRef"
              :width="imageWidth"
              :height="imageHeight"
              :max-width="canvasMaxWidth"
              :max-height="canvasMaxHeight"
            />
          </div>

          <!-- CPU Canvas (单独模式) -->
          <div v-if="renderMode === 'cpu'" class="canvas-panel">
            <CanvasView
              ref="cpuCanvasViewRef"
              :width="imageWidth"
              :height="imageHeight"
              :max-width="canvasMaxWidth"
              :max-height="canvasMaxHeight"
            />
          </div>

          <!-- CPU Canvas (对比模式) -->
          <div v-if="renderMode === 'compare'" class="canvas-panel">
            <div class="canvas-label canvas-label--cpu">
              <span class="label-icon">🖥️</span> CPU (JavaScript)
              <span class="label-time">{{ cpuTime.toFixed(2) }}ms</span>
            </div>
            <div 
              class="cpu-canvas-wrapper"
              :style="{ 
                width: getDisplaySize(imageWidth, imageHeight).width + 'px',
                height: getDisplaySize(imageWidth, imageHeight).height + 'px'
              }"
            >
              <canvas
                ref="cpuCompareCanvasRef"
                :width="imageWidth"
                :height="imageHeight"
                :style="{
                  width: getDisplaySize(imageWidth, imageHeight).width + 'px',
                  height: getDisplaySize(imageWidth, imageHeight).height + 'px'
                }"
              />
            </div>
          </div>
        </div>

        <!-- 对比模式说明 -->
        <div v-if="renderMode === 'compare'" class="compare-info">
          <div class="speedup-badge" v-if="cpuTime > 0 && metrics.gpuTime > 0">
            🚀 GPU 比 CPU 快 <strong>{{ (cpuTime / metrics.gpuTime).toFixed(1) }}x</strong>
          </div>
        </div>

        <div class="editor-panels">
          <!-- 预设风格 -->
          <PresetGallery />

          <!-- 滤镜链 -->
          <FilterChain />
        </div>

        <!-- 控制栏 -->
        <ControlBar @download="handleDownload" @reset="handleReset" />
      </template>
    </main>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  padding: 1.5rem;
}

.main {
  max-width: 1100px;
  margin: 0 auto;
}

.header {
  text-align: center;
  margin-bottom: 2rem;
  animation: slideDown 0.6s ease;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.header h1 {
  font-size: 2.25rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin-bottom: 0.5rem;
}

.subtitle {
  color: var(--text-secondary);
  font-size: 1rem;
  font-family: var(--font-mono);
}

.canvas-area {
  margin-bottom: 1.5rem;
}

.canvas-area--compare {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
}

.canvas-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.canvas-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  border-radius: var(--radius-md);
  font-size: 0.85rem;
  font-weight: 500;
  margin-bottom: 0.75rem;
}

.canvas-label--gpu {
  background: rgba(0, 245, 212, 0.15);
  color: var(--accent-cyan);
  border: 1px solid rgba(0, 245, 212, 0.3);
}

.canvas-label--cpu {
  background: rgba(255, 159, 28, 0.15);
  color: var(--accent-orange);
  border: 1px solid rgba(255, 159, 28, 0.3);
}

.label-icon {
  font-size: 1rem;
}

.label-time {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  opacity: 0.8;
}

.cpu-canvas-wrapper {
  background: var(--bg-secondary);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
}

.cpu-canvas-wrapper canvas {
  display: block;
}

.compare-info {
  text-align: center;
  margin-bottom: 1.5rem;
}

.speedup-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background: var(--gradient-primary);
  color: var(--bg-primary);
  border-radius: var(--radius-xl);
  font-size: 1rem;
  font-weight: 500;
  box-shadow: var(--shadow-glow);
}

.speedup-badge strong {
  font-size: 1.25rem;
}

.editor-panels {
  display: grid;
  gap: 1rem;
}

@media (min-width: 768px) {
  .app {
    padding: 2rem;
  }

  .header h1 {
    font-size: 2.5rem;
  }
}

@media (max-width: 768px) {
  .canvas-area--compare {
    grid-template-columns: 1fr;
  }
}
</style>
