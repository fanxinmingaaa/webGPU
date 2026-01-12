import { ref, shallowRef, onUnmounted } from 'vue'

export interface WebGPUContext {
  device: GPUDevice
  queue: GPUQueue
  format: GPUTextureFormat
}

export class WebGPUError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'WebGPUError'
  }
}

export function useWebGPU() {
  const context = shallowRef<WebGPUContext | null>(null)
  const isSupported = ref(true)
  const isInitialized = ref(false)
  const error = ref<string | null>(null)

  async function init(): Promise<WebGPUContext | null> {
    try {
      if (!navigator.gpu) {
        isSupported.value = false
        error.value = '您的浏览器不支持 WebGPU。请使用最新版本的 Chrome、Edge 或 Safari。'
        throw new WebGPUError(error.value)
      }

      const adapter = await navigator.gpu.requestAdapter({
        powerPreference: 'high-performance',
      })

      if (!adapter) {
        error.value = '无法获取 GPU 适配器。请确保您的设备支持 WebGPU。'
        throw new WebGPUError(error.value)
      }

      const device = await adapter.requestDevice()

      device.lost.then((info) => {
        console.error('WebGPU 设备丢失:', info.message)
        isInitialized.value = false
        if (info.reason !== 'destroyed') {
          init()
        }
      })

      const format = navigator.gpu.getPreferredCanvasFormat()

      context.value = {
        device,
        queue: device.queue,
        format,
      }

      isInitialized.value = true
      return context.value
    } catch (e) {
      if (e instanceof WebGPUError) {
        throw e
      }
      error.value = '初始化 WebGPU 时发生错误'
      throw new WebGPUError(error.value)
    }
  }

  function configureCanvas(canvas: HTMLCanvasElement): GPUCanvasContext | null {
    if (!context.value) return null

    const ctx = canvas.getContext('webgpu')
    if (!ctx) return null

    ctx.configure({
      device: context.value.device,
      format: context.value.format,
      alphaMode: 'premultiplied',
    })

    return ctx
  }

  onUnmounted(() => {
    context.value?.device.destroy()
  })

  return {
    context,
    isSupported,
    isInitialized,
    error,
    init,
    configureCanvas,
  }
}

