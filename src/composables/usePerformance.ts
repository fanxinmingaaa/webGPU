import { ref, computed } from 'vue'

export interface PerformanceMetrics {
  gpuTime: number
  fps: number
  filterCount: number
  textureMemory: number
}

export function usePerformance() {
  const gpuTime = ref(0)
  const frameCount = ref(0)
  const fps = ref(0)
  const filterCount = ref(0)
  const textureMemory = ref(0)

  let lastTime = performance.now()
  let frameCountSinceLastUpdate = 0
  let fpsUpdateInterval: ReturnType<typeof setInterval> | null = null

  const metrics = computed<PerformanceMetrics>(() => ({
    gpuTime: gpuTime.value,
    fps: fps.value,
    filterCount: filterCount.value,
    textureMemory: textureMemory.value,
  }))

  function startFPSCounter() {
    fpsUpdateInterval = setInterval(() => {
      const now = performance.now()
      const delta = now - lastTime
      fps.value = Math.round((frameCountSinceLastUpdate / delta) * 1000)
      frameCountSinceLastUpdate = 0
      lastTime = now
    }, 500)
  }

  function stopFPSCounter() {
    if (fpsUpdateInterval) {
      clearInterval(fpsUpdateInterval)
      fpsUpdateInterval = null
    }
  }

  function recordFrame() {
    frameCount.value++
    frameCountSinceLastUpdate++
  }

  function updateGPUTime(time: number) {
    gpuTime.value = Math.round(time * 100) / 100
  }

  function updateFilterCount(count: number) {
    filterCount.value = count
  }

  function updateTextureMemory(bytes: number) {
    textureMemory.value = Math.round(bytes / 1024 / 1024 * 100) / 100 // MB
  }

  async function measureGPUTime(
    device: GPUDevice,
    callback: () => void
  ): Promise<number> {
    const startTime = performance.now()
    callback()
    await device.queue.onSubmittedWorkDone()
    const endTime = performance.now()
    const time = endTime - startTime
    updateGPUTime(time)
    recordFrame()
    return time
  }

  return {
    metrics,
    gpuTime,
    fps,
    filterCount,
    textureMemory,
    startFPSCounter,
    stopFPSCounter,
    recordFrame,
    updateGPUTime,
    updateFilterCount,
    updateTextureMemory,
    measureGPUTime,
  }
}

