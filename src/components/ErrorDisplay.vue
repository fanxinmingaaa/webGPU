<script setup lang="ts">
defineProps<{
  message: string
}>()
</script>

<template>
  <div class="error-container">
    <div class="error-card">
      <div class="error-icon">⚠️</div>
      <h2>WebGPU 不可用</h2>
      <p>{{ message }}</p>
      <div class="browser-tips">
        <p>推荐使用以下浏览器：</p>
        <ul>
          <li>Chrome 113+ / Edge 113+</li>
          <li>Safari 17+ (macOS Sonoma)</li>
          <li>Firefox Nightly (需开启 dom.webgpu.enabled)</li>
        </ul>
      </div>
    </div>
  </div>
</template>

<style scoped>
.error-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 80vh;
}

.error-card {
  background: var(--bg-card);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border-color);
  border-radius: var(--radius-xl);
  padding: 3rem;
  max-width: 500px;
  text-align: center;
  animation: fadeIn 0.5s ease;
}

.error-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.error-card h2 {
  color: var(--accent-pink);
  margin-bottom: 1rem;
}

.error-card p {
  color: var(--text-secondary);
  margin-bottom: 1.5rem;
}

.browser-tips {
  background: var(--bg-tertiary);
  border-radius: var(--radius-md);
  padding: 1.5rem;
  text-align: left;
}

.browser-tips p {
  margin-bottom: 0.75rem;
  font-weight: 500;
}

.browser-tips ul {
  list-style: none;
  font-family: var(--font-mono);
  font-size: 0.875rem;
  color: var(--text-muted);
}

.browser-tips li {
  padding: 0.25rem 0;
}

.browser-tips li::before {
  content: '→ ';
  color: var(--accent-cyan);
}

@keyframes fadeIn {
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
}
</style>

