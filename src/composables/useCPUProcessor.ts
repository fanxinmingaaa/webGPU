import { ref } from 'vue'
import type { FilterNode, FilterType } from '@/stores/filterStore'

export interface CPUPerformance {
  time: number
  pixelCount: number
}

export function useCPUProcessor() {
  const isProcessing = ref(false)
  const lastProcessTime = ref(0)

  let imageData: ImageData | null = null
  let originalData: Uint8ClampedArray | null = null

  function loadImage(imageBitmap: ImageBitmap): void {
    const canvas = document.createElement('canvas')
    canvas.width = imageBitmap.width
    canvas.height = imageBitmap.height
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(imageBitmap, 0, 0)
    imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    originalData = new Uint8ClampedArray(imageData.data)
  }

  function applyFilterChain(filterChain: FilterNode[]): { imageData: ImageData; time: number } | null {
    if (!imageData || !originalData) return null

    isProcessing.value = true
    const startTime = performance.now()

    // 重置为原始数据
    imageData.data.set(originalData)

    const enabledFilters = filterChain.filter(f => f.enabled && f.type !== 'none')

    for (const filter of enabledFilters) {
      applyFilter(imageData, filter.type, filter.intensity)
    }

    const endTime = performance.now()
    lastProcessTime.value = endTime - startTime
    isProcessing.value = false

    return { imageData, time: lastProcessTime.value }
  }

  function applyFilter(data: ImageData, type: FilterType, intensity: number): void {
    const pixels = data.data

    switch (type) {
      case 'grayscale':
        applyGrayscale(pixels, intensity)
        break
      case 'invert':
        applyInvert(pixels, intensity)
        break
      case 'brightness':
        applyBrightness(pixels, intensity)
        break
      case 'contrast':
        applyContrast(pixels, intensity)
        break
      case 'saturation':
        applySaturation(pixels, intensity)
        break
      case 'blur':
        applyBlur(data, intensity)
        break
      case 'sharpen':
        applySharpen(data, intensity)
        break
      case 'edge':
        applyEdgeDetection(data, intensity)
        break
      case 'emboss':
        applyEmboss(data, intensity)
        break
      case 'vignette':
        applyVignette(data, intensity)
        break
      case 'hue':
        applyHueRotation(pixels, intensity)
        break
    }
  }

  // 灰度
  function applyGrayscale(pixels: Uint8ClampedArray, intensity: number): void {
    for (let i = 0; i < pixels.length; i += 4) {
      const gray = pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114
      pixels[i] = pixels[i] + (gray - pixels[i]) * intensity
      pixels[i + 1] = pixels[i + 1] + (gray - pixels[i + 1]) * intensity
      pixels[i + 2] = pixels[i + 2] + (gray - pixels[i + 2]) * intensity
    }
  }

  // 反转
  function applyInvert(pixels: Uint8ClampedArray, intensity: number): void {
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = pixels[i] + (255 - pixels[i] * 2) * intensity
      pixels[i + 1] = pixels[i + 1] + (255 - pixels[i + 1] * 2) * intensity
      pixels[i + 2] = pixels[i + 2] + (255 - pixels[i + 2] * 2) * intensity
    }
  }

  // 亮度
  function applyBrightness(pixels: Uint8ClampedArray, intensity: number): void {
    const adjustment = intensity * 255
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = clamp(pixels[i] + adjustment)
      pixels[i + 1] = clamp(pixels[i + 1] + adjustment)
      pixels[i + 2] = clamp(pixels[i + 2] + adjustment)
    }
  }

  // 对比度 - 与 GPU shader 保持一致
  // GPU: result = clamp((color - 0.5) * factor + 0.5)
  function applyContrast(pixels: Uint8ClampedArray, intensity: number): void {
    const factor = 1.0 + intensity
    for (let i = 0; i < pixels.length; i += 4) {
      // 转换到 0-1 范围，应用对比度，再转回 0-255
      const r = pixels[i] / 255.0
      const g = pixels[i + 1] / 255.0
      const b = pixels[i + 2] / 255.0
      
      pixels[i] = clamp(((r - 0.5) * factor + 0.5) * 255.0)
      pixels[i + 1] = clamp(((g - 0.5) * factor + 0.5) * 255.0)
      pixels[i + 2] = clamp(((b - 0.5) * factor + 0.5) * 255.0)
    }
  }

  // 饱和度 - 与 GPU shader 保持一致
  // GPU: result = mix(gray, color, intensity) = gray + intensity * (color - gray)
  function applySaturation(pixels: Uint8ClampedArray, intensity: number): void {
    for (let i = 0; i < pixels.length; i += 4) {
      // 转换到 0-1 范围
      const r = pixels[i] / 255.0
      const g = pixels[i + 1] / 255.0
      const b = pixels[i + 2] / 255.0
      
      // 计算灰度（与 GPU 一致）
      const gray = 0.299 * r + 0.587 * g + 0.114 * b
      
      // mix(gray, color, intensity) = gray + intensity * (color - gray)
      const newR = gray + intensity * (r - gray)
      const newG = gray + intensity * (g - gray)
      const newB = gray + intensity * (b - gray)
      
      pixels[i] = clamp(newR * 255.0)
      pixels[i + 1] = clamp(newG * 255.0)
      pixels[i + 2] = clamp(newB * 255.0)
    }
  }

  // 模糊 (3x3 高斯) - 与 GPU shader 保持一致
  // GPU: result = mix(original, blurred, intensity)
  function applyBlur(data: ImageData, intensity: number): void {
    if (intensity === 0) return
    const copy = new Uint8ClampedArray(data.data)
    const w = data.width
    const h = data.height
    const kernel = [1/16, 2/16, 1/16, 2/16, 4/16, 2/16, 1/16, 2/16, 1/16]

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0
        let ki = 0
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            // 使用 clamp 处理边界，与 GPU 一致
            const sy = Math.max(0, Math.min(h - 1, y + dy))
            const sx = Math.max(0, Math.min(w - 1, x + dx))
            const idx = (sy * w + sx) * 4
            r += copy[idx] * kernel[ki]
            g += copy[idx + 1] * kernel[ki]
            b += copy[idx + 2] * kernel[ki]
            ki++
          }
        }
        const idx = (y * w + x) * 4
        data.data[idx] = copy[idx] + (r - copy[idx]) * intensity
        data.data[idx + 1] = copy[idx + 1] + (g - copy[idx + 1]) * intensity
        data.data[idx + 2] = copy[idx + 2] + (b - copy[idx + 2]) * intensity
      }
    }
  }

  // 锐化 - 与 GPU shader 保持一致
  // GPU: sharpened = clamp(sharpened, 0, 1), result = mix(original, sharpened, intensity)
  function applySharpen(data: ImageData, intensity: number): void {
    if (intensity === 0) return
    const copy = new Uint8ClampedArray(data.data)
    const w = data.width
    const h = data.height
    const kernel = [0, -1, 0, -1, 5, -1, 0, -1, 0]

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0
        let ki = 0
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            // 使用 clamp 处理边界，与 GPU 一致
            const sy = Math.max(0, Math.min(h - 1, y + dy))
            const sx = Math.max(0, Math.min(w - 1, x + dx))
            const idx = (sy * w + sx) * 4
            r += copy[idx] * kernel[ki]
            g += copy[idx + 1] * kernel[ki]
            b += copy[idx + 2] * kernel[ki]
            ki++
          }
        }
        const idx = (y * w + x) * 4
        // 先 clamp 锐化结果，再与原图混合（与 GPU 一致）
        const sharpR = clamp(r)
        const sharpG = clamp(g)
        const sharpB = clamp(b)
        data.data[idx] = clamp(copy[idx] + (sharpR - copy[idx]) * intensity)
        data.data[idx + 1] = clamp(copy[idx + 1] + (sharpG - copy[idx + 1]) * intensity)
        data.data[idx + 2] = clamp(copy[idx + 2] + (sharpB - copy[idx + 2]) * intensity)
      }
    }
  }

  // 边缘检测 - 与 GPU shader 保持一致
  // GPU: edge = clamp(magnitude, 0, 1), result = mix(original, edge, intensity)
  function applyEdgeDetection(data: ImageData, intensity: number): void {
    if (intensity === 0) return
    const copy = new Uint8ClampedArray(data.data)
    const w = data.width
    const h = data.height
    const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1]
    const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1]

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let gxR = 0, gxG = 0, gxB = 0
        let gyR = 0, gyG = 0, gyB = 0
        let ki = 0
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            // 使用 clamp 处理边界，与 GPU 一致
            const sy = Math.max(0, Math.min(h - 1, y + dy))
            const sx = Math.max(0, Math.min(w - 1, x + dx))
            const idx = (sy * w + sx) * 4
            // 转换到 0-1 范围进行计算，与 GPU 一致
            const r = copy[idx] / 255.0
            const g = copy[idx + 1] / 255.0
            const b = copy[idx + 2] / 255.0
            gxR += r * sobelX[ki]
            gxG += g * sobelX[ki]
            gxB += b * sobelX[ki]
            gyR += r * sobelY[ki]
            gyG += g * sobelY[ki]
            gyB += b * sobelY[ki]
            ki++
          }
        }
        const idx = (y * w + x) * 4
        // 计算 magnitude 并 clamp 到 0-1（与 GPU 一致）
        const edgeR = Math.min(1.0, Math.sqrt(gxR * gxR + gyR * gyR))
        const edgeG = Math.min(1.0, Math.sqrt(gxG * gxG + gyG * gyG))
        const edgeB = Math.min(1.0, Math.sqrt(gxB * gxB + gyB * gyB))
        // mix(original, edge, intensity)
        const origR = copy[idx] / 255.0
        const origG = copy[idx + 1] / 255.0
        const origB = copy[idx + 2] / 255.0
        data.data[idx] = clamp((origR + (edgeR - origR) * intensity) * 255.0)
        data.data[idx + 1] = clamp((origG + (edgeG - origG) * intensity) * 255.0)
        data.data[idx + 2] = clamp((origB + (edgeB - origB) * intensity) * 255.0)
      }
    }
  }

  // 浮雕 - 与 GPU shader 保持一致
  // GPU: embossed = clamp(embossed + 0.5, 0, 1), result = mix(original, embossed, intensity)
  function applyEmboss(data: ImageData, intensity: number): void {
    if (intensity === 0) return
    const copy = new Uint8ClampedArray(data.data)
    const w = data.width
    const h = data.height
    const kernel = [-2, -1, 0, -1, 1, 1, 0, 1, 2]

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0
        let ki = 0
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            // 使用 clamp 处理边界，与 GPU 一致
            const sy = Math.max(0, Math.min(h - 1, y + dy))
            const sx = Math.max(0, Math.min(w - 1, x + dx))
            const idx = (sy * w + sx) * 4
            // 在 0-1 范围计算，与 GPU 一致
            r += (copy[idx] / 255.0) * kernel[ki]
            g += (copy[idx + 1] / 255.0) * kernel[ki]
            b += (copy[idx + 2] / 255.0) * kernel[ki]
            ki++
          }
        }
        const idx = (y * w + x) * 4
        // 加 0.5 偏移并 clamp（与 GPU 一致）
        const embR = Math.max(0, Math.min(1, r + 0.5))
        const embG = Math.max(0, Math.min(1, g + 0.5))
        const embB = Math.max(0, Math.min(1, b + 0.5))
        // mix(original, embossed, intensity)
        const origR = copy[idx] / 255.0
        const origG = copy[idx + 1] / 255.0
        const origB = copy[idx + 2] / 255.0
        data.data[idx] = clamp((origR + (embR - origR) * intensity) * 255.0)
        data.data[idx + 1] = clamp((origG + (embG - origG) * intensity) * 255.0)
        data.data[idx + 2] = clamp((origB + (embB - origB) * intensity) * 255.0)
      }
    }
  }

  // 暗角 - 与 GPU shader 保持一致
  function applyVignette(data: ImageData, intensity: number): void {
    if (intensity === 0) return
    const w = data.width
    const h = data.height

    // 与 GPU shader 一致的参数
    const radius = 0.75
    const softness = 0.45

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        // 归一化坐标 (0-1)，与 GPU shader 一致
        const u = x / w
        const v = y / h
        
        // 计算到中心 (0.5, 0.5) 的距离
        const dist = Math.sqrt((u - 0.5) ** 2 + (v - 0.5) ** 2)
        
        // 暗角效果：与 GPU shader 完全一致的公式
        const vignette = 1.0 - smoothstep(radius - softness, radius + softness, dist * (1.0 + intensity))
        
        const idx = (y * w + x) * 4
        data.data[idx] = clamp(data.data[idx] * vignette)
        data.data[idx + 1] = clamp(data.data[idx + 1] * vignette)
        data.data[idx + 2] = clamp(data.data[idx + 2] * vignette)
      }
    }
  }

  // 色调旋转
  function applyHueRotation(pixels: Uint8ClampedArray, degrees: number): void {
    if (degrees === 0) return
    const angle = (degrees * Math.PI) / 180

    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i] / 255
      const g = pixels[i + 1] / 255
      const b = pixels[i + 2] / 255

      // RGB to HSL
      const max = Math.max(r, g, b)
      const min = Math.min(r, g, b)
      let h = 0
      const l = (max + min) / 2
      let s = 0

      if (max !== min) {
        const d = max - min
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
        if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
        else if (max === g) h = ((b - r) / d + 2) / 6
        else h = ((r - g) / d + 4) / 6
      }

      // Rotate hue
      h = (h + angle / (2 * Math.PI)) % 1
      if (h < 0) h += 1

      // HSL to RGB
      let rr, gg, bb
      if (s === 0) {
        rr = gg = bb = l
      } else {
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s
        const p = 2 * l - q
        rr = hue2rgb(p, q, h + 1/3)
        gg = hue2rgb(p, q, h)
        bb = hue2rgb(p, q, h - 1/3)
      }

      pixels[i] = Math.round(rr * 255)
      pixels[i + 1] = Math.round(gg * 255)
      pixels[i + 2] = Math.round(bb * 255)
    }
  }

  function hue2rgb(p: number, q: number, t: number): number {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1/6) return p + (q - p) * 6 * t
    if (t < 1/2) return q
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6
    return p
  }

  function clamp(value: number): number {
    return Math.max(0, Math.min(255, value))
  }

  function smoothstep(edge0: number, edge1: number, x: number): number {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
    return t * t * (3 - 2 * t)
  }

  function getImageData(): ImageData | null {
    return imageData
  }

  function cleanup(): void {
    imageData = null
    originalData = null
  }

  return {
    isProcessing,
    lastProcessTime,
    loadImage,
    applyFilterChain,
    getImageData,
    cleanup,
  }
}

