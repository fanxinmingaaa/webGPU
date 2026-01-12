import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useImageStore = defineStore('image', () => {
  const imageBitmap = ref<ImageBitmap | null>(null)
  const imageWidth = ref(0)
  const imageHeight = ref(0)
  const isLoaded = computed(() => imageBitmap.value !== null)

  async function loadImage(file: File) {
    const bitmap = await createImageBitmap(file)
    imageBitmap.value = bitmap
    imageWidth.value = bitmap.width
    imageHeight.value = bitmap.height
  }

  async function loadImageFromUrl(url: string) {
    const response = await fetch(url)
    const blob = await response.blob()
    const bitmap = await createImageBitmap(blob)
    imageBitmap.value = bitmap
    imageWidth.value = bitmap.width
    imageHeight.value = bitmap.height
  }

  function reset() {
    imageBitmap.value?.close()
    imageBitmap.value = null
    imageWidth.value = 0
    imageHeight.value = 0
  }

  return {
    imageBitmap,
    imageWidth,
    imageHeight,
    isLoaded,
    loadImage,
    loadImageFromUrl,
    reset,
  }
})

