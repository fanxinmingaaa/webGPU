<script setup lang="ts">
import { ref } from 'vue'

const emit = defineEmits<{
  file: [file: File]
}>()

const isDragging = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

function handleClick() {
  fileInput.value?.click()
}

function handleFileChange(event: Event) {
  const target = event.target as HTMLInputElement
  const files = target.files
  if (files && files.length > 0) {
    emit('file', files[0])
  }
}

function handleDragOver(event: DragEvent) {
  event.preventDefault()
  isDragging.value = true
}

function handleDragLeave() {
  isDragging.value = false
}

function handleDrop(event: DragEvent) {
  event.preventDefault()
  isDragging.value = false
  
  const files = event.dataTransfer?.files
  if (files && files.length > 0) {
    const file = files[0]
    if (file.type.startsWith('image/')) {
      emit('file', file)
    }
  }
}
</script>

<template>
  <div
    class="dropzone"
    :class="{ 'dropzone--dragging': isDragging }"
    @click="handleClick"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <div class="dropzone__content">
      <div class="dropzone__icon">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      </div>
      <p class="dropzone__text">
        拖拽图片到这里，或 <span class="dropzone__link">点击选择</span>
      </p>
      <p class="dropzone__hint">支持 JPG、PNG、WebP 格式</p>
    </div>
    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      hidden
      @change="handleFileChange"
    />
  </div>
</template>

<style scoped>
.dropzone {
  max-width: 600px;
  margin: 0 auto;
  padding: 3rem 2rem;
  border: 2px dashed var(--border-color);
  border-radius: var(--radius-xl);
  background: var(--bg-card);
  backdrop-filter: blur(10px);
  cursor: pointer;
  transition: all var(--transition-normal);
  animation: fadeIn 0.5s ease;
}

.dropzone:hover,
.dropzone--dragging {
  border-color: var(--accent-cyan);
  background: rgba(0, 245, 212, 0.05);
  box-shadow: var(--shadow-glow);
}

.dropzone__content {
  text-align: center;
}

.dropzone__icon {
  color: var(--text-muted);
  margin-bottom: 1rem;
  transition: color var(--transition-normal);
}

.dropzone:hover .dropzone__icon {
  color: var(--accent-cyan);
}

.dropzone__text {
  font-size: 1.1rem;
  margin-bottom: 0.5rem;
}

.dropzone__link {
  color: var(--accent-cyan);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.dropzone__hint {
  font-size: 0.875rem;
  color: var(--text-muted);
  font-family: var(--font-mono);
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>

