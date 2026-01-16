import { ref, shallowRef } from 'vue'
import type { WebGPUContext } from './useWebGPU'
import type { FilterNode, FilterType } from '@/stores/filterStore'

// 导入着色器
import grayscaleShader from '@/shaders/grayscale.wgsl'
import invertShader from '@/shaders/invert.wgsl'
import blurShader from '@/shaders/blur.wgsl'
import sharpenShader from '@/shaders/sharpen.wgsl'
import edgeShader from '@/shaders/edge.wgsl'
import embossShader from '@/shaders/emboss.wgsl'
import brightnessShader from '@/shaders/brightness.wgsl'
import contrastShader from '@/shaders/contrast.wgsl'
import saturationShader from '@/shaders/saturation.wgsl'
import hueShader from '@/shaders/hue.wgsl'
import vignetteShader from '@/shaders/vignette.wgsl'

const shaderMap: Record<Exclude<FilterType, 'none'>, string> = {
  grayscale: grayscaleShader,
  invert: invertShader,
  blur: blurShader,
  sharpen: sharpenShader,
  edge: edgeShader,
  emboss: embossShader,
  brightness: brightnessShader,
  contrast: contrastShader,
  saturation: saturationShader,
  hue: hueShader,
  vignette: vignetteShader,
}

export function useImageProcessor(ctx: WebGPUContext) {
  const isProcessing = ref(false)
  const sourceTexture = shallowRef<GPUTexture | null>(null)
  const outputTexture = shallowRef<GPUTexture | null>(null)
  const imageWidth = ref(0)
  const imageHeight = ref(0)

  // 管线缓存
  const pipelines = new Map<FilterType, GPUComputePipeline>()
  const bindGroupLayout = createBindGroupLayout()
  const pipelineLayout = ctx.device.createPipelineLayout({
    bindGroupLayouts: [bindGroupLayout],
  })

  // 中间纹理（用于滤镜链）
  let tempTextures: GPUTexture[] = []
  // 为每个滤镜创建独立的参数 buffer，避免 writeBuffer 覆盖问题
  let paramsBuffers: GPUBuffer[] = []
  const MAX_FILTERS = 16

  function createBindGroupLayout(): GPUBindGroupLayout {
    return ctx.device.createBindGroupLayout({
      entries: [
        {
          binding: 0,
          visibility: GPUShaderStage.COMPUTE,
          texture: { sampleType: 'float' },
        },
        {
          binding: 1,
          visibility: GPUShaderStage.COMPUTE,
          storageTexture: {
            access: 'write-only',
            format: 'rgba8unorm',
          },
        },
        {
          binding: 2,
          visibility: GPUShaderStage.COMPUTE,
          buffer: { type: 'uniform' },
        },
      ],
    })
  }

  function getPipeline(filterType: FilterType): GPUComputePipeline | null {
    if (filterType === 'none') return null

    if (pipelines.has(filterType)) {
      return pipelines.get(filterType)!
    }

    const shaderCode = shaderMap[filterType]
    if (!shaderCode) return null

    const shaderModule = ctx.device.createShaderModule({ code: shaderCode })
    const pipeline = ctx.device.createComputePipeline({
      layout: pipelineLayout,
      compute: { module: shaderModule, entryPoint: 'main' },
    })

    pipelines.set(filterType, pipeline)
    return pipeline
  }

  function createTexture(width: number, height: number, usage: GPUTextureUsageFlags): GPUTexture {
    return ctx.device.createTexture({
      size: { width, height },
      format: 'rgba8unorm',
      usage,
    })
  }

  function createStorageTexture(width: number, height: number): GPUTexture {
    return createTexture(
      width,
      height,
      GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC
    )
  }

  async function loadImage(imageBitmap: ImageBitmap): Promise<void> {
    // 清理旧资源
    cleanup()

    imageWidth.value = imageBitmap.width
    imageHeight.value = imageBitmap.height

    // 创建源纹理
    sourceTexture.value = createTexture(
      imageBitmap.width,
      imageBitmap.height,
      GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
    )

    // 使用 Canvas 2D 获取像素数据，确保颜色格式正确
    const canvas = document.createElement('canvas')
    canvas.width = imageBitmap.width
    canvas.height = imageBitmap.height
    const ctx2d = canvas.getContext('2d')!
    ctx2d.drawImage(imageBitmap, 0, 0)
    const imageData = ctx2d.getImageData(0, 0, canvas.width, canvas.height)

    // 手动上传像素数据到纹理
    ctx.queue.writeTexture(
      { texture: sourceTexture.value },
      imageData.data,
      { bytesPerRow: imageBitmap.width * 4, rowsPerImage: imageBitmap.height },
      { width: imageBitmap.width, height: imageBitmap.height }
    )

    // 创建输出纹理
    outputTexture.value = createStorageTexture(imageBitmap.width, imageBitmap.height)

    // 创建中间纹理（用于滤镜链）
    tempTextures = [
      createStorageTexture(imageBitmap.width, imageBitmap.height),
      createStorageTexture(imageBitmap.width, imageBitmap.height),
    ]

    // 创建多个参数 buffer（每个滤镜一个，避免 writeBuffer 覆盖问题）
    paramsBuffers = []
    for (let i = 0; i < MAX_FILTERS; i++) {
      paramsBuffers.push(
        ctx.device.createBuffer({
          size: 16, // 对齐到 16 字节
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        })
      )
    }
  }

  function applyFilterChain(filterChain: FilterNode[]): GPUTexture | null {
    if (!sourceTexture.value || !outputTexture.value || paramsBuffers.length === 0) {
      return null
    }

    const enabledFilters = filterChain.filter(f => f.enabled && f.type !== 'none')

    if (enabledFilters.length === 0) {
      return sourceTexture.value
    }

    isProcessing.value = true

    const commandEncoder = ctx.device.createCommandEncoder()
    let currentInput = sourceTexture.value
    let tempIndex = 0

    for (let i = 0; i < enabledFilters.length; i++) {
      const filter = enabledFilters[i]
      const pipeline = getPipeline(filter.type)
      if (!pipeline) continue

      // 确定输出纹理
      const isLast = i === enabledFilters.length - 1
      const currentOutput = isLast ? outputTexture.value : tempTextures[tempIndex % 2]

      // 使用独立的参数 buffer（避免 writeBuffer 覆盖问题）
      const paramsBuffer = paramsBuffers[i % MAX_FILTERS]
      ctx.queue.writeBuffer(paramsBuffer, 0, new Float32Array([filter.intensity]))

      // 创建 bind group
      const bindGroup = ctx.device.createBindGroup({
        layout: bindGroupLayout,
        entries: [
          { binding: 0, resource: currentInput.createView() },
          { binding: 1, resource: currentOutput.createView() },
          { binding: 2, resource: { buffer: paramsBuffer } },
        ],
      })

      // 执行计算
      const passEncoder = commandEncoder.beginComputePass()
      passEncoder.setPipeline(pipeline)
      passEncoder.setBindGroup(0, bindGroup)
      passEncoder.dispatchWorkgroups(
        Math.ceil(imageWidth.value / 8),
        Math.ceil(imageHeight.value / 8)
      )
      passEncoder.end()

      // 更新输入为当前输出
      currentInput = currentOutput
      tempIndex++
    }

    ctx.queue.submit([commandEncoder.finish()])
    isProcessing.value = false

    return outputTexture.value
  }

  function cleanup(): void {
    sourceTexture.value?.destroy()
    outputTexture.value?.destroy()
    tempTextures.forEach(t => t.destroy())
    paramsBuffers.forEach(b => b.destroy())

    sourceTexture.value = null
    outputTexture.value = null
    tempTextures = []
    paramsBuffers = []
  }

  function getSourceTexture(): GPUTexture | null {
    return sourceTexture.value
  }

  function getOutputTexture(): GPUTexture | null {
    return outputTexture.value
  }

  function getTextureMemory(): number {
    const bytesPerPixel = 4 // RGBA8
    const pixelCount = imageWidth.value * imageHeight.value
    const textureCount = 1 + 1 + tempTextures.length // source + output + temps
    return pixelCount * bytesPerPixel * textureCount
  }

  return {
    isProcessing,
    imageWidth,
    imageHeight,
    loadImage,
    applyFilterChain,
    getSourceTexture,
    getOutputTexture,
    getTextureMemory,
    cleanup,
  }
}

